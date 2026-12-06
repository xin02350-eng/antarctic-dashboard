'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{parse}=require('acorn');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8'),tree=parse(source,{ecmaVersion:'latest'});
function declaration(name){
  let found;
  function visit(node){
    if(!node||typeof node!=='object'||found)return;
    if(node.type==='FunctionDeclaration'&&node.id?.name===name){found=node;return;}
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')visit(value);
  }
  visit(tree);assert.ok(found,'Actual application declaration exists: '+name);return source.slice(found.start,found.end);
}
function harness(options={}){
  const listeners=new Map(),added=[],removed=[],observers=[],messages={earth:[],field:[]},bounds={},sceneState={readyState:'loading'},readyClasses=[];
  for(const kind of ['earth','field'])bounds[kind]={width:800,height:600,top:80,bottom:680};
  const frames={};
  for(const kind of ['earth','field'])frames[kind]={
    getBoundingClientRect:()=>bounds[kind],
    contentWindow:{postMessage(message,origin){messages[kind].push({type:message.type,visible:message.visible,origin});}},
    contentDocument:{getElementById(id){return id==='polarScene'?{dataset:sceneState}:id==='sceneFallback'?{hidden:true}:null;}},
    closest(){return {classList:{add(value){readyClasses.push(value);}}};}
  };
  const window={addEventListener(type,callback,settings){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(callback);added.push({type,callback,settings});},
    removeEventListener(type,callback){listeners.get(type)?.delete(callback);removed.push({type,callback});},ExpeditionDependencies:{cancelCharts(){}}};
  class IO{
    constructor(callback,settings){this.callback=callback;this.settings=settings;this.observed=[];this.disconnected=false;observers.push(this);}
    observe(target){this.observed.push(target);}disconnect(){this.disconnected=true;}
    trigger(){this.callback([{isIntersecting:true}],this);}
  }
  if(options.io===true)window.IntersectionObserver=IO;else if(Object.prototype.hasOwnProperty.call(options,'io'))window.IntersectionObserver=options.io;
  const header={getBoundingClientRect:()=>({height:80,bottom:80})};
  const context={window,document:{hidden:false,documentElement:{dataset:{}}},location:{origin:'https://example.test'},innerHeight:720,
    earthObserver:null,fieldObserver:null,viewQuery:selector=>selector==='.earth-frame'?frames.earth:selector==='.field-frame'?frames.field:null,
    $:id=>id==='appHeader'?header:null,active:'telemetry',charts:[],map:null,cancelTableRender(){},cancelChartRender(){}};
  if('IntersectionObserver' in window)context.IntersectionObserver=window.IntersectionObserver;
  vm.createContext(context);vm.runInContext(['observeEarth','fieldVisibility','observeField','destroyView'].map(declaration).join('\n'),context);
  return {context,frames,messages,added,removed,observers,readyClasses,sceneState,
    observe(kind){context[kind==='earth'?'observeEarth':'observeField']();},
    owner(kind){return context[kind+'Observer'];},setBounds(kind,value){bounds[kind]=value;},
    scroll(){for(const callback of [...listeners.get('scroll')||[]])callback();},
    scrollCount(){return listeners.get('scroll')?.size||0;}};
}
for(const kind of ['earth','field'])test(kind+' without IntersectionObserver follows scroll visibility and disconnects its passive listener',()=>{
  const h=harness();h.observe(kind);assert.equal(h.messages[kind].at(-1).visible,true);assert.equal(h.messages[kind].at(-1).origin,'https://example.test');
  assert.equal(h.messages[kind].at(-1).type,'dms:'+kind+'-visibility');
  assert.equal(h.scrollCount(),1);assert.equal(h.added[0].settings.passive,true);assert.equal(typeof h.owner(kind).disconnect,'function');
  h.setBounds(kind,{width:800,height:600,top:720,bottom:1320});h.scroll();assert.equal(h.messages[kind].at(-1).visible,false);
  h.setBounds(kind,{width:800,height:600,top:80,bottom:680});h.scroll();assert.equal(h.messages[kind].at(-1).visible,true);
  const count=h.messages[kind].length;h.owner(kind).disconnect();assert.equal(h.scrollCount(),0);
  h.setBounds(kind,{width:800,height:600,top:-601,bottom:-1});h.scroll();assert.equal(h.messages[kind].length,count);
  assert.equal(h.removed[0].callback,h.added[0].callback);
});
for(const kind of ['earth','field'])test(kind+' scroll fallback sends only visibility changes while onload always catches up the child listener',()=>{
  const h=harness();h.observe(kind);assert.equal(h.messages[kind].length,1);
  for(let i=0;i<12;i++)h.scroll();assert.equal(h.messages[kind].length,1,'visible scroll does not reset child clocks repeatedly');
  h.frames[kind].onload();assert.equal(h.messages[kind].length,2,'load forces an unchanged visible state to a late child listener');
  assert.equal(h.messages[kind].at(-1).visible,true);
  for(let i=0;i<12;i++)h.scroll();assert.equal(h.messages[kind].length,2);
  h.setBounds(kind,{width:800,height:600,top:720,bottom:1320});h.scroll();assert.equal(h.messages[kind].length,3);assert.equal(h.messages[kind].at(-1).visible,false);
  for(let i=0;i<12;i++)h.scroll();assert.equal(h.messages[kind].length,3,'hidden scroll does not reset child clocks repeatedly');
  h.frames[kind].onload();assert.equal(h.messages[kind].length,4,'load also forces an unchanged hidden state');
  assert.equal(h.messages[kind].at(-1).visible,false);
  for(let i=0;i<12;i++)h.scroll();assert.equal(h.messages[kind].length,4);
  h.setBounds(kind,{width:800,height:600,top:80,bottom:680});h.scroll();assert.equal(h.messages[kind].length,5);assert.equal(h.messages[kind].at(-1).visible,true);
  h.owner(kind).disconnect();
});
test('fallback dedup follows the visibility value even when the reason for hiding changes',()=>{
  for(const kind of ['earth','field']){
    const h=harness();h.observe(kind);
    h.context.document.hidden=true;h.scroll();assert.equal(h.messages[kind].length,2);assert.equal(h.messages[kind].at(-1).visible,false);
    h.context.document.hidden=false;h.context.document.documentElement.dataset.clientPortrait='true';h.scroll();assert.equal(h.messages[kind].length,2);
    h.context.document.documentElement.dataset.clientPortrait='false';h.setBounds(kind,{width:0,height:600,top:80,bottom:680});h.scroll();assert.equal(h.messages[kind].length,2);
    h.setBounds(kind,{width:800,height:600,top:720,bottom:1320});h.scroll();assert.equal(h.messages[kind].length,2);
    h.setBounds(kind,{width:800,height:600,top:80,bottom:680});h.scroll();assert.equal(h.messages[kind].length,3);assert.equal(h.messages[kind].at(-1).visible,true);
    h.owner(kind).disconnect();
  }
});
test('a forced load sync updates the fallback cache before the next scroll',()=>{
  for(const kind of ['earth','field']){
    const h=harness();h.observe(kind);
    h.setBounds(kind,{width:800,height:600,top:720,bottom:1320});h.frames[kind].onload();assert.equal(h.messages[kind].length,2);assert.equal(h.messages[kind].at(-1).visible,false);
    h.scroll();assert.equal(h.messages[kind].length,2);
    h.setBounds(kind,{width:800,height:600,top:80,bottom:680});h.frames[kind].onload();assert.equal(h.messages[kind].length,3);assert.equal(h.messages[kind].at(-1).visible,true);
    h.scroll();assert.equal(h.messages[kind].length,3);h.owner(kind).disconnect();
  }
});
test('undefined, null and nonfunction IntersectionObserver values retain both scroll fallbacks',()=>{
  for(const io of [undefined,null,{},false])for(const kind of ['earth','field']){
    const h=harness({io});assert.doesNotThrow(()=>h.observe(kind));assert.equal(h.scrollCount(),1,kind+' fallback');
    assert.equal(h.messages[kind].at(-1).visible,true);h.scroll();h.scroll();assert.equal(h.messages[kind].length,1);h.owner(kind).disconnect();assert.equal(h.scrollCount(),0);
  }
});
test('supported IntersectionObserver keeps the existing geometry callbacks and adds no scroll listener',()=>{
  for(const kind of ['earth','field']){
    const h=harness({io:true});h.observe(kind);assert.equal(h.scrollCount(),0);assert.equal(h.added.length,0);
    assert.equal(h.observers.length,1);const observer=h.observers[0];assert.equal(h.owner(kind),observer);assert.equal(observer.observed[0],h.frames[kind]);
    assert.equal(observer.settings.threshold,0);if(kind==='field')assert.equal(observer.settings.rootMargin,'-80px 0px 0px 0px');
    const initialCount=h.messages[kind].length;observer.trigger();observer.trigger();assert.equal(h.messages[kind].length,initialCount+2,'IO retains its existing forced synchronization');
    h.setBounds(kind,{width:800,height:600,top:-601,bottom:-1});observer.trigger();assert.equal(h.messages[kind].at(-1).visible,false);
    h.setBounds(kind,{width:800,height:600,top:80,bottom:680});observer.trigger();assert.equal(h.messages[kind].at(-1).visible,true);
    observer.disconnect();assert.equal(observer.disconnected,true);
  }
});
test('scroll fallback preserves document-hidden, portrait, dimensions and field-header coverage rules',()=>{
  for(const kind of ['earth','field']){
    const h=harness();h.observe(kind);
    h.context.document.hidden=true;h.scroll();assert.equal(h.messages[kind].at(-1).visible,false);
    h.context.document.hidden=false;h.context.document.documentElement.dataset.clientPortrait='true';h.scroll();assert.equal(h.messages[kind].at(-1).visible,false);
    h.context.document.documentElement.dataset.clientPortrait='false';h.scroll();assert.equal(h.messages[kind].at(-1).visible,true);
    for(const rect of [{width:0,height:600,top:80,bottom:680},{width:800,height:0,top:80,bottom:80}]){h.setBounds(kind,rect);h.scroll();assert.equal(h.messages[kind].at(-1).visible,false);}
    h.setBounds(kind,{width:800,height:600,top:-520,bottom:80});h.scroll();assert.equal(h.messages[kind].at(-1).visible,kind==='earth');
    h.setBounds(kind,{width:800,height:600,top:-519,bottom:81});h.scroll();assert.equal(h.messages[kind].at(-1).visible,true);
    h.owner(kind).disconnect();
  }
});
test('field scroll checks visibility only; load completion still owns full readiness synchronization',()=>{
  const h=harness();h.observe('field');assert.equal(h.readyClasses.length,0);
  h.sceneState.readyState='ready';h.scroll();assert.equal(h.readyClasses.length,0);
  h.frames.field.onload();assert.deepEqual(h.readyClasses,['is-ready']);assert.equal(h.messages.field.at(-1).visible,true);
  h.owner('field').disconnect();
});
test('actual view destruction removes both fallback listeners and clears their ownership',()=>{
  const h=harness();h.observe('earth');h.observe('field');assert.equal(h.scrollCount(),2);
  h.context.destroyView();assert.equal(h.scrollCount(),0);assert.equal(h.context.earthObserver,null);assert.equal(h.context.fieldObserver,null);
  assert.equal(h.messages.earth.at(-1).visible,false);assert.equal(h.messages.field.at(-1).visible,false);
  const count=h.messages.earth.length+h.messages.field.length;h.scroll();assert.equal(h.messages.earth.length+h.messages.field.length,count);
  assert.equal(h.removed.length,2);
});
test('views without an iframe create no observer or scroll fallback',()=>{
  const h=harness();h.context.viewQuery=()=>null;h.observe('earth');h.observe('field');
  assert.equal(h.scrollCount(),0);assert.equal(h.added.length,0);assert.equal(h.context.earthObserver,null);assert.equal(h.context.fieldObserver,null);
});
