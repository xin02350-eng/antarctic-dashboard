const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const environment=require('../js/polar-environment.js');
function originalNoise(x,z){let ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);const hash=(a,b)=>{let n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};const a=hash(ix,iz)*(1-fx)+hash(ix+1,iz)*fx,b=hash(ix,iz+1)*(1-fx)+hash(ix+1,iz+1)*fx;return a*(1-fz)+b*fz;}
test('cached noise values are bit-identical near the instrument, at cache boundaries and in the distance',()=>{
  for(let i=0;i<15000;i++){
    const x=i%3?(i*13.41)%200-100:(i*43.71)%4000-2000,z=i%3?(i*7.17)%200-100:(i*34.39)%4000-2000;
    assert.equal(environment.noise(x,z),originalNoise(x,z));
  }
});
test('repeated nearby lattice cells eliminate sine evaluations while distant cells remain uncached',()=>{
  let calls=0;const math=Object.create(Math);math.sin=value=>{calls++;return Math.sin(value);};
  const module={exports:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8'),{module,Math:math,globalThis:{}});
  for(let i=0;i<200;i++)assert.equal(module.exports.noise(1+i/1000,2.25+i/1000),originalNoise(1+i/1000,2.25+i/1000));
  assert.equal(calls,4);module.exports.noise(1000.25,1000.25);module.exports.noise(1000.25,1000.25);assert.equal(calls,12);
});
