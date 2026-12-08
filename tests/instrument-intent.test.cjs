'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8'),start=source.indexOf('  function preloadNetworkIntent(e){'),end=source.indexOf("  document.addEventListener('visibilitychange'",start);
assert.ok(start>0&&end>start);
function harness(options={}){
 const listeners={},calls=[],renders=[],loadListeners=[];let frame=null;
 const stage={querySelector:()=>frame,insertAdjacentHTML(position,html){if(options.insertError)throw Error('Optional preparation unavailable');calls.push({position,html});frame={hidden:true,contentDocument:{readyState:'loading',getElementById:()=>({dataset:{}})},contentWindow:{PolarFieldFrame:{version:1},THREE:{WebGLRenderer:function(){}}},addEventListener(name,callback){assert.equal(name,'load');loadListeners.push(callback);},remove(){calls.push('removed');frame=null;}};}};
 const context={active:options.active||'hardware',deviceView:options.deviceView||'photos',instrumentSeen:!!options.seen,client:{mobile:!!options.mobile},station:'a01',presentation:null,instrumentPreparations:new WeakMap(),
  window:{PointerEvent:function(){},navigator:{connection:options.connection},ExpeditionPreload:view=>calls.push('warm:'+view)},document:{hidden:!!options.hidden,addEventListener:(name,fn)=>listeners[name]=fn},
  viewQuery:selector=>selector==='.instrument-stage.photo-mode'?options.noStage?null:stage:selector==='.instrument-stage .field-frame'?frame:null,scene:(profile,hidden)=>{assert.equal(profile,'instrument');assert.equal(hidden,true);return 'original-instrument-frame';},render(){renders.push({seen:context.instrumentSeen,frame});}};
 vm.runInNewContext(source.slice(start,end),context);
 function emit(type='pointerover',extra={}){const button={dataset:{device:'concept'},disabled:false,...extra.target};const target={closest:selector=>selector==='button'?button:null};listeners[type]({type,target,pointerType:'mouse',button:0,...extra});}
 return {context,calls,renders,get frame(){return frame;},emit,loaded(){frame.contentDocument.readyState='complete';loadListeners.splice(0).forEach(fn=>fn());}};
}
test('desktop structure intent prepares one hidden original frame without marking it seen or rendering the UI',()=>{
 const h=harness();h.emit();const frame=h.frame;assert.equal(frame.hidden,true);assert.equal(h.context.instrumentSeen,false);assert.equal(h.renders.length,0);assert.equal(h.calls.length,2);assert.equal(h.calls[1],'warm:dashboard');
 for(const type of ['focusin','pointerover','pointerdown'])h.emit(type);assert.equal(h.frame,frame);assert.equal(h.calls.length,2);
 h.loaded();h.emit('click');assert.equal(h.renders.length,1);assert.equal(h.renders[0].frame,frame);assert.equal(h.context.deviceView,'concept');
});
test('in-flight preparation is adopted rather than restarting its about-blank document',()=>{
 const h=harness();h.emit('focusin');const frame=h.frame;frame.contentDocument={readyState:'complete',getElementById:()=>null};frame.contentWindow={};h.emit('click');assert.equal(h.frame,frame);assert.equal(h.renders[0].frame,frame);assert.ok(!h.calls.includes('removed'));
});
test('completed failed preparation is discarded before actual selection uses the original frame path',()=>{
 for(const fail of [h=>h.frame.contentWindow={},h=>h.frame.contentDocument=null,h=>h.frame.contentDocument.getElementById=()=>null,h=>h.frame.contentDocument.getElementById=()=>({dataset:{readyState:'unavailable'}}),h=>h.frame.contentWindow.DMSSceneLibraryFailed=true,h=>Object.defineProperty(h.frame,'contentDocument',{get(){throw Error('Frame access unavailable');}})]){
  const h=harness();h.emit();h.loaded();fail(h);h.emit('click');assert.equal(h.frame,null);assert.equal(h.renders[0].frame,null);assert.equal(h.renders[0].seen,false);assert.ok(h.calls.includes('removed'));
 }
});
test('constrained/mobile/hidden/ineligible contexts skip preparation while normal selection still renders',()=>{
 for(const options of [{hidden:true},{connection:{saveData:true}},{connection:{effectiveType:'2g'}},{connection:{effectiveType:'slow-2g'}},{mobile:true},{active:'dashboard'},{deviceView:'concept'},{seen:true},{noStage:true}]){
  const h=harness(options);h.emit();assert.equal(h.frame,null);assert.equal(h.calls.length,0);h.emit('click');assert.equal(h.renders.length,1);
 }
 for(const extra of [{pointerType:'touch'},{button:2}]){const h=harness();h.emit(extra.button===2?'pointerdown':'pointerover',extra);assert.equal(h.frame,null);}
});
test('a failed optional insertion cannot consume or prevent the real selection',()=>{
 const h=harness({insertError:true});assert.doesNotThrow(()=>h.emit());assert.equal(h.frame,null);assert.equal(h.context.instrumentSeen,false);h.emit('click');assert.equal(h.renders.length,1);
});
test('ordinary previously visited instrument frames retain their original failure/retry policy',()=>{
 const h=harness();h.emit();h.loaded();h.emit('click');const frame=h.frame;h.context.deviceView='photos';frame.hidden=true;frame.contentWindow={};h.emit('click');assert.equal(h.frame,frame,'preparation is claimed only once');
});
