'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),{performance}=require('node:perf_hooks'),assert=require('node:assert/strict'),D=require('../js/expedition-data.js');
const raw=fs.readFileSync(require('node:path').join(__dirname,'../data.json')),input=JSON.parse(raw);
function baseline(data){return data.filter(row=>row&&Number.isFinite(D.time(row.time))&&!['2026-09-03 20:43','2026-09-03 20:37','2026-09-03 20:27'].some(x=>row.time.startsWith(x))).map((row,order)=>({...row,_order:order})).sort((a,b)=>D.time(b.time)-D.time(a.time)||b._order-a._order);}
assert.equal(JSON.stringify(baseline(input)),JSON.stringify(D.normalize(input)));
function median(fn){const samples=[];for(let i=0;i<25;i++){const start=performance.now();fn(input);if(i>2)samples.push(performance.now()-start);}return samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)];}
const feed=fs.readFileSync(require('node:path').join(__dirname,'../assets/observations/a01.latest.json'));
console.log(JSON.stringify({records:input.length,baselineMedianMs:median(baseline),optimizedMedianMs:median(D.normalize),fullBytes:raw.length,feedBytes:feed.length,fullGzip:zlib.gzipSync(raw).length,feedGzip:zlib.gzipSync(feed).length}));
