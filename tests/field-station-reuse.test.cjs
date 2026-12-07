'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const View=require('../js/expedition-view.js');
const bridgeSource=fs.readFileSync(path.join(__dirname,'../js/field-frame.js'),'utf8');
function bridge(options={}){
  const scene={dataset:{stationReuse:'true',readyState:'ready',brandStatus:'ready',renderQuality:'balanced',initialRenderQuality:'balanced',initialSaveData:'false',...options.data}},events=[],replacements=[];
  const location={href:'https://example.test/site/field-frame.html?station=a01&lang=zh&profile=hero&client='+(options.mobile?'mobile':'desktop')+'&v=test'};location.search=new URL(location.href).search;
  const root={dataset:{},setAttribute(name,value){if(name==='data-client')this.dataset.client=value;}};
  const node=extra=>({dataset:{},attributes:{},setAttribute(name,value){this.attributes[name]=value;},...extra});
  const views=['全景','近景','俯瞰'].map(textContent=>({textContent})),controls=node({}),fallback=node({}),environment=node({hidden:true,dataset:{zh:'环境已就绪',en:'Environment ready'}}),motion=node({childNodes:[{},{}],getAttribute(name){return this.attributes[name]??'false';}}),listeners=new Map();
  const ui={sceneFallback:fallback,environmentStatus:environment,motionToggle:motion};
  const document={documentElement:root,getElementById:id=>id==='polarScene'?scene:options.ui?ui[id]||null:null,querySelector:()=>options.ui?controls:null,querySelectorAll:()=>options.ui?views:[]};
  const history={state:{retained:1},replaceState(state,title,href){if(options.historyError)throw Error('History unavailable');replacements.push({state,title,href});location.href=href;location.search=new URL(href).search;}};
  const window={navigator:{connection:{saveData:!!options.saveData}},addEventListener(type,fn){listeners.set(type,fn);},dispatchEvent(event){events.push(event);if(event.type==='polar:station')scene.dataset.brandStation='DMS–'+event.detail.toUpperCase();listeners.get(event.type)?.(event);}};
  vm.runInNewContext(bridgeSource,{window,document,location,history,URL,URLSearchParams,CustomEvent:class{constructor(type,opts={}){this.type=type;this.detail=opts.detail;}}});
  events.length=0;return {api:window.PolarFieldFrame,scene,events,replacements,location,history,root,views,controls,fallback,environment,motion,listeners};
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

test('ready language updates preserve history, all localized controls, hidden status and motion icon children',()=>{
  const h=bridge({ui:true}),icons=h.motion.childNodes;assert.equal(h.api.setPresentation({station:'a01',language:'en'}),true);
  assert.equal(h.api.language,'en');assert.equal(h.root.lang,'en');assert.equal(h.root.dataset.language,'en');assert.deepEqual(h.views.map(v=>v.textContent),['Wide','Detail','Above']);
  assert.equal(h.controls.attributes['aria-label'],'Choose instrument view');assert.equal(h.environment.textContent,'Environment ready');assert.equal(h.environment.hidden,true);assert.match(h.fallback.textContent,/Observation records/);
  assert.equal(h.motion.childNodes,icons);assert.equal(h.motion.attributes['aria-label'],'Pause scene');assert.deepEqual(h.events.map(e=>e.type),['polar:reset-view']);assert.equal(h.replacements[0].state,h.history.state);
  assert.equal(new URL(h.location.href).searchParams.get('lang'),'en');assert.equal(h.api.setPresentation({station:'a01',language:'en'}),true);assert.equal(h.replacements.length,1);
  assert.equal(h.api.setPresentation({station:'a02',language:'zh'}),true);assert.equal(h.api.station,'a02');assert.equal(h.api.language,'zh');assert.deepEqual(h.views.map(v=>v.textContent),['全景','近景','俯瞰']);assert.deepEqual(h.events.map(e=>e.type),['polar:reset-view','polar:station','polar:reset-view']);assert.equal(h.listeners.size,1);
});
test('language validation, readiness and failed history cannot partially translate a retained frame',()=>{
  for(const next of [{station:'a01',language:'fr'},{station:'a04',language:'en'},null]){const h=bridge({ui:true});assert.equal(h.api.setPresentation(next),false);assert.equal(h.api.language,'zh');assert.equal(h.replacements.length,0);}
  for(const options of [{historyError:true},{data:{readyState:'loading'}},{data:{renderQuality:'low'}},{mobile:true}]){const h=bridge({...options,ui:true});assert.equal(h.api.setPresentation({station:'a01',language:'en'}),false);assert.equal(h.root.lang,'zh-CN');assert.deepEqual(h.views.map(v=>v.textContent),['全景','近景','俯瞰']);assert.equal(h.replacements.length,0);}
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
function patcher(kind='field',useDraft=false){
  const templates=new Map(),doc={baseURI:'https://example.test/site/expedition.html',createElement(tag){if(tag==='template')return {set innerHTML(key){this.content=templates.get(key)();}};return new Element(tag,doc);}};
  const container=new Element('main',doc),calls=[],state={station:'a01',allowed:true,deny:false};
  function template(station,extra={}){const key=String(templates.size);templates.set(key,()=>{const fragment=new Element('fragment',doc),stage=new Element('section',doc,{class:'mission-stage field-hero'});const params=new URLSearchParams({...kind==='field'?{station,profile:'hero'}:{},lang:'zh',client:'desktop',v:'test',...extra});stage.appendChild(new Element('iframe',doc,{class:kind+'-frame',src:'./'+(kind==='field'?'field':'globe')+'-frame.html?'+params}));fragment.appendChild(stage);return fragment;});return key;}
  const frame=()=>container.firstChild?.firstChild,render=(station,extra)=>{const key=template(station,extra);return useDraft?View.renderDraft(container,templates.get(key)()):View.render(container,key);};
  render('a01');const first=frame();first.contentWindow=kind==='field'?{PolarFieldFrame:{version:1,canReuse:()=>state.allowed,setStation(value){calls.push(value);if(state.deny)return false;state.station=value;return true;}}}:{PolarEarthFrame:{version:1,canReuse:()=>state.allowed,setLanguage(value){calls.push(value);return !state.deny;}}};container.firstChild.classList.add('is-ready');
  return {container,frame,first,render,calls,state};
}
test('ready station changes keep the real iframe and ready stage without assigning a new src',()=>{
  const h=patcher(),src=h.first.getAttribute('src');h.render('a02');assert.equal(h.frame(),h.first);assert.equal(h.first.getAttribute('src'),src);assert.equal(h.container.firstChild.classList.contains('is-ready'),true);assert.deepEqual(h.calls,['a02']);
  h.render('a02');assert.deepEqual(h.calls,['a02']);h.render('a01');assert.equal(h.frame(),h.first);assert.deepEqual(h.calls,['a02','a01']);
});
test('node-only legacy bridges reload language while profile, client and release changes always recreate',()=>{
  for(const extra of [{lang:'en'},{profile:'instrument'},{client:'mobile'},{v:'new'}]){const h=patcher();h.render('a02',extra);assert.notEqual(h.frame(),h.first);assert.equal(h.calls.length,0);}
});

test('combined station/language updates reuse the actual field iframe and ordinary refresh never repeats the setter',()=>{
  const h=patcher(),api=h.first.contentWindow.PolarFieldFrame;api.setPresentation=next=>{h.calls.push({...next});return !h.state.deny;};const src=h.first.getAttribute('src');
  h.render('a01',{lang:'en'});h.render('a02',{lang:'en'});h.render('a02',{lang:'zh'});assert.equal(h.frame(),h.first);assert.equal(h.first.getAttribute('src'),src);assert.equal(h.container.firstChild.classList.contains('is-ready'),true);
  assert.deepEqual(h.calls,[{station:'a01',language:'en'},{station:'a02',language:'en'},{station:'a02',language:'zh'}]);h.state.allowed=false;h.render('a02',{lang:'zh'});assert.equal(h.frame(),h.first);assert.equal(h.calls.length,3);
  h.render('a01',{lang:'zh'});assert.notEqual(h.frame(),h.first);
});
test('Earth language reuse is bounded to the same configuration and station readouts do not reset the scene',()=>{
  const h=patcher('earth');h.render('a01',{lang:'en'});h.render('a02',{lang:'en'});assert.equal(h.frame(),h.first);assert.deepEqual(h.calls,['en']);h.render('a02',{lang:'zh'});assert.deepEqual(h.calls,['en','zh']);
  h.render('a02',{lang:'en',v:'next'});assert.notEqual(h.frame(),h.first);
  const rejected=patcher('earth');rejected.state.deny=true;rejected.render('a01',{lang:'en'});assert.notEqual(rejected.frame(),rejected.first);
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

test('direct drafts retain field and Earth contexts, bridge updates and the existing replacement fallback',()=>{
  for(const kind of ['field','earth']){
    const h=patcher(kind,true),original=h.first,src=original.getAttribute('src');
    h.render('a01');h.render('a02',kind==='earth'?{lang:'en'}:{});assert.equal(h.frame(),original);assert.equal(original.getAttribute('src'),src);assert.deepEqual(h.calls,[kind==='earth'?'en':'a02']);
    h.state.allowed=false;h.render('a02',kind==='earth'?{lang:'en'}:{});assert.equal(h.frame(),original);
    h.render('a03',kind==='earth'?{lang:'zh'}:{});assert.notEqual(h.frame(),original);assert.equal(h.container.firstChild.classList.contains('is-ready'),false);
  }
});

test('direct drafts patch cloned nodes without serializing, consuming the draft or replacing live surfaces',()=>{
  const doc={createElement(){throw Error('No second parser should run');}},target=new Element('main',doc),draft=new Element('div',doc),section=new Element('section',doc,{class:'signal-stage'}),canvas=new Element('canvas',doc,{id:'signalChart',width:'900',height:'300'});
  section.appendChild(canvas);draft.appendChild(section);assert.equal(View.renderDraft(target,draft),target);const live=target.firstChild.firstChild;assert.notEqual(live,canvas);live.pixels='existing';
  canvas.setAttribute('aria-label','温度 / °C & 时间');View.renderDraft(target,draft);assert.equal(target.firstChild.firstChild,live);assert.equal(live.pixels,'existing');assert.equal(live.getAttribute('aria-label'),'温度 / °C & 时间');assert.equal(draft.firstChild,section);assert.equal(section.firstChild,canvas);
  canvas.setAttribute('id','newChart');View.renderDraft(target,draft);assert.notEqual(target.firstChild.firstChild,live);
});

test('direct drafts reject absent, foreign, self and text inputs before changing the view',()=>{
  const doc={},target=new Element('main',doc),child=new Element('section',doc);target.appendChild(child);
  for(const invalid of [null,'<section></section>',target,new Element('div',{}),{nodeType:3,ownerDocument:doc}]){assert.throws(()=>View.renderDraft(target,invalid),TypeError);assert.equal(target.firstChild,child);}
  assert.throws(()=>View.renderDraft(null,new Element('div',doc)),TypeError);
  const fragment=new Element('fragment',doc);fragment.nodeType=11;fragment.appendChild(new Element('article',doc));View.renderDraft(target,fragment);assert.equal(target.firstChild.tagName,'ARTICLE');
});
