'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),acorn=require('acorn');
const View=require('../js/expedition-view.js'),source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8');
class Element{
 constructor(tag,doc,attrs={}){this.tagName=tag.toUpperCase();this.nodeType=1;this.namespaceURI='http://www.w3.org/1999/xhtml';this.ownerDocument=doc;this.childNodes=[];this.parentNode=null;this.attrs=new Map(Object.entries(attrs));}
 get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}get firstChild(){return this.childNodes[0]||null;}get nextSibling(){return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]||null;}
 get classList(){return {contains:name=>(this.getAttribute('class')||'').split(/\s+/).includes(name)};}
 getAttribute(name){return this.attrs.get(name)??null;}hasAttribute(name){return this.attrs.has(name);}setAttribute(name,value){this.attrs.set(name,String(value));}removeAttribute(name){this.attrs.delete(name);}
 appendChild(node){if(node.parentNode)node.parentNode.removeChild(node);this.childNodes.push(node);node.parentNode=this;return node;}removeChild(node){this.childNodes.splice(this.childNodes.indexOf(node),1);node.parentNode=null;return node;}
 cloneNode(deep){const n=new Element(this.tagName,this.ownerDocument,Object.fromEntries(this.attrs));if(deep)this.childNodes.forEach(c=>n.appendChild(c.cloneNode(true)));return n;}
}
function tree(){const doc={baseURI:'https://site.test/',createElement:tag=>new Element(tag,doc)},root=new Element('div',doc);return {doc,root,draft(kind){const node=new Element('div',doc),stage=new Element('section',doc,{class:kind==='field'?'field-hero':'atlas orbital-atlas'});stage.appendChild(new Element('iframe',doc,{class:kind+'-frame',src:'./'+(kind==='field'?'field-frame':'globe-frame')+'.html?lang=zh&client=desktop&v=test'+(kind==='field'?'&station=a01&profile=hero':'')}));stage.appendChild(new Element('canvas',doc,{id:kind==='field'?'overviewChart':'networkTrend'}));node.appendChild(stage);return node;}};}
test('preparing a peer keeps the current route and IDs active while suspending only peer IDs',()=>{
 const h=tree(),current=View.route(h.root,'dashboard');View.renderDraft(current,h.draft('field'));const currentFrame=current.firstChild.firstChild;
 const page=View.prepare(h.root,'network',h.draft('earth'));assert.equal(current.hasAttribute('hidden'),false);assert.equal(current.firstChild.childNodes[1].getAttribute('id'),'overviewChart');assert.equal(current.firstChild.firstChild,currentFrame);
 assert.equal(page.hasAttribute('hidden'),true);assert.equal(page.hasAttribute('inert'),true);assert.equal(page.getAttribute('aria-hidden'),'true');assert.equal(page.firstChild.childNodes[1].getAttribute('id'),null);assert.equal(page.firstChild.childNodes[1].getAttribute('data-suspended-id'),'networkTrend');
 const peer=page.firstChild.firstChild;assert.equal(View.route(h.root,'network'),page);View.renderDraft(page,h.draft('earth'));assert.equal(page.firstChild.firstChild,peer);assert.equal(page.firstChild.childNodes[1].getAttribute('id'),'networkTrend');assert.equal(current.hasAttribute('hidden'),true);
});
test('repeated preparation cannot rebuild a populated or active route and ordinary pages retain one slot',()=>{
 const h=tree(),page=View.prepare(h.root,'network',h.draft('earth')),frame=page.firstChild.firstChild;View.prepare(h.root,'network',h.draft('earth'));assert.equal(page.firstChild.firstChild,frame);View.route(h.root,'network');View.prepare(h.root,'network',h.draft('field'));assert.equal(page.firstChild.firstChild,frame);assert.equal(page.hasAttribute('hidden'),false);
 const ui=View.route(h.root,'sensors');assert.equal(View.route(h.root,'analysis'),ui);assert.equal(View.prepare(h.root,'sensors',h.draft('field')),null);assert.equal(h.root.childNodes.length,2);
});
function functions(code,names){const out={};function walk(n){if(!n||typeof n!=='object')return;if(n.type==='FunctionDeclaration'&&names.includes(n.id?.name))out[n.id.name]=code.slice(n.start,n.end);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);}walk(acorn.parse(code,{ecmaVersion:'latest'}));return out;}
test('public network copy preserves routes and preparing Network matches a direct visit',()=>{
 const previous=fs.readFileSync(path.join(__dirname,'fixtures/network-original.js'),'utf8'),current=functions(source,['network']).network;
 function html(code,{active='network',station='a01',lang='zh',target}={}){const ctx={active,station,rows:[],networkRows:{a01:[],a02:null,a03:[]},D:{summary:(_rows,id)=>({gps:id==='a01'?{x:32,y:118,n:3,time:'original'}:null,total:id==='a01'?17:0,latest:id==='a01'?{time:'2026-12-26 12:00'}:{}})},t:(zh,en)=>lang==='zh'?zh:en,n:v=>String(v),title:()=>'<h1>'+active+'</h1>',badge:()=>'<badge>',date:v=>v?String(v):'—',url:(view,node)=>'url:'+view+':'+node,link:(view,text,cls='')=>'<a class="'+cls+'" href="'+view+'">'+text+'</a>'};vm.createContext(ctx);vm.runInContext(code,ctx);return ctx.network(target);}

 const links=markup=>markup.match(/<a [^>]+>/g);
 for(const active of ['network','location'])for(const station of ['a01','a02','a03'])for(const lang of ['zh','en']){
   const opts={active,station,lang},markup=html(current,opts);
   assert.deepEqual(links(markup),links(html(previous,opts)));
   assert.equal(html(current,{...opts,active:'dashboard',target:active}),markup);
   assert.match(markup,/2026-12-26 12:00/);
   assert.doesNotMatch(markup,/undefined|Observations archived|已有观测记录|GEOGRAPHIC BASEMAP/);
 }
});
const helpers=source.slice(source.indexOf('  function preloadNetworkIntent(e){'),source.indexOf("  document.addEventListener('click'",source.indexOf('  function preloadNetworkIntent(e){')));
function intent(options={}){
 let resolve;const work=new Promise(r=>resolve=r),calls=[],frame={addEventListener(){},remove(){calls.push('remove');}},page={childNodes:options.cached?[frame]:[],querySelector:()=>frame},atlas={classList:{add:n=>calls.push(n)},insertAdjacentHTML:()=>calls.push('summary')};
 const ctx={active:options.active||'sensors',station:'a01',lang:'zh',sceneIntentGeneration:0,client:{mobile:!!options.mobile},scenePreparations:new WeakMap(),presentation:null,document:{hidden:false,addEventListener(){},createElement:()=>({querySelector:()=>atlas})},window:{PointerEvent:function(){},navigator:{connection:{}},TerrainPreparation:{begin:()=>calls.push('worker')},ExpeditionPreload:()=>work,ExpeditionView:{prepare(_root,_view,draft){calls.push(draft?'fill':'peek');if(draft)page.childNodes=[frame];return page;}}},$:()=>({}),overview:()=>'<original-hero>',network:view=>'<original-'+view+'>',orbitalNetwork:()=>'<original-orbit>',networkSummary:()=>'<original-summary>',viewQuery:()=>null};vm.createContext(ctx);vm.runInContext(helpers,ctx);return {ctx,calls,page,frame,resolve,run(view='network',explicit=false){ctx.prepareRouteIntent(view,'a01',explicit);}};
}
const flush=()=>new Promise(setImmediate);
test('scene peer preparation waits for completed original assets and deduplicates an already populated peer',async()=>{
 const h=intent();h.run();assert.deepEqual(h.calls,[]);h.resolve([true,true]);await flush();assert.deepEqual(h.calls,['peek','orbital-atlas','summary','fill']);assert.ok(h.ctx.scenePreparations.has(h.frame));h.run();await flush();assert.equal(h.calls.filter(s=>s==='fill').length,1);
 const field=intent();field.run('dashboard');assert.deepEqual(field.calls,['worker']);field.resolve([true]);await flush();assert.equal(field.calls.filter(s=>s==='fill').length,1);
});

