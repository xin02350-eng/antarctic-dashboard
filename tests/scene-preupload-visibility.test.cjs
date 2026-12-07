'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{parse}=require('acorn');
const {visibilityGate}=require('../js/polar-camera.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-scene.js'),'utf8'),tree=parse(source,{ecmaVersion:'latest'});
function declarationNode(name){
  let found;
  function visit(node){
    if(!node||typeof node!=='object'||found)return;
    if(node.type==='FunctionDeclaration'&&node.id?.name===name){found=node;return;}
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')visit(value);
  }
  visit(tree);assert.ok(found,'Actual scene declaration exists: '+name);return found;
}
function declaration(name){
  const node=declarationNode(name);return source.slice(node.start,node.end);
}
function framePrefix(){
  const node=declarationNode('frame');
  const elapsed=node.body.body.find(statement=>statement.type==='VariableDeclaration'&&statement.declarations.some(entry=>entry.id.name==='elapsed'));
  assert.ok(elapsed,'Actual frame has an elapsed declaration after reflection preparation');
  return source.slice(node.start,elapsed.start)+'framePrefixReached = true;\n}';
}
function harness(){
  let layoutReads=0,bounds={width:800,height:600,top:80,bottom:680};
  const parent={innerHeight:720},frame={style:{opacity:'0'},getBoundingClientRect(){layoutReads++;return bounds;}};
  const gate=visibilityGate('https://example.test',parent);
  const context={sceneInitialized:true,document:{hidden:false},contextLost:false,activity:gate,
    window:{frameElement:frame,parent,getComputedStyle(){throw Error('Opacity is not upload eligibility');}}};
  vm.createContext(context);vm.runInContext(declaration('canRender')+'\n'+declaration('canPreupload'),context);
  return {context,parent,frame,gate,allowed:()=>context.canPreupload(),renderable:()=>context.canRender(),reads:()=>layoutReads,setBounds(value){bounds=value;}};
}
function frameHarness(pending){
  const h=harness(),events=[];let eligibilityCalls=0,rebuilds=0,scheduledFrames=0;
  const canPreupload=h.context.canPreupload;
  h.context.canPreupload=()=>{eligibilityCalls++;events.push('eligibility');return canPreupload();};
  Object.assign(h.context,{
    raf:17,lastFrame:11,panoramaSettled:true,framePrefixReached:false,readyProgramJob:0,
    cancelReadyPrograms(){events.push('cancelReady');h.context.readyProgramJob=0;},
    prepareModelPrograms(){events.push('modelPrograms');},prepareReadyPrograms(){events.push('readyPrograms');},
    requestAnimationFrame(){scheduledFrames++;return scheduledFrames;},
    environment:{
      pendingWork(){events.push('pendingWork');return pending;},
      afterFrame(){events.push('afterFrame');if(pending){rebuilds++;pending=false;events.push('rebuild');}},
      presentationReady(){events.push('presentationReady');return !pending;}
    }
  });
  vm.runInContext(framePrefix(),h.context);
  return Object.assign(h,{events,run(){h.context.framePrefixReached=false;h.context.frame(100);},eligibilityCalls:()=>eligibilityCalls,rebuilds:()=>rebuilds,scheduledFrames:()=>scheduledFrames});
}
test('preupload waits for initialization and all actual visibility/context gates without reading parent layout',()=>{
  const h=harness();h.context.sceneInitialized=false;assert.equal(h.allowed(),false);assert.equal(h.reads(),0);
  h.context.sceneInitialized=true;h.context.document.hidden=true;assert.equal(h.allowed(),false);h.context.document.hidden=false;
  h.context.contextLost=true;assert.equal(h.allowed(),false);h.context.contextLost=false;
  h.gate.page(false);assert.equal(h.allowed(),false);h.gate.page(true);
  h.gate.context(false);assert.equal(h.allowed(),false);h.gate.context(true);
  h.gate.message({origin:'https://example.test',source:h.parent,data:{type:'dms:field-visibility',visible:false}});assert.equal(h.allowed(),false);
  assert.equal(h.reads(),0);
  assert.equal(h.gate.message({origin:'https://other.test',source:h.parent,data:{type:'dms:field-visibility',visible:true}}),false);
  assert.equal(h.allowed(),false);
  h.gate.message({origin:'https://example.test',source:h.parent,data:{type:'dms:field-visibility',visible:true}});
  assert.equal(h.allowed(),true);assert.equal(h.reads(),1);
});
test('live iframe bounds close the stale-message race for hidden, zero-size and offscreen routes',()=>{
  const h=harness();assert.equal(h.renderable(),true);
  for(const bounds of [
    {width:0,height:600,top:0,bottom:600},{width:800,height:0,top:0,bottom:0},
    {width:800,height:600,top:-601,bottom:-1},{width:800,height:600,top:-600,bottom:0},
    {width:800,height:600,top:720,bottom:1320},{width:800,height:600,top:721,bottom:1321}
  ]){h.setBounds(bounds);assert.equal(h.allowed(),false,JSON.stringify(bounds));}
  for(const bounds of [{width:800,height:600,top:-599,bottom:1},{width:800,height:600,top:719,bottom:1319}]){
    h.setBounds(bounds);assert.equal(h.allowed(),true,'a positive visible part remains eligible');
  }
  assert.equal(h.reads(),8);
});
test('initial opacity does not prevent warming the current scene and standalone/opaque parents need no layout access',()=>{
  const h=harness();assert.equal(h.frame.style.opacity,'0');assert.equal(h.allowed(),true);
  h.context.window.frameElement=null;
  Object.defineProperty(h.parent,'innerHeight',{get(){throw Error('Opaque parent must not be inspected');}});
  assert.equal(h.allowed(),true);assert.equal(h.reads(),1);
});
test('routine render eligibility adds no layout reads and optional preparation receives the predicate',()=>{
  const h=harness();for(let i=0;i<120;i++)assert.equal(h.renderable(),true);assert.equal(h.reads(),0);
  for(let i=0;i<3;i++)assert.equal(h.allowed(),true);assert.equal(h.reads(),3);
  assert.match(source,/canPreupload\s*:\s*canPreupload/);
  assert.doesNotMatch(declaration('canRender'),/getBoundingClientRect|getClientRects|canPreupload/);
  assert.doesNotMatch(declaration('frame'),/getBoundingClientRect|getClientRects/);
});

