'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),T=require('../assets/three.min.js');
const {create}=require('../js/scene-textures.js');
const flush=async()=>{await new Promise(setImmediate);await new Promise(setImmediate);};
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness(options={}){
  const fetches=[],original=[],calls=[],images=[],success=[],errors=[],timers=new Map(),pendingImage=deferred(),pendingFetch=deferred(),pendingProbes=[],managerCalls=[];let sequence=0;
  function bitmap(data,width=2,height=2){const image={data,width,height,closed:0,close(){this.closed++;}};images.push(image);return image;}
  const env={document:{hidden:!!options.hidden,documentElement:{dataset:{client:options.mobile?'mobile':'desktop'}},createElement(){let drawn,pixels;return {toBlob(callback){callback(pixels);},getContext:()=>({putImageData(image){pixels=image;},clearRect(){},drawImage(image){drawn=image;},getImageData:()=>({data:drawn.data})})};}},
    location:{origin:'https://example.test',search:''},frameElement:options.offscreen?{getBoundingClientRect:()=>({width:0,height:0,bottom:0,top:0})}:null,parent:options.parent||{innerHeight:900},
    ImageData:class{constructor(data,width,height){this.data=data;this.width=width;this.height=height;this.probe=true;}},AbortController,
    setTimeout(callback,ms){timers.set(++sequence,{callback,ms});return sequence;},clearTimeout(id){timers.delete(id);},
    fetch(url,init){fetches.push({url,init});if(options.fetchThrow)throw Error('Network unavailable');if(options.fetchReject)return Promise.reject(Error('Network rejected'));if(options.pendingFetch)return pendingFetch.promise;return Promise.resolve({ok:true,type:'basic',blob:async()=>({blob:true})});},
    createImageBitmap(source,settings){calls.push({source,settings});if(source.probe){
      const data=settings.imageOrientation==='flipY'&&!options.badFlip?[...source.data.slice(4),...source.data.slice(0,4)]:Array.from(source.data),image=bitmap(data,1,2);
      if(options.probeReject&&settings.imageOrientation==='flipY')return Promise.reject(Error('Unsupported orientation'));
      if(options.probePending){const wait=deferred();pendingProbes.push({wait,image});return wait.promise;}
      return Promise.resolve(image);
    }
    if(options.bitmapThrow)throw Error('Bitmap creation unavailable');if(options.bitmapReject)return Promise.reject(Error('Bitmap decode unavailable'));
    if(options.bitmapPending)return pendingImage.promise;return Promise.resolve(bitmap(null,1254,1254));}
  };
  if(options.missingBitmap)delete env.createImageBitmap;
  const loader={path:options.path||'',withCredentials:false,requestHeader:{},manager:{resolveURL:url=>url,itemStart:url=>managerCalls.push(['start',url]),itemEnd:url=>managerCalls.push(['end',url])},
    load(url,onLoad,progress,onError){const texture=new T.Texture();original.push({url,onLoad,onError,texture});return texture;}};
  const api=(options.factory||create)(env),three={...T,REVISION:options.revision||'128'},renderer={capabilities:{isWebGL2:options.webgl2!==false}};
  const load=()=>api.load(three,renderer,loader,'./texture.webp',texture=>success.push(texture),error=>errors.push(error));
  return {env,api,load,fetches,original,calls,images,success,errors,timers,pendingFetch,pendingImage,pendingProbes,managerCalls,
    bitmap,fire(ms){const item=[...timers].find(([,task])=>task.ms===ms);assert.ok(item,'pending timer '+ms);timers.delete(item[0]);item[1].callback();},
    originalSuccess(index=0){const request=original[index];request.texture.image={kind:'original'};request.texture.needsUpdate=true;request.onLoad(request.texture);},originalError(){original[0].onError(Error('Original failed'));}};
}
test('bitmap path preserves texture identity, sampler state, dimensions and configured orientation',async()=>{
  const h=harness(),texture=h.load();texture.flipY=false;texture.repeat.set(23,31);texture.wrapS=T.RepeatWrapping;texture.anisotropy=8;await flush();
  assert.equal(h.original.length,0);assert.deepEqual(h.success,[texture]);assert.equal(texture.image.width,1254);assert.equal(texture.image.height,1254);
  assert.equal(texture.flipY,false);assert.deepEqual(texture.repeat.toArray(),[23,31]);assert.equal(texture.wrapS,T.RepeatWrapping);assert.equal(texture.anisotropy,8);
  assert.deepEqual(h.calls.find(call=>call.source.blob).settings,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  assert.equal(h.fetches[0].init.cache,'force-cache');assert.equal(h.fetches[0].init.mode,'no-cors');assert.equal(h.timers.size,0);
  assert.ok(h.images.filter(image=>image.data).every(image=>image.closed===1));
});
test('default flipped textures and premultiplied callers configure bitmap creation rather than changing the sampler',async()=>{
  const h=harness(),texture=h.load();texture.premultiplyAlpha=true;await flush();assert.equal(h.calls.find(call=>call.source.blob).settings.imageOrientation,'flipY');assert.equal(h.calls.find(call=>call.source.blob).settings.premultiplyAlpha,'premultiply');
});
test('older runtimes, WebGL1, mobile, hidden frames and missing APIs retain the exact original loader',()=>{
  for(const options of [{revision:'129'},{webgl2:false},{mobile:true},{hidden:true},{offscreen:true},{missingBitmap:true},{path:'./custom/'}]){
    const h=harness(options),texture=h.load();assert.equal(h.original.length,1);assert.equal(texture,h.original[0].texture);assert.equal(h.fetches.length,0);assert.equal(h.calls.length,0);
  }
});
test('orientation probe is shared by concurrent images and rejects incorrect browser behavior',async()=>{
  const h=harness();h.load();h.load();await flush();assert.equal(h.calls.filter(call=>call.source.probe).length,2);assert.equal(h.success.length,2);
  const bad=harness({badFlip:true});bad.load();await flush();assert.equal(bad.original.length,1);assert.equal(bad.calls.filter(call=>call.source.blob).length,0);bad.originalSuccess();assert.equal(bad.success.length,1);
});
function nativeFactory(signature='function createImageBitmap() { [native code] }'){
  const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),module={exports:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/scene-textures.js'),'utf8'),{module,Function:{prototype:{toString:{call:()=>signature}}}});return module.exports.create;
}
function appParent(){return {innerHeight:900,location:{origin:'https://example.test'},ExpeditionView:{render(){}}};}
test('a successful native orientation proof is reused only within the same application parent',async()=>{
  const parent=appParent(),factory=nativeFactory(),first=harness({parent,factory});first.load();await flush();assert.equal(first.calls.filter(c=>c.source.probe).length,2);assert.equal(typeof parent.DMSBitmapProof,'string');assert.ok(parent.DMSBitmapProof.startsWith('red-blue-png-orientation-v1\n'));
  const second=harness({parent,factory});second.load();await flush();assert.equal(second.calls.filter(c=>c.source.probe).length,0);assert.equal(second.success.length,1);assert.equal(second.original.length,0);
});
test('failed proofs are not shared and changed native signatures require another real verification',async()=>{
  const parent=appParent(),factory=nativeFactory(),bad=harness({parent,factory,badFlip:true});bad.load();await flush();assert.equal(parent.DMSBitmapProof,undefined);
  const good=harness({parent,factory});good.load();await flush();assert.equal(good.calls.filter(c=>c.source.probe).length,2);
  const changed=harness({parent,factory:nativeFactory('function createImageBitmap() {\n [native code]\n}')});changed.load();await flush();assert.equal(changed.calls.filter(c=>c.source.probe).length,2);
});
test('standalone, foreign, unrelated and nonnative environments keep their local probe',async()=>{
  for(const kind of ['standalone','foreign','unrelated','nonnative']){const parent=appParent(),factory=nativeFactory();if(kind==='foreign')parent.location.origin='https://other.test';if(kind==='unrelated')delete parent.ExpeditionView;
    parent.DMSBitmapProof='red-blue-png-orientation-v1\nfunction createImageBitmap() { [native code] }';
    const h=harness({parent,factory:kind==='nonnative'?create:factory});if(kind==='standalone')h.env.parent=h.env;h.load();await flush();assert.equal(h.calls.filter(c=>c.source.probe).length,2);assert.equal(h.success.length,1);
  }
});
test('unavailable parent proof storage cannot prevent local preparation',async()=>{
  const parent=appParent();Object.defineProperty(parent,'DMSBitmapProof',{get(){throw Error('Unavailable optional storage');},set(){throw Error('Unavailable optional storage');}});
  const h=harness({parent,factory:nativeFactory()});h.load();await flush();assert.equal(h.calls.filter(c=>c.source.probe).length,2);assert.equal(h.success.length,1);
});
test('a cached positive proof retains ordinary decode failure recovery',async()=>{
  const parent=appParent(),factory=nativeFactory(),first=harness({parent,factory});first.load();await flush();
  const failed=harness({parent,factory,bitmapReject:true});failed.load();await flush();assert.equal(failed.calls.filter(c=>c.source.probe).length,0);assert.equal(failed.original.length,1);failed.originalSuccess();assert.equal(failed.success.length,1);
});
test('anonymous native wrappers and unknown proof versions cannot bypass local verification',async()=>{
  const parent=appParent(),anonymous='function () { [native code] }';parent.DMSBitmapProof='red-blue-png-orientation-v1\n'+anonymous;
  const wrapped=harness({parent,factory:nativeFactory(anonymous)});wrapped.load();await flush();assert.equal(wrapped.calls.filter(c=>c.source.probe).length,2);
  parent.DMSBitmapProof='red-blue-png-orientation-v0\nfunction createImageBitmap() { [native code] }';
  const old=harness({parent,factory:nativeFactory()});old.load();await flush();assert.equal(old.calls.filter(c=>c.source.probe).length,2);
});
test('a cached proof never overrides runtime, graphics, visibility, mobile or custom-loader eligibility',()=>{
  const parent=appParent(),factory=nativeFactory();parent.DMSBitmapProof='red-blue-png-orientation-v1\nfunction createImageBitmap() { [native code] }';
  for(const options of [{revision:'129'},{webgl2:false},{mobile:true},{hidden:true},{offscreen:true},{path:'./custom/'}]){const h=harness({...options,parent,factory});h.load();assert.equal(h.original.length,1);assert.equal(h.fetches.length,0);assert.equal(h.calls.length,0);}
});
test('probe rejection releases successful probe images without starting an image bitmap',async()=>{
  const h=harness({probeReject:true});h.load();await flush();assert.equal(h.original.length,1);assert.ok(h.images.filter(image=>image.data&&image.data[0]===255).every(image=>image.closed===1));
});
test('unsupported bitmap behavior falls back promptly without waiting for a slow fetch body',async()=>{
  const h=harness({badFlip:true,pendingFetch:true});h.load();await flush();assert.equal(h.original.length,1);assert.equal(h.fetches[0].init.signal.aborted,true);
  h.originalSuccess();h.pendingFetch.resolve({ok:true,type:'basic',blob:async()=>({blob:true})});await flush();assert.equal(h.success.length,1);assert.equal(h.original.length,1);
});
test('hanging feature detection falls back and closes probe results arriving after the deadline',async()=>{
  const h=harness({probePending:true});h.load();await flush();h.fire(750);await flush();assert.equal(h.original.length,1);
  for(const {wait,image} of h.pendingProbes)wait.resolve(image);await flush();assert.ok(h.pendingProbes.every(({image})=>image.closed===1));
});
test('slow bitmap preparation falls back once and releases late results without replacing the original image',async()=>{
  const h=harness({bitmapPending:true}),texture=h.load();await flush();h.fire(1000);await flush();assert.equal(h.original.length,1);h.originalSuccess();assert.equal(texture.image.kind,'original');
  const late=h.bitmap(null,1254,1254);h.pendingImage.resolve(late);await flush();assert.equal(late.closed,1);assert.equal(texture.image.kind,'original');assert.equal(h.success.length,1);
});
test('fetch and decode failures recover through the original loader, including its real failure callback',async()=>{
  for(const options of [{fetchThrow:true},{fetchReject:true},{bitmapThrow:true},{bitmapReject:true}]){const h=harness(options),texture=h.load();await flush();assert.equal(h.original.length,1);h.originalSuccess();assert.equal(h.success[0],texture);assert.equal(h.errors.length,0);}
  const failed=harness({bitmapReject:true});failed.load();await flush();failed.originalError();assert.equal(failed.errors.length,1);assert.equal(failed.success.length,0);assert.equal(failed.timers.size,0);
});
test('a hidden route after download skips optional preparation and retains ordinary image delivery',async()=>{
  const h=harness({pendingFetch:true});h.load();h.env.document.hidden=true;h.pendingFetch.resolve({ok:true,type:'basic',blob:async()=>({blob:true})});await flush();
  assert.equal(h.original.length,1);assert.equal(h.calls.filter(call=>call.source.blob).length,0);h.originalSuccess();assert.equal(h.success.length,1);
});
test('disposal aborts pending work and never invokes a late ready callback',async()=>{
  const h=harness({pendingFetch:true}),texture=h.load();texture.dispose();assert.equal(h.fetches[0].init.signal.aborted,true);
  h.pendingFetch.resolve({ok:true,type:'basic',blob:async()=>({blob:true})});await flush();assert.equal(h.original.length,0);assert.equal(h.success.length,0);
  const pending=harness({bitmapPending:true}),second=pending.load();await flush();second.dispose();const late=pending.bitmap(null);pending.pendingImage.resolve(late);await flush();assert.equal(late.closed,1);assert.equal(pending.success.length,0);assert.equal(pending.timers.size,0);
});
test('a ready bitmap survives ordinary use and is closed exactly once on real texture disposal',async()=>{
  const h=harness(),texture=h.load();await flush();const image=texture.image;assert.equal(image.closed,0);assert.equal(texture.version,1);
  texture.dispose();texture.dispose();assert.equal(image.closed,1);assert.equal(h.managerCalls.filter(([kind])=>kind==='end').length,1);
});
test('reflection painting reverses only bitmaps actually prepared with an inverted source',async()=>{
  const h=harness(),texture=h.load();await flush();const calls=[];
  const context={save:()=>calls.push('save'),translate:(...args)=>calls.push(['translate',...args]),scale:(...args)=>calls.push(['scale',...args]),drawImage:(...args)=>calls.push(['draw',...args]),restore:()=>calls.push('restore')};
  h.api.paint(texture,context,512,256);
  assert.deepEqual(calls,['save',['translate',0,256],['scale',1,-1],['draw',texture.image,0,0,512,256],'restore']);
  calls.length=0;const ordinary={image:{kind:'original'}};h.api.paint(ordinary,context,256,128);assert.deepEqual(calls,[['draw',ordinary.image,0,0,256,128]]);
  const nonflipped=harness(),second=nonflipped.load();second.flipY=false;await flush();calls.length=0;nonflipped.api.paint(second,context,512,256);assert.deepEqual(calls,[['draw',second.image,0,0,512,256]]);
});
test('a reflection-painter failure restores the caller canvas state before propagating the error',async()=>{
  const h=harness(),texture=h.load();await flush();let restored=0;
  assert.throws(()=>h.api.paint(texture,{save(){},translate(){},scale(){},drawImage(){throw Error('Canvas unavailable');},restore(){restored++;}},512,256),/Canvas unavailable/);assert.equal(restored,1);
});
