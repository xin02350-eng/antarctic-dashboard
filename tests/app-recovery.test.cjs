'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{parse}=require('acorn');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'expedition.html'),'utf8'),source=html.match(/<script id="appRecovery">([\s\S]*?)<\/script>/)[1];
function harness(options={}){
  const documentEvents=new Map(),windowEvents=new Map(),inserted=[],original={id:'dmsAppRuntime',tagName:'SCRIPT',src:'https://example.test/site/assets/runtime/app.hash.js',nonce:'nonce-value',nextSibling:{retained:true},getAttribute(name){return {integrity:'sha256-preserved',crossorigin:'anonymous',referrerpolicy:'same-origin'}[name]??null;}};
  original.parentNode={insertBefore(copy,next){inserted.push({copy,next});}};
  const win={ExpeditionClient:options.clientMissing?null:{mobile:false},addEventListener(name,fn){windowEvents.set(name,fn);}},doc={readyState:options.complete?'complete':'loading',documentElement:{getAttribute(){return options.incompatible?'true':null;}},getElementById:id=>id==='dmsAppRuntime'?original:null,
    addEventListener(name,fn,capture){documentEvents.set(name,{fn,capture});},createElement(tag){assert.equal(tag,'script');return {attributes:{},setAttribute(name,value){this.attributes[name]=value;}};}};
  vm.runInNewContext(source,{window:win,document:doc});return{win,doc,original,inserted,emit(name,target=original){documentEvents.get(name).fn({target});},ready(){doc.readyState='interactive';documentEvents.get('DOMContentLoaded').fn();},page(name,persisted=false){windowEvents.get(name)({persisted});}};
}
test('the ES5 recovery waits for DOM/client ordering and retries the same asset once with policy attributes',()=>{
  assert.doesNotThrow(()=>parse(source,{ecmaVersion:5}));const h=harness();h.emit('error');assert.equal(h.inserted.length,0);h.ready();assert.equal(h.inserted.length,1);
  const {copy,next}=h.inserted[0];assert.equal(new URL(copy.src).pathname,new URL(h.original.src).pathname);assert.equal(new URL(copy.src).searchParams.get('dms-app-retry'),'1');assert.equal(copy.async,false);assert.equal(copy.defer,true);assert.equal(copy.nonce,'nonce-value');assert.equal(next,h.original.nextSibling);
  assert.deepEqual(copy.attributes,{fetchpriority:'high',integrity:'sha256-preserved',crossorigin:'anonymous',referrerpolicy:'same-origin'});
  h.emit('error');h.emit('load');h.page('pageshow',true);assert.equal(h.inserted.length,1);
});
test('retry cache keys preserve original queries and fragments',()=>{
  const h=harness({complete:true});h.original.src+='?existing=kept#anchor';h.emit('error');const url=new URL(h.inserted[0].copy.src);assert.equal(url.searchParams.get('existing'),'kept');assert.equal(url.searchParams.get('dms-app-retry'),'1');assert.equal(url.hash,'#anchor');
});
test('successful or partially executed app code is never executed a second time',()=>{
  const h=harness();h.win.DMSAppExecutionStarted=true;h.emit('load');h.emit('error');h.ready();assert.equal(h.inserted.length,0);
  const late=harness({complete:true});late.emit('error',{tagName:'WINDOW'});late.emit('error',{tagName:'SCRIPT',id:'other'});late.emit('error',{...late.original});assert.equal(late.inserted.length,0);
});
test('a delivered empty/unparsed script and a late resource failure have one bounded recovery',()=>{
  const empty=harness();empty.emit('load');empty.ready();assert.equal(empty.inserted.length,1);empty.emit('error',empty.inserted[0].copy);assert.equal(empty.inserted.length,1);
  const late=harness({complete:true});late.emit('error');assert.equal(late.inserted.length,1);
});
test('missing or incompatible classic clients keep their existing behavior without starting a wrong app',()=>{
  for(const options of [{incompatible:true},{clientMissing:true}]){const h=harness(options);h.emit('error');h.ready();h.page('pageshow');assert.equal(h.inserted.length,0);}
});
test('navigation cancels pending recovery while a persisted page may recover once on return',()=>{
  const left=harness();left.emit('error');left.page('pagehide');left.ready();left.page('pageshow');assert.equal(left.inserted.length,0);
  const cached=harness();cached.emit('error');cached.page('pagehide',true);cached.ready();assert.equal(cached.inserted.length,0);cached.page('pageshow',true);assert.equal(cached.inserted.length,1);
});
test('the marker is the first executable app statement and recovery remains outside the modern bundle',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/runtime/manifest.json'))),bundle=fs.readFileSync(path.join(root,manifest.bundles.app.file),'utf8');
  assert.match(bundle,/^\/\*![^]*?\*\/\nif\(typeof window!=="undefined"\)window\.DMSAppExecutionStarted=true;/);
  assert.ok(html.indexOf('id="appRecovery"')<html.indexOf('id="dmsAppRuntime"'));assert.ok(!bundle.includes('dmsAppRuntimeRetry'));
});
