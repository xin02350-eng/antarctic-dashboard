'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../assets/three.min.js'),mast=require('../js/polar-mast.js'),power=require('../js/polar-power.js');
const before=require('./fixtures/polar-snow-original.cjs'),after=require('../js/polar-snow.js');
function model(kind='rectangular'){
  const material=new T.MeshStandardMaterial(),materials=Object.fromEntries(['silver','dark','white','frost','cell','trace','rubber','blade','orange','glow'].map(key=>[key,material]));
  const m=mast(T,materials,power);
  if(kind==='triangular')m.roof.userData={outerRadius:1.18,innerRadius:.32,eaveY:1.98,peakY:2.36,thickness:.035};
  if(kind==='outside-cache'){
    const corners=(r,y)=>Array.from({length:18},(_,i)=>[Math.cos(i*Math.PI/9)*r,y,Math.sin(i*Math.PI/9)*r]);
    m.roof.userData={outerCorners:corners(1.2,1.98),innerCorners:corners(.32,2.36)};
    for(let i=m.power.panels.length;i<12;i++){const panel=new T.Group();panel.userData={width:1.4,height:2.1};m.power.panels.push(panel);m.power.group.add(panel);}
  }
  return {m,material};
}
const bytes=array=>Buffer.from(array.buffer,array.byteOffset,array.byteLength);
function compare(kind,three=T){
  const old=model(kind),next=model(kind),a=before(three,old.m,old.material),b=after(three,next.m,next.material);
  assert.deepEqual(b.group.userData,a.group.userData);assert.equal(b.patches.length,a.patches.length);
  a.patches.forEach((p,i)=>{const q=b.patches[i];assert.equal(q.name,p.name);assert.equal(q.parent.name,p.parent.name);assert.equal(q.castShadow,p.castShadow);assert.equal(q.receiveShadow,p.receiveShadow);assert.equal(q.material,next.material);
    assert.deepEqual(Object.keys(q.geometry.attributes),Object.keys(p.geometry.attributes));
    for(const [key,attribute]of Object.entries(p.geometry.attributes)){const actual=q.geometry.attributes[key];assert.equal(actual.constructor,attribute.constructor);assert.equal(actual.itemSize,attribute.itemSize);assert.equal(actual.normalized,attribute.normalized);assert.equal(actual.version,attribute.version);assert.equal(actual.usage,attribute.usage);assert.deepEqual(bytes(actual.array),bytes(attribute.array),kind+':'+p.name+':'+key);}
    assert.equal(q.geometry.index.constructor,p.geometry.index.constructor);assert.equal(q.geometry.index.version,p.geometry.index.version);assert.deepEqual(bytes(q.geometry.index.array),bytes(p.geometry.index.array));
  });
}
test('snow construction preserves every original position, normal, UV, color and index byte',()=>{for(const kind of ['rectangular','triangular','outside-cache'])compare(kind);});
test('unknown revisions and unavailable numeric index constructors retain the original geometry path',()=>{
  for(const three of [{...T,REVISION:'future'},{...T,Uint32BufferAttribute:undefined}])compare('rectangular',three);
});
function counted(file){
  let calls=0;const math=Object.create(Math);math.sin=value=>{calls++;return Math.sin(value);};
  const module={exports:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),{module,Math:math,Float64Array,Uint8Array});
  const h=model();module.exports(T,h.m,h.material);return calls;
}
test('bounded full-precision lattice reuse removes repeated trigonometry during real model construction',()=>{
  const original=counted('fixtures/polar-snow-original.cjs'),current=counted('../js/polar-snow.js');assert.ok(current<original*.15,JSON.stringify({original,current}));
});
