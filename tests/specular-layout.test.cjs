'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create,outline}=require('../js/expedition-specular.js');
function harness({reduced=false,focused=false}={}){
  let dirty=true,flushes=0,reads=0,sequence=0,resizeCallback;
  const frames=new Map();
  function read(){reads++;if(dirty){flushes++;dirty=false;}}
  function node(tag='div',connected=false){
    const classes=new Set(),styles=new Map(),attrs=new Map(),listeners=new Map();
    const el={tagName:tag,dataset:{},hidden:false,isConnected:connected,children:[],parentElement:null,parentNode:null,w:240,h:84,
      classList:{add(...names){names.forEach(n=>classes.add(n));dirty=true;},remove(...names){names.forEach(n=>classes.delete(n));dirty=true;},toggle(name,value){if(value)classes.add(name);else classes.delete(name);dirty=true;},contains:name=>classes.has(name)},
      style:{setProperty(name,value,priority=''){styles.set(name,{value:String(value),priority});dirty=true;},getPropertyValue:name=>styles.get(name)?.value||'',getPropertyPriority:name=>styles.get(name)?.priority||'',removeProperty(name){styles.delete(name);dirty=true;}},
      setAttribute(name,value){attrs.set(name,String(value));dirty=true;},getAttribute:name=>attrs.get(name),
      appendChild(child){child.parentElement=child.parentNode=this;child.isConnected=this.isConnected;this.children.push(child);dirty=true;return child;},
      remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=this.parentElement=null;this.isConnected=false;dirty=true;},
      addEventListener(type,callback){listeners.set(type,callback);},removeEventListener(type){listeners.delete(type);},dispatch(type,event={}){listeners.get(type)?.(event);},
      closest:()=>null,contains(other){return other===this||this.children.includes(other);},
      getBoundingClientRect(){read();return {left:10,top:20,width:this.w,height:this.h};}};
    for(const name of ['offsetWidth','clientWidth'])Object.defineProperty(el,name,{get(){read();return this.w;}});
    for(const name of ['offsetHeight','clientHeight'])Object.defineProperty(el,name,{get(){read();return this.h;}});
    return el;
  }
  const sources=Array.from({length:4},(_,i)=>{const el=node('button',true);el.classList.add(i%2?'node-entry':'mini-signal');el.w+=i*10;el.style.setProperty('--surface-light','.3','important');return el;});
  const doc=node('document',true);doc.hidden=false;doc.querySelectorAll=()=>sources;doc.createElementNS=(_ns,tag)=>node(tag);doc.activeElement=focused?sources[0]:null;
  const env={matchMedia:query=>({matches:query.includes('reduced-motion')&&reduced,addEventListener(){},removeEventListener(){}}),
    getComputedStyle(){read();return {borderTopLeftRadius:'10px'};},
    requestAnimationFrame(callback){frames.set(++sequence,callback);return sequence;},cancelAnimationFrame(id){frames.delete(id);},
    ResizeObserver:class{constructor(callback){resizeCallback=callback;}observe(){}disconnect(){}},
    IntersectionObserver:class{observe(){}disconnect(){}}};
  const api=create(doc,env);
  return {api,sources,frames,metrics:()=>({flushes,reads}),reset(){dirty=true;flushes=reads=0;},resize(changes){resizeCallback(changes.map(target=>({target})));},settle(){let steps=0;while(frames.size&&steps++<100){const [id,callback]=frames.entries().next().value;frames.delete(id);callback(steps*16);}assert.equal(frames.size,0);},frameOf:el=>el.children.find(n=>n.getAttribute('class')==='specular-frame')};
}
test('mount measures all reflection boxes before writing any measured SVG or paint state',()=>{
  const h=harness();h.api.mount();assert.equal(h.metrics().flushes,2,'one candidate scan and one complete geometry read phase');
  for(const el of h.sources){const frame=h.frameOf(el);assert.equal(frame.getAttribute('viewBox'),`0 0 ${el.w} ${el.h}`);for(const path of frame.children.filter(n=>n.tagName==='path'))assert.equal(path.getAttribute('d'),outline(el.w,el.h,10));assert.equal(el.style.getPropertyValue('--surface-light'),'0');}
  assert.equal(h.frames.size,0,'neutral cards create no permanent RAF');
});
test('resize coalesces duplicate targets and reads every affected card before painting',()=>{
  const h=harness();h.api.mount();h.sources[0].w=320;h.sources[1].h=100;h.reset();h.resize([h.sources[0],h.sources[1],h.sources[0]]);
  assert.equal(h.metrics().flushes,1);assert.equal(h.metrics().reads,6,'two dimensions and one computed radius per unique card');
  assert.equal(h.frameOf(h.sources[0]).getAttribute('viewBox'),'0 0 320 84');assert.equal(h.frameOf(h.sources[1]).getAttribute('viewBox'),'0 0 250 100');
});
test('pointer reflection and keyboard focus preserve their original final paint and release animation work',()=>{
  const h=harness();h.api.mount();const el=h.sources[0];el.dispatch('pointerenter',{clientX:130,clientY:62,pointerType:'mouse',buttons:0});h.settle();
  assert.equal(el.classList.contains('surface-hover'),true);assert.equal(el.style.getPropertyValue('--surface-light'),'1');assert.equal(el.style.getPropertyValue('--surface-lift'),'2px');
  h.sources[1].dispatch('focusin');h.settle();assert.equal(h.sources[1].style.getPropertyValue('--surface-light'),'1');
  el.dispatch('pointerleave');h.settle();assert.equal(el.style.getPropertyValue('--surface-light'),'0');
  h.sources[1].dispatch('focusout',{relatedTarget:null});h.settle();assert.equal(h.sources[1].style.getPropertyValue('--surface-light'),'0');
});
test('initial keyboard focus, reduced motion and cleanup keep accessible styling and authored values',()=>{
  const h=harness({reduced:true,focused:true});h.api.mount();h.settle();const el=h.sources[0];
  assert.equal(el.classList.contains('surface-focus'),true);assert.equal(el.style.getPropertyValue('--surface-light'),'1');assert.equal(el.style.getPropertyValue('--surface-lift'),'0px');
  h.api.destroy();assert.equal(h.frameOf(el),undefined);assert.equal(el.classList.contains('specular-host'),false);assert.equal(el.style.getPropertyValue('--surface-light'),'.3');assert.equal(el.style.getPropertyPriority('--surface-light'),'important');
});
