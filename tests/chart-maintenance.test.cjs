const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {gapIntervals,gapSeries,annotateGaps,finish,gapBands,gapLabelPositions}=require('../js/expedition-charts.js');
const day=86400000;
test('the field marker renders above short trends even without a historical phase strip',()=>{
  const text=[],ctx={save(){},restore(){},fillRect(){},measureText(){return {width:100}},fillText(label,x,y){text.push([label,y])}};
  for(const type of ['category','linear']){
    finish(false).beforeDatasetsDraw({ctx,chartArea:{top:32,bottom:200,left:20,right:420},scales:{x:{type}},options:{plugins:{polarOptics:{nextPhase:'field'}}}});
  }
  assert.deepEqual(text,[['field',18],['field',18]]);
});
const row=(days,value=0)=>({time:new Date(Date.UTC(2026,10,1)+days*day).toISOString(),t:value});

test('only intervals longer than four full days receive maintenance notes',()=>{
  const first=row(0),edge=row(4),after=row(8+1/day);
  assert.deepEqual(gapIntervals([first,edge],Date.parse(edge.time)),[]);
  assert.deepEqual(gapIntervals([first,edge,after],Date.parse(after.time)),[{from:edge.time,to:after.time}]);
});

test('ongoing note uses the last real timestamp and ends when a new observation arrives',()=>{
  const last=row(0),now=Date.parse(last.time)+4*day;
  assert.deepEqual(gapIntervals([last],now),[]);
  assert.deepEqual(gapIntervals([last],now+1),[{from:last.time,to:null}]);
  const resumed=row(6);
  assert.deepEqual(gapIntervals([last,resumed],Date.parse(resumed.time)),[{from:last.time,to:resumed.time}]);
});

test('empty, malformed and future-only timestamps do not produce maintenance periods',()=>{
  const now=Date.UTC(2026,10,1);
  for(const records of [[],[{}],[{time:'invalid'}],[row(1)]])assert.deepEqual(gapIntervals(records,now),[]);
});

test('rendering breaks at the gap without altering observations or real sample values',()=>{
  const records=Object.freeze([Object.freeze(row(0,0)),Object.freeze(row(5,-27))]);
  const data=Object.freeze([0,-27]),labels=Object.freeze(records.map(r=>r.time.slice(0,16)));
  assert.deepEqual(gapSeries(records,data,labels),{data:[0,null,-27],labels:[labels[0],'',labels[1]],spans:[{from:0,to:2}],times:[Date.parse(records[0].time),Date.parse(records[0].time)+2.5*day,Date.parse(records[1].time)]});
  assert.deepEqual(data,[0,-27]);assert.equal(records.length,2);
  assert.deepEqual(gapSeries([row(0),row(4)],data,labels).data,[0,-27]);
});

function surface(){
  const element=()=>({children:[],style:{},attributes:{},appendChild(node){node.parent=this;this.children.push(node);},get lastElementChild(){return this.children.at(-1);},setAttribute(n,v){this.attributes[n]=v;},getAttribute(n){return this.attributes[n];},remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}});
  const plot=element(),attributes={},document={createElement:element};
  return {host:plot,canvas:{id:'signalChart',parentElement:plot,ownerDocument:document,setAttribute(n,v){attributes[n]=v;},getAttribute(n){return attributes[n];},removeAttribute(n){delete attributes[n];}}};
}

test('the chart reuses the visible gap legend and drops its reference when the interval changes',()=>{
  const {host,canvas}=surface();
  host.nextElementSibling={id:'signalGaps'};
  annotateGaps(canvas,[{from:row(0).time,to:null}]);
  assert.equal(host.children.length,0);
  assert.equal(canvas.getAttribute('aria-describedby'),'signalGaps');
  annotateGaps(canvas,[]);
  assert.equal(canvas.getAttribute('aria-describedby'),undefined);
});

test('one compact explanation updates in place and disappears after ongoing gaps resolve',()=>{
  const {host,canvas}=surface(),last=row(0);
  annotateGaps(canvas,[{from:last.time,to:null}],'zh',{top:10,bottom:180,left:40,right:400},420,[{left:200,right:400}]);
  assert.equal(host.children.length,1);
  const note=host.children[0];assert.equal(note.children[0].textContent,'采集间断\n2026-11-01 — 至今');
  assert.equal(canvas.getAttribute('aria-describedby'),note.id);
  assert.equal(note.children[0].style.top,'18px');
  annotateGaps(canvas,[{from:last.time,to:row(6).time}],'en');
  assert.equal(host.children[0],note);assert.match(note.children[0].textContent,/2026-11-01 — 2026-11-07/);
  annotateGaps(canvas,[]);assert.equal(host.children.length,0);assert.equal(canvas.getAttribute('aria-describedby'),undefined);
});

test('historical and ongoing gaps both remain explained without adding site-status banners',()=>{
  const {host,canvas}=surface(),records=[row(0),row(6),row(12)];
  annotateGaps(canvas,gapIntervals(records,Date.parse(row(20).time)));
  assert.equal(host.children.length,1);
  assert.deepEqual(host.children[0].children.map(child=>child.textContent),['采集间断\n2026-11-01 — 2026-11-07','采集间断\n2026-11-07 — 2026-11-13','采集间断\n2026-11-13 — 至今']);
  assert.doesNotThrow(()=>annotateGaps({},[]));
});

