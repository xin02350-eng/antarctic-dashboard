'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),acorn=require('acorn');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-scene.js'),'utf8');
const body=acorn.parse(source,{ecmaVersion:2020}).body[0].expression.callee.body.body;
const initialize=body.find(node=>node.type==='FunctionDeclaration'&&node.id.name==='initializeScene');
// Execute the real lifecycle bootstrap; substitute only the expensive scene body.
const bootstrap=source.slice(0,initialize.body.start)+'{ window.constructScene(); }'+source.slice(initialize.body.end);
function target(){const listeners=new Map();return {listeners,addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);},removeEventListener(type,fn){listeners.get(type)?.delete(fn);},dispatchEvent(event){for(const fn of [...(listeners.get(event.type)||[])])fn(event);},count(){return [...listeners.values()].reduce((n,set)=>n+set.size,0);}};}
function harness({displayed=true,hidden=false,standalone=false,observer=true,boundsError=false,recovery=false,library=true,preparedParent=false}={}){
  const document=Object.assign(target(),{hidden,getElementById:()=>({dataset:{}})}),window=target(),parent={innerWidth:1440,innerHeight:900};
  let calls=0,observed=0,disconnected=0,io,sequence=0;const stations=[],timers=new Map();
  if(preparedParent)Object.assign(parent,{location:{origin:'https://example.test'},TerrainPreparation:{version:1},ExpeditionView:{render(){}}},typeof preparedParent==='object'?preparedParent:{});
  Object.assign(window,{parent:standalone?window:parent,innerWidth:1440,innerHeight:900,location:{origin:'https://example.test'},frameElement:standalone?null:{getBoundingClientRect(){if(boundsError)throw Error('optional hint failed');return {width:displayed?1440:0,height:displayed?900:0,top:0,bottom:displayed?900:0,left:0,right:displayed?1440:0};}},constructScene(){calls++;window.addEventListener('polar:station',event=>stations.push(event.detail));}});
  if(recovery)window.DMSSceneRecovery=true;if(library)window.THREE={WebGLRenderer:function(){}};
  window.setTimeout=(callback,ms)=>{assert.equal(ms,0);timers.set(++sequence,callback);return sequence;};window.clearTimeout=id=>timers.delete(id);
  if(observer)window.IntersectionObserver=class{constructor(fn){io=fn;}observe(){observed++;}disconnect(){disconnected++;}};
  vm.runInNewContext(bootstrap,{window,document,CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail;}}});
  return {window,document,parent,stations,timers,flush(){const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn());},calls:()=>calls,observed:()=>observed,disconnected:()=>disconnected,show(value=true){displayed=value;},intersect(){io?.();},event(type,options={}){window.dispatchEvent({type,...options});},message(visible,options={}){window.dispatchEvent({type:'message',origin:window.location.origin,source:window.parent,data:{type:'dms:field-visibility',visible},...options});}};
}
test('visible and standalone scenes initialize synchronously with no waiting listeners or observer',()=>{
  for(const standalone of [false,true]){const h=harness({standalone});assert.equal(h.calls(),1);assert.equal(h.observed(),0);assert.equal(h.document.count(),0);assert.equal(h.window.count(),1);h.event('resize');assert.equal(h.calls(),1);}
});

test('our preparation parent receives one task without duplicate starts or losing the latest station',()=>{
  const h=harness({preparedParent:true});assert.equal(h.calls(),0);assert.equal(h.timers.size,1);
  for(const detail of ['a02','a03','invalid'])h.event('polar:station',{detail});
  h.event('resize');h.message(true);h.intersect();assert.equal(h.timers.size,1);
  h.flush();assert.equal(h.calls(),1);assert.deepEqual(h.stations,['a03']);assert.equal(h.timers.size,0);assert.equal(h.disconnected(),1);
  h.event('resize');h.message(true);h.flush();assert.equal(h.calls(),1);
});

test('queued cooperative construction rechecks visibility and is cancelled on actual navigation',()=>{
  const h=harness({preparedParent:true});h.message(false);h.flush();assert.equal(h.calls(),0);
  h.message(true);assert.equal(h.timers.size,1);h.event('pagehide',{persisted:false});assert.equal(h.timers.size,0);h.flush();assert.equal(h.calls(),0);assert.equal(h.document.count(),0);assert.equal(h.window.count(),0);
  const cached=harness({preparedParent:true});cached.event('pagehide',{persisted:true});cached.flush();assert.equal(cached.calls(),0);cached.event('pageshow',{persisted:true});cached.flush();assert.equal(cached.calls(),1);
});

test('foreign, mobile or incompatible preparation parents cannot change synchronous startup',()=>{
  for(const preparedParent of [{location:{origin:'https://other.test'}},{ExpeditionClient:{mobile:true}},{TerrainPreparation:{version:2}},{ExpeditionView:{}}])assert.equal(harness({preparedParent}).calls(),1);
});

