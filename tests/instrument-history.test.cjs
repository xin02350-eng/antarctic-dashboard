'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const book=require('../js/instrument-history.js');

test('archived breadboard temperatures and PCB discharge use separate intervals',()=>{
  assert.equal(book.benchDays.reduce((n,d)=>n+d[1],0),476);
  assert.equal(book.benchDays.reduce((n,d)=>n+d[2],0),451);
  assert.equal(Math.min(...book.benchDays.map(d=>d[3]).filter(Number.isFinite)),-30.8);
  assert.deepEqual(book.benchDays.at(-1),['08-04',11,0,null,null]);
  const D=require('../js/expedition-data.js'),rows=D.normalize(require('../data.json'));
  const run=rows.filter(r=>r.time<'2026-10-22'&&D.chargeAt(rows,'a01',r)!=null);
  assert.equal(run.length,15079);
  const ms=r=>Date.parse(r.time.replace(' ','T')+'Z');
  assert.equal(((ms(run[0])-ms(run.at(-1)))/86400000).toFixed(2),'56.75');
  assert.equal(Math.min(...run.map(r=>r.t).filter(Number.isFinite)),-31.3);
});
test('V0.3 has cold charging and store-and-forward, V0.4 remains a modular concept',()=>{
  const [,,pcb,modular]=book.versions;
  assert.deepEqual(pcb.events.slice(0,2).map(e=>e[1][0]),['低温供电','数据补发']);
  assert.match(pcb.events[0][2][0],/钛酸锂/);
  assert.match(pcb.events[1][2][0],/恢复通信后补发/);
  assert.equal(modular.date[0],'探索中');
  assert.equal(modular.name[0],'模块化设计');
  assert.doesNotMatch(JSON.stringify(modular),/钛酸锂|数据补发/);
  assert.equal(book.periods.some(p=>p.prototype==='V0.4'),false);
});
test('the four prototype studies rebuild from the illustration sources',()=>{
  require('node:child_process').execFileSync(process.execPath,[require.resolve('../scripts/build-revision-studies.cjs'),'--check']);
});
test('daily low trace skips missing days and preserves zeroes and isolated points',()=>{
  const vm=require('node:vm'),source=require('node:fs').readFileSync(require.resolve('../js/expedition-app.js'),'utf8');
  const ctx=vm.createContext({date:String,n:(x,d)=>x.toFixed(d),t:zh=>zh});
  vm.runInContext(source.slice(source.indexOf('  function temperatureTrace('),source.indexOf('  function trialPanel(')),ctx);
  const rows=[['2026-12-05',0],['2026-12-06',null],['2026-12-07',-20],['2026-12-07',-30],['2026-12-08',-29]].map(([time,t])=>({time,t})).reverse();
  const summaries=book.summarize(rows,'a01'),cycle=summaries.find(p=>p.id==='cycle');
  assert.deepEqual(cycle.dailyLows,[['2026-12-05',0],['2026-12-07',-30],['2026-12-08',-29]]);
  const markup=ctx.temperatureTrace(cycle);
  assert.match(markup,/M4\.00 7\.00M225\.33 55\.00L336\.00/);
  assert.match(markup,/-30\.00/);
  assert.equal(ctx.temperatureTrace(summaries.find(p=>p.id==='revision')),'');
  assert.equal(ctx.temperatureTrace({low:cycle.low}),'');
});

test('trial low uses the first measured minimum, never missing readings',()=>{
  const rows=[['2026-12-05',null],['2026-12-06',''],['2026-12-08',2],['2026-12-09','0'],['2026-12-10',0],['2027-01-01',-90]].map(([time,t])=>({time,t})).reverse();
  const summary=book.summarize(rows,'a01');
  assert.equal(summary[2].low,null);
  assert.deepEqual(summary[3].low,{time:'2026-12-09',value:0});
});

