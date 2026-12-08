'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../js/expedition-atmosphere.js'),'utf8').replace(/\r\n?/g,'\n');
const bleed='      var edgeBleed = 2 / dpr;\n',filter='        // Rotated sprites fit inside this conservative radius. Retain two\n        // backing-store pixels for filtering/AA at every supported DPR.\n        var margin = (p.layer === \'powder\' ? p.radius : p.length) + edgeBleed;\n        if (p.x < -margin || p.x > width + margin || p.y < -margin || p.y > height + margin) return;\n';
assert.ok(source.includes(bleed)&&source.includes(filter));
const referenceTick=`  function tick(previous, now) {
    if (!Number.isFinite(now)) return { draw: false, delta: 0, last: previous };
    if (!Number.isFinite(previous)) return { draw: true, delta: 0, last: now };
    var elapsed = Math.max(0, now - previous);
    if (elapsed < FRAME_INTERVAL) return { draw: false, delta: 0, last: previous };
    return { draw: true, delta: Math.min(MAX_DELTA, elapsed / 1000), last: now };
  }
`;
const cullingOnly=source.replace(/  function tick\(previous, now\) \{[\s\S]*?\n  \}\n(?=  function listen)/,referenceTick)
  .replace('lastFrame = clock;','lastFrame = clock.last;')
  .replace('      // Retain native rotation precision without copying the whole paint state.\n      var transformed = false;\n','')
  .replace('          context.setTransform(dpr, 0, 0, dpr, 0, 0); context.translate(p.x, p.y);\n          transformed = true;','          context.save(); context.translate(p.x, p.y);')
  .replace('        } else {\n          if (transformed) { context.setTransform(dpr, 0, 0, dpr, 0, 0); transformed = false; }','          context.restore();\n        } else {')
  .replace('      if (transformed) context.setTransform(dpr, 0, 0, dpr, 0, 0);\n','');
const original=cullingOnly.replace(bleed,'').replace(filter,'');
function api(code){const module={exports:{}};vm.runInNewContext(code,{module});return module.exports;}
class Context{
  constructor(canvas){this.canvas=canvas;this.ops=[];this.total=0;this.x=0;this.y=0;this.rotation=0;this.dpr=1;this.stack=[];this.globalAlpha=1;this.saves=0;this.restores=0;}
  save(){this.saves++;this.stack.push([this.x,this.y,this.rotation,this.globalAlpha]);}restore(){this.restores++;[this.x,this.y,this.rotation,this.globalAlpha]=this.stack.pop();}
  translate(x,y){this.x+=x;this.y+=y;}rotate(angle){this.rotation+=angle;}scale(){}setTransform(a){this.dpr=a;this.x=this.y=this.rotation=0;}
  createRadialGradient(){return{addColorStop(){}};}fillRect(){}moveTo(){}lineTo(){}closePath(){}beginPath(){this.circle=null;}
  clearRect(){this.ops=[];}arc(x,y,r){this.circle=[x,y,r];}
  fill(){if(!this.circle)return;const[x,y,r]=this.circle;this.total++;this.ops.push({kind:'circle',args:[x,y,r,this.globalAlpha],bounds:[(x-r)*this.dpr,(y-r)*this.dpr,(x+r)*this.dpr,(y+r)*this.dpr]});}
  drawImage(image,x,y,w,h){const c=Math.cos(this.rotation),s=Math.sin(this.rotation),points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>[(this.x+a*c-b*s)*this.dpr,(this.y+a*s+b*c)*this.dpr]);this.total++;this.ops.push({kind:'image',args:[image.id,x,y,w,h,this.x,this.y,this.rotation,this.globalAlpha],bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]});}
}
function harness(code,{width=1440,height=900,dpr=1.5,still=false,view='network'}={}){
  let serial=0,id=0;const frames=new Map(),events={},docEvents={},media={desktop:{matches:true,addEventListener(){},removeEventListener(){}},reduced:{matches:still,addEventListener(){},removeEventListener(){}}};
  function canvas(){const result={id:++serial,style:{},setAttribute(){},hidden:false,width:0,height:0};result.ctx=new Context(result);result.getContext=()=>result.ctx;return result;}
  const target=canvas(),host={dataset:{},appendChild(){}},doc={hidden:false,body:{dataset:{view}},documentElement:{getAttribute:()=>null},createElement:canvas,getElementById:()=>host,querySelector:()=>null,addEventListener:(type,fn)=>docEvents[type]=fn,removeEventListener:type=>delete docEvents[type]};
  const win={innerWidth:width,innerHeight:height,devicePixelRatio:dpr,navigator:{hardwareConcurrency:8,deviceMemory:8},matchMedia:text=>text.includes('prefers-reduced')?media.reduced:media.desktop,requestAnimationFrame(fn){frames.set(++id,fn);return id;},cancelAnimationFrame:n=>frames.delete(n),addEventListener:(type,fn)=>events[type]=fn,removeEventListener:type=>delete events[type]};
  const controller=api(code).create({window:win,document:doc,host,canvas:target,seed:846201});
  return{controller,doc,docEvents,events,frames,target,advance(time){const current=[...frames.values()];frames.clear();current.forEach(fn=>fn(time));},visible(){return target.ctx.ops.filter(op=>op.bounds[2]>=-2&&op.bounds[3]>=-2&&op.bounds[0]<=target.width+2&&op.bounds[1]<=target.height+2);}};
}
test('only the off-canvas, paint-state and cadence changes differ from the original complete atmosphere program',()=>{
  assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'fe791423c28392832a84984eac6828398d6b53592d178c051d454c9e33e5e770');
});

