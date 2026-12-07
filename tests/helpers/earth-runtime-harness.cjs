'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../../assets/three.min.js'),EarthNetwork=require('../../js/earth-network.js');
const EarthSurface=require('../../js/earth-surface.js'),SceneSurface=require('../../js/scene-surface.js');
const sourcePath=path.join(__dirname,'../../js/expedition-globe.js');

function target(properties={}){
  const listeners=new Map(),attributes=new Map(),classes=new Set();
  const node={dataset:{},hidden:false,disabled:false,children:[],textContent:'',innerHTML:'',width:0,height:0,
    style:{setProperty(name,value){this[name]=String(value);}},
    classList:{add(...names){names.forEach(name=>classes.add(name));},remove(...names){names.forEach(name=>classes.delete(name));},contains(name){return classes.has(name);}},
    append(...children){this.children.push(...children);},appendChild(child){this.children.push(child);return child;},
    setAttribute(name,value){attributes.set(name,String(value));},getAttribute(name){return attributes.get(name)??null;},
    removeAttribute(name){attributes.delete(name);},
    addEventListener(type,handler){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(handler);},
    removeEventListener(type,handler){listeners.set(type,(listeners.get(type)||[]).filter(fn=>fn!==handler));},
    dispatch(type,event={}){for(const handler of [...(listeners.get(type)||[])])handler({type,preventDefault(){},...event});},
    setPointerCapture(){},offsetWidth:192,offsetHeight:54,isConnected:true,...properties};
  return node;
}
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
async function flush(){await new Promise(setImmediate);await new Promise(setImmediate);}

