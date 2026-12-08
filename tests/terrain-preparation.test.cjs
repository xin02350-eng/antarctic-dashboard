'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('../assets/three.min.js');
const preparation=require('../js/terrain-preparation.js'),environment=require('../js/polar-environment.js'),heightBuild=require('../scripts/build-terrain-height-source.cjs');
const {parse}=require('acorn'),{syntaxFingerprint}=require('../scripts/build-runtime-bundles.cjs');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8'),manifest=()=>JSON.parse(read('assets/runtime/manifest.json'));
function outputs(first=192){const messages=[],self={postMessage:message=>messages.push(message),close(){this.closed=true;}};vm.runInNewContext(read(manifest().bundles.terrain.file),{self});self.onmessage({data:{first}});assert.equal(self.closed,true);return messages;}
function axes(segments){const g=new T.PlaneGeometry(300,300,segments,segments);g.rotateX(-Math.PI/2);const p=g.attributes.position,side=segments+1,x=new Float64Array(side),z=new Float64Array(side);for(let i=0;i<side;i++){const a=p.getX(i),b=p.getZ(i*side);x[i]=Math.sign(a)*150*Math.pow(Math.abs(a)/150,1.6);z[i]=Math.sign(b)*150*Math.pow(Math.abs(b)/150,1.6);}return{g,x,z};}
function bytes(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}
function helper(options={}){const workers=[],timers=new Map(),listeners={};let seq=0;const env={document:{hidden:!!options.hidden},navigator:{hardwareConcurrency:8,deviceMemory:8,...options.navigator},ExpeditionClient:{mobile:!!options.mobile},ExpeditionTerrainWorkerURL:options.url||manifest().bundles.terrain.src,setTimeout(fn){timers.set(++seq,fn);return seq;},clearTimeout(id){timers.delete(id);},addEventListener:(name,fn)=>listeners[name]=fn};
  if(!options.noWorker)env.Worker=class{constructor(url){if(options.constructorError)throw Error('Worker blocked');this.url=url;this.terminated=0;workers.push(this);}postMessage(data){this.input=data;}terminate(){this.terminated++;}};
  return{env,api:preparation.create(env),workers,timers,listeners};}
test('generated worker retains the exact pure source and compatible minified identity',()=>{
  assert.equal(heightBuild.build({check:true}).text,read('js/terrain-height.generated.js'));
  const text=read(manifest().bundles.field.file),start=text.indexOf('/* Source: js/polar-environment.js */')+'/* Source: js/polar-environment.js */'.length,end=text.indexOf('\n;\n',start),module={exports:{}};assert.ok(start>40&&end>start);vm.runInNewContext(text.slice(start,end),{module});
  for(const result of outputs())assert.equal(result.signature,module.exports.terrainSignature());
});
test('all three prepared grids preserve axes, double heights and complete geometry bytes',()=>{
  for(const result of outputs()){
    const{g,x,z}=axes(result.segments),p=g.attributes.position,uv=g.attributes.uv,expected=g.clone();assert.deepEqual(bytes(result.x),bytes(x));assert.deepEqual(bytes(result.z),bytes(z));
    for(let i=0;i<p.count;i++){const a=x[i%x.length],b=z[Math.floor(i/x.length)],height=environment.heightAt(a,b);assert.equal(result.heights[i],height);p.setXYZ(i,a,result.heights[i],b);uv.setXY(i,a/220+.5,b/220+.5);expected.attributes.position.setXYZ(i,a,height,b);expected.attributes.uv.setXY(i,a/220+.5,b/220+.5);}
    g.computeVertexNormals();expected.computeVertexNormals();for(const name of ['position','normal','uv'])assert.deepEqual(bytes(g.attributes[name].array),bytes(expected.attributes[name].array));assert.deepEqual(bytes(g.index.array),bytes(expected.index.array));
    const geometry=result.geometry||require('../js/terrain-geometry.js').create(result.segments,result.x,result.z,result.heights);
    for(const name of ['position','normal','uv'])assert.deepEqual(bytes(geometry[name]),bytes(expected.attributes[name].array));
    const core=[],apron=[];for(let i=0;i<expected.index.count;i+=3){const triangle=[expected.index.getX(i),expected.index.getX(i+1),expected.index.getX(i+2)],outside=triangle.some(vertex=>Math.hypot(expected.attributes.position.getX(vertex),expected.attributes.position.getZ(vertex))>35);(outside?apron:core).push(...triangle);}
    assert.deepEqual(bytes(geometry.core),bytes(new Uint16Array(core)));assert.deepEqual(bytes(geometry.apron),bytes(new Uint16Array(apron)));
  }
  assert.deepEqual(outputs(128).map(x=>x.segments),[128,192,96]);
  assert.deepEqual(outputs().filter(x=>x.geometry).map(x=>x.segments),[192]);assert.deepEqual(outputs(128).filter(x=>x.geometry).map(x=>x.segments),[128]);
});
test('only ready data with the exact identity and axes is returned synchronously',()=>{
  const h=helper(),data=outputs()[0];assert.equal(h.api.read(data.signature,data.x,data.z),null);assert.equal(h.workers.length,0);h.api.begin();h.api.begin();assert.equal(h.workers.length,1);assert.equal(h.workers[0].input.first,192);
  h.workers[0].onmessage({data});assert.equal(h.api.read(data.signature,data.x,data.z),data.heights);assert.equal(h.api.read('different',data.x,data.z),null);const wrong=data.x.slice();wrong[1]+=1e-12;assert.equal(h.api.read(data.signature,wrong,data.z),null);assert.equal(h.api.read(data.signature,null,null),null);
  for(const entry of outputs().slice(1))h.workers[0].onmessage({data:entry});assert.equal(h.workers[0].terminated,1);assert.equal(h.timers.size,0);h.api.begin();assert.equal(h.workers.length,1);
  assert.equal(h.api.readGeometry(data.signature,data.segments),data.geometry);assert.equal(h.api.readGeometry('different',data.segments),null);assert.equal(h.api.readGeometry(data.signature,96.5),null);
});

