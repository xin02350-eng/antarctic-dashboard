'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../js/expedition-data.js');
const loader=require('../js/observation-loader.js');
const near=(actual,expected)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
const start={time:'2026-12-05 21:47:10',g:'N',a:32.5,v:14.964};
const next={time:'2026-12-05 22:07:10',g:null,a:40,v:13.62};
const percent=charge=>100*(1-charge/3600000/34.920402556944445);

test('task-end integration includes the first task and sleep between tasks',()=>{
  for(const flag of [null,undefined,'O',0,'0','', 'N']){
    const rows=D.normalize([start,{...next,g:flag}]);
    const duration=flag==='N'?146:26;
    near(D.chargeAt(rows,'a01',rows[1]),percent(146*32.5));
    near(D.summary(rows,'a01').soc,percent(146*32.5+duration*40+(1200-duration)*18.005));
    assert.equal(D.summary(rows,'a02').soc,null);
    assert.equal('soc' in rows[0],false);
  }
});
test('no voltage fallback, no fresh full charge after missing samples, and a reported zero is valid',()=>{
  for(const data of [[next],[start,{...next,a:null}],[start,{...next,g:'unknown'}],
    [start,{...next,time:'2026-12-20 00:00:00'}],[start,{...next,time:start.time}],
    [start,{...next,a:-5}],[{...next,soc:150}]]){
    assert.equal(D.summary(D.normalize(data),'a01').soc,null);
  }
  assert.equal(D.summary(D.normalize([{...next,soc:0}]),'a02').soc,0);
});
test('the historical run and December restart use independent charge budgets',()=>{
  const rows=D.normalize(require('../data.json'));
  const samples=new Map(rows.map(r=>[r.time,D.chargeAt(rows,'a01',r)]));
  near(samples.get('2026-08-25 10:34:55'),99.99552872024788);
  near(samples.get('2026-10-08 21:55:26'),33.52453154894725);
  near(samples.get('2026-10-21 04:31:24'),0);
  assert.equal(samples.get('2026-10-27 20:49:19'),null);
  near(samples.get(start.time),percent(146*32.5));
  near(samples.get('2026-12-26 21:03:52'),73.35012768175046);
});
test('recent feed preserves the full-history integral and ignores obsolete voltage-based summaries',async()=>{
  const raw=Array.from({length:126},(_,i)=>({...next,time:new Date(Date.UTC(2026,11,5,21,47,10)+i*1200000).toISOString().slice(0,19).replace('T',' ')}));
  const all=D.normalize(raw), expected=D.summary(all,'a01');
  const feed={formatVersion:1,station:'a01',source:'data.json',records:raw.slice(-100),summary:{...expected,...D.chargeFeed(all,'a01')}};
  let calls=0;
  const read=()=>loader(async url=>{calls++;return new Response(JSON.stringify(url.includes('latest')?feed:raw));},D).read('a01');
  const recent=await read();
  assert.equal(calls,1);
  assert.equal(recent.length,100);
  near(D.summary(recent,'a01').soc,expected.soc);
  recent.forEach((r,i)=>near(D.chargeAt(recent,'a01',r),D.chargeAt(all,'a01',all[i])));
  delete feed.summary.chargeModel;
  feed.summary.soc=100;
  near(D.summary(await read(),'a01').soc,expected.soc);
  assert.equal(calls,3);
});