function createEarthHarness(options={}){
  let now=0,sequence=0,rectVisible=options.frameVisible!==false,contextLost=false,renderError=!!options.renderError,intersection,observerDisconnects=0,tier=options.initialTier||'balanced';
  const frames=new Map(),timers=new Map(),messages=[],compiles=[],renders=[],paints=[],textures=[],requests=[],resets=[],constructions=[],releases=new Map(),failedGeography=new Set();
  const elements=Object.fromEntries(['earthViewport','earthLabels','globeFallback','globeStatus'].map(id=>[id,target({id})]));
  const buttons=['network','polar'].map((view,i)=>target({dataset:{earthView:view,zh:['网络视角','南极视角'][i],en:['Network','Antarctica'][i]}}));
  const root=target(),document=target({hidden:!!options.documentHidden,documentElement:root,
    getElementById(id){return elements[id];},createElement(tag){return target({tagName:tag.toUpperCase()});},
    querySelectorAll(selector){if(selector==='[data-earth-view]')return buttons;if(selector==='[data-zh]')return buttons;return [];}});
  const parent=target({innerWidth:1440,innerHeight:900,document:{hidden:!!options.documentHidden},postMessage(message,origin){messages.push({...message,origin,renderCount:renders.length});}});
  const frameElement=target({ownerDocument:parent.document,
    getBoundingClientRect(){if(options.boundsError)throw Error('Optional parent geometry unavailable');return rectVisible?{x:0,y:0,left:0,right:1440,top:0,bottom:900,width:1440,height:900}:{x:0,y:0,left:0,right:0,top:0,bottom:0,width:0,height:0};},
    getClientRects(){return rectVisible?[this.getBoundingClientRect()]:[];}});
  const media=target({matches:!!options.reduced});
  function texture(image){const result=new THREE.Texture(image);textures.push(result);result.addEventListener('dispose',()=>releases.set(result,(releases.get(result)||0)+1));return result;}
  let primary,renderer;
  class Loader{
    setCrossOrigin(value){this.crossOrigin=value;return this;}
    load(url,onLoad,_progress,onError){
      const value=texture();primary={url,texture:value,
        success(){value.image={width:4096,height:2048,url};value.needsUpdate=true;onLoad(value);},
        error(){onError(new Error('Surface unavailable'));}};
      return value;
    }
  }
  class Renderer{
    constructor(){constructions.push({time:now,frameVisible:rectVisible,documentHidden:document.hidden});renderer=this;this.domElement=target();this.capabilities={isWebGL2:options.webgl2!==false,getMaxAnisotropy:()=>8};this.extensions={has:()=>false};this.info={render:{calls:20}};this.disposals=0;this.ratio=1;}
    getContext(){return {isContextLost:()=>contextLost};}
    setPixelRatio(ratio){this.ratio=ratio;}
    getPixelRatio(){return this.ratio;}
    setSize(width,height){this.domElement.width=Math.floor(width*this.ratio);this.domElement.height=Math.floor(height*this.ratio);}
    setDrawingBufferSize(width,height,ratio){this.ratio=ratio;this.setSize(width,height);}
    compile(scene,camera){compiles.push({scene,camera,time:now,frameVisible:rectVisible,documentHidden:document.hidden});if(options.compileError)throw Error('Optional compile unavailable');}
    render(scene,camera){if(renderError)throw Error('Render unavailable');scene.updateMatrixWorld();const surface=scene.children.find(child=>child.type==='Group')?.children.find(child=>child.geometry?.parameters?.radius===100);renders.push({scene,camera,map:surface?.material.map,time:now});}
    dispose(){this.disposals++;}
  }
  const surface={...EarthSurface,texture(T,activeRenderer,geography){
    if(options.paintError)throw Error('Canvas preparation unavailable');
    const value=texture({width:4096,height:2048,kind:'runtime'});
    paints.push({geography:{...geography},texture:value,time:now,frameVisible:rectVisible,documentHidden:document.hidden});
    return EarthSurface.configure(T,activeRenderer,value);
  }};
  const window=target({THREE:{...THREE,WebGLRenderer:Renderer,TextureLoader:Loader},EarthNetwork,EarthSurface:surface,SceneSurface,
    PolarRenderBudget:{create(){return {profile:()=>({tier,maxFps:60}),pixelRatio:(w,h,dpr)=>Math.min(dpr||1,1.5,Math.sqrt(2000000/(w*h))),sample:()=>false,reset(){resets.push(now);}};}},
    navigator:options.navigator||{},document,parent,frameElement:options.standalone?null:frameElement,innerWidth:1440,innerHeight:900,devicePixelRatio:1,
    location:{origin:'https://example.test',search:'?lang=zh&client='+(options.client||'desktop'),href:'https://example.test/globe-frame.html?lang=zh&client='+(options.client||'desktop')},matchMedia:()=>media});
  const replacements=[],history={state:{retained:true},replaceState(state,title,href){if(options.historyError)throw Error('History unavailable');replacements.push({state,href});window.location.href=href;window.location.search=new URL(href).search;}};
  if(options.standalone)window.parent=window;
  const recoveredLibrary=window.THREE;if(options.libraryMissing){window.DMSSceneRecovery=true;window.THREE=undefined;}
  if(options.observer)window.IntersectionObserver=class{constructor(callback){intersection=callback;}observe(){}disconnect(){observerDisconnects++;}};
  function fetch(url,init={}){
    const pending=deferred(),name=String(url).split('/').pop().replace(/\.json$/,'').replace(/^surface-/,'');
    const request={url,name,signal:init.signal,resolve(value){pending.resolve({ok:true,json:async()=>value});},reject(){pending.reject(new Error('Geography unavailable'));},httpError(){pending.resolve({ok:false});},badJSON(){pending.resolve({ok:true,json:async()=>{throw new SyntaxError('Invalid geography JSON');}});}};
    if(init.signal){if(init.signal.aborted)pending.reject(new Error('Aborted'));else init.signal.addEventListener('abort',()=>pending.reject(new Error('Aborted')),{once:true});}
    requests.push(request);if(failedGeography.has(name))request.reject();return pending.promise;
  }
  const context={window,document,parent:window.parent,location:window.location,history,URL,URLSearchParams,innerWidth:1440,innerHeight:900,devicePixelRatio:1,
    EarthSurface:surface,performance:{now:()=>now},matchMedia:window.matchMedia,AbortController:options.abortMissing?undefined:AbortController,fetch,
    requestAnimationFrame(callback){const id=++sequence;frames.set(id,callback);return id;},cancelAnimationFrame(id){frames.delete(id);},
    setTimeout(callback,delay){const id=++sequence;timers.set(id,{callback,delay});return id;},clearTimeout(id){timers.delete(id);}};
  vm.runInNewContext(options.source||fs.readFileSync(sourcePath,'utf8'),context,{filename:'js/expedition-globe.js'});
  const geo=name=>{const request=requests.find(request=>request.name===name);if(!request)throw Error('Geography not requested: '+name);return request;};
  return {elements,buttons,document,window,frameElement,media,frames,timers,messages,compiles,renders,paints,textures,requests,resets,constructions,history,replacements,budgetTier(value){tier=value;},
    intersect(){intersection?.();},observerDisconnects:()=>observerDisconnects,
    libraryReady(){window.THREE=recoveredLibrary;window.dispatch('dms:scene-library-state');},libraryFailed(){window.DMSSceneLibraryFailed=true;window.dispatch('dms:scene-library-state');},
    primary:()=>primary,renderer:()=>renderer,releases:value=>releases.get(value)||0,flush,
    rectVisible(value){rectVisible=value;},
    visibility(value,overrides={}){rectVisible=value;window.dispatch('message',{origin:window.location.origin,source:window.parent,data:{type:'dms:earth-visibility',visible:value},...overrides});},
    sendVisibility(value,overrides={}){window.dispatch('message',{origin:window.location.origin,source:window.parent,data:{type:'dms:earth-visibility',visible:value},...overrides});},
    hidden(value){document.hidden=value;parent.document.hidden=value;document.dispatch('visibilitychange');},
    frame(step=16){const next=frames.entries().next().value;if(!next)return false;frames.delete(next[0]);now+=step;next[1](now);return true;},
    timer(delay){const next=[...timers].find(([,value])=>value.delay===delay);if(!next)throw Error('Timer not pending: '+delay);timers.delete(next[0]);now+=delay;next[1].callback();},
    resolveGeo(name,value){geo(name).resolve(value);},rejectGeo(name){failedGeography.add(name);requests.filter(request=>request.name===name).forEach(request=>request.reject());},
    loseContext(){contextLost=true;renderer.domElement.dispatch('webglcontextlost');},
    restoreContext(){contextLost=false;renderer.domElement.dispatch('webglcontextrestored');},
    pagehide(persisted=false){window.dispatch('pagehide',{persisted});},pageshow(){window.dispatch('pageshow');},
    failRender(value){renderError=value;},resize(){window.dispatch('resize');}};
}
module.exports={createEarthHarness,flush};
