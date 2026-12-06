'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const View=require('../js/expedition-view.js');
const bridgeSource=fs.readFileSync(path.join(__dirname,'../js/field-frame.js'),'utf8');
function bridge(options={}){
  const scene={dataset:{stationReuse:'true',readyState:'ready',brandStatus:'ready',renderQuality:'balanced',initialRenderQuality:'balanced',initialSaveData:'false',...options.data}},events=[],replacements=[];
  const location={href:'https://example.test/site/field-frame.html?station=a01&lang=zh&profile=hero&client='+(options.mobile?'mobile':'desktop')+'&v=test'};location.search=new URL(location.href).search;
  const root={dataset:{},setAttribute(name,value){if(name==='data-client')this.dataset.client=value;}};
  const document={documentElement:root,getElementById:id=>id==='polarScene'?scene:null,querySelector:()=>null,querySelectorAll:()=>[]};
  const history={state:{retained:1},replaceState(state,title,href){if(options.historyError)throw Error('History unavailable');replacements.push({state,title,href});location.href=href;location.search=new URL(href).search;}};
  const window={navigator:{connection:{saveData:!!options.saveData}},dispatchEvent(event){events.push(event);if(event.type==='polar:station')scene.dataset.brandStation='DMS–'+event.detail.toUpperCase();}};
  vm.runInNewContext(bridgeSource,{window,document,location,history,URL,URLSearchParams,CustomEvent:class{constructor(type,opts={}){this.type=type;this.detail=opts.detail;}}});
  events.length=0;return {api:window.PolarFieldFrame,scene,events,replacements,location,history};
}
test('ready frame updates station, keeps history state and requests the original wide-view reset synchronously',()=>{
  const h=bridge();assert.equal(h.api.canReuse(),true);assert.equal(h.api.setStation('a02'),true);assert.equal(h.api.station,'a02');assert.equal(h.scene.dataset.brandStation,'DMS–A02');
  assert.equal(new URL(h.location.href).searchParams.get('station'),'a02');assert.equal(h.replacements[0].state,h.history.state);assert.deepEqual(h.events.map(e=>e.type),['polar:station','polar:reset-view']);
  assert.equal(h.api.setStation('a02'),true);assert.equal(h.events.length,2);assert.equal(h.replacements.length,1);
});
test('incomplete, degraded, missing-art, changed-quality, save-data and mobile cases retain normal scene recreation',()=>{
  for(const options of [{data:{stationReuse:'false'}},{data:{readyState:'loading'}},{data:{readyState:'degraded'}},{data:{readyState:'unavailable'}},{data:{brandStatus:'unavailable'}},{data:{renderQuality:'low'}},{data:{initialRenderQuality:undefined}},{saveData:true},{mobile:true}]){
    const h=bridge(options);assert.equal(h.api.canReuse(),false);assert.equal(h.api.setStation('a02'),false);assert.equal(h.replacements.length,0);assert.equal(h.events.length,0);
  }
  assert.equal(bridge({data:{renderQuality:'low',initialRenderQuality:'low'}}).api.canReuse(),true);
});
test('invalid station names and failed history updates cannot partially change station state',()=>{
  for(const node of ['a00','a04','A02','../a02','a02&lang=en','']){const h=bridge();assert.equal(h.api.setStation(node),false);assert.equal(h.api.station,'a01');assert.equal(h.events.length,0);}
  const h=bridge({historyError:true});assert.equal(h.api.setStation('a02'),false);assert.equal(h.api.station,'a01');assert.equal(h.scene.dataset.brandStation,'DMS–A01');assert.equal(h.events.length,0);
});

