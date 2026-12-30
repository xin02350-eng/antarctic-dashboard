/* Fresh HTTP validation with reuse of already parsed observations. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.ObservationLoader=factory(root.fetch.bind(root),root.ExpeditionData,{
    hash:root.crypto?.subtle&&root.TextEncoder?async text=>Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new root.TextEncoder().encode(text))),byte=>byte.toString(16).padStart(2,'0')).join(''):null,
    yieldWork:()=>new Promise(resolve=>root.requestIdleCallback?root.requestIdleCallback(resolve,{timeout:200}):root.setTimeout(resolve,0))
  });
})(typeof window==='undefined'?globalThis:window,function(read,D,options){
  'use strict';
  options=options||{};
  const entries=new Map(),warming=new Map(),fullRequests=new Map(),yieldWork=options.yieldWork||(()=>Promise.resolve());
  const abortError=()=>Object.assign(new Error('Observation request cancelled'),{name:'AbortError'});
  function peek(station){const latest=entries.get('./assets/observations/'+station+'.latest.json'),full=entries.get('./'+D.sources[station]);return latest?.revision&&full?.revision===latest.revision?full.rows:null;}
  async function request(file,signal,snapshot,station){
    const previous=entries.get(file),headers={};
    if(previous?.etag)headers['If-None-Match']=previous.etag;
    else if(previous?.modified)headers['If-Modified-Since']=previous.modified;
    const response=await read(file,{signal,headers,cache:'no-store',priority:snapshot?'high':'low'});
    if(response.status===304&&previous)return previous.rows;
    if(!response.ok)throw Error('Observation HTTP '+response.status);
    const body=await response.text();
    if(signal?.aborted)throw abortError();
    if(previous?.body===body){previous.etag=response.headers.get('etag');previous.modified=response.headers.get('last-modified');return previous.rows;}
    const revision=snapshot?null:Promise.resolve().then(()=>options.hash?.(body)).catch(()=>null);
    if(!snapshot)await yieldWork();
    if(signal?.aborted)throw abortError();
    const payload=JSON.parse(body);let rows;
    if(snapshot){
      if(payload.formatVersion!==1||payload.station!==station||payload.source!==D.sources[station]||!Array.isArray(payload.records)||payload.records.length>100||!payload.summary||!Number.isInteger(payload.summary.total)||payload.summary.total<payload.records.length)throw Error('Invalid observation feed');
      const columns=payload.summary.tableKeys;if(columns!==undefined&&(!Array.isArray(columns)||columns.some(key=>typeof key!=='string'||['time','g','_order'].includes(key))||new Set(columns).size!==columns.length))throw Error('Invalid observation columns');
      const coverage=payload.summary.groupCoverage;if(coverage!==undefined&&(!Array.isArray(coverage)||coverage.length!==D.analysisGroups(station).length||coverage.some(count=>!Number.isInteger(count)||count<0||count>payload.summary.total)))throw Error('Invalid observation coverage');
      const days=payload.summary.dailyCounts;
      // An older or incomplete calendar must not force a multi-megabyte
      // archive download. Keep the validated observations and omit that figure.
      if(days!==undefined){
        const invalidDay=(day,index)=>{
          if(!Array.isArray(day)||day.length!==2||typeof day[0]!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day[0]))return true;
          const midnight=Date.parse(day[0]+'T00:00:00Z');
          return !Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==day[0]||
            !Number.isSafeInteger(day[1])||day[1]<=0||(index>0&&day[0]<=days[index-1][0]);
        };
        if(!Array.isArray(days)||days.some(invalidDay)||days.reduce((sum,day)=>sum+day[1],0)!==payload.summary.total)
          delete payload.summary.dailyCounts;
      }
      rows=D.normalize(payload.records);
      if(rows.length!==payload.records.length||String(rows[0]?.time||'')!==String(payload.summary.latest?.time||''))throw Error('Inconsistent observation feed');
      if(rows.length&&!Number.isFinite(D.time(payload.summary.first?.time)))throw Error('Invalid observation span');
      // A short feed from before charge integration has no cumulative state.
      if(station==='a01'&&D.needsChargeHistory?.(rows,payload.summary))throw Error('Missing charge history');
      D.attachSummary(rows,station,payload.summary);
    }else {await yieldWork();if(signal?.aborted)throw abortError();rows=D.normalize(payload);}
    const sourceRevision=snapshot?payload.sourceRevision:await revision;if(signal?.aborted)throw abortError();
    entries.set(file,{rows,body,revision:sourceRevision,etag:response.headers.get('etag'),modified:response.headers.get('last-modified')});
    return rows;
  }
  function warm(station){
    if(!Object.prototype.hasOwnProperty.call(D.sources,station))return Promise.reject(Error('Unknown observation source'));
    const cached=peek(station);if(cached)return Promise.resolve(cached);if(warming.has(station))return warming.get(station);
    const controller=typeof AbortController==='function'?new AbortController():null;let timer;
    const work=(async()=>{const rows=await requestFull(station,controller?.signal);await yieldWork();if(controller?.signal.aborted)throw abortError();D.summary(rows,station);await yieldWork();if(controller?.signal.aborted)throw abortError();D.tableKeys(rows,station);return rows;})();
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller?.abort();reject(Error('Background preparation timed out'));},15000);timer?.unref?.();});
    const job=Promise.race([work,timeout]).finally(()=>{clearTimeout(timer);if(warming.get(station)===job)warming.delete(station);});
    warming.set(station,job);return job;
  }
  async function follow(job,signal){
    if(!signal)return job;if(signal.aborted)throw abortError();let abort;
    const cancelled=new Promise((_,reject)=>{abort=()=>reject(abortError());signal.addEventListener('abort',abort,{once:true});});
    try{return await Promise.race([job,cancelled]);}finally{signal.removeEventListener('abort',abort);}
  }
  async function requestFull(station,signal){
    const active=fullRequests.get(station);
    if(active&&!active.signal?.aborted){
      try{return await follow(active.promise,signal);}catch(error){if(signal?.aborted)throw error;if(fullRequests.get(station)===active)fullRequests.delete(station);return requestFull(station,signal);}
    }
    const entry={signal,promise:request('./'+D.sources[station],signal,false,station)};fullRequests.set(station,entry);
    try{return await entry.promise;}finally{if(fullRequests.get(station)===entry)fullRequests.delete(station);}
  }
  async function observations(station,{full=false,signal}={}){
    if(!Object.prototype.hasOwnProperty.call(D.sources,station))throw Error('Unknown observation source');
    if(!full){
      try{return await request('./assets/observations/'+station+'.latest.json',signal,true,station);}
      catch(error){if(signal?.aborted||error?.name==='AbortError')throw error;}
    }
    if(warming.has(station)){try{return await follow(warming.get(station),signal);}catch(error){if(signal?.aborted)throw error;}}
    return requestFull(station,signal);
  }
  if(typeof window!=='undefined'&&window.document){
    return Object.freeze({publicOnly:true,read:(station,{signal}={})=>observations(station,{signal}),warm:async()=>null,peek:()=>null});
  }
  return Object.freeze({read:observations,warm,peek});
});
