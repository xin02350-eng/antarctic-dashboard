/* Reuse only already-ready exact terrain data; foreground work never waits. */
(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TerrainPreparation=api.create(root);})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function create(env){
    var cache=new Map(),worker=null,timer=0,started=false,closed=false;
    function mark(value,read){try{var root=env.document.documentElement;if(root)root.dataset[read?'terrainPreparationRead':'terrainPreparation']=value;}catch(error){}}
    function stop(reason){if(reason)mark(reason);if(timer)env.clearTimeout(timer);timer=0;if(worker){worker.terminate();worker=null;}}
    function failure(error){try{var root=env.document.documentElement;if(root)root.dataset.terrainPreparationError=String(error&&error.message||error||'').slice(0,160);}catch(ignored){}stop('error');}
    function mobile(){
      if(env.ExpeditionClient?.mobile||env.document.documentElement?.dataset.client==='mobile'||/(?:^|[?&])client=mobile(?:&|$)/.test(env.location?.search||''))return true;
      if(/(?:^|[?&])client=desktop(?:&|$)/.test(env.location?.search||''))return false;
      try{var n=env.navigator||{},s=env.screen||{};return Number(n.maxTouchPoints)>0&&!!env.matchMedia?.('(pointer: coarse)').matches&&Math.min(Number(s.width)||Number(env.innerWidth)||Infinity,Number(s.height)||Number(env.innerHeight)||Infinity)<=1024;}catch(error){return false;}
    }
    function eligible(){var n=env.navigator||{},c=n.connection||{};return !closed&&!env.document.hidden&&!mobile()&&typeof env.Worker==='function'&&Number(n.hardwareConcurrency)>=4&&!c.saveData&&!['slow-2g','2g'].includes(c.effectiveType);}
    function doubles(value,length){return Object.prototype.toString.call(value)==='[object Float64Array]'&&value.length===length&&value.byteOffset===0&&value.byteLength===length*8&&value.buffer.byteLength===length*8;}
    function typed(value,type,length,bytes){return Object.prototype.toString.call(value)==='[object '+type+']'&&value.length===length&&value.byteOffset===0&&value.byteLength===length*bytes&&value.buffer.byteLength===length*bytes;}
    function validGeometry(geometry,segments){
      if(!geometry||geometry.version!==1)return false;
      var count=(segments+1)*(segments+1);
      for(var key of ['position','normal','uv']){
        var array=geometry[key];if(!typed(array,'Float32Array',count*(key==='uv'?2:3),4))return false;
        for(var i=0;i<array.length;i++)if(!Number.isFinite(array[i]))return false;
      }
      if(!geometry.core||!geometry.apron||geometry.core.length+geometry.apron.length!==segments*segments*6)return false;
      for(key of ['core','apron']){
        array=geometry[key];if(array.length%3||!typed(array,'Uint16Array',array.length,2))return false;
        for(i=0;i<array.length;i++)if(array[i]>=count)return false;
      }
      return true;
    }
    function valid(data){
      if(!data||![96,128,192].includes(data.segments)||typeof data.signature!=='string'||data.signature.length>12000)return false;
      var side=data.segments+1;if(!doubles(data.x,side)||!doubles(data.z,side)||!doubles(data.heights,side*side))return false;
      for(var i=0;i<side;i++)if(!Number.isFinite(data.x[i])||!Number.isFinite(data.z[i]))return false;
      for(i=0;i<data.heights.length;i++)if(!Number.isFinite(data.heights[i]))return false;
      if(data.geometry!==undefined&&!validGeometry(data.geometry,data.segments))return false;
      return true;
    }
    function begin(){
      if(started||cache.size===3)return;
      if(!eligible()){mark('skipped');return;}
      var url=env.ExpeditionTerrainWorkerURL;if(typeof url!=='string'||!/^\.\/assets\/runtime\/terrain\.[a-f0-9]{12}\.js$/.test(url)){mark('url');return;}
      started=true;mark('loading');
      try{
        worker=new env.Worker(url);timer=env.setTimeout(function(){stop('timeout');},2000);
        worker.onmessage=function(event){if(!worker||closed)return;if(!valid(event.data)){stop('invalid');return;}cache.set(event.data.segments,event.data);mark(cache.size===3?'ready':'partial');if(cache.size===3)stop();};
        worker.onerror=function(event){event.preventDefault?.();failure(event);};
        var n=env.navigator||{};worker.postMessage({first:Number(n.hardwareConcurrency)<=4||Number(n.deviceMemory)>0&&Number(n.deviceMemory)<=4?128:192});
      }catch(error){failure(error);}
    }
    function read(signature,x,z){
      if(!x||!z)return null;
      var data=cache.get(x.length-1);if(!data||data.signature!==signature||x.length!==z.length||data.x.length!==x.length)return null;
      for(var i=0;i<x.length;i++)if(!Object.is(x[i],data.x[i])||!Object.is(z[i],data.z[i]))return null;
      return data.heights;
    }
    function readGeometry(signature,segments){var data=cache.get(segments);mark(!data?'missing':data.signature!==signature?'signature':data.geometry?'geometry':'height-only',true);return data&&data.signature===signature?data.geometry||null:null;}
    env.addEventListener?.('pagehide',function(event){stop();if(event.persisted)started=false;else{closed=true;cache.clear();}});
    return{version:1,begin:begin,read:read,readGeometry:readGeometry};
  }
  return{create:create};
});
