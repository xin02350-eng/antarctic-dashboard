'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),T=require('../assets/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
function candidate(requested){
  let powers=0;const math=Object.create(Math);math.pow=(x,p)=>{if(p===1.6)powers++;return Math.pow(x,p);};
  const module={exports:{}};vm.runInNewContext(source,{module,Math:math,globalThis:{}});const api=module.exports;
  const env=api.create({...T,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{tier:'balanced',terrainSegments:requested},setTimeout:()=>0,clearTimeout(){}});
  return {geometry:env.group.getObjectByName('displaced-sastrugi-foreground').geometry,api,powers};
}
function original(requested,heightAt){
  const segments=Math.min(224,Math.max(64,requested||192)),geometry=new T.PlaneGeometry(300,300,segments,segments);geometry.rotateX(-Math.PI/2);
  const positions=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<positions.count;i++){
    let x=positions.getX(i),z=positions.getZ(i);x=Math.sign(x)*150*Math.pow(Math.abs(x)/150,1.6);z=Math.sign(z)*150*Math.pow(Math.abs(z)/150,1.6);
    positions.setXYZ(i,x,heightAt(x,z),z);uv.setXY(i,x/220+.5,z/220+.5);
  }
  geometry.computeVertexNormals();return geometry;
}
test('axis cache retains every Float32 position, UV and normal byte across quality/clamped/fractional grids',()=>{
  for(const requested of [0,32,64,80,96,96.5,128,160,192,224,256,undefined]){
    const c=candidate(requested),expected=original(requested,c.api.heightAt);
    for(const name of ['position','uv','normal'])assert.deepEqual(Buffer.from(c.geometry.attributes[name].array.buffer),Buffer.from(expected.attributes[name].array.buffer),String(requested)+' '+name);
  }
});
test('nonlinear coordinate powers are evaluated twice per axis rather than twice per vertex',()=>{
  for(const requested of [64,96,128,192,224]){const c=candidate(requested),count=c.geometry.attributes.position.count;assert.equal(c.powers,2*Math.sqrt(count));assert.ok(c.powers<count/20);}
});
