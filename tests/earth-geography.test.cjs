'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {build}=require('../scripts/build-earth-geography.cjs'),root=path.resolve(__dirname,'..'),manifest=require('../assets/geo/earth-geography.manifest.json'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
test('compact fallback geography keeps every coordinate, feature order and original fill code',()=>{
  let before=0,after=0;
  for(const dataset of manifest.datasets){const input=read(dataset.source.file),output=read(dataset.output.file),original=JSON.parse(input),compact=JSON.parse(output);
    assert.equal(sha(input),dataset.source.sha256);assert.equal(sha(output),dataset.output.sha256);assert.equal(Buffer.byteLength(output),dataset.output.bytes);assert.equal(compact.features.length,original.features.length);
    compact.features.forEach((feature,index)=>{const old=original.features[index];assert.deepEqual(feature.geometry,old.geometry);assert.equal(feature.type,old.type);assert.equal(feature.id,old.id);if(dataset.name==='countries')assert.equal(feature.properties?.ADM0_A3,old.properties?.ADM0_A3);for(const key of Object.keys(old.properties||{}).filter(key=>/license|copyright|attribution|source/i.test(key)))assert.deepEqual(feature.properties[key],old.properties[key]);});
    assert.deepEqual({...compact,features:null},{...original,features:null});before+=zlib.gzipSync(input,{level:9}).length;after+=zlib.gzipSync(output,{level:9}).length;
  }
  assert.equal(manifest.datasets.length,3);assert.equal(sha(read(manifest.renderer.file)),manifest.renderer.sha256);assert.ok(after<before*.5);assert.doesNotThrow(()=>build({check:true}));
});

test('real Earth painter emits exactly the same Canvas commands for original and compact data',()=>{
  const vm=require('node:vm'),T=require('../assets/three.min.js');
  function paint(compact){const hash=crypto.createHash('sha256');let gradients=0,commands=0;
    const emit=(...values)=>{commands++;hash.update(JSON.stringify(values)+'\n');};
    const context=new Proxy({},{get(target,key){if(key==='createLinearGradient')return(...args)=>{const id=++gradients;emit('gradient',id,...args);return {gradient:id,addColorStop(...stop){emit('stop',id,...stop);}};};if(['fillRect','beginPath','moveTo','lineTo','closePath','fill','stroke'].includes(key))return(...args)=>emit(key,...args);return target[key];},set(target,key,value){emit('set',key,value?.gradient?{gradient:value.gradient}:value);target[key]=value;return true;}});
    const module={exports:{}},canvas={getContext:()=>context},document={createElement(tag){assert.equal(tag,'canvas');return canvas;}};vm.runInNewContext(read(manifest.renderer.file),{module,document});
    const data=Object.fromEntries(manifest.datasets.map(d=>[d.name,JSON.parse(read(compact?d.output.file:d.source.file))]));const texture=module.exports.texture(T,{capabilities:{getMaxAnisotropy:()=>8}},data);texture.dispose();return {commands,hash:hash.digest('hex')};
  }
  assert.deepEqual(paint(true),paint(false));
});

test('compact geography errors recover once to originals without losing the existing ready path',async()=>{
  const {createEarthHarness}=require('./helpers/earth-runtime-harness.cjs');
  for(const failure of ['reject','httpError','badJSON']){const h=createEarthHarness({reduced:true});h.primary().error();assert.equal(h.requests.length,3);assert.ok(h.requests.every(r=>r.url.includes('/surface-')));
    h.requests.find(r=>r.name==='countries')[failure]();h.resolveGeo('geolines',{features:[]});h.resolveGeo('rivers',{features:[]});await h.flush();const original=h.requests.find(r=>r.url.endsWith('/countries.json'));assert.ok(original);assert.equal(h.requests.length,4);original.resolve({features:[],original:true});await h.flush();h.frame();assert.equal(h.elements.earthViewport.dataset.readyState,'ready');assert.equal(h.paints.at(-1).geography.countries.original,true);
  }
});

test('navigation cancellation without AbortController cannot start an original-data retry',async()=>{
  const {createEarthHarness}=require('./helpers/earth-runtime-harness.cjs'),h=createEarthHarness({abortMissing:true});h.primary().error();h.pagehide(false);h.requests.forEach(r=>r.reject());await h.flush();assert.equal(h.requests.length,3);assert.equal(h.paints.length,0);
});
