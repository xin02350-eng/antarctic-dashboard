'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dest=path.resolve(process.argv[2]);
assert.notEqual(dest,root);
for(const name of ['a01','a02','a03']){
 const file='data'+(name==='a01'?'':name.slice(1))+'.json';
 const feed=JSON.parse(fs.readFileSync(path.join(root,'assets/observations',name+'.latest.json')));
 assert.equal(feed.station,name);
 assert.equal(feed.source,file);
 assert.ok(Array.isArray(feed.records)&&feed.records.length<=100);
 for(const r of feed.records)assert.ok(Object.keys(r).every(k=>['time','mode','t','j','h','k','l','s','a','v','b','wind','d'].includes(k)));
 assert.ok(feed.summary.trend.every(p=>/ (00|04|08|12|16|20):00:00$/.test(p.time)&&!('x' in p||'y' in p||'g' in p)));
 assert.equal(new Set(feed.summary.trend.map(p=>p.time)).size,feed.summary.trend.length);
 assert.equal(feed.summary.dailyCounts.reduce((a,p)=>a+p[1],0),feed.summary.total);
 fs.writeFileSync(path.join(dest,file),JSON.stringify(feed.records));
}
