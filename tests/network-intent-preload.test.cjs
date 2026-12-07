const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const app=read('js/expedition-app.js');
const start=app.indexOf('  function preloadNetworkIntent(e){');
const end=app.indexOf("  document.addEventListener('click'",start);
assert.ok(start>0&&end>start);
function harness({entry='sensors',connection,hidden=false,pointer=true,desktop=true,fieldPending=false}={}){
  const links=[],listeners={};
  const window={navigator:{connection},matchMedia:()=>({matches:desktop})};
  if(pointer)window.PointerEvent=function(){};
  const document={hidden,createElement:tag=>{assert.equal(tag,'link');return {};},
    head:{appendChild:link=>links.push(link)},addEventListener:(name,fn)=>{listeners[name]=fn;}};
  const context={window,document,location:{search:'?view='+entry},URLSearchParams,active:entry,station:'a01',presentation:null,
    viewQuery:selector=>{assert.equal(selector,'.mission-stage:not(.is-ready)');return fieldPending?{}:null;}};
  vm.runInNewContext(read('expedition.html').match(/<script id="scenePreload">([\s\S]*?)<\/script>/)[1],context);
  vm.runInNewContext(app.slice(start,end),context);
  return {window,document,links,listeners,fieldReady(){fieldPending=false;},emit(type,route='network',extra={}){
    const target={closest:selector=>{if(selector==='button')return null;assert.equal(selector,'a[data-route]');return route?{dataset:{route}}:null;}};
    listeners[type]({type,target,pointerType:'mouse',button:0,...extra});
  }};
}
test('no speculative downloads or renderer is created before navigation intent',()=>{
  const h=harness();assert.equal(h.links.length,0);
  for(const route of ['dashboard','hardware','sensors','telemetry','analysis','location','download',null])h.emit('pointerover',route);
  h.emit('focusin','network',{target:{}});assert.equal(h.links.length,0);
});
test('inline scene readiness shares existing links and settles on every preload completion',async()=>{
  const h=harness(),ready=h.window.ExpeditionPreload('network',true);assert.equal(h.links.length,4);let finished=false;ready.then(()=>{finished=true;});await Promise.resolve();assert.equal(finished,false);
  h.links.slice(0,3).forEach(link=>link.onload());await Promise.resolve();assert.equal(finished,false);h.links[3].onerror();assert.deepEqual(Array.from(await ready),[true,true,true,false]);
  const second=h.window.ExpeditionPreload('network');assert.equal(h.links.length,4);assert.deepEqual(Array.from(await second),[true,true,true,false]);assert.ok(h.links.every(link=>link.fetchPriority==='high'));
});
test('upcoming instrument warming includes its original mark once at low priority without changing cold-entry requests',async()=>{
  const cold=harness({entry:'dashboard'});assert.equal(cold.links.some(link=>link.href.includes('hanyu-zhice')),false);
  const h=harness({entry:'network'}),pending=h.window.ExpeditionPreload('dashboard',true),brand=h.links.find(link=>link.href==='./assets/polar/hanyu-zhice-brand-v1.webp');assert.ok(brand);assert.equal(brand.as,'image');assert.equal(brand.fetchPriority,'low');assert.equal(h.links.length,10);
  h.window.ExpeditionPreload('dashboard',true);h.window.ExpeditionPreload('dashboard');assert.equal(h.links.filter(link=>link.href===brand.href).length,1);
  let settled=false;pending.then(()=>{settled=true;});h.links.filter(link=>link!==brand).forEach(link=>link.onload());await Promise.resolve();assert.equal(settled,false);brand.onload();assert.equal((await pending).length,7);assert.equal(settled,true);
});
test('mouse, pen, touch press and keyboard intent warm the same original globe resources',()=>{
  for(const [type,pointerType] of [['pointerover','mouse'],['pointerover','pen'],['pointerdown','touch'],['focusin','']]){
    const h=harness();h.emit(type,'network',{pointerType});assert.equal(h.links.length,4);
    assert.ok(h.links.some(link=>link.href==='./assets/geo/earth-surface-v1.webp?v=3568ac12e1d2'));
    assert.ok(h.links.every(link=>link.rel==='preload'));
    h.emit(type,'globe',{pointerType});h.window.ExpeditionPreload('network');
    assert.equal(h.links.length,4,'intent, actual navigation and the other globe route share requests');
  }
});
test('homepage intent reuses Three without loading another field scene or adding duplicate requests',()=>{
  const h=harness({entry:'dashboard'});assert.equal(h.links.length,6);
  h.emit('focusin');assert.equal(h.links.length,9);
  for(let i=0;i<10;i++)h.emit('pointerover','network');
  assert.equal(h.links.length,9);assert.equal(h.links.filter(link=>link.href==='./assets/three.min.js').length,1);
});
test('hidden tabs, data saving and 2G skip only speculation; explicit navigation still works',()=>{
  for(const options of [{hidden:true},{connection:{saveData:true}},{connection:{effectiveType:'slow-2g'}},{connection:{effectiveType:'2g'}}]){
    const h=harness(options);h.emit('focusin');h.emit('pointerover');assert.equal(h.links.length,0);
    h.window.ExpeditionPreload('network');assert.equal(h.links.length,4);
  }
});
test('hover and keyboard speculation never compete with an unfinished homepage scene',()=>{
  const h=harness({entry:'dashboard',fieldPending:true});
  h.emit('focusin');h.emit('pointerover');assert.equal(h.links.length,6);
  h.fieldReady();h.emit('focusin');assert.equal(h.links.length,9);
  const clicked=harness({entry:'dashboard',fieldPending:true});
  clicked.emit('pointerdown');assert.equal(clicked.links.length,9,'an explicit press may prepare the requested destination');
});
test('touch hover and secondary buttons do not speculate; narrow legacy screens keep their route policy',()=>{
  const h=harness();h.emit('pointerover','network',{pointerType:'touch'});h.emit('pointerdown','network',{button:2});
  assert.equal(h.links.length,0);
  const narrow=harness({desktop:false});narrow.emit('focusin');assert.equal(narrow.links.length,0);
  narrow.window.ExpeditionClient={mobile:true};narrow.emit('focusin');assert.equal(narrow.links.length,4);
});
test('older mouse browsers and unavailable optional preload support stay functional',()=>{
  const h=harness({pointer:false});h.emit('mouseover','globe');assert.equal(h.links.length,4);
  delete h.window.ExpeditionPreload;assert.doesNotThrow(()=>h.emit('focusin'));
  assert.equal(harness().listeners.mouseover,undefined,'modern browsers register no duplicate mouse handler');
});

test('current-scene pending hints settle on load or error without adding or repeating requests',async()=>{
  const h=harness({entry:'dashboard'}),api=h.window.ExpeditionPreload;assert.equal(api.pending('dashboard'),true);assert.equal(api.pending('network'),false);assert.equal(api.pending('unknown'),false);
  const count=h.links.length;let done=false;const settled=api.settled('dashboard').then(()=>{done=true;});api('dashboard');assert.equal(h.links.length,count);
  h.links.slice(0,-1).forEach(link=>link.onload());await Promise.resolve();assert.equal(done,false);assert.equal(api.pending('dashboard'),true);h.links.at(-1).onerror();await settled;assert.equal(api.pending('dashboard'),false);assert.equal(done,true);
  api('globe',true);assert.equal(api.pending('network'),true);assert.equal(api.pending('globe'),true);assert.equal(api.pending('dashboard'),false);h.links.slice(count).forEach(link=>link.onload());await api.settled('network');assert.equal(api.pending('globe'),false);
});
