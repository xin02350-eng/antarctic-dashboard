'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEarthHarness}=require('./helpers/earth-runtime-harness.cjs');
function ready(options={}){const h=createEarthHarness({reduced:true,...options});h.primary().success();h.frame();return h;}
test('ready Earth language updates retain renderer, map, geometry, program work and history state',()=>{
  const h=ready(),api=h.window.PolarEarthFrame,renderer=h.renderer(),first=h.renders.at(-1),geometries=[];first.scene.traverse(o=>{if(o.geometry)geometries.push(o.geometry);});
  const compileCount=h.compiles.length,textureCount=h.textures.length;h.buttons[1].dispatch('click');h.frame();assert.equal(h.buttons[1].getAttribute('aria-pressed'),'true');
  assert.equal(api.canReuse(),true);assert.equal(api.setLanguage('en'),true);h.frame();assert.equal(h.renderer(),renderer);assert.equal(h.constructions.length,1);assert.equal(h.renders.at(-1).map,first.map);assert.equal(h.compiles.length,compileCount);assert.equal(h.textures.length,textureCount);
  const after=[];h.renders.at(-1).scene.traverse(o=>{if(o.geometry)after.push(o.geometry);});assert.deepEqual(after,geometries);
  assert.equal(h.document.documentElement.lang,'en');assert.deepEqual(h.buttons.map(b=>b.textContent),['Network','Antarctica']);assert.equal(h.buttons[0].getAttribute('aria-pressed'),'true');assert.equal(h.elements.globeStatus.textContent,'BLUE-LINE EARTH / LOCAL GEOGRAPHY');assert.match(h.elements.earthViewport.getAttribute('aria-label'),/Northeast Harbin/);
  const markup=h.elements.earthLabels.children.map(e=>e.innerHTML).join('');assert.match(markup,/NANJING/);assert.match(markup,/NORTHEAST \/ HARBIN/);assert.match(markup,/ANTARCTIC SCENARIO/);
  assert.equal(h.replacements[0].state,h.history.state);assert.equal(new URL(h.window.location.href).searchParams.get('lang'),'en');assert.equal(api.setLanguage('en'),true);assert.equal(h.replacements.length,1);
  assert.equal(api.setLanguage('zh'),true);h.frame();assert.deepEqual(h.buttons.map(b=>b.textContent),['网络视角','南极视角']);assert.equal(h.elements.globeStatus.textContent,'蓝线地球 / 本地地理数据');assert.equal(api.language,'zh');
});
test('initial network pose, camera distance and animated stream matrices are restored like a fresh language scene',()=>{
  const h=ready(),fresh=ready();h.buttons[1].dispatch('click');h.frame();h.renderer().domElement.dispatch('wheel',{deltaY:100});h.frame();assert.equal(h.window.PolarEarthFrame.setLanguage('en'),true);h.frame();
  const a=h.renders.at(-1),b=fresh.renders.at(-1),group=a.scene.children.find(o=>o.type==='Group'),original=b.scene.children.find(o=>o.type==='Group');assert.deepEqual(group.rotation.toArray(),original.rotation.toArray());assert.deepEqual(a.camera.position.toArray(),b.camera.position.toArray());
  const streams=group.children.filter(o=>o.isInstancedMesh),expected=original.children.filter(o=>o.isInstancedMesh);assert.equal(streams.length,expected.length);streams.forEach((o,i)=>assert.deepEqual(o.instanceMatrix.array,expected[i].instanceMatrix.array));
});
test('loading, compatible, old-context, changed-budget, save-data and mobile states retain normal recreation',()=>{
  const loading=createEarthHarness();assert.equal(loading.window.PolarEarthFrame.canReuse(),false);assert.equal(loading.window.PolarEarthFrame.setLanguage('en'),false);
  for(const options of [{webgl2:false},{client:'mobile'}]){const h=ready(options);assert.equal(h.window.PolarEarthFrame.canReuse(),false);assert.equal(h.window.PolarEarthFrame.setLanguage('en'),false);assert.equal(h.replacements.length,0);}
  for(const configure of [h=>h.budgetTier('low'),h=>h.window.navigator.connection={saveData:true},h=>h.document.documentElement.dataset.client='mobile',h=>h.elements.earthViewport.dataset.contextMode='compatible',h=>h.loseContext(),h=>h.pagehide(false)]){const h=ready();configure(h);assert.equal(h.window.PolarEarthFrame.canReuse(),false);assert.equal(h.window.PolarEarthFrame.setLanguage('en'),false);assert.equal(h.replacements.length,0);}
  assert.equal(ready({initialTier:'low'}).window.PolarEarthFrame.canReuse(),true);
});
test('invalid language and failed history writes leave rendered copy and locale untouched',()=>{
  const h=ready();for(const value of ['EN','fr','','en&station=a02',null])assert.equal(h.window.PolarEarthFrame.setLanguage(value),false);assert.equal(h.replacements.length,0);assert.equal(h.document.documentElement.lang,'zh-CN');
  const failure=ready({historyError:true});assert.equal(failure.window.PolarEarthFrame.setLanguage('en'),false);assert.equal(failure.window.PolarEarthFrame.language,'zh');assert.equal(failure.document.documentElement.lang,'zh-CN');assert.deepEqual(failure.buttons.map(b=>b.textContent),['网络视角','南极视角']);
});
test('translated locale remains correct through context loss and restoration',()=>{
  const h=ready();h.window.PolarEarthFrame.setLanguage('en');h.frame();h.loseContext();assert.match(h.elements.globeStatus.textContent,/3D temporarily interrupted/);assert.equal(h.window.PolarEarthFrame.setLanguage('zh'),false);h.restoreContext();h.frame();assert.equal(h.elements.globeStatus.textContent,'BLUE-LINE EARTH / LOCAL GEOGRAPHY');assert.equal(h.window.PolarEarthFrame.canReuse(),true);
});