test('the actual frame skips upload eligibility and layout when no reflection work is pending',()=>{
  const h=frameHarness(false);h.setBounds({width:0,height:0,top:0,bottom:0});
  h.run();
  assert.equal(h.eligibilityCalls(),0);assert.equal(h.reads(),0);assert.equal(h.rebuilds(),0);
  assert.deepEqual(h.events,['pendingWork','afterFrame','presentationReady']);
  assert.equal(h.context.framePrefixReached,true);
});

test('the actual frame defers pending reflection work while hidden without scheduling a busy RAF',()=>{
  const h=frameHarness(true);h.setBounds({width:0,height:0,top:0,bottom:0});
  h.run();h.run();
  assert.equal(h.eligibilityCalls(),2);assert.equal(h.reads(),2);assert.equal(h.rebuilds(),0);
  assert.deepEqual(h.events,['pendingWork','eligibility','pendingWork','eligibility']);
  assert.equal(h.context.framePrefixReached,false);assert.equal(h.context.raf,0);assert.equal(h.scheduledFrames(),0);
});

test('the actual frame rebuilds pending visible reflections once before checking presentation readiness',()=>{
  const h=frameHarness(true);h.run();
  assert.deepEqual(h.events,['pendingWork','eligibility','afterFrame','rebuild','presentationReady']);
  assert.equal(h.context.framePrefixReached,true);assert.equal(h.rebuilds(),1);
  h.run();
  assert.equal(h.context.framePrefixReached,true);assert.equal(h.rebuilds(),1);
  assert.equal(h.eligibilityCalls(),1);assert.equal(h.reads(),1);assert.equal(h.scheduledFrames(),0);
});

test('the actual ready frame cancels a queued idle preparation once without reading layout',()=>{
  const h=frameHarness(false);h.context.readyProgramJob=29;h.run();assert.equal(h.context.readyProgramJob,0);assert.deepEqual(h.events,['pendingWork','afterFrame','presentationReady','cancelReady']);assert.equal(h.reads(),0);
  h.run();assert.equal(h.events.filter(event=>event==='cancelReady').length,1);assert.equal(h.reads(),0);
});

test('a material-wait frame requests bounded preparation and returns without an animation polling loop',()=>{
  const h=frameHarness(false);h.context.environment.presentationReady=()=>{h.events.push('presentationReady');return false;};h.run();assert.deepEqual(h.events,['pendingWork','afterFrame','presentationReady','modelPrograms','readyPrograms']);assert.equal(h.context.framePrefixReached,false);assert.equal(h.scheduledFrames(),0);
});

test('unavailable iframe bounds hints preserve eligibility after initialization and render gates pass',()=>{
  for(const hint of ['frameElement','bounds','parentHeight']){
    const h=harness();
    if(hint==='frameElement')Object.defineProperty(h.context.window,'frameElement',{get(){throw Error('Frame hint unavailable');}});
    if(hint==='bounds')h.frame.getBoundingClientRect=()=>{throw Error('Bounds hint unavailable');};
    if(hint==='parentHeight')Object.defineProperty(h.parent,'innerHeight',{get(){throw Error('Parent height unavailable');}});
    assert.equal(h.allowed(),true,hint+' does not deadlock an otherwise eligible scene');
    h.context.sceneInitialized=false;assert.equal(h.allowed(),false);
    h.context.sceneInitialized=true;h.context.document.hidden=true;assert.equal(h.allowed(),false);
  }
});
