'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../js/expedition-data.js');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8');
const helpers=source.slice(source.indexOf('  function trace('),source.indexOf('  function overview()'));
const routing=source.slice(source.indexOf('  function readRoute()'),source.indexOf('  function navigate('));
function dashboard(rows=[]){
  const context=vm.createContext({D,rows,client:null,historyBook:{currentTrial:()=>null},stationExpanded:false,URLSearchParams,window:{},lang:'zh',active:'dashboard',station:'a01',channel:null,range:'all',
    views:['dashboard','sensors'],location:{search:'',pathname:'/expedition.html'},badge:()=>'',t:zh=>zh,date:s=>s||'—',
    n:(v,d)=>D.valid(v)?Number(v).toFixed(d):'—',url:view=>'./expedition.html?view='+view+'&station=a01'});
  vm.runInContext(source.slice(source.indexOf('  function fieldPause('),source.indexOf('  function phaseStatus('))+helpers+'\n'+routing,context);
  return context;
}
test('field pause ends when new observations arrive and does not apply to other nodes',()=>{
  const page=dashboard([{time:'2026-12-26 22:24:55'}]);
  Object.assign(page,{status:'ready',historyBook:{currentTrial:id=>id==='a01'?{id:'field'}:null}});
  assert.equal(page.fieldPause(),true);
  page.station='a02';assert.equal(page.fieldPause(),false);
  page.station='a01';page.rows.unshift({time:'2026-12-27 00:30:00'});assert.equal(page.fieldPause(),false);
});
const point=(day,t)=>({time:'2026-01-'+String(day).padStart(2,'0')+' 12:00:00',t});
test('home keeps one introduction and builds the detailed chart only on request',()=>{
  const page=dashboard([point(1,0)]);
  Object.assign(page,{client:{mobile:false},t:zh=>zh,scene:()=>'<iframe></iframe>',
    status:'ready',link:(view,label)=>'<a data-route="'+view+'">'+label+'</a>',metric:label=>label});
  vm.runInContext(source.slice(source.indexOf('  function overview()'),source.indexOf('  function referenceFor(')),page);
  for(const mobile of [true,false]){
    page.client.mobile=mobile;
    page.stationExpanded=false;
    const closed=page.overview();
    assert.match(closed,/始于监测，<br><em>走向未知/);
    assert.equal(closed.split('未知之境').length,2);
    assert.match(closed,/aria-expanded="false" aria-controls="stationDetails"/);
    assert.doesNotMatch(closed,/overviewChart|revision-rail|mission-ribbon|field-colophon/);
    page.stationExpanded=true;
    const expanded=page.overview();
    assert.match(expanded,/aria-expanded="true"/);
    assert.match(expanded,/id="overviewChart"/);
    assert.match(expanded,/data-route="location"/);
    assert.match(expanded,/运行模式/);
  }
});
test('home trends keep zero, break at missing samples and never mark a stale endpoint',()=>{
  const page=dashboard([point(16,null),point(15,5),point(14,1),point(8,0),point(7,4),point(6,null),point(5,2)]);
  const svg=page.trace('t');
  assert.equal((svg.match(/M[\d.]+ /g)||[]).length,3);
  assert.equal((svg.match(/L[\d.]+ /g)||[]).length,2);
  assert.doesNotMatch(svg,/<circle|NaN|undefined/);
  page.rows.shift();assert.match(page.trace('t'),/<circle cx="94"/);
});
test('empty nodes and isolated readings never generate an invented trend',()=>{
  const page=dashboard();
  const markup=page.fieldStrip(D.channels('a02'),{});
  assert.doesNotMatch(markup,/observation-trace|NaN|undefined/);
  assert.match(markup,/data-sensor="j"/);
  page.rows=[point(1,0)];assert.equal(page.trace('t'),'');
});
test('every home link reopens the matching measured channel with a bounded initial range',()=>{
  const page=dashboard(),latest={t:0,wind:1.24,v:13.615},markup=page.fieldStrip(D.channels('a01'),latest);
  const links=[...markup.matchAll(/href="([^"]+)" data-route="sensors" data-sensor="([^"]+)"/g)];
  assert.deepEqual(links.map(match=>match[2]),['t','wind','v']);
  for(const [,href,key] of links){
    page.location.search=new URL(href.replaceAll('&amp;','&'),'https://example.test/').search;
    page.channel=null;page.range='all';page.readRoute();
    assert.equal(page.active,'sensors');assert.equal(page.channel,key);assert.equal(page.range,'100');
  }
  page.location.search='?view=sensors&station=a01&sensor=unsupported';page.channel=null;page.readRoute();
  assert.equal(page.channel,null);
});
