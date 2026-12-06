(function(){
  'use strict';
  const longTasks=[],changes=[],uploads=[],earthWork=[];let output,firstScene=null,firstReadyAt=null;
  const query=new URLSearchParams(location.search),pixelAudit=query.has('pixelAudit');let uploadAudit=query.has('uploadAudit');
  const earthAudit=location.pathname.endsWith('/globe-frame.html');
  function workState(kind){const frame=window.frameElement,bounds=frame?.getBoundingClientRect();return {kind,start:performance.now(),active:document.getElementById('earthViewport')?.dataset.runtimeActive,displayed:!bounds||bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<parent.innerHeight};}
  if(earthAudit)Object.defineProperty(window,'EarthSurface',{configurable:true,set(api){
    const paint=api.texture;api.texture=function(...args){const entry=workState('paint');entry.inputs=Object.keys(args[2]||{}).filter(key=>args[2][key]).sort();earthWork.push(entry);try{return paint.apply(this,args);}finally{entry.duration=performance.now()-entry.start;report();}};
    Object.defineProperty(window,'EarthSurface',{value:api,writable:true,configurable:true});
  }});
  if(!uploadAudit&&parent!==window)try{uploadAudit=new URLSearchParams(parent.location.search).has('uploadAudit');}catch(error){}
  if(pixelAudit||uploadAudit||earthAudit)document.addEventListener('load',event=>{
    if(!event.target?.src?.includes('/assets/three.min.js')||!window.THREE)return;
    const Original=window.THREE.WebGLRenderer;
    function AuditedRenderer(...args){
      if(new URLSearchParams(location.search).has('webgl1')){
        const params=args[0]||{},canvas=params.canvas||document.createElement('canvas');
        const context=canvas.getContext('webgl',{alpha:params.alpha??false,antialias:params.antialias??false,depth:params.depth??true,stencil:params.stencil??true,premultipliedAlpha:params.premultipliedAlpha??true,powerPreference:params.powerPreference||'default'});
        if(!context)throw Error('WebGL1 unavailable in this pixel probe');
        args[0]={...params,canvas,context};
      }
      const renderer=new Original(...args),render=renderer.render;let captured=false;
      renderer.domElement.dataset.pixelAuditContext=renderer.capabilities.isWebGL2?'webgl2':'webgl1';
      if(earthAudit){const compile=renderer.compile;renderer.compile=function(...args){const entry=workState('compile');earthWork.push(entry);try{return compile.apply(this,args);}finally{entry.duration=performance.now()-entry.start;report();}};}
      if(uploadAudit&&typeof renderer.initTexture==='function'){
        const init=renderer.initTexture;renderer.domElement.dataset.preuploadCount='0';
        renderer.initTexture=function(texture){
          const host=document.getElementById('polarScene'),entry={start:performance.now(),source:texture.image?.currentSrc||texture.image?.src||'',active:host?.dataset.runtimeActive,pageVisible:!document.hidden};uploads.push(entry);
          try{return init.call(this,texture);}finally{entry.duration=performance.now()-entry.start;renderer.domElement.dataset.preuploadCount=String(uploads.length);report();}
        };
      }
      if(pixelAudit)renderer.render=function(scene,camera){
        const result=render.call(this,scene,camera),host=document.getElementById('polarScene'),earth=document.getElementById('earthViewport');
        const lastPaint=earthWork.filter(entry=>entry.kind==='paint').slice(-1)[0];
        const polarReady=host?.dataset.environment==='ready'&&host?.dataset.brandStatus==='ready'&&scene.getObjectByName?.('original-polar-panorama');
        const earthReady=earth&&scene.isScene&&(!query.has('pixelFinalGeo')||lastPaint?.inputs.length===3);
        if(!captured&&(polarReady||earthReady)){
          captured=true;const gl=renderer.getContext(),canvas=renderer.domElement,width=canvas.width,height=canvas.height,pixels=new Uint8Array(width*height*4);
          try{gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let varied=0;for(let i=4;i<pixels.length;i+=4)if(pixels[i]!==pixels[0]||pixels[i+1]!==pixels[1]||pixels[i+2]!==pixels[2])varied++;
            crypto.subtle.digest('SHA-256',pixels).then(hash=>{canvas.dataset.pixelAuditHash=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');canvas.dataset.pixelAuditSize=width+'x'+height;canvas.dataset.pixelAuditVaried=String(varied);});
          }catch(error){canvas.dataset.pixelAuditError=String(error.message);}
        }
        return result;
      };
      return renderer;
    }
    AuditedRenderer.prototype=Original.prototype;window.THREE.WebGLRenderer=AuditedRenderer;
  },true);
  try{new PerformanceObserver(list=>{for(const entry of list.getEntries())longTasks.push({start:entry.startTime,duration:entry.duration,name:entry.name,attribution:entry.attribution?.map(a=>({name:a.name,src:a.containerSrc}))});}).observe({type:'longtask',buffered:true});}catch(error){}
  function report(){
    if(!document.body)return;
    if(!output){output=document.createElement('script');output.type='application/json';output.id='sceneChainAudit';document.body.appendChild(output);}
    const scene=document.querySelector('#polarScene,#earthViewport');
    if(!firstScene&&scene?.dataset.readyState==='ready'){firstScene={...scene.dataset};firstReadyAt=performance.now();}
    const resources=performance.getEntriesByType('resource');
    if(resources.some(e=>e.name.includes('wind-carved-snow-v1.webp')))output.dataset.fieldAssets='ready';
    if(resources.some(e=>e.name.includes('earth-surface-v1.webp')))output.dataset.earthAssets='ready';
    const last=changes[changes.length-1];if(last?.duration!==undefined)output.dataset.routeReady=last.view;
    output.textContent=JSON.stringify({now:performance.now(),origin:performance.timeOrigin,path:location.pathname,scene:scene?{...scene.dataset}:null,firstScene,firstReadyAt,changes,longTasks,uploads,earthWork,
      resources:resources.map(e=>({name:e.name,start:e.startTime,responseEnd:e.responseEnd,duration:e.duration,transfer:e.transferSize,encoded:e.encodedBodySize,type:e.initiatorType})),
      navigation:performance.getEntriesByType('navigation').map(e=>({start:e.startTime,responseStart:e.responseStart,responseEnd:e.responseEnd,domContentLoaded:e.domContentLoadedEventEnd,load:e.loadEventEnd,encoded:e.encodedBodySize}))});
  }
  function install(){
    new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'&&r.attributeName==='data-ready-state'))report();}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-ready-state']});
    document.addEventListener('click',event=>{const route=event.target.closest('a[data-route]');if(!route)return;const change={view:route.dataset.route,start:performance.now()};changes.push(change);output?.removeAttribute('data-route-ready');function ready(){const frame=document.querySelector('.route-page:not([hidden]) iframe'),scene=frame?.contentDocument?.querySelector('#polarScene,#earthViewport');if(scene?.dataset.readyState==='ready'){change.ready=performance.now();change.duration=change.ready-change.start;report();}else if(performance.now()-change.start<20000)requestAnimationFrame(ready);}requestAnimationFrame(ready);},true);
    report();setInterval(report,1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