test('invisible diagnostics distinguish preparation completion and exact geometry lookup outcomes',()=>{
  const h=helper(),records=outputs(),data=records[0],dataset={};h.env.document.documentElement={dataset};
  h.api.begin();assert.equal(dataset.terrainPreparation,'loading');
  assert.equal(h.api.readGeometry(data.signature,192),null);assert.equal(dataset.terrainPreparationRead,'missing');
  h.workers[0].onmessage({data});assert.equal(dataset.terrainPreparation,'partial');
  assert.equal(h.api.readGeometry('wrong',192),null);assert.equal(dataset.terrainPreparationRead,'signature');
  assert.equal(h.api.readGeometry(data.signature,192),data.geometry);assert.equal(dataset.terrainPreparationRead,'geometry');
  for(const entry of records.slice(1))h.workers[0].onmessage({data:entry});
  assert.equal(dataset.terrainPreparation,'ready');assert.equal(h.workers[0].terminated,1);
  assert.equal(h.api.readGeometry(data.signature,96),null);assert.equal(dataset.terrainPreparationRead,'height-only');assert.equal(h.api.read(data.signature,records[2].x,records[2].z),records[2].heights);
});

test('preparation diagnostics retain the original timeout, invalid-packet and error fallbacks',()=>{
  for(const reason of ['timeout','invalid','error']){
    const h=helper(),dataset={};h.env.document.documentElement={dataset};h.api.begin();
    if(reason==='timeout')[...h.timers.values()][0]();
    else if(reason==='invalid')h.workers[0].onmessage({data:{}});
    else h.workers[0].onerror({preventDefault(){},message:'x'.repeat(200)});
    assert.equal(dataset.terrainPreparation,reason);assert.equal(h.workers[0].terminated,1);assert.equal(h.timers.size,0);assert.equal(h.api.readGeometry('unavailable',192),null);
    if(reason==='error')assert.equal(dataset.terrainPreparationError,'x'.repeat(160));
  }
});

