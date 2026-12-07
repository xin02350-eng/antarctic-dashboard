'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('../assets/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
const shortcut='var blend = Math.abs(x) >= 3.5 || Math.abs(z) >= 3.5 ? 1 : Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.5) / 3));';
const original='var r = Math.hypot(x, z), blend = Math.min(1, Math.max(0, (r - 0.5) / 3));';
assert.ok(source.includes(shortcut));
function load(text=source,math=Math){const module={exports:{}};vm.runInNewContext(text,{module,Math:math,globalThis:{}});return module.exports;}
const baseline=()=>load(source.replace(shortcut,original));

test('terrain blend preserves original double heights at transition edges, distant samples and nonfinite inputs',()=>{
  const before=baseline(),after=load(),edges=[-Infinity,-150,-3.5000000000000004,-3.5,-3.4999999999999996,-.5,-Number.MIN_VALUE,-0,0,Number.MIN_VALUE,.5,3.4999999999999996,3.5,3.5000000000000004,150,Infinity,NaN];
  for(const x of edges)for(const z of edges)assert.equal(after.heightAt(x,z),before.heightAt(x,z));
  for(let i=0;i<30000;i++){const x=(i*13.417)%600-300,z=(i*7.173)%600-300;assert.equal(after.heightAt(x,z),before.heightAt(x,z));}
});
test('only provably saturated axis bounds skip hypot while interior and diagonal transitions keep the original operation',()=>{
  let calls=0;const math=Object.create(Math);math.hypot=(...values)=>{calls++;return Math.hypot(...values);};const api=load(source,math),before=baseline();
  for(const [x,z] of [[3.5,0],[-3.5,0],[0,3.5],[0,-3.5],[150,150],[-150,-150]])assert.equal(api.heightAt(x,z),before.heightAt(x,z));assert.equal(calls,0);
  for(const [x,z]of [[0,0],[.5,0],[3.4999999999999996,0],[2.5,2.5],[-2.5,-2.5]])assert.equal(api.heightAt(x,z),before.heightAt(x,z));assert.equal(calls,5);
});
test('all original terrain position, normal, UV and split-index bytes remain identical across render tiers',()=>{
  for(const segments of [64,96,128,192,224]){
    const before=baseline(),after=load(),three={...T,TextureLoader:class{load(){return new T.Texture();}}};
    const create=api=>api.create(three,{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{tier:'balanced',terrainSegments:segments},setTimeout:()=>0,clearTimeout(){}});
    const a=create(before),b=create(after);
    for(const name of ['displaced-sastrugi-foreground','distant-snow-transition']){const x=a.group.getObjectByName(name).geometry,y=b.group.getObjectByName(name).geometry;for(const key of ['position','normal','uv'])assert.deepEqual(Buffer.from(y.attributes[key].array.buffer),Buffer.from(x.attributes[key].array.buffer),segments+' '+name+' '+key);assert.deepEqual(Buffer.from(y.index.array.buffer),Buffer.from(x.index.array.buffer));}
  }
});
