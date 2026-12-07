'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
const current='var blend = Math.abs(x) >= 3.5 || Math.abs(z) >= 3.5 ? 1 : Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.5) / 3));';
assert.ok(source.includes(current));const previous=source.replace(current,'var r = Math.hypot(x, z), blend = Math.min(1, Math.max(0, (r - 0.5) / 3));');
function load(text){const module={exports:{}};vm.runInNewContext(text,{module,Math,Float64Array,Uint8Array,globalThis:{}});return module.exports;}
const axes=Array.from({length:193},(_,i)=>{const x=150-i*300/192;return Math.sign(x)*150*Math.pow(Math.abs(x)/150,1.6);});let checksum=0;
function terrain(api){for(const x of axes)for(const z of axes)checksum+=api.heightAt(x,z);}
function drifting(api){for(let i=0;i<120000;i++)checksum+=api.heightAt((i*13.417)%44-22,(i*7.173)%44-22);}
const before=load(previous),after=load(source);terrain(before);terrain(after);drifting(before);drifting(after);
const results={coldTerrain:{before:[],after:[]},warmDrift:{before:[],after:[]}};
for(let pass=0;pass<7;pass++)for(const label of (pass%2?['after','before']:['before','after'])){let api=load(label==='before'?previous:source),start=performance.now();terrain(api);results.coldTerrain[label].push(performance.now()-start);api=label==='before'?before:after;start=performance.now();drifting(api);results.warmDrift[label].push(performance.now()-start);}
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
console.log(JSON.stringify({node:process.version,terrainSamples:193*193,driftSamples:120000,results,medians:Object.fromEntries(Object.entries(results).map(([key,pair])=>[key,{before:median(pair.before),after:median(pair.after)}])),checksumFinite:Number.isFinite(checksum)},null,2));
