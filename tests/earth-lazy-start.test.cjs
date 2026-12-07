'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEarthHarness}=require('./helpers/earth-runtime-harness.cjs');
test('a waiting Earth ignores forged, unrelated and malformed parent hints',()=>{
  const h=createEarthHarness({frameVisible:false});h.rectVisible(true);
  for(const override of [{origin:'https://other.test'},{source:{}},{data:{type:'other',visible:true}},{data:{type:'dms:earth-visibility',visible:'yes'}}])h.sendVisibility(true,override);
  assert.equal(h.constructions.length,0);assert.equal(h.primary(),undefined);h.sendVisibility(true);assert.equal(h.constructions.length,1);
});
test('waiting Earth respects real bounds even before the parent hidden hint arrives',()=>{
  const h=createEarthHarness({frameVisible:false});h.sendVisibility(true);h.resize();assert.equal(h.constructions.length,0);
  h.visibility(true);assert.equal(h.constructions.length,1);h.visibility(true);h.resize();assert.equal(h.constructions.length,1);
});
test('BFCache suspends a cold Earth and starts it only after pageshow',()=>{
  const h=createEarthHarness({frameVisible:false});h.pagehide(true);h.visibility(true);h.resize();assert.equal(h.constructions.length,0);assert.equal(h.timers.size,0);
  h.pageshow();assert.equal(h.constructions.length,1);h.primary().success();h.frame();assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});
test('navigation away from an uninitialized Earth never creates or disposes a renderer afterward',()=>{
  const h=createEarthHarness({frameVisible:false,observer:true});h.pagehide(false);h.visibility(true);h.resize();h.pageshow();h.intersect();
  assert.equal(h.constructions.length,0);assert.equal(h.primary(),undefined);assert.equal(h.timers.size,0);assert.equal(h.frames.size,0);assert.equal(h.observerDisconnects(),1);
});
test('intersection can wake a waiting Earth without parent messages, and disconnects afterward',()=>{
  const h=createEarthHarness({frameVisible:false,observer:true});h.intersect();assert.equal(h.constructions.length,0);h.rectVisible(true);h.intersect();
  assert.equal(h.constructions.length,1);assert.equal(h.observerDisconnects(),1);h.intersect();assert.equal(h.constructions.length,1);
});
test('visible and standalone Earth retain synchronous initialization and optional hint failure fallback',()=>{
  for(const options of [{},{standalone:true},{boundsError:true}]){const h=createEarthHarness(options);assert.equal(h.constructions.length,1);assert.equal(h.compiles.length,1);h.primary().success();h.frame();assert.equal(h.elements.earthViewport.dataset.readyState,'ready');}
});
test('Earth waits for an absent library, then initializes once using the recovered namespace',()=>{
  const h=createEarthHarness({libraryMissing:true});assert.equal(h.constructions.length,0);h.libraryReady();assert.equal(h.constructions.length,1);h.primary().success();h.frame();assert.equal(h.elements.earthViewport.dataset.readyState,'ready');h.libraryReady();assert.equal(h.constructions.length,1);
});
test('recovered libraries respect hidden/disposed ownership and terminal library failures settle existing fallback',()=>{
  const hidden=createEarthHarness({libraryMissing:true,frameVisible:false});hidden.libraryReady();assert.equal(hidden.constructions.length,0);hidden.visibility(true);assert.equal(hidden.constructions.length,1);
  const left=createEarthHarness({libraryMissing:true});left.pagehide();left.libraryReady();assert.equal(left.constructions.length,0);
  const failed=createEarthHarness({libraryMissing:true});failed.libraryFailed();assert.equal(failed.constructions.length,0);assert.equal(failed.elements.earthViewport.dataset.readyState,'unavailable');assert.equal(failed.elements.globeFallback.hidden,false);
});
