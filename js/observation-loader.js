/* Fresh HTTP validation with reuse of already parsed observations. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.ObservationLoader=factory(root.fetch.bind(root),root.ExpeditionData);})(typeof window==='undefined'?globalThis:window,function(read,D){
  'use strict';
  const entries=new Map();
  async function request(file,signal,snapshot,station){
    const previous=entries.get(file),headers={};
    if(previous?.etag)headers['If-None-Match']=previous.etag;
    else if(previous?.modified)headers['If-Modified-Since']=previous.modified;
    const response=await read(file,{signal,headers,cache:'no-store',priority:snapshot?'high':'low'});
    if(response.status===304&&previous)return previous.rows;
    if(!response.ok)throw Error('Observation HTTP '+response.status);
    const body=await response.text();
    if(previous?.body===body){previous.etag=response.headers.get('etag');previous.modified=response.headers.get('last-modified');return previous.rows;}
    const payload=JSON.parse(body);let rows;
    if(snapshot){
      if(payload.formatVersion!==1||payload.station!==station||payload.source!==D.sources[station]||!Array.isArray(payload.records)||payload.records.length>100||!payload.summary||!Number.isInteger(payload.summary.total)||payload.summary.total<payload.records.length)throw Error('Invalid observation feed');
      rows=D.normalize(payload.records);
      if(rows.length!==payload.records.length||String(rows[0]?.time||'')!==String(payload.summary.latest?.time||''))throw Error('Inconsistent observation feed');
      if(rows.length&&!Number.isFinite(D.time(payload.summary.first?.time)))throw Error('Invalid observation span');
      D.attachSummary(rows,station,payload.summary);
    }else rows=D.normalize(payload);
    entries.set(file,{rows,body,etag:response.headers.get('etag'),modified:response.headers.get('last-modified')});
    return rows;
  }
  async function observations(station,{full=false,signal}={}){
    if(!Object.prototype.hasOwnProperty.call(D.sources,station))throw Error('Unknown observation source');
    if(!full){
      try{return await request('./assets/observations/'+station+'.latest.json',signal,true,station);}
      catch(error){if(signal?.aborted||error?.name==='AbortError')throw error;}
    }
    return request('./'+D.sources[station],signal,false,station);
  }
  return Object.freeze({read:observations});
});
