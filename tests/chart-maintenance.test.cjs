const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {gapIntervals,gapSeries,annotateGaps,finish}=require('../js/expedition-charts.js');
const day=86400000;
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
  assert.deepEqual(gapSeries(records,data,labels),{data:[0,null,-27],labels:[labels[0],'',labels[1]],spans:[{from:0,to:2}]});
  assert.deepEqual(data,[0,-27]);assert.equal(records.length,2);
  assert.deepEqual(gapSeries([row(0),row(4)],data,labels).data,[0,-27]);
});

function surface(){
  const plot={children:[],appendChild(note){this.children.push(note);}},attributes={};
  const document={createElement:()=>({style:{},attributes:{},setAttribute(n,v){this.attributes[n]=v;},getAttribute(n){return this.attributes[n];},remove(){plot.children.splice(plot.children.indexOf(this),1);}})};
  return {host:plot,canvas:{id:'signalChart',parentElement:plot,ownerDocument:document,setAttribute(n,v){attributes[n]=v;},getAttribute(n){return attributes[n];},removeAttribute(n){delete attributes[n];}}};
}

test('one compact explanation updates in place and disappears after ongoing gaps resolve',()=>{
  const {host,canvas}=surface(),last=row(0);
  annotateGaps(canvas,[{from:last.time,to:null}],'zh',{top:10,bottom:180,left:40,right:400},420);
  assert.equal(host.children.length,1);
  const note=host.children[0];assert.equal(note.textContent,'V2 设备升级调试中 · 2026-11-01 — 至今');
  assert.equal(canvas.getAttribute('aria-describedby'),note.id);
  assert.equal(note.style.top,'16px');assert.equal(note.style.right,'26px');
  annotateGaps(canvas,[{from:last.time,to:row(6).time}],'en');
  assert.equal(host.children[0],note);assert.match(note.textContent,/2026-11-01 — 2026-11-07/);
  annotateGaps(canvas,[]);assert.equal(host.children.length,0);assert.equal(canvas.getAttribute('aria-describedby'),undefined);
});

test('historical and ongoing gaps both remain explained without adding site-status banners',()=>{
  const {host,canvas}=surface(),records=[row(0),row(6),row(12)];
  annotateGaps(canvas,gapIntervals(records,Date.parse(row(20).time)));
  assert.equal(host.children.length,1);
  assert.equal(host.children[0].textContent,'V2 设备升级调试中 · 2026-11-01 — 2026-11-07；2026-11-07 — 2026-11-13；2026-11-13 — 至今');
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
  vm.runInContext(helper,context);assert.match(context.recordMaintenance(),/V2 设备升级调试中/);
  context.rows=[row(1)];assert.equal(context.recordMaintenance(),'');
  context.rows=[row(0)];context.client.mobile=true;assert.equal(context.recordMaintenance(),'');
  context.client.mobile=false;context.status='error';assert.equal(context.recordMaintenance(),'');
  context.status='ready';context.rows=[];assert.equal(context.recordMaintenance(),'');
});
