'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const D=require('../js/expedition-data.js'),charts=require('../js/expedition-charts.js');
const createLoader=require('../js/observation-loader.js');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8');
const block=(a,b)=>source.slice(source.indexOf('  function '+a+'('),source.indexOf('  function '+b+'('));
const record=(time,t,j)=>({time,t,j});
test('daily counts preserve recorded dates, exclusions and duplicate samples across calendar boundaries',()=>{
  const rows=D.normalize([
    record('2026-09-03 20:43:00',20,21),record('2026-09-30 23:59:59',-1,1),
    record('2026-10-01 00:00:00',2,3),record('2026-10-01 00:00:00',4,5)
  ]);
  assert.deepEqual(D.dailyCounts(rows,'a01'),[['2026-09-30',1],['2026-10-01',2]]);
  assert.deepEqual(D.dailyCounts([],'a03'),[]);
});
test('a calendar spans leap day and displays the exact number of records on days without readings',()=>{
  const rows=D.normalize([record('2024-02-28 13:00:00',-5,1),record('2024-03-01 10:10:00',0,1)]);
  const ctx=vm.createContext({D,rows,station:'a01',selectedDay:'2024-02-29',client:{},lang:'zh',t:zh=>zh});
  vm.runInContext(block('samplingCalendar','analysis'),ctx);
  const html=ctx.samplingCalendar(D.summary(rows,'a01'));
  assert.match(html,/2 \/ 3 天/);assert.match(html,/2024-02-29 · 0 条记录/);
  assert.equal((html.match(/tabindex="0"/g)||[]).length,1);
});
test('optional calendar errors cannot suppress the latest readings or trigger a full archive fetch',async()=>{
  const latest=record('2026-02-28 00:00:00',0,-2);
  for(const dailyCounts of [undefined, [['2026-02-28',1]], [['2026-02-31',2]], [['2026-02-28',-1]]]){
    let requests=0;
    const read=createLoader(async()=>{requests++;return new Response(JSON.stringify({
      formatVersion:1,station:'a01',source:D.sources.a01,records:[latest],summary:{total:2,first:latest,latest,dailyCounts}
    }));},D);
    const rows=await read.read('a01');
    assert.equal(requests,1);assert.equal(rows[0].t,0);assert.equal(D.dailyCounts(rows,'a01'),null);
  }
});
test('data export uses the active access gate, omits derived fields and preserves zero and negative readings',async()=>{
  const rows=D.normalize(Array.from({length:118},(_,i)=>record(new Date(1700000000000+i*600000).toISOString(),-i,0)));
  let file,unlocked=false,downloaded;
  const context=vm.createContext({D,rows,station:'a01',status:'ready',Blob,
    window:{DMS_TELEMETRY_ACCESS:{visibleRows:rows=>unlocked?rows:rows.slice(0,100)}},
    document:{body:{appendChild(){}},createElement:()=>({click(){downloaded=this.download;},remove(){}})},
    URL:{createObjectURL:blob=>{file=blob;return 'blob:mock';},revokeObjectURL(){}},setTimeout(){}});
  vm.runInContext(block('csvRecords','recordMaintenance'),context);
  context.exportRecords();const text=await file.text();
  assert.equal(text.split('\r\n').length,101);assert.ok(downloaded.endsWith('-100.csv'));
  assert.ok(text.includes('"-117"'));assert.ok(text.includes('"0"'));assert.doesNotMatch(text,/_order|maintenance/);
  unlocked=true;context.exportRecords();assert.equal((await file.text()).split('\r\n').length,119);
  assert.ok(context.csvRecords([{time:'test',t:'=2+2',j:'a,b"c'}],['t','j']).includes('"\'=2+2","a,b""c"'));
});
test('temperature comparison uses actual time, shared gap boundaries and independent nulls',()=>{
  const rows=D.normalize([record('2026-01-01 00:00:00',1,0),record('2026-01-02 00:00:00',2,null),record('2026-01-10 00:00:00',3,-5)]);
  const canvas={setAttribute(){}},defs=D.channels('a01');let result;
  const ctx=vm.createContext({D,rows,station:'a01',lang:'zh',range:'100',compareKey:'j',charts:[],chartStates:new WeakMap(),
    $:()=>canvas,window:{Chart:true,ExpeditionCharts:charts},Chart:class{constructor(_,config){result=config;}}});
  vm.runInContext(block('referenceFor','comparisonControl')+block('drawChart','mapLoadState'),ctx);
  ctx.drawChart('signalChart',defs[2],rows);
  assert.equal(result.options.scales.x.type,'linear');
  assert.deepEqual(Array.from(result.data.datasets[0].data),[1,2,null,3]);
  assert.deepEqual(Array.from(result.data.datasets[1].data),[0,null,null,-5]);
  assert.equal(ctx.referenceFor(defs[7],defs),undefined);
  assert.equal(ctx.referenceFor(defs[3],defs).key,'k');
});
