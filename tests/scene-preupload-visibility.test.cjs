'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{parse}=require('acorn');
const {visibilityGate}=require('../js/polar-camera.js');
const source=fs.readFileSync(path.join(__dirname,'../js/polar-scene.js'),'utf8'),tree=parse(source,{ecmaVersion:'latest'});
function declaration(name){
  let found;
  function visit(node){
    if(!node||typeof node!=='object'||found)return;
    if(node.type==='FunctionDeclaration'&&node.id?.name===name){found=node;return;}
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')visit(value);
  }
  visit(tree);assert.ok(found,'Actual scene declaration exists: '+name);return source.slice(found.start,found.end);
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
test('routine frame eligibility adds no layout reads; the scene passes the predicate only to optional preparation',()=>{
  const h=harness();for(let i=0;i<120;i++)assert.equal(h.renderable(),true);assert.equal(h.reads(),0);
  for(let i=0;i<3;i++)assert.equal(h.allowed(),true);assert.equal(h.reads(),3);
  assert.match(source,/canPreupload\s*:\s*canPreupload/);
  assert.doesNotMatch(declaration('canRender'),/getBoundingClientRect|getClientRects|canPreupload/);
  assert.doesNotMatch(declaration('frame'),/getBoundingClientRect|getClientRects|canPreupload/);
});