// A small DOM fixture exercises the actual in-place patcher. Template strings
// select prebuilt trees; parsing HTML is outside this module's responsibility.
class Element{
  constructor(tag,doc,attrs={}){this.tagName=tag.toUpperCase();this.nodeType=1;this.namespaceURI='http://www.w3.org/1999/xhtml';this.ownerDocument=doc;this.childNodes=[];this.parentNode=null;this.attrs=new Map(Object.entries(attrs));}
  get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}get firstChild(){return this.childNodes[0]||null;}get nextSibling(){if(!this.parentNode)return null;return this.parentNode.childNodes[this.parentNode.childNodes.indexOf(this)+1]||null;}
  get classList(){const element=this;return {contains:n=>(element.getAttribute('class')||'').split(/\s+/).includes(n),add(...names){const all=new Set((element.getAttribute('class')||'').split(/\s+/).filter(Boolean));names.forEach(n=>all.add(n));element.setAttribute('class',[...all].join(' '));},remove(...names){element.setAttribute('class',(element.getAttribute('class')||'').split(/\s+/).filter(n=>!names.includes(n)).join(' '));}};}
  getAttribute(name){return this.attrs.get(name)??null;}hasAttribute(name){return this.attrs.has(name);}setAttribute(name,value){this.attrs.set(name,String(value));}removeAttribute(name){this.attrs.delete(name);}
  appendChild(node){node.parentNode=this;this.childNodes.push(node);return node;}removeChild(node){this.childNodes.splice(this.childNodes.indexOf(node),1);node.parentNode=null;return node;}
  replaceChild(next,old){const index=this.childNodes.indexOf(old);old.parentNode=null;next.parentNode=this;this.childNodes[index]=next;}
  insertBefore(node,before){node.parentNode=this;this.childNodes.splice(this.childNodes.indexOf(before),0,node);}
  cloneNode(deep){const copy=new Element(this.tagName,this.ownerDocument,Object.fromEntries(this.attrs));if(deep)this.childNodes.forEach(child=>copy.appendChild(child.cloneNode(true)));return copy;}
  closest(selector){for(let n=this;n;n=n.parentNode)if(selector==='.mission-stage'&&n.classList.contains('mission-stage'))return n;return null;}
}
function patcher(){
  const templates=new Map(),doc={baseURI:'https://example.test/site/expedition.html',createElement(tag){if(tag==='template')return {set innerHTML(key){this.content=templates.get(key)();}};return new Element(tag,doc);}};
  const container=new Element('main',doc),calls=[],state={station:'a01',allowed:true,deny:false};
  function template(station,extra={}){const key=String(templates.size);templates.set(key,()=>{const fragment=new Element('fragment',doc),stage=new Element('section',doc,{class:'mission-stage field-hero'});const params=new URLSearchParams({station,lang:'zh',profile:'hero',client:'desktop',v:'test',...extra});stage.appendChild(new Element('iframe',doc,{class:'field-frame',src:'./field-frame.html?'+params}));fragment.appendChild(stage);return fragment;});return key;}
  const frame=()=>container.firstChild?.firstChild,render=(station,extra)=>View.render(container,template(station,extra));
  render('a01');const first=frame();first.contentWindow={PolarFieldFrame:{version:1,canReuse:()=>state.allowed,setStation(value){calls.push(value);if(state.deny)return false;state.station=value;return true;}}};container.firstChild.classList.add('is-ready');
  return {container,frame,first,render,calls,state};
}
test('ready station changes keep the real iframe and ready stage without assigning a new src',()=>{
  const h=patcher(),src=h.first.getAttribute('src');h.render('a02');assert.equal(h.frame(),h.first);assert.equal(h.first.getAttribute('src'),src);assert.equal(h.container.firstChild.classList.contains('is-ready'),true);assert.deepEqual(h.calls,['a02']);
  h.render('a02');assert.deepEqual(h.calls,['a02']);h.render('a01');assert.equal(h.frame(),h.first);assert.deepEqual(h.calls,['a02','a01']);
});
test('language, profile, client and release changes still create the corresponding fresh scene',()=>{
  for(const extra of [{lang:'en'},{profile:'instrument'},{client:'mobile'},{v:'new'}]){const h=patcher();h.render('a02',extra);assert.notEqual(h.frame(),h.first);assert.equal(h.calls.length,0);}
});
test('unavailable bridge, failed setter or unready scene falls back to replacement and coherent loading',()=>{
  for(const change of [h=>{h.first.contentWindow={};},h=>{h.state.allowed=false;},h=>{h.state.deny=true;}]){const h=patcher();change(h);h.render('a02');assert.notEqual(h.frame(),h.first);assert.equal(h.container.firstChild.classList.contains('is-ready'),false);assert.match(h.frame().getAttribute('src'),/station=a02/);}
});
test('ordinary refresh of an already reused station does not recreate a context awaiting recovery',()=>{
  const h=patcher();h.render('a02');h.state.allowed=false;h.render('a02');assert.equal(h.frame(),h.first);assert.deepEqual(h.calls,['a02']);h.render('a03');assert.notEqual(h.frame(),h.first);
});
test('other origins and unsupported bridge versions never enter the station reuse path',()=>{
  const legacy=patcher();legacy.first.contentWindow.PolarFieldFrame.version=2;legacy.render('a02');assert.notEqual(legacy.frame(),legacy.first);assert.equal(legacy.calls.length,0);
  const foreign=patcher();foreign.first.setAttribute('src','https://other.test/field-frame.html?station=a01&lang=zh&profile=hero&client=desktop&v=test');foreign.render('a02');assert.notEqual(foreign.frame(),foreign.first);assert.equal(foreign.calls.length,0);
});
