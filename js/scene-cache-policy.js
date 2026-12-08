/* Versioned static presentation cache. Observation requests never enter it. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneCachePolicy=api;})(typeof self==='undefined'?globalThis:self,function(){
  'use strict';
  function create(env,config){
    const scope=new URL(env.scope),prefix='dms-scenes:'+scope.pathname+':',name=prefix+config.version;
    const resources=new Map(config.resources.map(item=>[new URL(item.url,scope).pathname,item]));
    function resource(request){
      if(request.method!=='GET')return null;
      const url=new URL(request.url);if(url.origin!==scope.origin)return null;
      const item=resources.get(url.pathname===scope.pathname?scope.pathname+'index.html':url.pathname);
      if(item?.kind==='asset'&&!(item.searches||['']).includes(url.search))return null;
      return item||null;
    }
    const cacheKey=item=>new URL(item.url,scope).href+'?dms-revision='+item.sha256;
    let retirement;
    function preserveRetired(cache){
      if(retirement)return retirement;
      retirement=(async()=>{
        const retired=await env.caches.open(name+':retired');let cursor=0;
        async function next(){
          while(cursor<config.resources.length){
            const key=cacheKey(config.resources[cursor++]);if(await retired.match(key))continue;
            const response=await cache.match(key);if(response)await retired.put(key,response);
          }
        }
        await Promise.all([next(),next()]);
      })().catch(()=>{});
      return retirement;
    }
    async function valid(response,item){
      if(!response?.ok||response.redirected||response.type==='opaque')return false;
      const bytes=item.text?new TextEncoder().encode((await response.clone().text()).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')):await response.clone().arrayBuffer();
      const digest=await env.crypto.subtle.digest('SHA-256',bytes);
      return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')===item.sha256;
    }
    async function install(){
      const cache=await env.caches.open(name),oldNames=(await env.caches.keys()).filter(key=>key.startsWith(prefix)&&key!==name);
      const old=await Promise.all(oldNames.map(key=>env.caches.open(key)));let cursor=0;
      async function next(){
        while(cursor<config.resources.length){
          const item=config.resources[cursor++],key=cacheKey(item);if(await cache.match(key))continue;
          let response;
          for(const previous of old){response=await previous.match(key);if(response)break;}
          if(!response){
            // Reuse the exact versioned URL already requested by the page.
            // CacheStorage keys remain content hashes, independent of this URL.
            const address=new URL(item.url,scope);
            if(item.kind==='asset')address.search=(item.searches||[]).find(Boolean)||'';
            const url=address.href;
            response=await env.fetch(url,{cache:'force-cache',credentials:'same-origin',priority:'low'});
            if(!await valid(response,item)){
              response=await env.fetch(url,{cache:'reload',credentials:'same-origin',priority:'low'});
              if(!await valid(response,item))throw Error('Presentation cache integrity: '+item.url);
            }
          }
          await cache.put(key,response);
        }
      }
      // Two background readers bound bandwidth, memory and validation work.
      await Promise.all([next(),next()]);await env.skipWaiting();
    }
    async function activate(){
      const names=(await env.caches.keys()).filter(key=>key.startsWith(prefix)&&key!==name);
      // A retired snapshot belongs to its release, not an additional generation.
      // Keep at most the preceding generation's ordinary/retired pair.
      const generation=key=>key.endsWith(':retired')?key.slice(0,-8):key;
      const preceding=names.filter(key=>generation(key)!==name),previous=preceding.length?generation(preceding[preceding.length-1]):null;
      await Promise.all(names.filter(key=>generation(key)!==previous).map(key=>env.caches.delete(key)));await env.clients.claim();
    }
    async function respond(request,event){
      const item=resource(request);if(!item)return env.fetch(request);
      const cache=await env.caches.open(name),cached=await cache.match(cacheKey(item));
      if(item.kind!=='document'){
        if(cached)return cached;
        const response=await env.fetch(request),candidate=response.clone();
        event.waitUntil((async()=>{if(await valid(candidate,item))await cache.put(cacheKey(item),candidate);})().catch(()=>{}));
        return response;
      }
      // Entry HTML checks for new deployments. A slow/failed navigation can
      // still open the last complete shell; its assets belong to that release.
      const network=env.fetch(request).then(async response=>{
        if(!response.ok)return {response:cached||response,replace:false};
        if(await valid(response,item))return {response,replace:false};
        // A fresh HTTP-cache entry can still belong to an older deployment.
        // Confirm against the origin before invalidating verified scene assets.
        response=await env.fetch(request,{cache:'no-cache'});
        if(!response.ok)return {response:cached||response,replace:false};
        return {response,replace:!await valid(response,item)};
      }).catch(error=>{if(cached)return {response:cached,replace:false};throw error;});
      let timer,result;
      try{result=cached?await Promise.race([network,new Promise(resolve=>{timer=env.setTimeout(()=>resolve({response:cached,replace:false}),config.navigationTimeout||2200);})]):await network;}
      finally{env.clearTimeout(timer);}
      // Only the HTML actually selected for display may retire this release.
      // A slow, unused response must not erase the shell's still-visible assets.
      if(result.replace){
        // The old Cache handle remains the copy source after its public name is
        // removed. Only a later install reads this revision-keyed snapshot.
        // New HTML/style delivery never waits for copying or reads retired data.
        await env.caches.delete(name);
        const copying=preserveRetired(cache);try{event?.waitUntil(copying);}catch(error){}
      }
      return result.response;
    }
    return {resource,install,activate,respond,name};
  }
  return {create};
});
