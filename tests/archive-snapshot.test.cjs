'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const D=require('../js/expedition-data.js'),createLoader=require('../js/observation-loader.js'),{build}=require('../scripts/build-observation-feeds.cjs');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8');
const lifecycle=source.slice(source.indexOf('  function requiresHistory()'),source.indexOf('  function readRoute()'));
const accessEvent=source.split('\n').find(line=>line.includes("window.addEventListener('anx:telemetryaccess'"));
function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'dms-archive-feed-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const raw=Array.from({length:135},(_,i)=>({time:new Date(Date.UTC(2026,10,1)+Math.floor(i/2)*60000).toISOString(),t:i,wind:0,mode:'N',...(i===0?{x:-70,y:75,n:9,early_only:0}:{})}));
  for(const [node,file]of Object.entries(D.sources))fs.writeFileSync(path.join(root,file),JSON.stringify(node==='a01'?raw:[]));build(root);
  return {raw,feed:JSON.parse(fs.readFileSync(path.join(root,'assets/observations/a01.latest.json')))};
}
function harness(f){
  const requests=[],renders=[],listeners={};let unlocked=false,ready;
  const loader=createLoader(async file=>{requests.push(file);return new Response(JSON.stringify(file.includes('latest')?f.feed:f.raw));},D);
  const context=vm.createContext({window:{DMS_TELEMETRY_ACCESS:{isUnlocked:()=>unlocked},ObservationLoader:loader,addEventListener:(name,fn)=>{listeners[name]=fn;}},D,client:null,active:'telemetry',station:'a01',range:'100',rows:[],status:'loading',generation:0,controller:null,AbortController,setTimeout,clearTimeout,networkRows:{},presentation:null,refreshing:false,
    sameObservationPayload:(a,b)=>a===b,drawVisibleCharts(){},syncRecordMaintenance(){},renderTable(){},finishSurfaces(){},
    render(){if(context.status==='ready'){renders.push({rows:context.rows,keys:D.tableKeys(context.rows,'a01'),total:D.summary(context.rows,'a01').total});ready?.();}}
  });vm.runInContext(lifecycle,context);vm.runInContext(accessEvent,context);
  return {context,requests,renders,unlock(){unlocked=true;return new Promise(resolve=>{ready=resolve;listeners['anx:telemetryaccess']();});},lock(){unlocked=false;listeners['anx:telemetryaccess']();}};
}
const publicRows=rows=>rows.map(({_order,...r})=>r);
test('locked archive uses the short feed with identical newest records, full columns and true count',async t=>{
  const f=fixture(t),full=D.normalize(f.raw),h=harness(f);await h.context.load();
  assert.deepEqual(h.requests,['./assets/observations/a01.latest.json']);assert.equal(h.context.rows.length,100);
  assert.deepEqual(publicRows(h.context.rows),publicRows(full.slice(0,100)));assert.deepEqual(D.tableKeys(h.context.rows,'a01'),D.tableKeys(full,'a01'));
  assert.ok(D.tableKeys(h.context.rows,'a01').includes('early_only'));assert.equal(h.renders.at(-1).total,135);
  const copy=D.tableKeys(h.context.rows,'a01');copy.pop();assert.deepEqual(D.tableKeys(h.context.rows,'a01'),D.tableKeys(full,'a01'));
});
test('password access event requests complete history and relocking restores the limited policy',async t=>{
  const f=fixture(t),h=harness(f);await h.context.load();await h.unlock();
  assert.equal(h.context.requiresHistory(),true);assert.equal(h.context.rows.length,135);assert.equal(D.isSnapshot(h.context.rows),false);assert.deepEqual(publicRows(h.context.rows),publicRows(D.normalize(f.raw)));
  assert.deepEqual(h.requests,['./assets/observations/a01.latest.json','./data.json']);h.lock();assert.equal(h.context.requiresHistory(),false);
});
test('previous feeds without full columns upgrade before displaying the archive',async t=>{
  const f=fixture(t);delete f.feed.summary.tableKeys;const h=harness(f);await h.context.load();
  assert.deepEqual(h.requests,['./assets/observations/a01.latest.json','./data.json']);assert.equal(h.context.rows.length,135);assert.equal(h.renders.length,1);assert.ok(h.renders[0].keys.includes('early_only'));
});
test('malformed columns fall back to the authoritative full endpoint',async t=>{
  const f=fixture(t);for(const columns of [['t','t'],['time'],['t',null],{}]){
    f.feed.summary.tableKeys=columns;const h=harness(f);await h.context.load();assert.equal(h.context.rows.length,135);assert.deepEqual(h.requests,['./assets/observations/a01.latest.json','./data.json']);
  }
});
test('analysis and extended trends continue to require full history while empty archives remain empty',async t=>{
  const f=fixture(t),h=harness(f);h.context.active='analysis';assert.equal(h.context.requiresHistory(),true);h.context.active='sensors';assert.equal(h.context.requiresHistory(),false);h.context.range='all';assert.equal(h.context.requiresHistory(),true);
  f.raw=[];f.feed.records=[];f.feed.summary={...D.summary([],'a01'),tableKeys:[]};const empty=harness(f);await empty.context.load();assert.deepEqual(empty.requests,['./assets/observations/a01.latest.json']);assert.equal(empty.renders.at(-1).total,0);
});
