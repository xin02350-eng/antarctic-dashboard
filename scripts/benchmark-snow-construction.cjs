/* CPU-only paired construction probe; never imported by the public site. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../assets/three.min.js'),mast=require('../js/polar-mast.js'),power=require('../js/polar-power.js');
const variants=['tests/fixtures/polar-snow-original.cjs','js/polar-snow.js'].map(file=>{const module={exports:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{module,Math,Float64Array,Uint8Array});return module.exports;});
const material=new T.MeshStandardMaterial(),materials=Object.fromEntries(['silver','dark','white','frost','cell','trace','rubber','blade','orange','glow'].map(key=>[key,material])),model=mast(T,materials,power);
const samples=[[],[]];
function run(index,save){const start=performance.now(),snow=variants[index](T,model,material),elapsed=performance.now()-start;if(save)samples[index].push(elapsed);snow.patches.forEach(p=>{p.parent.remove(p);p.geometry.dispose();});snow.group.parent.remove(snow.group);}
for(let i=0;i<8;i++){run(i%2,false);run(1-i%2,false);}
for(let i=0;i<20;i++){run(i%2,true);run(1-i%2,true);}
console.log(JSON.stringify(samples.map((values,i)=>({variant:i?'candidate':'original',medianMs:[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)],samples:values})),null,2));
