'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),{generate,build,entrance,entranceFor,marker}=require('../scripts/build-home-entry.cjs'),{assertCurrentBundle}=require('./helpers/runtime.cjs');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n');
function route({width=1440,height=900,coarse=false,search='',hash='',file='index.html'}={}){
  const calls=[],location={search,hash,replace:value=>calls.push(value)},window={innerWidth:width,innerHeight:height,matchMedia(query){return {matches:query==='(pointer: coarse)'?coarse:width>=769};}};
  vm.runInNewContext(entranceFor(file).match(/<script[^>]*>([\s\S]*)<\/script>/)[1],{URLSearchParams,window,location});return calls;
}
test('the root has exactly the current app DOM, styles and runtime without a second desktop navigation',()=>{
  assert.equal(read('index.html').replace(marker,'').replace(entrance,''),read('expedition.html'));
  assert.deepEqual(route(),[]);assert.deepEqual(route({search:'?view=globe&station=a03&client=desktop'}),[]);
  assertCurrentBundle('index.html','app');assert.doesNotMatch(read('index.html'),/fonts\.googleapis|fonts\.gstatic|three-globe\.min\.js|unpkg\.com|cdn\.jsdelivr/);
  assert.doesNotThrow(()=>build({check:true}));assert.equal(generate(),read('index.html'));
});
test('the original home including all interactions is preserved across platform line endings',()=>{
  const bytes=require('../scripts/build-legacy-home-fonts.cjs').restoreEntry(read('index-legacy.html'));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'0e1a45edd21e420be8b872117b31dc5eafea8e12c5beb843a2dd99108818afd7');
  assert.match(bytes.toString('utf8'),/id="desktop-entry"/);assert.match(bytes.toString('utf8'),/three-globe\.min\.js/);
});
test('the previous narrow mouse policy and exact legacy opt-out retain query and fragment',()=>{
  for(const width of [360,640,768])assert.deepEqual(route({width,search:'?station=a02',hash:'#existing'}),['./index-legacy.html?station=a02#existing']);
  for(const options of [{},{width:393,height:852,coarse:true},{width:640}])assert.deepEqual(route({...options,search:'?station=a03&client=mobile&legacy=1'}),['./index-legacy.html?station=a03&client=mobile&legacy=1']);
  for(const search of ['?legacy=0','?legacy=01','?notlegacy=1'])assert.deepEqual(route({search}),[]);
});
test('detected and explicit phones keep the shared landscape client without a redirect loop',()=>{
  for(const [width,height] of [[393,852],[640,360],[844,390],[1024,768]])assert.deepEqual(route({width,height,coarse:true}),[]);
  assert.deepEqual(route({width:640,search:'?client=mobile'}),[]);assert.deepEqual(route({width:1440,height:900,coarse:true}),[]);
});

test('network bookmarks have the same current body and no legacy map dependencies',()=>{
  assert.equal(read('network.html').replace(marker,'').replace(entranceFor('network.html'),''),read('expedition.html'));
  assertCurrentBundle('network.html','app');assert.doesNotMatch(read('network.html'),/unpkg\.com|cdn\.jsdelivr|three-globe\.min\.js/);
  const retained=read('network-legacy.html').replaceAll('./assets/vendor/leaflet-1.9.4/leaflet.css','https://unpkg.com/leaflet/dist/leaflet.css').replaceAll('./assets/vendor/leaflet-1.9.4/leaflet.js','https://unpkg.com/leaflet/dist/leaflet.js');
  assert.equal(crypto.createHash('sha256').update(retained).digest('hex'),'ba13456af919d466b71f2e2ae07c16699470248cfa93dd3400429feb3cc5a69a');
  assert.deepEqual(route({file:'network.html',search:'?station=a02'}),[]);
  assert.deepEqual(route({file:'network.html',width:640,search:'?station=a03'}),['./network-legacy.html?station=a03']);
});

test('the bookmark view applies only at its own URL and cannot pin later navigation',()=>{
  const app=read('js/expedition-app.js'),callback=app.match(/  function readRoute\(\)\{[^\n]+\}/)[0];
  const context=vm.createContext({URLSearchParams,window:{ExpeditionEntry:{file:'network.html',view:'network'}},location:{pathname:'/project/network.html',search:'?view=globe&station=a03'},views:['network','dashboard','globe'],D:{sources:{a01:1,a02:1,a03:1}},active:'',station:''});
  vm.runInContext(callback+';readRoute();',context);assert.equal(context.active,'network');assert.equal(context.station,'a03');
  context.location={pathname:'/project/expedition.html',search:'?view=dashboard&station=a02'};vm.runInContext('readRoute()',context);assert.equal(context.active,'dashboard');assert.equal(context.station,'a02');
  context.location={pathname:'/project/network.html',search:'?station=invalid'};vm.runInContext('readRoute()',context);assert.equal(context.active,'network');assert.equal(context.station,'a01');
});

test('the initial network lane starts Earth rather than downloading the field first',()=>{
  const source=read('expedition.html').match(/<script id="scenePreload">([\s\S]*?)<\/script>/)[1],requested=[];
  const window={ExpeditionEntry:{file:'network.html',view:'network'},matchMedia:()=>({matches:true})},document={head:{appendChild(link){requested.push(link.href);}},createElement(){return {};}};
  vm.runInNewContext(source,{window,document,URLSearchParams,location:{search:'?station=a02'}});
  assert.ok(requested.some(url=>url.includes('/earth.')));assert.ok(!requested.some(url=>url.includes('/field.')||url.includes('snow-')));
});

test('legacy filenames retain the shared shell routing and explicit opt-out',()=>{
  const shell=require('../js/polar-shell.js');
  for(const file of ['index','network'])for(const query of ['', '?station=a03','?legacy=1','?view=globe'])assert.equal(shell.desktopRoute(file+'-legacy.html',query),shell.desktopRoute(file+'.html',query));
});
