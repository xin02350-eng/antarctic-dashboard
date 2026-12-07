'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{parse}=require('acorn');
const source=fs.readFileSync(path.join(__dirname,'../js/scene-recovery.js'),'utf8');
const {syntaxFingerprint}=require('../scripts/build-runtime-bundles.cjs');
function node(id,extra={}){return {id,tagName:'SCRIPT',src:'https://example.test/assets/'+id+'.js',attributes:{},hidden:true,getAttribute(name){return this.attributes[name]??null;},setAttribute(name,value){this.attributes[name]=value;},...extra};}
function harness(options={}){
  const kind=options.kind||'field',inserted=[],documentEvents=new Map(),windowEvents=new Map(),notices=[],messages=[];
  const host=node('host'),fallback=node('fallback'),status=node('status'),controls=node('controls'),buttons=[node('button',{tagName:'BUTTON'})];
  const originals={dmsThreeRuntime:node('dmsThreeRuntime'),dmsSceneRuntime:node('dmsSceneRuntime')};for(const original of Object.values(originals))original.parentNode={insertBefore(copy){inserted.push(copy);}};
  const win={Promise,URLSearchParams,Element:function(){},location:{origin:'https://example.test',search:'?lang=en'},parent:{postMessage(m,o){messages.push({m,o});}},addEventListener(name,fn){windowEvents.set(name,fn);},dispatchEvent(event){notices.push({type:event.type,failed:this.DMSSceneLibraryFailed});}};win.Element.prototype.replaceChildren=function(){};
  if(options.library!==false)win.THREE={WebGLRenderer:function(){}};if(options.started)win.DMSSceneExecutionStarted=true;if(options.partial)win.THREE={};if(options.unsupported)delete win.Element.prototype.replaceChildren;
  const doc={readyState:'loading',documentElement:{classList:{add(){}},getAttribute(){return kind;}},getElementById(id){return originals[id]||({polarScene:host,earthViewport:host,sceneFallback:fallback,globeFallback:fallback,globeStatus:status,environmentStatus:status})[id];},querySelector(){return controls;},querySelectorAll(selector){return selector==='[data-zh]'?[]:buttons;},
    addEventListener(name,fn){documentEvents.set(name,fn);},createElement(tag){assert.equal(tag,'script');return node('new');},createEvent(){return {initEvent(name){this.type=name;}};}};
  vm.runInNewContext(source,{window:win,document:doc});return{win,doc,host,fallback,status,buttons,inserted,notices,messages,originals,ready(){documentEvents.get('DOMContentLoaded')();},event(type,id){documentEvents.get(type)({target:originals[id]});},done(index,ok=true){const copy=inserted[index];assert.ok(copy);const fn=ok?copy.onload:copy.onerror;fn();},page(type,persisted){windowEvents.get(type)({persisted});}};
}
test('ES5 controller preserves healthy execution without retry or new notifications',()=>{assert.doesNotThrow(()=>parse(source,{ecmaVersion:5}));const h=harness({started:true});h.ready();h.event('load','dmsSceneRuntime');assert.equal(h.inserted.length,0);assert.equal(h.notices.length,0);});
test('library recovery precedes any unexecuted payload and each request is bounded to once',()=>{
  const h=harness({library:false});h.ready();assert.deepEqual(h.inserted.map(s=>s.id),['dmsThreeRuntimeRetry']);assert.equal(new URL(h.inserted[0].src).searchParams.get('dms-scene-retry'),'1');
  h.win.THREE={WebGLRenderer:function(){}};h.done(0);assert.deepEqual(h.inserted.map(s=>s.id),['dmsThreeRuntimeRetry','dmsSceneRuntimeRetry']);assert.equal(h.win.DMSSceneLibraryFailed,false);assert.equal(h.notices.length,1);
  h.win.DMSSceneExecutionStarted=true;h.done(1);h.event('error','dmsSceneRuntime');h.page('pageshow',true);assert.equal(h.inserted.length,2);
});
test('an entered payload waiting on its library is awakened without being downloaded or run twice',()=>{
  const h=harness({library:false,started:true});h.ready();h.win.THREE={WebGLRenderer:function(){}};h.done(0);assert.equal(h.inserted.length,1);assert.deepEqual(h.notices,[{type:'dms:scene-library-state',failed:false}]);
});
test('partial vendor state and entered scene state never re-execute an existing resource',()=>{
  const partial=harness({library:false,partial:true,started:true});partial.ready();assert.equal(partial.inserted.length,0);assert.equal(partial.win.DMSSceneLibraryFailed,true);assert.equal(partial.notices.length,1);
  const scene=harness({started:true});scene.ready();scene.event('error','dmsSceneRuntime');assert.equal(scene.inserted.length,0);
});
test('terminal failures use existing fallback states and messages with no request loop',()=>{
  for(const kind of ['field','earth']){const h=harness({kind});h.ready();assert.equal(h.inserted.length,1);h.done(0,false);assert.equal(h.host.getAttribute('data-ready-state'),'unavailable');assert.equal(h.fallback.hidden,false);assert.equal(h.buttons[0].disabled,true);assert.equal(h.messages[0].m.type,kind==='field'?'dms:field-ready':'dms:earth-ready');h.event('error','dmsSceneRuntime');h.page('pageshow',true);assert.equal(h.inserted.length,1);}
  const lib=harness({library:false,started:true});lib.ready();lib.done(0,false);assert.equal(lib.inserted.length,1);assert.equal(lib.win.DMSSceneLibraryFailed,true);
});
test('navigation prevents detached recovery, while persisted ownership resumes safely',()=>{
  const left=harness({library:false});left.page('pagehide',false);left.ready();left.page('pageshow',true);assert.equal(left.inserted.length,0);
  const saved=harness({library:false});saved.page('pagehide',true);saved.ready();assert.equal(saved.inserted.length,0);saved.page('pageshow',true);assert.equal(saved.inserted.length,1);
});
test('library completion during a persisted pagehide is announced once when ownership resumes',()=>{
  const h=harness({library:false,started:true});h.ready();h.page('pagehide',true);h.win.THREE={WebGLRenderer:function(){}};h.done(0);assert.equal(h.notices.length,0);h.page('pageshow',true);h.page('pageshow',true);assert.equal(h.inserted.length,1);assert.deepEqual(h.notices,[{type:'dms:scene-library-state',failed:false}]);
});
test('fresh retry URLs preserve query, fragment and resource security attributes',()=>{
  const h=harness({library:false,started:true}),original=h.originals.dmsThreeRuntime;original.src+='?v=stable#module';original.attributes={integrity:'sha256-pinned',crossorigin:'anonymous',referrerpolicy:'no-referrer'};original.nonce='nonce-value';h.ready();const copy=h.inserted[0],url=new URL(copy.src);assert.equal(url.searchParams.get('v'),'stable');assert.equal(url.searchParams.get('dms-scene-retry'),'1');assert.equal(url.hash,'#module');for(const key of Object.keys(original.attributes))assert.equal(copy.getAttribute(key),original.attributes[key]);assert.equal(copy.nonce,original.nonce);assert.equal(copy.async,false);assert.equal(copy.defer,true);
});
test('unsupported browsers retain a fallback without downloading modern code again',()=>{const h=harness({unsupported:true});h.ready();assert.equal(h.inserted.length,0);assert.equal(h.host.getAttribute('data-ready-state'),'unavailable');});
test('both generated frame documents embed this controller and preserve deferred dependency order',()=>{
  for(const file of ['field-frame.html','globe-frame.html']){const html=fs.readFileSync(path.join(__dirname,'..',file),'utf8'),inline=html.match(/<script id="sceneRecovery">\n([\s\S]*?)\n<\/script>/)[1];assert.equal(syntaxFingerprint(inline,parse),syntaxFingerprint(source,parse));parse(inline,{ecmaVersion:5});assert.ok(html.indexOf('id="sceneRecovery"')<html.indexOf('id="dmsThreeRuntime"'));assert.ok(html.indexOf('id="dmsThreeRuntime"')<html.indexOf('id="dmsSceneRuntime"'));}
});
