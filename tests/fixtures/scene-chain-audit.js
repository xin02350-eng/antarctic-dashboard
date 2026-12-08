(function(){
  'use strict';
  const longTasks=[],changes=[],uploads=[],earthWork=[],reflections=[],constructions=[],surfaceWork=[],bitmaps=[],layoutReads=[],brandWork=[],frameWork=[],terrainWork=[],modelWork=[],modelPrograms=[],routeWork=[],tubeWork=[];let output,firstScene=null,firstReadyAt=null,firstObservationReadyAt=null,contextRenderer,contextExtension,initialization,motionPaused;
  Object.defineProperty(window,'createPolarMast',{configurable:true,set(create){function audited(...args){const start=performance.now(),model=create.apply(this,args),entry={duration:performance.now()-start};const geometries=new Set();let meshes=0;model.group.traverse(object=>{if(object.isMesh){meshes++;geometries.add(object.geometry);}});entry.meshes=meshes;entry.geometries=geometries.size;modelWork.push(entry);report();return model;}Object.defineProperty(window,'createPolarMast',{value:audited,writable:true,configurable:true});}});
  const snowConstruction=[];
  Object.defineProperty(window,'createPolarSnow',{configurable:true,set(create){function audited(...args){const start=performance.now();try{return create.apply(this,args);}finally{snowConstruction.push({start,duration:performance.now()-start});}}Object.defineProperty(window,'createPolarSnow',{value:audited,writable:true,configurable:true});}});
  window.addEventListener('polar:motion',event=>{motionPaused=event.detail?.paused;});
  for(const method of ['fillText','fillRect','drawImage']){const native=CanvasRenderingContext2D.prototype[method];CanvasRenderingContext2D.prototype[method]=function(...args){
    const matches=this.canvas.width===1024&&this.canvas.height===1024&&(method==='fillText'?args[0]==='寒域智测':method==='fillRect'?args[2]===1024&&args[3]===1024:String(args[0]?.currentSrc||args[0]?.src||'').includes('hanyu-zhice-brand-v1'));
    if(!matches)return native.apply(this,args);const entry={kind:method,start:performance.now()};brandWork.push(entry);try{return native.apply(this,args);}finally{entry.duration=performance.now()-entry.start;}
  };}
  const bounds=Element.prototype.getBoundingClientRect;Element.prototype.getBoundingClientRect=function(...args){
    if(this.tagName!=='IFRAME'&&this.id!=='appHeader')return bounds.apply(this,args);
    const entry={start:performance.now(),kind:this.tagName,id:this.id};
    if(this.tagName==='IFRAME')try{entry.childState=this.contentDocument?.readyState;entry.childURL=this.contentDocument?.URL;}catch(error){}
    const result=bounds.apply(this,args);entry.duration=performance.now()-entry.start;if(entry.duration>10)entry.stack=new Error().stack;layoutReads.push(entry);return result;
  };
  Object.defineProperty(window,'ExpeditionSpecular',{configurable:true,set(api){
    const mount=api.mount;api.mount=function(...args){const entry={start:performance.now()};surfaceWork.push(entry);try{return mount.apply(this,args);}finally{entry.duration=performance.now()-entry.start;entry.count=document.querySelectorAll('.specular-frame').length;report();}};
    Object.defineProperty(window,'ExpeditionSpecular',{value:api,writable:true,configurable:true});
  }});
  const query=new URLSearchParams(location.search);let pixelAudit=query.has('pixelAudit'),renderAudit=query.has('renderAudit'),uploadAudit=query.has('uploadAudit'),languageAudit=query.has('languageAudit');
  if(parent===window&&query.has('warmAudit')){
    let queued=false;window.addEventListener('message',event=>{if(queued||event.origin!==location.origin||event.data?.type!=='dms:earth-ready'||event.data.state!=='ready')return;queued=true;setTimeout(()=>{report();output.dataset.warmDeadline='passed';},7500);});
  }
  if(parent===window&&query.has('earthWarmAudit')){
    let queued=false;window.addEventListener('message',event=>{if(queued||event.origin!==location.origin||event.data?.type!=='dms:field-ready'||event.data.state!=='ready')return;queued=true;setTimeout(()=>{report();output.dataset.earthWarmDeadline='passed';},250);});
  }
  if(parent===window&&query.has('degradedAudit')){
    let queued=false;window.addEventListener('message',event=>{if(queued||event.origin!==location.origin||event.data?.type!=='dms:field-ready'||event.data.state!=='degraded')return;queued=true;setTimeout(()=>{report();output.dataset.degradedCheckpoint='passed';},9000);});
  }
  const constructionPhases=[];let constructionAudit=query.has('constructionAudit');
  if(parent!==window)try{constructionAudit=constructionAudit||new URLSearchParams(parent.location.search).has('constructionAudit')||parent.document.getElementById('sceneChainAudit')?.dataset.constructionAudit==='true';}catch(error){}
  if(constructionAudit){
    Object.defineProperty(window,'EarthSphere',{configurable:true,set(api){
      const wrapped={...api};wrapped.create=function(...args){const entry={phase:'EarthSphere.create',radius:args[1],start:performance.now()};constructionPhases.push(entry);try{return api.create.apply(this,args);}finally{entry.ms=performance.now()-entry.start;}};
      Object.defineProperty(window,'EarthSphere',{value:wrapped,writable:true,configurable:true});
    }});
    for(const [name,method] of [['PolarBatch','compact'],['PolarEnvironment','create'],['SceneTransforms','freeze']])Object.defineProperty(window,name,{configurable:true,set(api){
      const wrapped={...api};wrapped[method]=function(...args){const entry={phase:name+'.'+method,start:performance.now()};constructionPhases.push(entry);try{return api[method].apply(this,args);}finally{entry.ms=performance.now()-entry.start;}};
      Object.defineProperty(window,name,{value:wrapped,writable:true,configurable:true});
    }});
  }
  if(parent===window&&query.has('draftAudit')){
    const records=[],comparisons=[],benchmarks=[];let draftApi,output;
    Object.defineProperty(window,'ExpeditionView',{configurable:true,set(api){
      draftApi=api;const wrapped={...api};
      for(const name of ['render','renderDraft'])if(api[name])wrapped[name]=function(container,input){
        if(name==='renderDraft'&&query.get('draftAudit')==='compare'){
          const template=document.createElement('template');template.innerHTML=input.innerHTML;
          comparisons.push({view:document.body.dataset.view,equal:input.childNodes.length===template.content.childNodes.length&&[...input.childNodes].every((node,i)=>node.isEqualNode(template.content.childNodes[i]))});
        }
        const start=performance.now();try{return api[name](container,input);}finally{records.push({name,view:document.body.dataset.view,ms:performance.now()-start});}
      };
      Object.defineProperty(window,'ExpeditionView',{value:wrapped,writable:true,configurable:true});
    }});
    document.addEventListener('DOMContentLoaded',()=>{
      output=document.createElement('script');output.id='draftReuseAudit';output.type='application/json';document.body.appendChild(output);
      const button=document.createElement('button');button.id='draftBenchmark';button.textContent='Benchmark view draft';button.style.cssText='position:fixed;bottom:24px;right:24px;z-index:10000';document.body.appendChild(button);
      button.onclick=()=>{
        if(!draftApi?.renderDraft)return;const source=document.querySelector('.route-page:not([hidden])').cloneNode(true),target=source.cloneNode(true),view=document.body.dataset.view;
        for(const name of ['renderDraft','render','render','renderDraft','renderDraft','render']){
          const start=performance.now();for(let i=0;i<40;i++)draftApi[name](target,name==='render'?source.innerHTML:source);
          benchmarks.push({name,view,iterations:40,ms:performance.now()-start});
        }
        button.textContent='Benchmark finished';
      };
      setInterval(()=>{output.textContent=JSON.stringify({records,comparisons,benchmarks});output.dataset.ready=String(document.querySelector('.route-page:not([hidden])')?.dataset.observationState==='ready');},100);
    },{once:true});
  }
  if(parent===window&&query.has('headerAudit')){
    const writes={header:0,footer:0},descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');let firstSelect,focusSelect,output;
    Object.defineProperty(Element.prototype,'innerHTML',{...descriptor,set(value){if(this.id==='appHeader')writes.header++;if(this.id==='appFooter')writes.footer++;return descriptor.set.call(this,value);}});
    document.addEventListener('focusin',event=>{if(event.target.id==='stationSelect')focusSelect=event.target;});
    document.addEventListener('DOMContentLoaded',()=>{firstSelect=document.getElementById('stationSelect');output=document.createElement('script');output.id='headerReuseAudit';output.type='application/json';document.body.appendChild(output);setInterval(()=>{const ready=document.querySelector('.route-page:not([hidden])')?.dataset.observationState==='ready';output.dataset.ready=String(ready&&!!focusSelect);output.textContent=JSON.stringify({writes,selectRetained:document.getElementById('stationSelect')===firstSelect,focusRetained:document.activeElement===focusSelect,activeId:document.activeElement?.id,ready});},100);},{once:true});
  }
  if(query.has('rejectLegacyBitmap')&&typeof OffscreenCanvasRenderingContext2D!=='undefined'){
    const draw=OffscreenCanvasRenderingContext2D.prototype.drawImage;
    OffscreenCanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(image instanceof ImageBitmap){bitmaps.push({kind:'legacy-resize-rejected',start:performance.now()});throw Error('Intentional local bitmap resize rejection');}return draw.call(this,image,...args);};
  }
  let textureCpuAudit=query.has('textureCpuAudit');
  if(parent!==window)try{textureCpuAudit=textureCpuAudit||parent.document.documentElement.dataset.auditTextureCpu==='true';}catch(error){}
  if(textureCpuAudit){
    document.documentElement.dataset.auditTextureCpu='true';
    for(const prototype of [CanvasRenderingContext2D.prototype,typeof OffscreenCanvasRenderingContext2D==='undefined'?null:OffscreenCanvasRenderingContext2D.prototype]){
      if(!prototype)continue;const draw=prototype.drawImage;
      prototype.drawImage=function(image,...args){
        if(!image||image.width<1000)return draw.call(this,image,...args);
        const entry={kind:'source-resize',start:performance.now(),source:[image.width,image.height],target:[this.canvas.width,this.canvas.height],canvas:this.canvas.constructor.name,url:image.currentSrc||image.src||''};uploads.push(entry);
        try{return draw.call(this,image,...args);}finally{entry.duration=performance.now()-entry.start;}
      };
    }
  }
  let bitmapCapabilityAudit=query.has('bitmapCapabilityAudit'),bitmapEncodeAudit=query.has('bitmapEncodeAudit');
  if(parent!==window)try{bitmapEncodeAudit=bitmapEncodeAudit||parent.document.documentElement.dataset.auditBitmapEncode==='true';}catch(error){}
  if(bitmapEncodeAudit)document.documentElement.dataset.auditBitmapEncode='true';
  if(bitmapCapabilityAudit||bitmapEncodeAudit){
    const encode=HTMLCanvasElement.prototype.toBlob,decode=window.createImageBitmap;
    HTMLCanvasElement.prototype.toBlob=function(callback,...args){
      if(this.width!==1||this.height!==2)return encode.call(this,callback,...args);
      const entry={kind:'capability-encode',start:performance.now()};bitmaps.push(entry);
      return encode.call(this,blob=>{entry.duration=performance.now()-entry.start;entry.bytes=blob?.size;report();callback(blob);},...args);
    };
    if(bitmapCapabilityAudit&&typeof decode==='function')window.createImageBitmap=function(source,...args){
      if(source?.type!=='image/png'||source.size>1024)return decode.call(this,source,...args);
      const entry={kind:'capability-decode',start:performance.now(),bytes:source.size};bitmaps.push(entry);
      return Promise.resolve(decode.call(this,source,...args)).then(bitmap=>{entry.duration=performance.now()-entry.start;report();return bitmap;},error=>{entry.duration=performance.now()-entry.start;entry.error=String(error);report();throw error;});
    };
  }
  let forceWebgl1=query.has('webgl1'),budgetAudit=query.get('budgetAudit');
  let noInstancing=query.has('noInstancing');
  if(parent!==window)try{noInstancing=noInstancing||parent.document.documentElement.dataset.auditNoInstancing==='true';}catch(error){}
  if(noInstancing)document.documentElement.dataset.auditNoInstancing='true';
  if(parent!==window)try{const q=new URLSearchParams(parent.location.search),p=parent.document.getElementById('sceneChainAudit');pixelAudit=pixelAudit||q.has('pixelAudit')||p?.dataset.pixelAudit==='true';renderAudit=renderAudit||q.has('renderAudit')||p?.dataset.renderAudit==='true';languageAudit=languageAudit||q.has('languageAudit')||p?.dataset.languageAudit==='true';}catch(error){}
  if(parent!==window)try{const q=new URLSearchParams(parent.location.search),p=parent.document.getElementById('sceneChainAudit');forceWebgl1=forceWebgl1||q.has('webgl1')||p?.dataset.webgl1==='true';budgetAudit=budgetAudit||q.get('budgetAudit')||p?.dataset.budgetAudit;}catch(error){}
  if(['balanced','low','economy'].includes(budgetAudit))Object.defineProperty(window,'PolarRenderBudget',{configurable:true,set(api){
    const create=api.create;api.create=function(options){const budget=create.call(this,{...options,navigator:budgetAudit==='balanced'?{deviceMemory:8,hardwareConcurrency:8}:{deviceMemory:2,hardwareConcurrency:2}});if(budgetAudit==='economy')for(let now=0;now<10000&&budget.profile().tier!=='economy';now+=250)budget.sample(100,now);budget.reset();if(budgetAudit==='balanced')budget.sample=()=>false;return budget;};
    Object.defineProperty(window,'PolarRenderBudget',{value:api,writable:true,configurable:true});
  }});
  let bitmapAudit=query.has('bitmapAudit');
  if(!bitmapAudit&&parent!==window)try{bitmapAudit=new URLSearchParams(parent.location.search).has('bitmapAudit');}catch(error){}
  let bitmapBlobAudit=query.has('bitmapBlobAudit');
  if(!bitmapBlobAudit&&parent!==window)try{bitmapBlobAudit=new URLSearchParams(parent.location.search).has('bitmapBlobAudit');}catch(error){}
  bitmapAudit=bitmapAudit||bitmapBlobAudit;
  let contextAudit=query.has('contextAudit');
  if(!contextAudit&&parent!==window)try{contextAudit=new URLSearchParams(parent.location.search).has('contextAudit')||parent.document.getElementById('sceneChainAudit')?.dataset.contextAudit==='true';}catch(error){}
  function contextNotice(state){
    if(parent!==window)parent.postMessage({type:'dms:audit-context-state',state,reflections:reflections.length},location.origin);
    else if(output){if(state!=='reflection')output.dataset.contextState=state;output.dataset.reflectionCount=String(reflections.length);}
    report();
  }
  function contextCommand(command){
    if(!contextRenderer)return;
    if(command==='lose')contextExtension=contextRenderer.getContext().getExtension('WEBGL_lose_context')||contextExtension;
    if(!contextExtension){contextNotice('unsupported');return;}
    if(command==='lose')contextExtension.loseContext();else contextExtension.restoreContext();
  }
  if(contextAudit)window.addEventListener('message',event=>{
    if(event.origin!==location.origin)return;
    if(event.data?.type==='dms:audit-context-command'&&event.source===parent)contextCommand(event.data.command);
    if(event.data?.type==='dms:audit-context-state'){
      const frame=document.querySelector('[data-route-page="dashboard"] iframe.field-frame');
      if(frame&&event.source===frame.contentWindow&&output){if(event.data.state!=='reflection')output.dataset.contextState=event.data.state;output.dataset.reflectionCount=String(event.data.reflections);}
      const earth=document.querySelector('.route-page:not([hidden]) iframe.earth-frame');if(earth&&event.source===earth.contentWindow&&output&&event.data.state!=='reflection')output.dataset.earthContextState=event.data.state;
    }
  });
  const earthAudit=location.pathname.endsWith('/globe-frame.html');
  if(earthAudit)Object.defineProperty(window,'EarthNetwork',{configurable:true,set(api){const route=api.route;api.route=function(...args){const start=performance.now(),result=route.apply(this,args);routeWork.push({start,duration:performance.now()-start});return result;};Object.defineProperty(window,'EarthNetwork',{value:api,writable:true,configurable:true});}});
  const fieldAudit=location.pathname.endsWith('/field-frame.html')||location.pathname.endsWith('/observatory.html');
  function workState(kind){const frame=window.frameElement,bounds=frame?.getBoundingClientRect();return {kind,start:performance.now(),active:document.getElementById('earthViewport')?.dataset.runtimeActive,displayed:!bounds||bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<parent.innerHeight};}
  if(earthAudit)Object.defineProperty(window,'EarthSurface',{configurable:true,set(api){
    const paint=api.texture;api.texture=function(...args){const entry=workState('paint');entry.inputs=Object.keys(args[2]||{}).filter(key=>args[2][key]).sort();earthWork.push(entry);try{return paint.apply(this,args);}finally{entry.duration=performance.now()-entry.start;report();}};
    Object.defineProperty(window,'EarthSurface',{value:api,writable:true,configurable:true});
  }});
  if(!uploadAudit&&parent!==window)try{uploadAudit=new URLSearchParams(parent.location.search).has('uploadAudit');}catch(error){}
  if(pixelAudit||uploadAudit||earthAudit||contextAudit||fieldAudit)document.addEventListener('load',event=>{
    if(!event.target?.src?.includes('/assets/three.min.js')||!window.THREE)return;
    const Original=window.THREE.WebGLRenderer;
    if(constructionAudit){
      for(const name of ['BoxGeometry','CylinderGeometry','ExtrudeGeometry','ShapeGeometry','SphereGeometry','PlaneGeometry']){
        const Native=window.THREE[name];function TimedGeometry(...args){const entry={phase:name,start:performance.now()};constructionPhases.push(entry);try{return new Native(...args);}finally{entry.ms=performance.now()-entry.start;}}
        TimedGeometry.prototype=Native.prototype;Object.setPrototypeOf(TimedGeometry,Native);window.THREE[name]=TimedGeometry;
      }
    }
    const Plane=window.THREE.PlaneGeometry;
    if(earthAudit){const Tube=window.THREE.TubeGeometry;function TimedTube(...args){const start=performance.now(),geometry=new Tube(...args);tubeWork.push({start,duration:performance.now()-start,radius:args[2]});return geometry;}TimedTube.prototype=Tube.prototype;window.THREE.TubeGeometry=TimedTube;}
    function TimedPlane(...args){const geometry=new Plane(...args);if(args[0]===300&&args[1]===300){const start=performance.now(),compute=geometry.computeVertexNormals;geometry.computeVertexNormals=function(...values){terrainWork.push({duration:performance.now()-start,vertices:geometry.attributes.position.count});return compute.apply(this,values);};}return geometry;}
    TimedPlane.prototype=Plane.prototype;window.THREE.PlaneGeometry=TimedPlane;
    let activeRenderer;
    // Experimental image preparation, isolated to this local diagnostic flag.
    // Keep panorama HTML images intact: their 2D reflection painter uses them.
    if(bitmapAudit){const load=window.THREE.TextureLoader.prototype.load;window.THREE.TextureLoader.prototype.load=function(url,onLoad,progress,onError){
      if(bitmapBlobAudit&&activeRenderer?.capabilities.isWebGL2&&typeof createImageBitmap==='function'&&/(?:wind-carved-snow-v1|compacted-snow-crust-v2|earth-surface-v1)\.webp(?:\?|$)/.test(url)){
        const texture=new window.THREE.Texture(),entry={source:url,downloadStart:performance.now(),blob:true};bitmaps.push(entry);
        fetch(url,{cache:'force-cache',mode:'no-cors',credentials:'same-origin'}).then(response=>{if(!response.ok)throw Error('Bitmap download failed');return response.blob();}).then(blob=>{
          entry.start=performance.now();return createImageBitmap(blob,{imageOrientation:texture.flipY?'flipY':'none',premultiplyAlpha:texture.premultiplyAlpha?'premultiply':'none',colorSpaceConversion:'none'});
        }).then(bitmap=>{entry.duration=performance.now()-entry.start;entry.width=bitmap.width;entry.height=bitmap.height;texture.image=bitmap;texture.needsUpdate=true;texture.addEventListener('dispose',()=>bitmap.close());onLoad?.(texture);report();},error=>{entry.error=String(error);onError?.(error);report();});
        return texture;
      }
      return load.call(this,url,texture=>{
        if(!activeRenderer?.capabilities.isWebGL2||typeof createImageBitmap!=='function'||!/(?:wind-carved-snow-v1|compacted-snow-crust-v2|earth-surface-v1)\.webp(?:\?|$)/.test(url)){onLoad?.(texture);return;}
        const entry={source:url,start:performance.now()};bitmaps.push(entry);
        createImageBitmap(texture.image,{imageOrientation:texture.flipY?'flipY':'none',premultiplyAlpha:texture.premultiplyAlpha?'premultiply':'none',colorSpaceConversion:'none'}).then(bitmap=>{
          entry.duration=performance.now()-entry.start;entry.width=bitmap.width;entry.height=bitmap.height;
          texture.image=bitmap;texture.needsUpdate=true;texture.addEventListener('dispose',()=>bitmap.close());onLoad?.(texture);report();
        },error=>{entry.duration=performance.now()-entry.start;entry.error=String(error);onLoad?.(texture);report();});
      },progress,onError);
    };}
    if(contextAudit){
      const OriginalPMREM=window.THREE.PMREMGenerator;
      function AuditedPMREM(...args){const generator=new OriginalPMREM(...args),from=generator.fromEquirectangular;generator.fromEquirectangular=function(...inputs){const frame=window.frameElement,bounds=frame?.getBoundingClientRect(),entry={start:performance.now(),active:document.getElementById('polarScene')?.dataset.runtimeActive,displayed:!bounds||bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<parent.innerHeight};reflections.push(entry);try{return from.apply(this,inputs);}finally{entry.duration=performance.now()-entry.start;contextNotice('reflection');}};return generator;}
      AuditedPMREM.prototype=OriginalPMREM.prototype;window.THREE.PMREMGenerator=AuditedPMREM;
    }
    function AuditedRenderer(...args){
      if(forceWebgl1){
        const params=args[0]||{},canvas=params.canvas||document.createElement('canvas');
        const context=canvas.getContext('webgl',{alpha:params.alpha??false,antialias:params.antialias??false,depth:params.depth??true,stencil:params.stencil??true,premultipliedAlpha:params.premultipliedAlpha??true,powerPreference:params.powerPreference||'default'});
        if(!context)throw Error('WebGL1 unavailable in this pixel probe');
        args[0]={...params,canvas,context};
      }
      const frame=window.frameElement,bounds=frame?.getBoundingClientRect(),creation={start:performance.now(),displayed:!bounds||bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<parent.innerHeight};constructions.push(creation);
      const renderer=new Original(...args),render=renderer.render;activeRenderer=renderer;creation.duration=performance.now()-creation.start;let captured=false,capturedLanguage;
      if(noInstancing){const has=renderer.extensions.has;renderer.extensions.has=function(name){return name==='ANGLE_instanced_arrays'?false:has.call(this,name);};}
      if(textureCpuAudit){const gl=renderer.getContext(),upload=gl.texImage2D;gl.texImage2D=function(...args){const source=args[args.length-1];if(!source?.width||!source?.height)return upload.apply(this,args);const entry={kind:'source-upload',start:performance.now(),source:[source.width,source.height],imageKind:source.constructor.name,webgl2:renderer.capabilities.isWebGL2};uploads.push(entry);try{return upload.apply(this,args);}finally{entry.duration=performance.now()-entry.start;}};}
      if(pixelAudit&&fieldAudit)window.addEventListener('polar:station',()=>{captured=false;renderer.domElement.removeAttribute('data-pixel-audit-hash');});
      if(pixelAudit&&fieldAudit)document.addEventListener('click',event=>{if(event.target?.closest?.('[data-view]')){captured=false;renderer.domElement.removeAttribute('data-pixel-audit-hash');}},true);
      if(contextAudit){contextRenderer=renderer;renderer.domElement.addEventListener('webglcontextlost',()=>{captured=false;renderer.domElement.removeAttribute('data-pixel-audit-hash');contextNotice('lost');});renderer.domElement.addEventListener('webglcontextrestored',()=>contextNotice('restored'));}
      renderer.domElement.dataset.pixelAuditContext=renderer.capabilities.isWebGL2?'webgl2':'webgl1';
      if(earthAudit){const compile=renderer.compile;renderer.compile=function(...args){const entry=workState('compile');earthWork.push(entry);try{return compile.apply(this,args);}finally{entry.duration=performance.now()-entry.start;report();}};}
      if(fieldAudit){const compile=renderer.compile;renderer.compile=function(...args){const entry=workState('compile');entry.scene=args[0]?.name;entry.active=document.getElementById('polarScene')?.dataset.runtimeActive;entry.before=renderer.info.programs.length;modelPrograms.push(entry);try{return compile.apply(this,args);}finally{entry.duration=performance.now()-entry.start;entry.after=renderer.info.programs.length;report();}};}
      if(uploadAudit&&typeof renderer.initTexture==='function'){
        const init=renderer.initTexture;renderer.domElement.dataset.preuploadCount='0';
        renderer.initTexture=function(texture){
          const host=document.getElementById('polarScene'),entry={start:performance.now(),source:texture.image?.currentSrc||texture.image?.src||'',imageKind:texture.image?.constructor?.name,active:host?.dataset.runtimeActive,pageVisible:!document.hidden};uploads.push(entry);
          try{return init.call(this,texture);}finally{entry.duration=performance.now()-entry.start;renderer.domElement.dataset.preuploadCount=String(uploads.length);report();}
        };
      }
      if(pixelAudit||renderAudit||languageAudit)renderer.render=function(scene,camera){
        if(pixelAudit&&captured&&capturedLanguage!==document.documentElement.lang){captured=false;renderer.domElement.removeAttribute('data-pixel-audit-hash');}
        const start=performance.now(),result=render.call(this,scene,camera),host=document.getElementById('polarScene'),earth=document.getElementById('earthViewport');
        if(renderAudit&&scene.getObjectByName?.('single-axis-observatory')){frameWork.push({start,duration:performance.now()-start,programs:renderer.info.programs.length,station:host?.dataset.brandStation,brand:host?.dataset.brandStatus,view:document.querySelector('[data-view][aria-pressed="true"]')?.dataset.view,paused:motionPaused,camera:camera.position.toArray(),projection:camera.projectionMatrix.elements.slice()});report();}
        const lastPaint=earthWork.filter(entry=>entry.kind==='paint').slice(-1)[0];
        const brandSettled=host?.dataset.brandStatus==='ready'||query.has('pixelMissingBrand')&&host?.dataset.brandStatus==='unavailable';
        const polarReady=host?.dataset.environment==='ready'&&brandSettled&&scene.getObjectByName?.('original-polar-panorama');
        const earthReady=earth&&scene.isScene&&(!query.has('pixelFinalGeo')||lastPaint?.inputs.length===3);
        if(languageAudit&&(fieldAudit&&scene.getObjectByName?.('single-axis-observatory')||earthReady)){
          const language=document.documentElement.lang==='en'?'en':'zh',brand=fieldAudit?host?.dataset.brandStatus:'ready';
          if(output?.dataset.drawLanguage!==language||output?.dataset.drawLanguageBrand!==brand){report();output.dataset.drawLanguage=language;output.dataset.drawLanguageBrand=brand;}
        }
        if(pixelAudit&&!captured&&(polarReady||earthReady)){
          captured=true;capturedLanguage=document.documentElement.lang;const gl=renderer.getContext(),canvas=renderer.domElement,width=canvas.width,height=canvas.height,pixels=new Uint8Array(width*height*4);
          if(fieldAudit){
            const ground=scene.getObjectByName('displaced-sastrugi-foreground')?.geometry,apron=scene.getObjectByName('distant-snow-transition')?.geometry;
            if(ground&&apron){const entries=[...Object.entries(ground.attributes).map(([name,attribute])=>[name,attribute.array]),['core',ground.index.array],['apron',apron.index.array]];
              Promise.all(entries.map(async([name,array])=>[name,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',array))).map(b=>b.toString(16).padStart(2,'0')).join('')])).then(values=>canvas.dataset.terrainBufferHashes=JSON.stringify(Object.fromEntries(values)));
              canvas.dataset.terrainBufferMeta=JSON.stringify({parameters:ground.parameters,attributes:Object.entries(ground.attributes).map(([name,a])=>({name,kind:a.constructor.name,itemSize:a.itemSize,normalized:a.normalized,version:a.version,count:a.count})),index:ground.index.constructor.name});
            }
          }
          const kinds=new Set();scene.traverse(object=>{for(const material of Array.isArray(object.material)?object.material:[object.material])if(material?.map?.image)kinds.add(material.map.image.constructor?.name);});canvas.dataset.pixelAuditImageKinds=[...kinds].sort().join(',');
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
    output.dataset.pixelAudit=String(pixelAudit);output.dataset.renderAudit=String(renderAudit);
    output.dataset.languageAudit=String(languageAudit);
    output.dataset.contextAudit=String(contextAudit);
    output.dataset.constructionAudit=String(constructionAudit);
    if(modelPrograms.some(entry=>entry.scene==='polar-model-preparation'))output.dataset.modelPrepared='true';
    output.dataset.webgl1=String(forceWebgl1);if(budgetAudit)output.dataset.budgetAudit=budgetAudit;
    const scene=document.querySelector('#polarScene,#earthViewport');
    if((fieldAudit||earthAudit)&&!initialization&&scene?.dataset.staticTransforms!==undefined){const frame=window.frameElement,bounds=frame?.getBoundingClientRect();initialization={finished:performance.now(),displayed:!bounds||bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<parent.innerHeight,draws:scene.dataset.modelDrawsAfter};}
    if(!firstScene&&scene?.dataset.readyState==='ready'){firstScene={...scene.dataset};firstReadyAt=performance.now();}
    if(firstObservationReadyAt===null&&document.querySelector('.route-page:not([hidden])')?.dataset.observationState==='ready')firstObservationReadyAt=performance.now();
    const resources=performance.getEntriesByType('resource');
    if(resources.some(e=>e.name.includes('wind-carved-snow-v1.webp')))output.dataset.fieldAssets='ready';
    if(resources.some(e=>e.name.includes('earth-surface-v1.webp')))output.dataset.earthAssets='ready';
    if(resources.some(e=>/\/terrain\.[a-f0-9]+\.js/.test(e.name)))output.dataset.terrainAssets='ready';
    if(frameWork.some(entry=>entry.brand==='ready'))output.dataset.brandPresented='true';
    if(frameWork.length)output.dataset.drawStation=frameWork[frameWork.length-1].station;
    if(frameWork.length)output.dataset.drawView=frameWork[frameWork.length-1].view;
    const last=changes[changes.length-1];if(last?.duration!==undefined)output.dataset.routeReady=last.view;
    let sharedBitmapProof=false;try{const proof=(parent===window?window:parent).DMSBitmapProof;sharedBitmapProof=typeof proof==='string'&&proof.startsWith('red-blue-png-orientation-v1\n');}catch(error){}
    output.textContent=JSON.stringify({now:performance.now(),origin:performance.timeOrigin,path:location.pathname,scene:scene?{...scene.dataset}:null,firstScene,firstReadyAt,firstObservationReadyAt,changes,longTasks,uploads,earthWork,reflections,constructions,constructionPhases,initialization,surfaceWork,bitmaps,sharedBitmapProof,layoutReads,brandWork,frameWork,terrainWork,modelWork,snowConstruction,modelPrograms,routeWork,tubeWork,paints:performance.getEntriesByType('paint').map(e=>({name:e.name,start:e.startTime})),
      resources:resources.map(e=>({name:e.name,start:e.startTime,responseEnd:e.responseEnd,duration:e.duration,transfer:e.transferSize,encoded:e.encodedBodySize,status:e.responseStatus,type:e.initiatorType})),
      navigation:performance.getEntriesByType('navigation').map(e=>({start:e.startTime,responseStart:e.responseStart,responseEnd:e.responseEnd,domContentLoaded:e.domContentLoadedEventEnd,load:e.loadEventEnd,encoded:e.encodedBodySize}))});
  }
  function install(){
    if(contextAudit&&(parent===window||document.getElementById('view'))){
      const controls=document.createElement('div');controls.style.cssText='position:fixed;right:12px;bottom:12px;z-index:10000;display:flex;gap:8px';
      for(const command of ['lose','restore']){const button=document.createElement('button');button.textContent=command==='lose'?'Test: lose field context':'Test: restore field context';button.addEventListener('click',()=>{const frame=document.querySelector('[data-route-page="dashboard"] iframe.field-frame');if(frame)frame.contentWindow.postMessage({type:'dms:audit-context-command',command},location.origin);else contextCommand(command);});controls.appendChild(button);}
      for(const command of ['lose','restore']){const button=document.createElement('button');button.textContent=command==='lose'?'Test: lose earth context':'Test: restore earth context';button.addEventListener('click',()=>{const frame=document.querySelector('.route-page:not([hidden]) iframe.earth-frame');if(frame)frame.contentWindow.postMessage({type:'dms:audit-context-command',command},location.origin);else if(earthAudit)contextCommand(command);});controls.appendChild(button);}
      document.body.appendChild(controls);
    }
    new MutationObserver(()=>report()).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-ready-state','data-static-transforms','data-observation-state']});
    document.addEventListener('click',event=>{if(!languageAudit||!event.target.closest('[data-action="language"]'))return;
      const change={kind:'language',language:document.documentElement.dataset.lang==='en'?'zh':'en',start:performance.now()};changes.push(change);output?.removeAttribute('data-language-ready');
      function ready(){const frame=document.querySelector('.route-page:not([hidden]) iframe:not([hidden])'),doc=frame?.contentDocument,scene=doc?.querySelector('#polarScene,#earthViewport'),probe=doc?.getElementById('sceneChainAudit');
        if(scene?.dataset.readyState==='ready'&&probe?.dataset.drawLanguage===change.language&&probe.dataset.drawLanguageBrand==='ready'){change.ready=performance.now();change.duration=change.ready-change.start;change.childOrigin=JSON.parse(probe.textContent).origin;if(output)output.dataset.languageReady=change.language;report();}else if(performance.now()-change.start<15000)requestAnimationFrame(ready);
      }requestAnimationFrame(ready);
    },true);
    document.addEventListener('click',event=>{const route=event.target.closest('a[data-route]');if(!route)return;const change={view:route.dataset.route,start:performance.now()};changes.push(change);output?.removeAttribute('data-route-ready');function ready(){
      const frame=document.querySelector('.route-page:not([hidden]) iframe:not([hidden])'),scene=frame?.contentDocument?.querySelector('#polarScene,#earthViewport');
      const photo=document.querySelector('.route-page:not([hidden]) .hardware-main-image'),table=document.querySelector('#telemetryData tbody tr');
      const complete=change.view==='hardware'&&document.querySelector('[data-device="photos"][aria-pressed="true"]')?photo?.complete&&photo.naturalWidth>0:change.view==='telemetry'?!!table:scene?.dataset.readyState==='ready';
      if(complete){change.ready=performance.now();change.duration=change.ready-change.start;report();}else if(performance.now()-change.start<(query.has('warmAudit')?45000:20000))requestAnimationFrame(ready);
    }requestAnimationFrame(ready);},true);
    document.addEventListener('change',event=>{if(event.target.id!=='stationSelect')return;const change={kind:'station',station:event.target.value,start:performance.now()};changes.push(change);output?.removeAttribute('data-station-ready');function ready(){const frame=document.querySelector('.route-page:not([hidden]) iframe.field-frame'),scene=frame?.contentDocument?.getElementById('polarScene'),probe=frame?.contentDocument?.getElementById('sceneChainAudit');if(scene?.dataset.readyState==='ready'&&scene.dataset.brandStatus==='ready'&&probe?.dataset.drawStation==='DMS–'+change.station.toUpperCase()){change.ready=performance.now();change.duration=change.ready-change.start;if(output)output.dataset.stationReady=change.station;report();}else if(performance.now()-change.start<20000)requestAnimationFrame(ready);}requestAnimationFrame(ready);},true);
    report();setInterval(report,1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