test('native sprite transforms preserve every draw and restore the base transform without state-stack copies',()=>{
  const before=harness(cullingOnly),after=harness(source);
  for(let frame=0;frame<120;frame++){
    before.advance(frame*40);after.advance(frame*40);assert.deepEqual(after.target.ctx.ops,before.target.ctx.ops);
    for(const h of [before,after]){assert.equal(h.target.ctx.x,0);assert.equal(h.target.ctx.y,0);assert.equal(h.target.ctx.rotation,0);assert.equal(h.target.ctx.globalAlpha,1);assert.equal(h.target.ctx.stack.length,0);}
  }
  assert.ok(before.target.ctx.saves>1000);assert.equal(before.target.ctx.saves,before.target.ctx.restores);assert.equal(after.target.ctx.saves,0);assert.equal(after.target.ctx.restores,0);
});
test('visible transformed draws, motion and density remain exact across sizes and subpixel DPR',()=>{
  for(const options of [{},{width:3840,height:2160},{width:840,height:600,dpr:.8,view:'telemetry'},{still:true}]){
    const before=harness(original,options),after=harness(source,options);
    for(let frame=0;frame<120;frame++){before.advance(frame*40);after.advance(frame*40);assert.deepEqual(after.visible(),before.visible());assert.equal(JSON.stringify(after.controller.state()),JSON.stringify(before.controller.state()));}
    assert.ok(after.target.ctx.total<before.target.ctx.total*.9,'off-canvas work is actually removed');assert.equal(after.target.ctx.globalAlpha,1);assert.equal(after.target.ctx.stack.length,0);
  }
});

test('cadence retains the 30 fps cap across display grids and integrates actual accepted timestamps',()=>{
  const tick=api(source).tick;
  for(const hz of [30,60,90,120,144,165,240])for(const mode of ['direct','accumulated','rounded']){
    let clock=null,count=0,time=0,stamp=0;
    for(let i=0;i<hz*10;i++){
      const now=mode==='direct'?i*1000/hz:mode==='rounded'?Math.round(i*1000/hz):stamp,result=tick(clock,now);stamp+=1000/hz;
      if(result.draw){clock=result;count++;time+=result.delta;}
    }
    assert.ok(Math.abs(count-300)<=1,hz+' '+mode+' accepted '+count);assert.ok(Math.abs(time-clock.last/1000)<1e-9,'phase must not add motion time');
  }
});

test('cadence keeps bounded stall recovery, rejected timestamps and the live animation loop',()=>{
  const tick=api(source).tick,first=tick(null,0),next=tick(first,34),stalled=tick(next,10000);
  assert.equal(first.draw,true);assert.equal(first.delta,0);assert.equal(tick(next,33).draw,false);
  assert.equal(stalled.delta,api(source).limits.maxDelta);assert.equal(tick(stalled,10001).draw,false);
  for(const value of [NaN,Infinity,-1]){const rejected=tick(next,value);assert.equal(rejected.draw,false);assert.equal(rejected.last,next.last);assert.equal(rejected.phase,next.phase);}
  const h=harness(source);let paints=0;const clear=h.target.ctx.clearRect.bind(h.target.ctx);h.target.ctx.clearRect=()=>{paints++;clear();};
  for(let i=0;i<60;i++)h.advance(i*1000/60);assert.equal(paints,30);assert.ok(Math.abs(h.controller.state().time-58/60)<1e-9);
  h.doc.hidden=true;h.docEvents.visibilitychange();assert.equal(h.frames.size,0);h.doc.hidden=false;h.docEvents.visibilitychange();h.advance(20000);assert.ok(Math.abs(h.controller.state().time-58/60)<1e-9,'resume starts with zero delta');
});
test('visibility, route strength and disposal retain the original scheduling contract',()=>{
  const before=harness(original),after=harness(source);
  for(const h of [before,after]){h.advance(0);h.doc.hidden=true;h.docEvents.visibilitychange();assert.equal(h.frames.size,0);h.doc.hidden=false;h.docEvents.visibilitychange();h.controller.setView('telemetry');h.advance(100);}
  assert.deepEqual(after.visible(),before.visible());assert.equal(JSON.stringify(after.controller.state()),JSON.stringify(before.controller.state()));for(const h of [before,after]){h.controller.destroy();assert.equal(h.frames.size,0);assert.equal(h.controller.state().destroyed,true);}
});
