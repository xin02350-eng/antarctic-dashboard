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
function calendar(rows,selectedDay,station='a01',lang='zh',historyBook=require('../js/instrument-history.js')){
  const ctx=vm.createContext({D,rows,station,selectedDay,client:{},lang,historyBook,esc:String,url:v=>'./'+v,
    t:(zh,en)=>lang==='zh'?zh:en,localize:pair=>pair[lang==='zh'?0:1]});
  vm.runInContext(block('trialLabel','periodRibbon')+block('samplingCalendar','analysis'),ctx);
  return ctx.samplingCalendar(D.summary(rows,station));
}
test('calendar is independent from analysis and its volume plot uses counts only on observed days',()=>{
  const html=calendar(D.normalize([record('2026-10-23 00:00:00',1,2),record('2026-10-27 16:00:00',1,2)]),'2026-10-26');
  assert.equal((html.match(/<rect /g)||[]).length,2);
  assert.equal((html.match(/<line class="service"/g)||[]).length,3);
  assert.match(html,/data-day="2026-10-26" data-marker="70\.0000%"/);
  assert.match(html,/left:70\.0000%/);
  assert.doesNotMatch(block('analysis','globe'),/samplingCalendar\(/);
  assert.match(block('analysis','globe'),/link\('calendar'/);
});
test('calendar explains every missing day without replacing the samples on either side of a service window',()=>{
  const rows=D.normalize(['2026-10-23','2026-10-27','2026-12-05'].map(day=>record(day+' 12:00:00',2,1)));
  const html=calendar(rows,'2026-11-16');
  assert.equal((html.match(/day-count level-0 service/g)||[]).length,41);
  assert.doesNotMatch(html,/采集间断|level-0 interruption/);
  for(const day of [24,25,26])assert.ok(html.includes('2026-10-'+day+' · 0 条记录 · 设备调试 ·'));
  assert.match(html,/2026-10-27 · 1 条记录 · 低温长测/);
  assert.equal((html.match(/day-count level-4/g)||[]).length,3);
  assert.match(html,/10\.24 – 10\.26/);assert.match(html,/10\.28 – 12\.04/);
  assert.match(html,/2026-11-16 · 0 条记录 · 设备升级调试 · 电路修订 · 四层板设计 · 新增三路光伏电流监测<\/output>/);
  assert.match(html,/data-phase="cycle">V0\.3 温度循环/);
  assert.match(html,/2026-12-05 · 1 条记录 · V0\.3 温度循环 · 恢复采集/);
  assert.doesNotMatch(html,/测站版本|V0\.4/);
  const other=calendar(rows,'2026-11-16','a02','en');
  assert.doesNotMatch(other,/Device testing|commissioning|V0\.3|PCB design|data-phase=/);
  assert.equal((other.match(/day-count level-0 interruption/g)||[]).length,41);
  assert.match(other,/3 days/);assert.match(other,/38 days/);
});
test('field start appears before telemetry arrives without changing the sampling window',()=>{
  const rows=D.normalize([record('2026-12-26 21:03:52',-30,1)]);
  const html=calendar(rows,null);
  assert.match(html,/1 \/ 1 天/);
  assert.match(html,/2026-12-27 · 野外测试与硬件升级<\/output>/);
  assert.match(html,/data-phase="field">12\.27 野外测试与硬件升级/);
  assert.doesNotMatch(html,/采集间断|2026-12-27 · 0 条记录/);
  assert.doesNotMatch(calendar(rows,null,'a02'),/野外测试/);
  const updated=calendar(D.normalize([...rows,record('2026-12-27 10:00:00',0,1)]),null);
  assert.match(updated,/2 \/ 2 天/);
  assert.match(updated,/2026-12-27 · 1 条记录 · 野外测试与硬件升级/);
  assert.doesNotMatch(updated,/trial-start/);
});
test('a backfill inside maintenance wins over an annotation and splits the displayed range',()=>{
  const rows=D.normalize(['2026-11-13','2026-11-16','2026-11-19'].map(day=>record(day+' 01:00:00',2,1)));
  const html=calendar(rows,'2026-11-16','a01','en');
  assert.match(html,/11\.14 – 11\.15/);assert.match(html,/11\.17 – 11\.18/);
  assert.match(html,/2026-11-16 · 1 record · Circuit revision · Four-layer PCB design/);
  assert.equal((html.match(/day-count level-0 service/g)||[]).length,4);
});
test('a calendar spans leap day and displays the exact number of records on days without readings',()=>{
  const rows=D.normalize([record('2024-02-28 13:00:00',-5,1),record('2024-03-01 10:10:00',0,1)]);
  const html=calendar(rows,'2024-02-29');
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
test('archive window covers all rows, keeps maintenance separate and preserves anchors on updates',()=>{
  const context=vm.createContext({D,client:{},station:'a01',lang:'zh',historyBook:require('../js/instrument-history.js'),
    localize:p=>p[0],mode:String,date:String,esc:String,t:s=>s,tableRenderJob:null});
  vm.runInContext(block('tableRows','renderTable'),context);
  const rows=D.normalize(Array.from({length:2000},(_,i)=>record(new Date(Date.UTC(2026,11,5,0,i)).toISOString(),i,1))
    .concat(record('2026-10-27 20:49:19',-1,2)));
  const body={},attrs={},listeners={},scroll={style:{setProperty(){}},classList:{add(){}},scrollTop:0,clientHeight:432,
    addEventListener(name,fn){listeners[name]=fn;},removeEventListener(name){delete listeners[name];}};
  const table={setAttribute(k,v){attrs[k]=v;},tBodies:[body]},state={allowed:rows,station:'a01'};
  context.windowedArchive(scroll,table,state,['t']);
  assert.equal(attrs['aria-rowcount'],'2003');
  for(let i=0;i<rows.length;i++){
    const {start,end}=context.archiveSlice(state.entries.length,i*48,432,48);
    assert.ok(start<=i&&end>=Math.min(state.entries.length,i+9)&&end-start<=105);
  }
  scroll.scrollTop=1990*48;listeners.scroll();
  assert.match(body.innerHTML,/设备升级调试/);
  assert.match(body.innerHTML,/aria-rowindex="2003"><th scope="row">2026-10-27 20:49:19/);
  assert.doesNotMatch(body.innerHTML,/aria-rowindex="2"/);
  context.tableRenderJob();assert.equal(listeners.scroll,undefined);
  const next={allowed:[record('2026-12-15 00:00:00',1,1),...rows],station:'a01'};
  context.windowedArchive(scroll,table,next,['t'],state);
  // A new reading and the gap before it both precede the original anchor.
  assert.equal(scroll.scrollTop,1992*48);
  assert.equal(next.allowed[next.entries[scroll.scrollTop/48]],rows[1990]);
  context.tableRenderJob();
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
  const ctx=vm.createContext({D,rows,station:'a01',lang:'zh',range:'100',compareKey:'j',fieldPause:()=>false,charts:[],chartStates:new WeakMap(),
    $:()=>canvas,window:{Chart:true,ExpeditionCharts:charts},Chart:class{constructor(_,config){result=config;}}});
  vm.runInContext(block('referenceFor','comparisonControl')+block('drawChart','mapLoadState'),ctx);
  ctx.drawChart('signalChart',defs[2],rows);
  assert.equal(result.options.scales.x.type,'linear');
  assert.deepEqual(Array.from(result.data.datasets[0].data),[1,2,null,3]);
  assert.deepEqual(Array.from(result.data.datasets[1].data),[0,null,null,-5]);
  assert.equal(ctx.referenceFor(defs[7],defs),undefined);
  assert.equal(ctx.referenceFor(defs[3],defs).key,'k');
});
