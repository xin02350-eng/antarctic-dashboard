'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const D=require('../js/expedition-data.js'),createLoader=require('../js/observation-loader.js'),{build}=require('../scripts/build-observation-feeds.cjs');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8'),lifecycle=source.slice(source.indexOf('  function requiresHistory()'),source.indexOf('  function readRoute()'));
function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'dms-analysis-feed-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const raw=Array.from({length:145},(_,i)=>({time:new Date(Date.UTC(2026,10,1)+i*60000).toISOString(),mode:i===0?'S':i===4?'E':'N',...(i%2?{j:0,k:null}:{t:i,h:0}),...(i%3?{v:'',a:0}:{}),...(i%4?{l:0,s:'0'}:{}),...(i%5?{wind:0,b:i,d:0}:{}),...(i===1?{x:-70,y:75,n:9}:{})}));
  for(const file of Object.values(D.sources))fs.writeFileSync(path.join(root,file),JSON.stringify(raw));build(root);
  return {raw,feed:JSON.parse(fs.readFileSync(path.join(root,'assets/observations/a01.latest.json'))),root};
}
test('public A01 excludes the replayed sample but retains subsequent readings and other nodes',t=>{
  const {root}=fixture(t);
  const sample={time:'2026-12-26 22:45:10',t:-11.63},later={time:'2026-12-27 12:30:00',t:0};
  for(const file of Object.values(D.sources))fs.writeFileSync(path.join(root,file),JSON.stringify([sample,later]));
  require('../scripts/build-observation-feeds.cjs').buildPublic(root);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,D.sources.a01))),[later]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,D.sources.a02))),[sample,later]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root,'assets/observations/a01.latest.json'))).summary.total,1);
});
function harness(f){
  const requests=[],renders=[],loader=createLoader(async file=>{requests.push(file);return new Response(JSON.stringify(file.includes('latest')?f.feed:f.raw));},D);
  const context=vm.createContext({window:{ObservationLoader:loader},D,client:null,active:'analysis',station:'a01',range:'100',rows:[],status:'loading',generation:0,controller:null,AbortController,setTimeout,clearTimeout,networkRows:{},presentation:null,refreshing:false,
    sameObservationPayload:(a,b)=>a===b,drawVisibleCharts(){},syncRecordMaintenance(){},render(){if(context.status==='ready')renders.push(context.rows);}});
  vm.runInContext(lifecycle,context);return {context,requests,renders};
}
test('full-data coverage metadata preserves the original eight group definitions for every station',async t=>{
  const f=fixture(t),full=D.normalize(f.raw);
  for(const station of Object.keys(D.sources)){
    const feed=JSON.parse(fs.readFileSync(path.join(f.root,'assets/observations',station+'.latest.json'))),latest=await createLoader(async()=>new Response(JSON.stringify(feed)),D).read(station);
    const keys=[[station==='a01'?'j':'t','k'],[station==='a01'?'t':'j','h'],[station==='a01'?'l':'s'],['v','a'],['x','y'],['wind'],['b'],['d']];
    const expected=keys.map(group=>full.filter(row=>group.some(key=>D.valid(row[key]))).length);
    assert.deepEqual(D.analysisGroups(station).map(group=>group.keys),keys);assert.deepEqual(D.groupCoverage(latest,station),expected);assert.deepEqual(D.groupCoverage(full,station),expected);
    const summary=D.summary(latest,station),original=D.summary(full,station);for(const key of ['total','days','channels','soc','voltage','first','firstS','firstE','gps','coverage'])assert.deepEqual(summary[key],original[key]);
    const copy=D.groupCoverage(latest,station);copy[0]=-1;assert.deepEqual(D.groupCoverage(latest,station),expected);
  }
});
test('analysis displays complete statistics directly from the latest feed without a full-history request',async t=>{
  const f=fixture(t),h=harness(f);await h.context.load();assert.deepEqual(h.requests,['./assets/observations/a01.latest.json']);assert.equal(h.context.rows.length,100);
  assert.equal(D.summary(h.context.rows,'a01').total,145);assert.deepEqual(D.groupCoverage(h.context.rows,'a01'),D.groupCoverage(D.normalize(f.raw),'a01'));
});
test('older or invalid coverage metadata falls back to complete source statistics before display',async t=>{
  const f=fixture(t);for(const metadata of [undefined,[],[1,2],Array(8).fill(-1),Array(8).fill(146),Array(8).fill(.5)]){
    if(metadata===undefined)delete f.feed.summary.groupCoverage;else f.feed.summary.groupCoverage=metadata;
    const h=harness(f);await h.context.load();assert.deepEqual(h.requests,['./assets/observations/a01.latest.json','./data.json']);assert.equal(h.context.rows.length,145);assert.equal(h.renders.length,1);
  }
});
test('revalidating changed historical coverage refreshes statistics even when newest records are identical',async t=>{
  const f=fixture(t);let calls=0;const loader=createLoader(async()=>{const feed=JSON.parse(JSON.stringify(f.feed));if(calls++)feed.summary.groupCoverage[0]--;return new Response(JSON.stringify(feed));},D);
  const first=await loader.read('a01'),next=await loader.read('a01');assert.notEqual(first,next);assert.deepEqual(first.map(r=>r.time),next.map(r=>r.time));assert.equal(D.groupCoverage(next,'a01')[0],D.groupCoverage(first,'a01')[0]-1);
});
