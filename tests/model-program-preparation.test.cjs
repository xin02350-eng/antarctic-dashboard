'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../assets/three.min.js'),mast=require('../js/polar-mast.js'),power=require('../js/polar-power.js'),snow=require('../js/polar-snow.js'),batch=require('../js/polar-batch.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-scene.js'),'utf8'),start=source.indexOf('  var modelProgramsPrepared ='),end=source.indexOf('  function requestFrame()',start),code=source.slice(start,end);assert.ok(start>0&&end>start);
function harness(options={}){
  const materials=Object.fromEntries(['white','silver','dark','rubber','orange','frost','trace','cups','cell','glow','decal'].map(k=>[k,new T.MeshStandardMaterial()]));
  const model=mast(T,materials,(three,m)=>power(three,m,{instancing:options.instancing!==false})),snowDepositMaterial=new T.MeshStandardMaterial();snow(T,model,snowDepositMaterial);batch.compact(T,model.group,{exclude:[model.cups]});
  const scene=new T.Scene();scene.environment=new T.Texture();scene.fog=new T.Fog(0xffffff,1,100);scene.add(model.group,new T.AmbientLight(0xffffff,.2));const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true;scene.add(sun);
  const calls=[],forbidden=[],context=vm.createContext({T,scene,station:model.group,camera:new T.PerspectiveCamera(),snowDepositMaterial,rendererFallback:false,canPreupload:()=>true,document:{documentElement:{dataset:{}}},window:{location:{search:'?profile=hero'}},renderer:{capabilities:{isWebGL2:options.webgl2!==false},compile(prepared,camera){calls.push({prepared,camera});},render(){forbidden.push('draw');throw Error('must not draw');},initTexture(){forbidden.push('upload');throw Error('must not upload');}}});
  vm.runInContext(code,context);return {context,calls,forbidden,scene,model,snowDepositMaterial,prepare:()=>context.prepareModelPrograms()};
}
test('preparation preserves live hierarchy, geometry, materials, transforms, light flags and instanced variants',()=>{
  const h=harness(),original=[];h.scene.traverse(o=>original.push({object:o,parent:o.parent,children:o.children.slice(),matrix:o.matrix.elements.slice()}));h.prepare();assert.equal(h.calls.length,1);
  const p=h.calls[0].prepared;assert.notEqual(p,h.scene);assert.equal(p.environment,h.scene.environment);assert.equal(p.fog,h.scene.fog);
  const expected=[];h.model.group.traverse(o=>{if(o.material&&!(Array.isArray(o.material)?o.material:[o.material]).includes(h.snowDepositMaterial))expected.push(o);});
  const actual=p.children.filter(o=>o.material);assert.equal(actual.length,expected.length);
  actual.forEach((o,i)=>{const before=expected[i];assert.notEqual(o,before);assert.equal(o.material,before.material);assert.equal(o.geometry,before.geometry);assert.equal(o.isInstancedMesh,before.isInstancedMesh);assert.equal(o.castShadow,before.castShadow);assert.equal(o.receiveShadow,before.receiveShadow);assert.deepEqual(o.position.toArray(),before.position.toArray());assert.deepEqual(o.quaternion.toArray(),before.quaternion.toArray());});
  const lights=p.children.filter(o=>o.isLight);assert.equal(lights.length,2);assert.equal(lights.find(o=>o.isDirectionalLight).castShadow,true);
  for(const {object,parent,children,matrix}of original){assert.equal(object.parent,parent);assert.deepEqual(object.children,children);assert.deepEqual(object.matrix.elements,matrix);}
  h.prepare();assert.equal(h.calls.length,1);assert.equal(h.forbidden.length,0);
});
test('hidden, unsupported, fallback, mobile and environment-pending scenes never prepare',()=>{
  for(const configure of [h=>h.context.canPreupload=()=>false,h=>h.context.T={...T,REVISION:'129'},h=>delete h.context.renderer.capabilities,h=>h.context.rendererFallback=true,h=>h.context.scene.environment=null,h=>delete h.context.renderer.compile,h=>h.context.window.location.search='?client=mobile',h=>h.context.document.documentElement.dataset.client='mobile']){const h=harness();configure(h);h.prepare();assert.equal(h.calls.length,0);assert.equal(h.context.modelProgramsPrepared,false);}
});
test('WebGL1 preparation retains instanced and non-instanced source data without drawing or uploading',()=>{
  for(const instancing of [true,false]){const h=harness({webgl2:false,instancing});h.context.canPreupload=()=>false;h.prepare();assert.equal(h.calls.length,0);h.context.canPreupload=()=>true;h.prepare();h.prepare();assert.equal(h.calls.length,1);assert.equal(h.forbidden.length,0);
    const expected=[];h.model.group.traverse(o=>{if(o.material&&!(Array.isArray(o.material)?o.material:[o.material]).includes(h.snowDepositMaterial))expected.push(o);});const actual=h.calls[0].prepared.children.filter(o=>o.material);assert.equal(actual.length,expected.length);
    for(let i=0;i<actual.length;i++){assert.equal(actual[i].geometry,expected[i].geometry);assert.equal(actual[i].material,expected[i].material);if(expected[i].isInstancedMesh){assert.deepEqual(actual[i].instanceMatrix.array,expected[i].instanceMatrix.array);if(expected[i].instanceColor)assert.deepEqual(actual[i].instanceColor.array,expected[i].instanceColor.array);}}
  }
});
test('visibility recovery permits one preparation and optional driver failure leaves ordinary rendering available',()=>{
  const h=harness();h.context.canPreupload=()=>false;h.prepare();h.context.canPreupload=()=>true;h.prepare();assert.equal(h.calls.length,1);
  const failure=harness();let tries=0;failure.context.renderer.compile=()=>{tries++;throw Error('driver compile');};assert.doesNotThrow(failure.prepare);assert.doesNotThrow(failure.prepare);assert.equal(tries,1);
});
