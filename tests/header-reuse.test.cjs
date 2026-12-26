'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'js/expedition-app.js'),'utf8'),reference=fs.readFileSync(path.join(__dirname,'fixtures/header-original.js'),'utf8');
const start=source.indexOf('  function header() {'),end=source.indexOf('  function keepMobileNavigationVisible()',start),current=source.slice(start,end),labels=source.split(/\r?\n/).find(line=>line.startsWith('  const labels='));assert.ok(start>0&&end>start&&labels);
function harness(code,mobile=false){
  const writes={appHeader:0,appFooter:0},nodes={},calls=[];const document={title:'',documentElement:{dataset:{},lang:''},body:{dataset:{}}};
  const context={active:'dashboard',station:'a01',lang:'zh',clientQuery:mobile?'&client=mobile':'&client=desktop',client:{mobile},headerState:null,document,navigate:(...args)=>calls.push(args),keepMobileNavigationVisible(){}};
  function container(id){let html='';return{get innerHTML(){return html;},set innerHTML(value){writes[id]++;html=value;if(id==='appHeader'){if(document.activeElement===nodes.stationSelect)document.activeElement=document.body;nodes.stationSelect={value:context.station,listeners:[],addEventListener(type,fn){this.listeners.push({type,fn});}};}else nodes.clock={textContent:''};}};}
  nodes.appHeader=container('appHeader');nodes.appFooter=container('appFooter');context.$=id=>nodes[id];context.t=(zh,en)=>context.lang==='zh'?zh:en;context.url=(view,node=context.station)=>'./expedition.html?view='+view+'&station='+node+context.clientQuery;context.link=(view,text,cls='')=>'<a class="'+cls+'" href="'+context.url(view)+'" data-route="'+view+'">'+text+'</a>';
  vm.createContext(context);vm.runInContext(labels+'\n'+code,context);
  return{context,document,nodes,writes,calls,render(){context.header();},replace(id){nodes[id]=container(id);}};
}
test('every page, node and language retains the original navigation plus calendar and evolution',()=>{
  for(const mobile of [false,true]){const a=harness(reference.replace("'analysis','hardware'].map(navItem)","'calendar','analysis','hardware','evolution'].map(navItem)"),mobile),b=harness(current,mobile);for(const active of ['dashboard','evolution','network','location','sensors','telemetry','calendar','analysis','hardware','globe','download'])for(const station of ['a01','a02','a03'])for(const lang of ['zh','en']){
    Object.assign(a.context,{active,station,lang});Object.assign(b.context,{active,station,lang});a.render();b.render();for(const id of ['appHeader','appFooter'])assert.equal(b.nodes[id].innerHTML,a.nodes[id].innerHTML);assert.equal(b.document.title,a.document.title);assert.deepEqual(b.document.documentElement,a.document.documentElement);assert.deepEqual(b.document.body.dataset,a.document.body.dataset);
  }}
});
test('desktop readout rerenders retain navigation nodes, focus, clock and one selector listener',()=>{
  const old=harness(reference),h=harness(current);old.render();h.render();const select=h.nodes.stationSelect,clock=h.nodes.clock;h.document.activeElement=select;old.document.activeElement=old.nodes.stationSelect;
  for(let i=0;i<10;i++){old.render();h.render();}assert.deepEqual(h.writes,{appHeader:1,appFooter:1});assert.deepEqual(old.writes,{appHeader:11,appFooter:11});assert.equal(h.nodes.stationSelect,select);assert.equal(h.nodes.clock,clock);assert.equal(h.document.activeElement,select);assert.equal(old.document.activeElement,old.document.body);assert.equal(select.listeners.length,1);select.listeners[0].fn({target:{value:'a02'}});assert.deepEqual(h.calls,[['dashboard','a02']]);
  h.document.title='external';h.document.documentElement.lang='external';h.document.body.dataset.view='external';h.render();assert.equal(h.document.title,'任务现场 / DMS');assert.equal(h.document.documentElement.lang,'zh-CN');assert.equal(h.document.body.dataset.view,'dashboard');
});
test('configuration/container changes rebuild correctly while mobile keeps its original refresh behavior',()=>{
  const h=harness(current);h.render();for(const change of [{active:'network'},{station:'a02'},{lang:'en'},{clientQuery:''}]){const count=h.writes.appHeader;Object.assign(h.context,change);h.render();assert.equal(h.writes.appHeader,count+1);assert.equal(h.nodes.stationSelect.listeners.length,1);}for(const id of ['appHeader','appFooter']){const count=h.writes.appHeader;h.replace(id);h.render();assert.equal(h.writes.appHeader,count+1);}
  h.context.client.mobile=true;h.render();assert.ok(h.nodes.appFooter.innerHTML.includes('profile=instrument'));h.context.client.mobile=false;h.render();assert.ok(h.nodes.appFooter.innerHTML.includes('observatory.html'));
  const mobile=harness(current,true);for(let i=0;i<4;i++)mobile.render();assert.deepEqual(mobile.writes,{appHeader:4,appFooter:4});
});
