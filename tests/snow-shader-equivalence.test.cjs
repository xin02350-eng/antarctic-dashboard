'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),T=require('../assets/three.min.js'),E=require('../js/polar-environment.js');
const guard='\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nif(p.y<.115||p.y>.975){gl_FragColor=vec4(.59,.66,.73,0.);return;}\n#endif\n';
function plumes(){const env=E.create({...T,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{tier:'balanced',terrainSegments:64},setTimeout:()=>0,clearTimeout(){}});return env.group.getObjectByName('layered-blowing-snow').children;}
test('snow pruning keeps original shader arithmetic, material state and precision fallback',()=>{
  for(const plume of plumes()){
    const m=plume.material;assert.equal(m.transparent,true);assert.equal(m.depthWrite,false);assert.equal(m.blending,T.NormalBlending);assert.equal(m.side,T.DoubleSide);assert.equal(m.stencilWrite,false);
    assert.ok(m.fragmentShader.includes(guard));const original=m.fragmentShader.replace(guard,'');
    assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'d2f6edcd3416d3c9eed54491eae133c89ebbb11104c3da1036642e1cd201509a','all original calculations and their order remain unchanged');
  }
});
test('the padded UV regions have zero original envelope, including a rounding margin',()=>{
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  for(const x of [0,.01,.1,.25,.5,.8,.95,1])for(const y of [0,.01,.05,.1,.114999,.975001,.98,.99,1])for(const noise of [-.001,0,.1,.5,.9,1,1.001]){
    const bottom=.12+noise*.2,envelope=smooth(0,.18,x)*(1-smooth(.75,1,x))*smooth(bottom,bottom+.15,y)*(1-smooth(.48,.97,y));assert.equal(envelope,0);
  }
});