test('missing or readonly diagnostic metadata cannot prevent valid preparation or native fallback',()=>{
  const h=helper(),data=outputs()[0];h.env.document.documentElement={dataset:Object.freeze({})};assert.doesNotThrow(()=>h.api.begin());h.workers[0].onmessage({data});assert.equal(h.api.readGeometry(data.signature,192),data.geometry);
  const skipped=helper({noWorker:true});skipped.env.document.documentElement={dataset:{}};skipped.api.begin();assert.equal(skipped.env.document.documentElement.dataset.terrainPreparation,'skipped');assert.equal(skipped.api.readGeometry('unavailable',192),null);
});
test('unsupported, constrained, hidden and mobile environments retain immediate native fallback',()=>{
  for(const options of [{noWorker:true},{hidden:true},{mobile:true},{navigator:{hardwareConcurrency:2}},{navigator:{hardwareConcurrency:undefined}},{navigator:{connection:{saveData:true}}},{navigator:{connection:{effectiveType:'2g'}}},{url:'https://other.test/worker.js'}]){const h=helper(options);h.api.begin();assert.equal(h.workers.length,0);assert.equal(h.api.read('',new Float64Array(193),new Float64Array(193)),null);}
  const low=helper({navigator:{hardwareConcurrency:4}});low.api.begin();assert.equal(low.workers[0].input.first,128);
});
test('malformed, oversized and detached-shaped responses cannot populate the cache',()=>{
  const data=outputs()[0];
  for(const change of [d=>({...d,segments:224}),d=>({...d,signature:'x'.repeat(12001)}),d=>({...d,heights:d.heights.subarray(1)}),d=>({...d,x:Array.from(d.x)}),d=>({...d,heights:new Float64Array(new ArrayBuffer((d.heights.length+1)*8),0,d.heights.length)}),d=>{const heights=d.heights.slice();heights[0]=NaN;return{...d,heights};}]){
    const h=helper();h.api.begin();h.workers[0].onmessage({data:change(data)});assert.equal(h.api.read(data.signature,data.x,data.z),null);assert.equal(h.workers[0].terminated,1);
  }
});
test('blocked, timed-out and disposed work never delays or revives foreground preparation',()=>{
  const blocked=helper({constructorError:true});assert.doesNotThrow(()=>blocked.api.begin());assert.equal(blocked.timers.size,0);
  const h=helper(),data=outputs()[0];h.api.begin();const worker=h.workers[0];[...h.timers.values()][0]();assert.equal(worker.terminated,1);worker.onmessage({data});assert.equal(h.api.read(data.signature,data.x,data.z),null);
  const page=helper();page.api.begin();page.workers[0].onmessage({data});page.listeners.pagehide({persisted:false});assert.equal(page.api.read(data.signature,data.x,data.z),null);page.api.begin();assert.equal(page.workers.length,1);
  const saved=helper();saved.api.begin();saved.workers[0].onmessage({data});saved.listeners.pagehide({persisted:true});assert.equal(saved.api.read(data.signature,data.x,data.z),data.heights);saved.api.begin();assert.equal(saved.workers.length,2);
});
test('the real environment consumes only ready matching data and retains complete terrain buffers',()=>{
  const h=helper(),all=outputs();h.api.begin();for(const data of all)h.workers[0].onmessage({data});
  const text=read(manifest().bundles.field.file),marker='/* Source: js/polar-environment.js */',start=text.indexOf(marker)+marker.length,end=text.indexOf('\n;\n',start),code=text.slice(start,end);
  function build(parent){let sin=0,planes=0;const math=Object.create(Math);math.sin=value=>{sin++;return Math.sin(value);};const module={exports:{}},window={location:{origin:'https://example.test',search:'?client=desktop'},document:{documentElement:{dataset:{}}},parent};vm.runInNewContext(code,{module,window,Math:math});class PlaneGeometry extends T.PlaneGeometry{constructor(...args){super(...args);if(args[0]===300&&args[1]===300)planes++;}}const env=module.exports.create({...T,PlaneGeometry,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{terrainSegments:192,tier:'balanced'},setTimeout:()=>0,clearTimeout(){}});return{env,sin,planes};}
  const base={location:{origin:'https://example.test'},ExpeditionView:{render(){}}},native=build(base),prepared=build({...base,TerrainPreparation:h.api});assert.equal(native.env.group.userData.terrainPrepared,false);assert.equal(prepared.env.group.userData.terrainPrepared,true);assert.equal(prepared.sin,0);assert.ok(native.sin>300000);
  assert.equal(native.planes,1);assert.equal(prepared.planes,0);assert.equal(prepared.env.group.userData.terrainGeometryPrepared,true);
  for(const name of ['displaced-sastrugi-foreground','distant-snow-transition']){const a=native.env.group.getObjectByName(name).geometry,b=prepared.env.group.getObjectByName(name).geometry;for(const key of ['position','normal','uv']){assert.deepEqual(bytes(a.attributes[key].array),bytes(b.attributes[key].array));assert.ok(b.attributes[key].array instanceof Float32Array);assert.notEqual(b.attributes[key].array,all[0].geometry[key]);}assert.deepEqual(bytes(a.index.array),bytes(b.index.array));assert.ok(b.index.array instanceof Uint16Array);}
  for(const TerrainPreparation of [{...h.api,version:2},{version:1,read(){throw Error('Unavailable bridge');}}])assert.equal(build({...base,TerrainPreparation}).env.group.userData.terrainPrepared,false);
  const heightOnly=build({...base,TerrainPreparation:{...h.api,readGeometry:undefined}});assert.equal(heightOnly.sin,0);assert.equal(heightOnly.planes,1);assert.equal(heightOnly.env.group.userData.terrainGeometryPrepared,false);
});