test('derived watts require simultaneous voltage and signed current in mA',()=>{
  assert.equal(book.power({v:'13.62',a:39}),.53118);
  assert.equal(book.power({v:12,a:-39}),-.468);
  assert.equal(book.power({v:12,a:0}),0);
  for(const a of [undefined,null,'','  ',false,'NA',NaN,Infinity]){
    assert.equal(book.power({v:12,a}),null);
    assert.equal(book.power({v:a,a:4}),null);
  }
});

test('station calendar partitions include the start, exclude the end and preserve empty months',()=>{
  const rows=[
    ['2026-08-24',20],['2026-08-25',10],['2026-08-31 23:59:59',30],
    ['2026-09-01 00:00:00',12],['2026-09-02',null],['2026-10-31',0],
    ['2026-12-01',-25],['2027-01-01',10]
  ].map(([time,a])=>({time,v:10,a})).reverse();
  assert.deepEqual(book.summarize(rows,'a01').map(x=>[x.id,x.total,x.n,x.median,x.version]),[
    ['assembly',2,2,.2,null],['endurance',3,2,.06,null],
    ['revision',0,0,null,null],['cycle',1,1,-.25,null],['field',1,1,.1,null]
  ]);
  assert.equal(book.period('a01','2026-11-01').id,'revision');
  assert.equal(book.period('a01','2026-12-26 23:59:59').id,'cycle');
  assert.equal(book.period('a01','2026-12-27 00:00:00').id,'field');
  assert.equal(book.period('a01','2026-12-27').prototype,undefined);
  assert.equal(book.period('a02','2026-11-01'),undefined);
  assert.deepEqual(book.summarize(rows,'a02'),[]);
});

test('field work starts at midnight Beijing time and does not relabel old observations',()=>{
  const start=Date.parse('2026-12-27T00:00:00+08:00');
  assert.equal(book.currentTrial('a01',start-1),null);
  assert.equal(book.currentTrial('a01',start).id,'field');
  assert.equal(book.currentTrial('a02',start),null);
  assert.equal(book.period('a01','2026-12-26 22:45:10').id,'cycle');
});

test('prototype trials and design dates never assign a station revision',()=>{
  const time='2026-12-17 12:00:00';
  assert.equal(book.period('a01',time).prototype,'V0.3');
  assert.equal(book.lookup('a01',time),null);
  assert.equal(book.lookup('a01','2026-03-26'),null);
  const register=[{station:'a01',start:'2026-12-17',end:'2026-12-18',version:'test-a'}];
  assert.equal(book.lookup('a01',time,register),'test-a');
  assert.equal(book.lookup('a02',time,register),null);
  assert.equal(book.lookup('a01','2026-12-18',register),null);
  register.push({station:'a01',start:'2026-12-17',version:'test-b'});
  assert.equal(book.lookup('a01',time,register),null);
});

test('daily comparisons require both days and use the median of individual products',()=>{
  const rows=[[1,30],[2,10],[4,20],[999,null]].map(([v,a])=>({time:'2026-09-07',v,a}));
  assert.deepEqual(book.powerCases(rows,'a01'),[]);
  const complete=rows.concat({time:'2026-09-08 01:15:00',v:1,a:-12});
  assert.deepEqual(book.powerCases(complete,'a01'),[[
    {day:'2026-09-07',n:3,v:2,a:20,p:.03},
    {day:'2026-09-08',n:1,v:1,a:-12,p:-.012}
  ]]);
  assert.deepEqual(book.powerCases(complete,'a03'),[]);
});

test('only the annotated maintenance window carries the commissioning label',()=>{
  const start='2026-10-27 20:49:19',end='2026-12-05 21:47:10';
  assert.match(book.gapReason('a01',start,end,'zh'),/设备升级调试/);
  assert.match(book.gapReason('a01',start,end,'en'),/commissioning/);
  assert.equal(book.gapReason('a02',start,end,'zh'),'采集间断');
  assert.equal(book.gapReason('a01',start,null,'en'),'Observation gap');
  assert.equal(book.gapReason('a01','2026-10-23',start,'zh'),'设备调试');
  assert.equal(book.gapReason('a01','2026-10-23',start,'en'),'Device testing');
  assert.equal(book.gapReason('a01','2026-10-22',start,'zh'),'采集间断');
});