test('explicit desktop selection admits original scene recovery after a failed hint, without repeating frames',async()=>{
 const h=intent();h.run();h.resolve([true,false,true,true]);await flush();assert.deepEqual(h.calls,[],'hover alone must not start failed-scene recovery');
 h.run('network',true);await flush();assert.deepEqual(h.calls,['peek','orbital-atlas','summary','fill']);assert.ok(h.ctx.scenePreparations.has(h.frame));
 for(let i=0;i<5;i++)h.run('network',true);await flush();assert.equal(h.calls.filter(s=>s==='fill').length,1,'one prepared frame retains the existing bounded script recovery');
 const invalid=intent();invalid.run('network',true);invalid.resolve(undefined);await flush();assert.deepEqual(invalid.calls,[],'unavailable preload API retains ordinary navigation');
 const mobile=intent({mobile:true});mobile.run('network',true);mobile.resolve([false]);await flush();assert.deepEqual(mobile.calls,[]);
});

test('focus and primary press permit scene recovery while hover retains successful-hint policy',async()=>{
 for(const type of ['focusin','pointerdown','pointerover']){
  const h=intent(),event={type,button:0,pointerType:'mouse',target:{closest:selector=>selector==='a[data-route]'?{dataset:{route:'network'}}:null}};
  h.ctx.preloadNetworkIntent(event);h.resolve([false]);await flush();assert.equal(h.calls.includes('fill'),type!=='pointerover',type);
 }
 for(const change of [h=>h.ctx.document.hidden=true,h=>h.ctx.client.mobile=true,h=>h.ctx.window.navigator.connection.saveData=true,h=>h.ctx.window.navigator.connection.effectiveType='2g']){
  const h=intent();h.run('network',true);change(h);h.resolve([false]);await flush();assert.deepEqual(h.calls,[]);
 }
});
test('stale navigation, locale, station, visibility, page lifetime and changed connection cancel deferred preparation',async()=>{
 for(const change of [h=>h.ctx.active='download',h=>h.ctx.station='a02',h=>h.ctx.lang='en',h=>h.ctx.sceneIntentGeneration++,h=>h.ctx.document.hidden=true,h=>h.ctx.client.mobile=true,h=>h.ctx.window.navigator.connection.saveData=true,h=>h.ctx.window.navigator.connection.effectiveType='2g']){const h=intent();h.run();change(h);h.resolve([true]);await flush();assert.deepEqual(h.calls,[]);}
 for(const values of [[false],undefined]){const h=intent();h.run();h.resolve(values);await flush();assert.deepEqual(h.calls,[]);}
 const cached=intent({cached:true});cached.run();cached.resolve([true]);await flush();assert.deepEqual(cached.calls,['peek']);
 const mobile=intent({mobile:true});mobile.run();mobile.resolve([true]);await flush();assert.deepEqual(mobile.calls,[]);
});
test('prepared Earth admits its deferred execution contract and failed pages are discarded only once',()=>{
 const h=intent(),f=h.frame;f.contentDocument={readyState:'complete',getElementById:()=>({dataset:{readyState:'loading'}})};f.contentWindow={DMSSceneExecutionStarted:true,THREE:{WebGLRenderer:function(){}}};h.ctx.scenePreparations.set(f,{kind:'earth',pending:false});assert.equal(h.ctx.consumePreparedScene(f),false);assert.deepEqual(h.calls,[]);
 h.ctx.scenePreparations.set(f,{kind:'earth',pending:false});f.contentWindow.DMSSceneLibraryFailed=true;assert.equal(h.ctx.consumePreparedScene(f),true);assert.deepEqual(h.calls,['remove']);assert.equal(h.ctx.consumePreparedScene(f),false);
});
