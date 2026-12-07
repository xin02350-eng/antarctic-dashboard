'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('../assets/three.min.js'),Sphere=require('../js/earth-sphere.js');
const source=fs.readFileSync(path.join(__dirname,'../js/earth-sphere.js'),'utf8'),configs=[[100,75,75],[100.7,96,64]],bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
function equalGeometry(a,b){
  assert.equal(Object.getPrototypeOf(a),Object.getPrototypeOf(b));assert.equal(a.type,b.type);assert.deepEqual({...a.parameters},{...b.parameters});assert.deepEqual(a.groups,b.groups);assert.deepEqual(a.drawRange,b.drawRange);
  for(const key of ['position','normal','uv']){assert.equal(a.attributes[key].constructor,b.attributes[key].constructor);assert.equal(a.attributes[key].version,b.attributes[key].version);assert.equal(a.attributes[key].itemSize,b.attributes[key].itemSize);assert.equal(a.attributes[key].normalized,b.attributes[key].normalized);assert.deepEqual(bytes(a.attributes[key].array),bytes(b.attributes[key].array));}
  assert.equal(a.index.constructor,b.index.constructor);assert.deepEqual(bytes(a.index.array),bytes(b.index.array));
}
test('both buffered globe spheres retain every native position/normal/UV/index byte and public geometry shape',()=>{
  for(const cfg of configs){const native=new T.SphereGeometry(...cfg),next=Sphere.create(T,...cfg);equalGeometry(next,native);assert.equal(Sphere.owns(next),true);assert.equal(Sphere.owns(native),false);equalGeometry(next.clone(),native.clone());next.computeBoundingBox();native.computeBoundingBox();assert.deepEqual(next.boundingBox,native.boundingBox);next.computeBoundingSphere();native.computeBoundingSphere();assert.deepEqual(next.boundingSphere,native.boundingSphere);}
});
test('ray intersections and polar/seam UV behavior remain identical',()=>{
  for(const cfg of configs){const material=new T.MeshBasicMaterial({side:T.DoubleSide}),a=new T.Mesh(Sphere.create(T,...cfg),material),b=new T.Mesh(new T.SphereGeometry(...cfg),material);a.rotation.y=b.rotation.y=-Math.PI/2;a.updateMatrixWorld(true);b.updateMatrixWorld(true);
    for(const origin of [[0,0,400],[400,0,0],[0,400,0],[200,100,200]]){const at=new T.Vector3(...origin),ray=new T.Raycaster(at,at.clone().negate().normalize()),hits=mesh=>ray.intersectObject(mesh,false).map(h=>({distance:h.distance,point:h.point.toArray(),uv:h.uv.toArray(),faceIndex:h.faceIndex,normal:h.face.normal.toArray()}));assert.deepEqual(hits(a),hits(b));}
  }
});
test('axis trigonometry is bounded and retains full-double values before final Float32 storage',()=>{
  for(const cfg of configs){let calls=0;const math=Object.create(Math);for(const name of ['sin','cos'])math[name]=x=>{calls++;return Math[name](x);};const module={exports:{}};vm.runInNewContext(source,{module,Math:math});const next=module.exports.create(T,...cfg);equalGeometry(next,new T.SphereGeometry(...cfg));assert.ok(calls<=2*(cfg[1]+cfg[2]+2));assert.ok(calls<(cfg[1]+1)*(cfg[2]+1)/10);}
});
test('separate lifetimes own their buffers and unsupported configurations or APIs preserve native construction',()=>{
  const a=Sphere.create(T,...configs[0]),b=Sphere.create(T,...configs[0]);for(const key of ['position','normal','uv'])assert.notEqual(a.attributes[key].array,b.attributes[key].array);a.translate(10,20,30);equalGeometry(b,new T.SphereGeometry(...configs[0]));a.dispose();equalGeometry(b,new T.SphereGeometry(...configs[0]));
  for(const cfg of [[2,8,6],[100,75,74],[100,75.5,75],[100,undefined,75],[0,16,8]]){const g=Sphere.create(T,...cfg);assert.equal(Sphere.owns(g),false);equalGeometry(g,new T.SphereGeometry(...cfg));}
  const future=Sphere.create({...T,REVISION:'129'},...configs[0]);assert.equal(Sphere.owns(future),false);equalGeometry(future,new T.SphereGeometry(...configs[0]));
  for(const Reflect of [undefined,null,{}]){const module={exports:{}};vm.runInNewContext(source,{module,Reflect});const g=module.exports.create(T,...configs[0]);assert.equal(module.exports.owns(g),false);equalGeometry(g,new T.SphereGeometry(...configs[0]));}
});