test('invalid prepared geometry is rejected and older height-only messages remain usable',()=>{
  const data=outputs()[0],g=data.geometry;
  for(const change of [()=>({...g,version:2}),()=>({...g,position:new Float64Array(g.position)}),()=>({...g,uv:g.uv.subarray(1)}),()=>({...g,apron:new Uint16Array(0)}),()=>{const normal=g.normal.slice();normal[0]=Infinity;return{...g,normal};},()=>{const core=g.core.slice();core[0]=65535;return{...g,core};}]){
    const h=helper();h.api.begin();h.workers[0].onmessage({data:{...data,geometry:change()}});assert.equal(h.api.readGeometry(data.signature,data.segments),null);assert.equal(h.api.read(data.signature,data.x,data.z),null);assert.equal(h.workers[0].terminated,1);
  }
  const h=helper();h.api.begin();const legacy={...data};delete legacy.geometry;h.workers[0].onmessage({data:legacy});assert.equal(h.api.readGeometry(data.signature,data.segments),null);assert.equal(h.api.read(data.signature,data.x,data.z),data.heights);
});

test('complete geometry preparation is bounded to supported grids and leaves input axes/heights unchanged',()=>{
  const geometry=require('../js/terrain-geometry.js'),data=outputs()[0],before=[data.x,data.z,data.heights].map(array=>Buffer.from(bytes(array)));
  geometry.create(data.segments,data.x,data.z,data.heights);[data.x,data.z,data.heights].forEach((array,i)=>assert.deepEqual(bytes(array),before[i]));
  for(const n of [64,224,256,96.5])assert.throws(()=>geometry.create(n,data.x,data.z,data.heights),RangeError);assert.throws(()=>geometry.create(192,data.x.subarray(1),data.z,data.heights),RangeError);
});
test('the early bootstrap is exact and emits every critical preload before optional preparation',()=>{
  const source=read('js/terrain-preparation.js').trim().replace(/\r\n?/g,'\n');
  for(const file of ['expedition.html','index.html','network.html']){const html=read(file).replace(/\r\n?/g,'\n'),inline=html.match(/<script id="terrainPreparation">([\s\S]*?)<\/script>/);assert.ok(inline);assert.equal(syntaxFingerprint(inline[1],parse),syntaxFingerprint(source,parse));assert.ok(html.indexOf('id="terrainPreparation"')<html.indexOf('id="scenePreload"'));}
  for(const view of ['dashboard','network']){const links=[],counts=[],window={matchMedia:()=>({matches:true}),TerrainPreparation:{begin(){counts.push(links.length);}}},document={createElement:()=>({}),head:{appendChild:link=>links.push(link)}};const code=read('expedition.html').match(/<script id="scenePreload">([\s\S]*?)<\/script>/)[1];vm.runInNewContext(code,{window,document,location:{search:'?view='+view+'&client=desktop'},URLSearchParams});assert.deepEqual(counts,[view==='dashboard'?6:4]);assert.equal(window.ExpeditionTerrainWorkerURL,manifest().bundles.terrain.src);}
});
test('implicit touch clients skip early preparation and explicit desktop retains the existing override',()=>{
  const h=helper({navigator:{maxTouchPoints:5}});h.env.screen={width:844,height:390};h.env.matchMedia=()=>({matches:true});h.api.begin();assert.equal(h.workers.length,0);h.env.location={search:'?client=desktop'};h.api.begin();assert.equal(h.workers.length,1);
});
