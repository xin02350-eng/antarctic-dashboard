'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),T=require('../assets/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
function environment(terrainSegments){
  let hypotCalls=0,partitionHypotCalls=0,partitionStarted=false;const math=Object.create(Math);math.hypot=(...args)=>{hypotCalls++;if(partitionStarted)partitionHypotCalls++;return Math.hypot(...args);};
  class PlaneGeometry extends T.PlaneGeometry{computeVertexNormals(){const result=super.computeVertexNormals();if(this.parameters.width===300&&this.parameters.height===300)partitionStarted=true;return result;}}
  const module={exports:{}};vm.runInNewContext(source,{module,Math:math,globalThis:{}});
  const env=module.exports.create({...T,PlaneGeometry,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{tier:'balanced',terrainSegments},setTimeout:()=>0,clearTimeout(){}});
  return {env,hypotCalls,partitionHypotCalls};
}
function originalSplit(positions,indices){
  const core=[],apron=[];
  for(let i=0;i<indices.length;i+=3){
    let outside=false;
    for(let corner=0;corner<3;corner++){
      const vertex=indices[i+corner];
      if(Math.hypot(positions.getX(vertex),positions.getZ(vertex))>35)outside=true;
    }
    (outside?apron:core).push(indices[i],indices[i+1],indices[i+2]);
  }
  return {core,apron};
}
test('terrain partition retains every original triangle and its order at all quality and clamped grid sizes',()=>{
  for(const requested of [0,32,64,80,96,96.5,128,160,192,224,256,undefined]){
    const {env}=environment(requested),core=env.group.getObjectByName('displaced-sastrugi-foreground'),apron=env.group.getObjectByName('distant-snow-transition');
    const segments=Math.min(224,Math.max(64,requested||192)),original=new T.PlaneGeometry(300,300,segments,segments);
    const expected=originalSplit(core.geometry.attributes.position,original.index.array);
    assert.deepEqual(core.geometry.index.array,Uint16Array.from(expected.core),String(requested)+' core');
    assert.deepEqual(apron.geometry.index.array,Uint16Array.from(expected.apron),String(requested)+' apron');
    assert.equal(core.geometry.index.count+apron.geometry.index.count,original.index.count);
    for(const name of ['position','normal','uv'])assert.equal(core.geometry.attributes[name],apron.geometry.attributes[name]);
    assert.equal(core.material.transparent,false);assert.equal(core.material.depthWrite,true);assert.equal(core.receiveShadow,true);
    assert.equal(apron.material.transparent,true);assert.equal(apron.material.depthWrite,false);
  }
});
test('terrain partition evaluates radius once per shared vertex while saturated heights skip redundant radii',()=>{
  for(const segments of [64,96,192,224]){
    const {env,hypotCalls,partitionHypotCalls}=environment(segments),positions=env.group.getObjectByName('displaced-sastrugi-foreground').geometry.attributes.position;
    assert.equal(partitionHypotCalls,positions.count,'partition classification still evaluates every shared vertex exactly once');
    assert.ok(hypotCalls<positions.count*2,'saturated height samples no longer add unnecessary radius work');
    assert.ok(positions.count<segments*segments*6/5,'at least fivefold fewer partition radius evaluations');
  }
});