test('maintenance band follows gap sample indices and remains clipped inside the plot',()=>{
  const calls=[],ctx=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args]),set:()=>true});
  const chart={ctx,chartArea:{left:10,right:210,top:20,bottom:120},scales:{x:{getPixelForValue:index=>10+index*50}},options:{plugins:{polarOptics:{gaps:[{from:row(0).time,to:row(6).time}],spans:[{from:1,to:3}]}}}};
  finish().beforeDatasetsDraw(chart);
  assert.ok(calls.some(call=>call[0]==='fillRect'&&call[1]===60&&call[2]===20&&call[3]===100&&call[4]===100));
  assert.ok(calls.some(call=>call[0]==='clip'));assert.equal(calls.at(-1)[0],'restore');
  calls.length=0;finish(true).beforeDatasetsDraw(chart);assert.equal(calls.length,0);
});

test('archive heading appears only for an ongoing desktop interruption longer than four days',()=>{
  const source=fs.readFileSync(require('node:path').join(__dirname,'../js/expedition-app.js'),'utf8');
  const helper=source.slice(source.indexOf('  function recordMaintenance()'),source.indexOf('  function syncRecordMaintenance()'));
  const context=vm.createContext({client:{mobile:false},status:'ready',rows:[row(0)],Date:{now:()=>Date.parse(row(5).time)},window:{ExpeditionCharts:{gapIntervals:records=>gapIntervals(records,Date.parse(row(5).time))}},t:zh=>zh});
  vm.runInContext(helper,context);assert.match(context.recordMaintenance(),/采集间断/);
  context.rows=[row(1)];assert.equal(context.recordMaintenance(),'');
  context.rows=[row(0)];context.client.mobile=true;assert.equal(context.recordMaintenance(),'');
  context.client.mobile=false;context.status='error';assert.equal(context.recordMaintenance(),'');
  context.status='ready';context.rows=[];assert.equal(context.recordMaintenance(),'');
});

test('all-trend maintenance band width reflects elapsed time, not one sample slot',()=>{
  const start=Date.parse(row(0).time),chart={chartArea:{left:10,right:1010,top:0,bottom:300},scales:{x:{type:'linear',getPixelForValue:time=>10+(time-start)/day*10}},options:{plugins:{polarOptics:{gaps:[{from:row(20).time,to:row(60).time}]}}}};
  assert.deepEqual(gapBands(chart),[{left:210,right:610}]);
  const positions=gapLabelPositions([{left:210,right:250},{left:250,right:400}],chart.chartArea);
  assert.ok(positions.every(p=>p.left>=chart.chartArea.left&&p.left+p.width<=chart.chartArea.right));
  assert.notEqual(positions[0].lane,positions[1].lane,'nearby labels use separate lanes');
});

test('archive uses one trial label per change, including across append batches',()=>{
  const source=fs.readFileSync(require('node:path').join(__dirname,'../js/expedition-app.js'),'utf8');
  const helper=source.slice(source.indexOf('  function tableRows('),source.indexOf('  function renderTable('));
  const ctx=vm.createContext({client:{mobile:false},D:require('../js/expedition-data.js'),date:v=>v,t:zh=>zh,esc:String,mode:String,
    station:'a01',lang:'zh',historyBook:require('../js/instrument-history.js'),localize:v=>v[0]});
  vm.runInContext(helper,ctx);
  const rows=['2026-12-06','2026-12-05','2026-10-27','2026-10-26'].map(time=>({time}));
  const html=ctx.tableRows(rows.slice(0,2),[])+ctx.tableRows(rows.slice(2),[],rows[1]);
  assert.equal((html.match(/低温长测/g)||[]).length,1);
  assert.doesNotMatch(html,/温度循环/);
  assert.match(html,/设备升级调试/);
  ctx.client.mobile=true;
  assert.equal((ctx.tableRows(rows,[]).match(/温度循环/g)||[]).length,1);
});

test('ledger inserts a separate spanning row at a gap, including across append batches',()=>{
  const source=fs.readFileSync(require('node:path').join(__dirname,'../js/expedition-app.js'),'utf8');
  const helper=source.slice(source.indexOf('  function tableRows('),source.indexOf('  function renderTable('));
  const context=vm.createContext({client:{mobile:false},D:require('../js/expedition-data.js'),date:value=>value,t:zh=>zh,esc:String,mode:String});
  vm.runInContext(helper,context);
  const records=[row(8,-20),row(0,-30)],html=context.tableRows(records,['t']);
  assert.match(html,/maintenance-table-row/);assert.doesNotMatch(html,/正在维护中/);assert.match(html,/采集间断/);assert.match(html,/colspan="2"/);
  assert.equal((html.match(/<tr>/g)||[]).length,2,'the note is not an observation row');
  const tail=context.tableRows([records[1]],['t'],records[0]);assert.match(tail,/maintenance-table-row/);
  context.client.mobile=true;assert.doesNotMatch(context.tableRows(records,['t']),/maintenance-table-row/);
});

test('legacy desktop links open the corresponding current route without changing mobile entry',()=>{
  const path=require('node:path');
  for(const page of ['sensors','telemetry'])for(const suffix of ['','-a02','-a03']){
    const html=fs.readFileSync(path.join(__dirname,'..',page+suffix+'.html'),'utf8');
    const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const calls=[],location={search:'',replace:url=>calls.push(url)};
    const matchMedia=query=>({matches:query.includes('min-width')});
    vm.runInNewContext(code,{matchMedia,location,URLSearchParams});
    const params=new URLSearchParams(calls[0].split('?')[1]);
    assert.equal(params.get('view'),page);assert.equal(params.get('station'),suffix?suffix.slice(1):'a01');
    assert.equal(params.get('client'),'desktop');
    calls.length=0;location.search='?client=mobile';vm.runInNewContext(code,{matchMedia,location,URLSearchParams});assert.equal(calls.length,0);
    location.search='';vm.runInNewContext(code,{matchMedia:()=>({matches:true}),location,URLSearchParams});assert.equal(calls.length,0);
  }
});