test('cooperative startup preserves ordered library recovery and checks visibility again before construction',()=>{
  const h=harness({preparedParent:true,recovery:true,library:false});assert.equal(h.timers.size,0);
  h.event('polar:station',{detail:'a02'});h.window.THREE={WebGLRenderer:function(){}};h.event('dms:scene-library-state');assert.equal(h.timers.size,1);
  h.document.hidden=true;h.flush();assert.equal(h.calls(),0);h.document.hidden=false;h.document.dispatchEvent({type:'visibilitychange'});h.flush();assert.equal(h.calls(),1);assert.deepEqual(h.stations,['a02']);
  const failed=harness({preparedParent:true,recovery:true,library:false});failed.window.DMSSceneLibraryFailed=true;failed.event('dms:scene-library-state');failed.flush();assert.equal(failed.calls(),1);failed.event('dms:scene-library-state');failed.flush();assert.equal(failed.calls(),1);
});
test('hidden scene creates no renderer or model until the parent shows it, then starts once and releases boot listeners',()=>{
  const h=harness({displayed:false});assert.equal(h.calls(),0);assert.equal(h.observed(),1);
  h.message(true);h.event('resize');h.intersect();assert.equal(h.calls(),0,'an early visible hint cannot override hidden bounds');
  h.show();h.message(true);assert.equal(h.calls(),1);assert.equal(h.disconnected(),1);assert.equal(h.document.count(),0);assert.equal(h.window.count(),1);
  h.message(true);h.intersect();h.event('pageshow');assert.equal(h.calls(),1);
});
test('visibility hints accept only this parent, same origin and a boolean visibility',()=>{
  const h=harness({displayed:false});h.show();
  for(const options of [{origin:'https://other.test'},{source:{}},{data:{type:'dms:field-visibility',visible:1}},{data:{type:'unrelated',visible:true}}])h.message(true,options);
  assert.equal(h.calls(),0);h.message(false);h.event('resize');h.intersect();assert.equal(h.calls(),0);h.message(true);assert.equal(h.calls(),1);
});
test('background documents stay cold until foreground, preserving the latest valid station event',()=>{
  const h=harness({hidden:true});assert.equal(h.calls(),0);
  for(const detail of ['a02','a03','untrusted'])h.event('polar:station',{detail});
  h.message(true);h.intersect();assert.equal(h.calls(),0);
  h.document.hidden=false;h.document.dispatchEvent({type:'visibilitychange'});assert.equal(h.calls(),1);assert.deepEqual(h.stations,['a03']);
  h.event('polar:station',{detail:'a01'});assert.deepEqual(h.stations,['a03','a01']);
});
test('BFCache suspends pending initialization and resumes it on pageshow',()=>{
  const h=harness({displayed:false});h.event('pagehide',{persisted:true});h.show();h.message(true);h.intersect();assert.equal(h.calls(),0);
  h.event('pageshow',{persisted:true});assert.equal(h.calls(),1);
});
test('real navigation disposes pending initialization without starting detached work',()=>{
  const h=harness({displayed:false});h.event('pagehide',{persisted:false});assert.equal(h.disconnected(),1);assert.equal(h.window.count(),0);assert.equal(h.document.count(),0);
  h.show();h.intersect();h.event('pageshow');h.message(true);assert.equal(h.calls(),0);
});
test('intersection wakeup works without the parent protocol and messages work without IntersectionObserver',()=>{
  const h=harness({displayed:false});h.show();h.intersect();assert.equal(h.calls(),1);
  const legacy=harness({displayed:false,observer:false});legacy.show();legacy.message(true);assert.equal(legacy.calls(),1);
});
test('optional frame-bound failures preserve foreground initialization',()=>{assert.equal(harness({boundsError:true}).calls(),1);});
test('a failed library waits for ordered recovery and preserves pending station without duplicate construction',()=>{
  const h=harness({recovery:true,library:false});assert.equal(h.calls(),0);h.event('polar:station',{detail:'a02'});h.window.THREE={WebGLRenderer:function(){}};h.event('dms:scene-library-state');assert.equal(h.calls(),1);assert.deepEqual(h.stations,['a02']);h.event('dms:scene-library-state');assert.equal(h.calls(),1);
});
test('library completion cannot initialize hidden or disposed devices; terminal failure settles once when visible',()=>{
  const h=harness({recovery:true,library:false,displayed:false});h.window.THREE={WebGLRenderer:function(){}};h.event('dms:scene-library-state');assert.equal(h.calls(),0);h.show();h.message(true);assert.equal(h.calls(),1);
  const left=harness({recovery:true,library:false});left.event('pagehide',{persisted:false});left.window.THREE={WebGLRenderer:function(){}};left.event('dms:scene-library-state');assert.equal(left.calls(),0);
  const terminal=harness({recovery:true,library:false});terminal.window.DMSSceneLibraryFailed=true;terminal.event('dms:scene-library-state');assert.equal(terminal.calls(),1);terminal.event('dms:scene-library-state');assert.equal(terminal.calls(),1);
});
