'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),T=require('../assets/three.min.js');
const mast=require('../js/polar-mast.js'),power=require('../js/polar-power.js'),snow=require('../js/polar-snow.js'),batch=require('../js/polar-batch.js'),env=require('../js/polar-environment.js');
function model(instancing=true){const materials=Object.fromEntries(['white','silver','dark','rubber','orange','frost','trace','cups','cell','glow','decal'].map(k=>[k,new T.MeshStandardMaterial()]));materials.decal.transparent=true;return mast(T,materials,(three,m)=>power(three,m,{instancing}),env.heightAt);}
function meshes(root){const result=[];root.traverse(o=>{if(o.isMesh)result.push(o);});return result;}
function canonical(geometry){const p=geometry.parameters;if(geometry.type==='BoxGeometry')return new T.BoxGeometry(p.width,p.height,p.depth,p.widthSegments,p.heightSegments,p.depthSegments);if(geometry.type==='CylinderGeometry')return new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,p.radialSegments,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength);if(geometry.type==='SphereGeometry')return new T.SphereGeometry(p.radius,p.widthSegments,p.heightSegments,p.phiStart,p.phiLength,p.thetaStart,p.thetaLength);}
function bytes(array){return Buffer.from(array.buffer,array.byteOffset,array.byteLength);}
test('shared primitive geometry retains every original vertex, normal, UV and index byte in both rendering paths',()=>{
  for(const instancing of [true,false])for(const mesh of meshes(model(instancing).group)){
    const actual=mesh.geometry,expected=canonical(actual);if(!expected)continue;
    assert.deepEqual(Object.keys(actual.attributes),Object.keys(expected.attributes));
    for(const [name,attribute]of Object.entries(actual.attributes)){assert.equal(attribute.itemSize,expected.attributes[name].itemSize);assert.equal(attribute.normalized,expected.attributes[name].normalized);assert.deepEqual(bytes(attribute.array),bytes(expected.attributes[name].array));}
    assert.deepEqual(bytes(actual.index.array),bytes(expected.index.array));expected.dispose();
  }
});
test('repeated fasteners and dynamic measuring cups share shapes without sharing transforms',()=>{
  const m=model(),all=meshes(m.group),select=(r,h)=>all.filter(o=>o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===r&&o.geometry.parameters.height===h);
  for(const [r,h,count]of [[.015,.012,30],[.015,.009,16],[.025,.045,8],[.17,.065,6]]){const parts=select(r,h);assert.equal(parts.length,count);assert.equal(new Set(parts.map(o=>o.geometry)).size,1);assert.equal(new Set(parts.map(o=>o.matrix)).size,count);}
  const cups=all.filter(o=>o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius===.094);assert.equal(cups.length,3);assert.equal(new Set(cups.map(o=>o.geometry)).size,1);
  const traces=all.filter(o=>o.name==='pv-busbar-traces');assert.equal(traces.length,3);assert.equal(new Set(traces.map(o=>o.geometry)).size,1);assert.equal(new Set(traces.map(o=>o.instanceMatrix)).size,3);
});
test('geometry caches belong to one model and never couple independent scene lifetimes',()=>{
  const first=model(),second=model(),owned=new Set(meshes(first.group).map(o=>o.geometry));assert.ok(meshes(second.group).every(o=>!owned.has(o.geometry)));
});
test('compaction never mutates or disposes live shared source buffers and keeps the original output complexity',()=>{
  const m=model(),material=new T.MeshStandardMaterial({vertexColors:true});material.onBeforeCompile=function(){};snow(T,m,material);
  const source=new Map();for(const o of meshes(m.group))if(!source.has(o.geometry))source.set(o.geometry,bytes(o.geometry.attributes.position.array).slice());
  const cups=m.cups.children.filter(o=>o.isMesh&&o.geometry.type==='SphereGeometry');let disposed=0;cups[0].geometry.addEventListener('dispose',()=>disposed++);
  const stats=batch.compact(T,m.group,{exclude:[m.cups]});assert.equal(stats.before,180);assert.equal(stats.after,39);assert.equal(stats.trianglesBefore,stats.trianglesAfter);assert.equal(disposed,0);
  for(const [geometry,original]of source)assert.deepEqual(bytes(geometry.attributes.position.array),original);
  m.group.updateMatrixWorld(true);const before=cups[0].getWorldPosition(new T.Vector3());m.cups.rotation.y=.7;m.group.updateMatrixWorld(true);assert.ok(cups[0].getWorldPosition(new T.Vector3()).distanceTo(before)>.1);
});
