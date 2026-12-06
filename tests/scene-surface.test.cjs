'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{apply}=require('../js/scene-surface.js');
// Mirrors the pinned r128 public renderer size setters, including their implicit
// resize and viewport. No WebGL driver or reduced rendering settings are used.
function renderer(modern=true){
  let width=300,height=150,ratio=1,writes=0,allocations=[];
  const canvas={style:{},_width:300,_height:150};
  for(const key of ['width','height'])Object.defineProperty(canvas,key,{get(){return this['_'+key];},set(value){writes++;this['_'+key]=value;allocations.push([this._width,this._height]);}});
  const result={domElement:canvas,xr:{isPresenting:false},getPixelRatio:()=>ratio,getSize:()=>[width,height],getWrites:()=>writes,getAllocations:()=>allocations,viewport:[],setViewport(...values){this.viewport=values;},
    setPixelRatio(value){ratio=value;this.setSize(width,height,false);},
    setSize(w,h,style=true){if(this.xr.isPresenting)return;width=w;height=h;canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio);if(style){canvas.style.width=w+'px';canvas.style.height=h+'px';}this.setViewport(0,0,w,h);}};
  if(modern)result.setDrawingBufferSize=function(w,h,r){width=w;height=h;ratio=r;canvas.width=Math.floor(w*r);canvas.height=Math.floor(h*r);this.setViewport(0,0,w,h);};
  return result;
}
function state(r){return {size:r.getSize(),ratio:r.getPixelRatio(),width:r.domElement.width,height:r.domElement.height,style:r.domElement.style,viewport:r.viewport};}

test('single buffer resizing preserves final size, DPR, style and viewport over window/quality changes',()=>{
  const before=renderer(),after=renderer();
  for(const [w,h,r] of [[1280,720,1.5],[1365,767,1.25],[1920,1080,.973],[3840,2160,.481],[844,390,1.5],[0,0,1],[1280,720,1.5]]){
    before.setPixelRatio(r);before.setSize(w,h);assert.equal(apply(after,w,h,r),true);assert.deepEqual(state(after),state(before));
  }
  assert.equal(after.getWrites(),before.getWrites()/2);
});
test('unchanged dimensions avoid buffer reset while correcting CSS dimensions',()=>{
  const r=renderer();apply(r,1280,720,1.5);const writes=r.getWrites();
  for(let i=0;i<20;i++)assert.equal(apply(r,1280,720,1.5),false);
  r.domElement.style.width='100%';apply(r,1280,720,1.5);assert.equal(r.domElement.style.width,'1280px');assert.equal(r.getWrites(),writes);
});
test('external buffer changes and independent renderers cannot reuse an invalid size',()=>{
  const a=renderer(),b=renderer();apply(a,1280,720,1.5);apply(b,1280,720,1.5);
  a.setPixelRatio(1);assert.equal(apply(a,1280,720,1.5),true);assert.equal(a.getPixelRatio(),1.5);assert.equal(b.getPixelRatio(),1.5);
  a.domElement.width=0;assert.equal(apply(a,1280,720,1.5),true);assert.equal(a.domElement.width,1920);
});
test('older renderers and XR retain their existing public setter behavior',()=>{
  const before=renderer(false),after=renderer(false);before.setPixelRatio(1.25);before.setSize(1365,767);apply(after,1365,767,1.25);assert.deepEqual(state(after),state(before));
  after.xr.isPresenting=true;assert.equal(apply(after,1920,1080,1.5),false);after.xr.isPresenting=false;apply(after,1920,1080,1.5);assert.deepEqual(after.getSize(),[1920,1080]);
});

