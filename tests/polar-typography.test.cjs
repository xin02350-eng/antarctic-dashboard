const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const charts=require('../js/expedition-charts.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('field, globe, pages and chart labels use the same bundled face',()=>{
  const file='assets/fonts/polar-sans-v1.woff2';
  assert.equal(fs.readFileSync(path.join(__dirname,'..',file)).subarray(0,4).toString(),'wOF2');
  assert.ok(read('expedition.html').includes('href="./'+file+'"'));
  for(const name of ['earth-frame','field-finish','observatory','expedition-studio']){
    const css=read('css/'+name+'.css');
    assert.ok(css.includes('../'+file));
    assert.ok(css.includes('--type:'+charts.typeface+';'));
  }
  const {options}=charts.configure({data:{datasets:[{}]},options:{}},'v');
  for(const axis of [options.scales.x,options.scales.y]){
    assert.equal(axis.ticks.font.family,charts.typeface);
    assert.equal(axis.title.font.family,charts.typeface);
  }
  assert.equal(options.plugins.tooltip.bodyFont.family,charts.typeface);
  assert.equal(options.plugins.tooltip.titleFont.family,charts.typeface);
});

test('decorative snow is pointer-transparent, motion-aware and cached with the scene',()=>{
  const css=read('css/expedition-studio.css');
  const layer=css.match(/[^{}]*\{[^{}]*ice-grains-v1\.svg[^{}]*\}/)[0];
  assert.match(layer,/pointer-events:none/);
  assert.match(layer,/animation:ice-drift/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\), print \{[^}]+revision-rail:after[^}]+animation:none/);
  assert.ok(read('scene-cache-worker.js').includes('assets/polar/ice-grains-v1.svg'));
});

test('frost stays behind the instrument and its wind layer respects motion preferences',()=>{
  const css=read('css/expedition-studio.css');
  const snow=css.match(/\.analysis-body \.energy-panel:after\s*\{[^{}]*ice-grains-v1\.svg[^{}]*\}/);
  assert.ok(snow);
  assert.match(snow[0],/pointer-events:none/);
  assert.match(snow[0],/z-index:-1/);
  assert.match(css,/@media\(prefers-reduced-motion:no-preference\)\s*\{\s*html\[data-paper=true\] \.analysis-body \.energy-panel:after \{ animation:ice-drift/);
  assert.ok(read('scene-cache-worker.js').includes('assets/polar/rime-edge.svg'));
  assert.doesNotMatch(read('assets/polar/rime-edge.svg'),/<script|<image|<filter|href="(?!#)/i);
});
