'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEarthHarness}=require('./helpers/earth-runtime-harness.cjs');
const data=name=>({type:'FeatureCollection',features:[],fixture:name});
function allGeo(h){for(const name of ['countries','geolines','rivers'])h.resolveGeo(name,data(name));}

test('initially hidden iframe defers the complete renderer and scene until it is shown',()=>{
  const h=createEarthHarness({frameVisible:false});
  h.frame();assert.equal(h.compiles.length,0);assert.equal(h.renders.length,0);
  assert.equal(h.primary(),undefined);assert.equal(h.renderer(),undefined);assert.equal(h.timers.size,0);assert.equal(h.frames.size,0);
  h.visibility(true);assert.ok(h.renderer());h.primary().success();h.frame();
  assert.equal(h.compiles.length,1);assert.equal(h.renders.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  h.visibility(true);h.visibility(true);h.frame();assert.equal(h.compiles.length,1);assert.equal(h.frames.size,1);
});

test('bounds-derived initial hidden state recovers on show and resize without a parent message',()=>{
  const h=createEarthHarness({frameVisible:false});assert.equal(h.renderer(),undefined);h.frame();
  assert.equal(h.compiles.length,0);assert.equal(h.renders.length,0);
  h.rectVisible(true);h.resize();h.primary().success();h.frame();
  assert.equal(h.compiles.length,1);assert.equal(h.renders.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  h.resize();h.frame();assert.equal(h.compiles.length,1);assert.equal(h.frames.size,1);
});

test('authenticated parent hidden state survives positive bounds and resize until parent resumes',()=>{
  const h=createEarthHarness({frameVisible:false});h.sendVisibility(false);h.rectVisible(true);
  h.resize();h.frame();assert.equal(h.renderer(),undefined);assert.equal(h.primary(),undefined);
  assert.equal(h.compiles.length,0);assert.equal(h.renders.length,0);assert.equal(h.frames.size,0);
  h.sendVisibility(true);h.primary().success();h.frame();
  assert.equal(h.compiles.length,1);assert.equal(h.renders.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});

test('normal visible startup warms once, waits for a map, and reveals only its first successful render',()=>{
  const h=createEarthHarness();h.frame();
  assert.equal(h.compiles.length,1);assert.equal(h.renders.length,0);assert.equal(h.messages.some(message=>message.state==='ready'),false);
  h.primary().success();assert.equal(h.elements.earthViewport.dataset.readyState,'loading');
  h.frame();assert.equal(h.renders.length,1);assert.equal(h.renders[0].map,h.primary().texture);
  assert.equal(h.elements.globeFallback.hidden,true);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  assert.equal(h.messages.at(-1).renderCount,1);assert.equal(h.frames.size,1);
  h.primary().success();h.visibility(true);h.visibility(true);assert.equal(h.frames.size,1);assert.equal(h.compiles.length,1);
});

test('a background document defers its initial warm and resumes when page visibility changes',()=>{
  const h=createEarthHarness({documentHidden:true});h.frame();assert.equal(h.compiles.length,0);
  assert.equal(h.renderer(),undefined);h.frame();assert.equal(h.renders.length,0);
  h.hidden(false);h.primary().success();h.frame();assert.equal(h.compiles.length,1);assert.equal(h.renders.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});

test('normal precompiled completion while hidden retains the texture without drawing',()=>{
  const h=createEarthHarness();h.visibility(false);h.primary().success();h.frame();
  assert.equal(h.renders.length,0);assert.equal(h.elements.earthViewport.dataset.surfaceSource,'precompiled');assert.equal(h.releases(h.primary().texture),0);
  h.visibility(true);h.frame();assert.equal(h.renders.at(-1).map,h.primary().texture);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});

test('hidden fallback updates coalesce into one latest-data canvas on return',async()=>{
  const h=createEarthHarness();h.visibility(false);h.primary().error();
  h.resolveGeo('geolines',data('lines'));await h.flush();h.timer(2500);
  h.resolveGeo('countries',data('countries'));h.resolveGeo('rivers',data('rivers'));await h.flush();
  assert.equal(h.paints.length,0);assert.equal(h.renders.length,0);
  h.visibility(true);h.frame();
  assert.equal(h.paints.length,1);assert.deepEqual(Object.keys(h.paints[0].geography).sort(),['countries','geolines','rivers']);
  assert.equal(h.paints[0].geography.countries.fixture,'countries');assert.equal(h.paints[0].geography.rivers.fixture,'rivers');
  assert.equal(h.elements.earthViewport.dataset.surfaceSource,'runtime');assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  h.visibility(true);h.frame();assert.equal(h.paints.length,1);
});

test('fallback preparation checks actual hidden frame geometry even before a parent message arrives',async()=>{
  const h=createEarthHarness();h.rectVisible(false);h.primary().error();allGeo(h);await h.flush();h.frame();
  assert.equal(h.paints.length,0);assert.equal(h.renders.length,0);
  h.visibility(true);h.frame();assert.equal(h.paints.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});

test('late precompiled map while hidden supersedes queued fallback without painting it',async()=>{
  const h=createEarthHarness();h.visibility(false);h.timer(6000);allGeo(h);await h.flush();
  assert.equal(h.paints.length,0);h.primary().success();
  assert.equal(h.elements.earthViewport.dataset.surfaceSource,'precompiled');assert.equal(h.releases(h.primary().texture),0);
  h.visibility(true);h.frame();
  assert.equal(h.paints.length,0);assert.equal(h.renders.at(-1).map,h.primary().texture);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
});

test('fallback painter failure remains recoverable by a late full-quality primary image',async()=>{
  const h=createEarthHarness({paintError:true});h.timer(6000);allGeo(h);await h.flush();h.frame();
  assert.equal(h.paints.length,0);assert.equal(h.renders.length,0);assert.equal(h.elements.earthViewport.dataset.readyState,'unavailable');
  assert.match(h.elements.globeStatus.textContent,/地理背景暂不可用/);
  h.primary().success();assert.equal(h.elements.earthViewport.dataset.readyState,'unavailable');
  h.frame();assert.equal(h.renders.length,1);assert.equal(h.renders[0].map,h.primary().texture);
  assert.equal(h.elements.earthViewport.dataset.surfaceSource,'precompiled');assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  assert.equal(h.elements.globeFallback.hidden,true);assert.equal(h.paints.length,0);
});

test('partial timeout and final countries response do not paint the same complete revision twice',async()=>{
  const h=createEarthHarness();h.primary().error();
  h.resolveGeo('geolines',data('lines'));h.resolveGeo('rivers',data('rivers'));await h.flush();
  h.timer(2500);h.frame();assert.equal(h.paints.length,1);assert.equal(h.paints[0].geography.countries,undefined);
  h.resolveGeo('countries',data('last-country'));await h.flush();h.frame();
  assert.equal(h.paints.length,2,'country arrival and Promise.all completion share one revision');
  assert.equal(h.paints.at(-1).geography.countries.fixture,'last-country');
  h.visibility(true);h.frame();assert.equal(h.paints.length,2);
});

test('all geography failures still produce one usable bounded fallback after a hidden return',async()=>{
  const h=createEarthHarness();h.visibility(false);h.primary().error();
  for(const name of ['countries','geolines','rivers'])h.rejectGeo(name);await h.flush();
  assert.equal(h.paints.length,0);h.visibility(true);h.frame();
  assert.equal(h.paints.length,1);assert.ok(Object.values(h.paints[0].geography).every(value=>value===null));
  assert.match(h.elements.globeStatus.textContent,/地理边界暂未加载/);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  assert.equal(h.timers.size,0);h.visibility(true);h.frame();assert.equal(h.paints.length,1);
});

test('a timed-out empty preview is not repainted when every geography request later fails',async()=>{
  const h=createEarthHarness();h.primary().error();h.timer(2500);h.frame();assert.equal(h.paints.length,1);
  for(const name of ['countries','geolines','rivers'])h.rejectGeo(name);await h.flush();h.frame();
  assert.equal(h.paints.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');assert.equal(h.timers.size,0);
});

test('context loss defers pending preparation and a successful restored frame removes the failure state',async()=>{
  const h=createEarthHarness();h.loseContext();h.primary().error();allGeo(h);await h.flush();
  assert.equal(h.paints.length,0);assert.equal(h.renders.length,0);assert.equal(h.elements.earthViewport.dataset.readyState,'unavailable');
  h.restoreContext();assert.equal(h.elements.earthViewport.dataset.readyState,'unavailable');h.frame();
  assert.equal(h.paints.length,1);assert.equal(h.renders.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  const count=h.compiles.length;h.visibility(true);h.visibility(true);h.frame();assert.equal(h.compiles.length,count);assert.equal(h.paints.length,1);assert.equal(h.frames.size,1);
});

test('BFCache pagehide retains resources without hidden preparation and resumes one scene loop',async()=>{
  const h=createEarthHarness();h.pagehide(true);h.primary().error();allGeo(h);await h.flush();
  assert.equal(h.paints.length,0);assert.equal(h.renderer().disposals,0);assert.equal(h.frames.size,0);
  h.pageshow();h.frame();assert.equal(h.paints.length,1);assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  const count=h.compiles.length;h.pagehide(true);assert.equal(h.frames.size,0);h.pageshow();h.pageshow();assert.equal(h.frames.size,1);
  h.frame();assert.equal(h.compiles.length,count);assert.equal(h.paints.length,1);assert.equal(h.renderer().disposals,0);
});

test('real navigation disposes once, aborts fallback fetches and rejects every late preparation callback',async()=>{
  const h=createEarthHarness();h.timer(6000);h.pagehide(false);await h.flush();
  assert.equal(h.renderer().disposals,1);assert.equal(h.releases(h.primary().texture),1);
  assert.ok(h.requests.every(request=>request.signal.aborted));assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);
  const count=h.compiles.length;h.primary().success();h.pageshow();h.visibility(true);h.restoreContext();h.frame();await h.flush();
  assert.equal(h.compiles.length,count);assert.equal(h.paints.length,0);assert.equal(h.renders.length,0);assert.equal(h.releases(h.primary().texture),1);assert.equal(h.frames.size,0);
});

test('optional warm failure does not block normal rendering or retry forever',()=>{
  const h=createEarthHarness({compileError:true});h.frame();assert.equal(h.compiles.length,1);
  h.primary().success();h.frame();assert.equal(h.elements.earthViewport.dataset.readyState,'ready');
  h.visibility(true);h.visibility(true);h.frame();assert.equal(h.compiles.length,1);assert.equal(h.frames.size,1);
});
