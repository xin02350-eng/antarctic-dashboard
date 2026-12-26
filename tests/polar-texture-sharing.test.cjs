'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../assets/three.min.js');
const environment = require('../js/polar-environment.js');

test('optional bitmap source handles all primary maps while PNG recovery retains original loading',()=>{
  const selected=[];
  const opted=[];const h=harness({textures:{load(three,renderer,loader,url,ready,error,options){selected.push(url);opted.push(options);return loader.load(url,ready,undefined,error);}}});
  assert.deepEqual(selected.map(url=>url.split('/').pop()).sort(),['antarctic-ridge-v1.webp','compacted-snow-crust-v2.webp','wind-carved-snow-v1.webp']);
  const snow=h.requests.find(request=>request.url.includes('wind-carved-snow-v1.webp'));snow.error();
  assert.equal(selected.length,3);assert.ok(h.requests.some(request=>request.url.endsWith('wind-carved-snow-v1.png')));
  assert.ok(opted.every(options=>options.allowWebGL1Resize===true));
});

function harness(options = {}) {
  const requests = [], statuses = [], reflections = [], uploads = [], timers = new Map();
  const scene = new T.Scene(), accumulation = options.accumulation === false ? null : new T.MeshStandardMaterial();
  let next = 0, reflectionAttempts = 0;
  const mock = { ...T, REVISION: 'revision' in options ? options.revision : T.REVISION,
    TextureLoader: class { load(url, success, _progress, error) {
      const texture = new T.Texture({ width: 1254, height: 1254, url });
      requests.push({ url, texture, error, succeed() { texture.needsUpdate = true; success(texture); }, success });
      return texture;
    } },
    PMREMGenerator: class {
      fromEquirectangular(input) {
        reflectionAttempts++;
        if (options.reflectionError) throw new Error('Reflection preparation unavailable');
        const target = { input, texture: new T.Texture(), releases: 0, dispose() { this.releases++; } };
        reflections.push(target); return target;
      }
      dispose() {}
    }
  };
  const renderer = { capabilities: { getMaxAnisotropy: () => options.anisotropy ?? 16, isWebGL2: options.webgl2 !== false } };
  if (options.preupload) renderer.initTexture = texture => {
    uploads.push({ texture, encoding: texture.encoding, repeat: texture.repeat.toArray(),
      wrapS: texture.wrapS, wrapT: texture.wrapT, anisotropy: texture.anisotropy,
      minFilter: texture.minFilter, magFilter: texture.magFilter,
      mipmaps: texture.generateMipmaps, version: texture.version });
    if (options.preupload === 'throws') throw new Error('Optional upload unavailable');
  };
  const api = (options.environment || environment).create(mock, renderer, scene,
    state => statuses.push(state), accumulation, {
      quality: { tier: 'balanced', terrainSegments: 64 },
      canPreupload: options.canPreupload,
      textures: options.textures,
      setTimeout(callback, delay) { const id = ++next; timers.set(id, { callback, delay }); return id; },
      clearTimeout(id) { timers.delete(id); }
    });
  api.prepare();
  const sky = api.group.getObjectByName('original-polar-panorama').material;
  const snow = api.group.getObjectByName('displaced-sastrugi-foreground').material;
  const apron = api.group.getObjectByName('distant-snow-transition').material;
  function request(name, extension = 'webp') {
    const result = requests.find(item => item.url.endsWith('/' + name + '.' + extension));
    assert.ok(result, name + '.' + extension + ' was requested'); return result;
  }
  function finish(extension = 'webp') {
    for (const name of ['antarctic-ridge-v1', 'compacted-snow-crust-v2', 'wind-carved-snow-v1']) {
      if (name === 'compacted-snow-crust-v2' && !accumulation) continue;
      request(name, extension).succeed();
    }
    api.afterFrame();
  }
  function sourceTextures() {
    return new Set([sky.map, snow.map, snow.bumpMap, apron.map, apron.bumpMap,
      accumulation?.map, accumulation?.bumpMap].filter(Boolean));
  }
  return { api, scene, accumulation, sky, snow, apron, requests, request, finish, uploads,
    statuses, reflections, timers, sourceTextures, reflectionAttempts: () => reflectionAttempts };
}

function assertDetailConfiguration(texture, repeat, anisotropy = 8) {
  assert.deepEqual(texture.repeat.toArray(), repeat);
  assert.equal(texture.wrapS, T.RepeatWrapping); assert.equal(texture.wrapT, T.RepeatWrapping);
  assert.equal(texture.anisotropy, anisotropy);
  assert.equal(texture.minFilter, T.LinearMipmapLinearFilter); assert.equal(texture.magFilter, T.LinearFilter);
  assert.equal(texture.generateMipmaps, true); assert.equal(texture.flipY, true);
  assert.equal(texture.premultiplyAlpha, false); assert.equal(texture.unpackAlignment, 4);
  assert.equal(texture.format, T.RGBAFormat); assert.equal(texture.type, T.UnsignedByteType);
  assert.deepEqual(texture.offset.toArray(), [0, 0]); assert.equal(texture.rotation, 0);
}

function standardShader(){return {vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};}
test('shared bump center reuses raw red before decoding without changing offset samples or global chunks',()=>{
  const map=T.ShaderChunk.map_fragment,bump=T.ShaderChunk.bumpmap_pars_fragment,h=harness();h.finish();
  for(const material of [h.snow,h.apron,h.accumulation]){
    const shader=standardShader();material.onBeforeCompile(shader,{});
    assert.ok(shader.fragmentShader.startsWith('float polarSharedBumpRed;'));
    assert.ok(shader.fragmentShader.indexOf('polarSharedBumpRed = texelColor.x;')<shader.fragmentShader.indexOf('texelColor = mapTexelToLinear( texelColor );'));
    assert.ok(shader.fragmentShader.includes('float Hll = bumpScale * polarSharedBumpRed;'));
    assert.ok(!shader.fragmentShader.includes('texture2D( bumpMap, vUv ).x'));
    assert.ok(shader.fragmentShader.includes('texture2D( bumpMap, vUv + dSTdx ).x - Hll'));
    assert.ok(shader.fragmentShader.includes('texture2D( bumpMap, vUv + dSTdy ).x - Hll'));
    assert.equal(material.map,material.bumpMap);
  }
  assert.equal(T.ShaderChunk.map_fragment,map);assert.equal(T.ShaderChunk.bumpmap_pars_fragment,bump);
});
test('sample reuse composes original hooks and separates shared/distinct textures in dynamic program keys',()=>{
  const h=harness(),material=h.accumulation,renderer={};let calls=0;
  material.userData.revision='first';material.customProgramCacheKey=function(){return 'custom:'+this.userData.revision;};
  material.onBeforeCompile=function(shader,passed){assert.equal(this,material);assert.equal(passed,renderer);calls++;shader.fragmentShader='/* retained hook */\n'+shader.fragmentShader;};
  h.finish();const shared=material.customProgramCacheKey(),shader=standardShader();material.onBeforeCompile(shader,renderer);assert.equal(calls,1);assert.ok(shader.fragmentShader.includes('/* retained hook */'));assert.ok(shared.startsWith('custom:first|'));
  material.userData.revision='second';assert.ok(material.customProgramCacheKey().startsWith('custom:second|'));
  material.bumpMap=material.map.clone();const distinct=standardShader();material.onBeforeCompile(distinct,renderer);assert.ok(!distinct.fragmentShader.includes('polarSharedBumpRed'));assert.notEqual(material.customProgramCacheKey(),shared);
  material.bumpMap=material.map;material.userData.revision='first';assert.equal(material.customProgramCacheKey(),shared);
});
test('older contexts, other revisions and mobile preserve the original sampling shaders',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
  const variants=[{webgl2:false},{revision:'future'}];
  for(const mobile of [{document:{documentElement:{dataset:{client:'mobile'}}},location:{search:''}},{document:{documentElement:{dataset:{}}},location:{search:'?client=mobile'}}]){
    const module={exports:{}};require('node:vm').runInNewContext(source,{module,window:mobile});variants.push({environment:module.exports});
  }
  for(const options of variants){const h=harness(options);h.finish();for(const material of [h.snow,h.apron,h.accumulation]){const shader=standardShader();material.onBeforeCompile(shader,{});assert.ok(!shader.fragmentShader.includes('polarSharedBumpRed'));}}
});
test('custom hooks that replace map includes keep their original shader without an unassigned shared value',()=>{
  const h=harness();h.accumulation.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','/* custom map */');};h.finish();const shader=standardShader();h.accumulation.onBeforeCompile(shader,{});assert.ok(shader.fragmentShader.includes('/* custom map */'));assert.ok(!shader.fragmentShader.includes('polarSharedBumpRed'));
});

test('a full orbit keeps the camera on one continuous, non-mirrored ridge', () => {
  const h=harness(); h.finish();
  const sky=h.api.group.getObjectByName('original-polar-panorama');
  const camera=new T.PerspectiveCamera(36,1,.1,600);
  const ray=new T.Raycaster(), uv=sky.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)>0 && uv.getX(i)<1);
  for(const [aspect,offset] of [[2,.16],[3.8,.015],[1,.18],[5,.16]]){
    camera.aspect=aspect; camera.setViewOffset(1000*aspect,1000,-1000*aspect*offset,0,1000*aspect,1000);
    let first,previous;
    for(let step=0;step<=72;step++){
      const a=.65+step*Math.PI/36;
      camera.position.set(16*Math.sin(a),4.8,16*Math.cos(a));
      camera.lookAt(0,3.15,0); camera.updateMatrixWorld();
      h.api.update(0,camera);sky.updateMatrixWorld(true);
      const samples=[];
      for(let x=-1;x<=1;x+=.125){
        ray.setFromCamera({x,y:.66},camera);
        const hit=ray.intersectObject(sky)[0];
        assert.ok(hit);
        const u=hit.uv.x;
        if(samples.length)assert.ok(u>samples.at(-1) && u-samples.at(-1)<.17,'no fold or seam across the horizon');
        if(previous)assert.ok(Math.abs(previous[samples.length]-u)<.02,'no jump through the back of the orbit');
        samples.push(u);
      }
      if(!step)first=samples;
      previous=samples;
    }
    first.forEach((u,i)=>assert.ok(Math.abs(previous[i]-u)<1e-6));
  }
});

test('r128 polar color and bump reuse exactly three unchanged source texture objects', () => {
  const h = harness(); h.finish();
  assert.equal(h.requests.length, 3); assert.equal(h.sourceTextures().size, 3,
    'sky, snow and crust each own one GPU-source Texture rather than five');
  assert.equal(h.snow.map, h.snow.bumpMap);
  assert.equal(h.apron.map, h.snow.map); assert.equal(h.apron.bumpMap, h.snow.map);
  assert.equal(h.accumulation.map, h.accumulation.bumpMap);
  assert.notEqual(h.snow.map, h.accumulation.map);
  assert.equal(h.sky.map, h.request('antarctic-ridge-v1').texture);
  assert.equal(h.snow.map, h.request('wind-carved-snow-v1').texture);
  assert.equal(h.accumulation.map, h.request('compacted-snow-crust-v2').texture);
  assertDetailConfiguration(h.snow.map, [23, 31]);
  assertDetailConfiguration(h.accumulation.map, [2.5, 2.5]);
  for (const material of [h.snow, h.apron, h.accumulation]) {
    assert.equal(material.map.encoding, T.sRGBEncoding, 'color decoding remains enabled');
    assert.equal(material.bumpScale, .035);
    assert.ok(material.map.version > 0);
  }
  assert.equal(h.sky.map.encoding, T.sRGBEncoding);
  assert.equal(h.sky.map.wrapS, T.ClampToEdgeWrapping);
  assert.equal(h.sky.map.wrapT, T.ClampToEdgeWrapping);
  assert.equal(h.sky.map.flipY, true);
  assert.deepEqual(h.sky.map.repeat.toArray(), [1, 1]);
  assert.equal(h.sky.map.minFilter, T.LinearMipmapLinearFilter);
  assert.equal(h.sky.map.magFilter, T.LinearFilter);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  assert.deepEqual(h.statuses.at(-1), { panorama: 'ready', snow: 'ready', crust: 'ready' });
  assert.equal(h.timers.size, 0);
});

test('texture sharing keeps the existing hardware anisotropy bound and optional accumulation path', () => {
  for (const maximum of [1, 4, 16]) {
    const h = harness({ anisotropy: maximum }); h.finish();
    assertDetailConfiguration(h.snow.map, [23, 31], Math.min(8, maximum));
    assertDetailConfiguration(h.accumulation.map, [2.5, 2.5], Math.min(8, maximum));
  }
  const h = harness({ accumulation: false }); h.finish();
  assert.equal(h.requests.length, 2); assert.equal(h.sourceTextures().size, 2);
  assert.equal(h.snow.map, h.snow.bumpMap); assert.equal(h.api.presentationReady(), true);
});

test('original PNG recovery retains the same shared maps and full texture settings', () => {
  const h = harness();
  for (const request of [...h.requests]) { request.error(); request.error(); }
  assert.equal(h.requests.length, 6, 'each actual WebP error starts one original-format fallback');
  h.finish('png');
  assert.equal(h.sourceTextures().size, 3);
  for (const texture of h.sourceTextures()) assert.match(texture.image.url, /\.png$/);
  assert.equal(h.snow.map, h.snow.bumpMap); assert.equal(h.accumulation.map, h.accumulation.bumpMap);
  assertDetailConfiguration(h.snow.map, [23, 31]);
  assertDetailConfiguration(h.accumulation.map, [2.5, 2.5]);
  assert.equal(h.api.degraded(), false); assert.equal(h.api.presentationReady(), true);
  assert.equal(h.timers.size, 0);
});

test('ready textures upload only after final color and sampling configuration, once per original image', () => {
  const h = harness({ preupload: true }); assert.equal(h.uploads.length, 0);
  h.finish(); assert.equal(h.uploads.length, 3);
  assert.deepEqual(new Set(h.uploads.map(upload => upload.texture)), h.sourceTextures());
  for (const upload of h.uploads) {
    assert.equal(upload.version, 1); assert.equal(upload.encoding, T.sRGBEncoding);
    assert.equal(upload.minFilter, T.LinearMipmapLinearFilter); assert.equal(upload.magFilter, T.LinearFilter); assert.equal(upload.mipmaps, true);
  }
  const crust = h.uploads.find(upload => upload.texture === h.accumulation.map);
  const snow = h.uploads.find(upload => upload.texture === h.snow.map);
  assert.deepEqual(crust.repeat, [2.5, 2.5]); assert.deepEqual(snow.repeat, [23, 31]);
  for (const upload of [crust, snow]) { assert.equal(upload.anisotropy, 8); assert.equal(upload.wrapS, T.RepeatWrapping); assert.equal(upload.wrapT, T.RepeatWrapping); }
  const sky = h.uploads.find(upload => upload.texture === h.sky.map);
  assert.equal(sky.wrapS, T.ClampToEdgeWrapping); assert.equal(sky.wrapT, T.ClampToEdgeWrapping);
  h.api.restore(); assert.equal(h.uploads.length, 3); assert.equal(h.api.degraded(), false);
});

test('hidden ready images retain their original maps, versions and readiness without optional uploads', () => {
  const h = harness({ preupload: true, canPreupload: () => false }); h.finish();
  assert.equal(h.uploads.length, 0); assert.equal(h.requests.length, 3);
  for (const texture of h.sourceTextures()) { assert.equal(texture.version, 1); assert.match(texture.image.url, /\.webp$/); }
  assert.equal(h.sky.map, h.request('antarctic-ridge-v1').texture);
  assert.equal(h.snow.map, h.request('wind-carved-snow-v1').texture);
  assert.equal(h.accumulation.map, h.request('compacted-snow-crust-v2').texture);
  assert.equal(h.snow.map, h.snow.bumpMap); assert.equal(h.accumulation.map, h.accumulation.bumpMap);
  assertDetailConfiguration(h.snow.map, [23, 31]); assertDetailConfiguration(h.accumulation.map, [2.5, 2.5]);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  assert.deepEqual(h.statuses.at(-1), { panorama: 'ready', snow: 'ready', crust: 'ready' });
  assert.equal(h.timers.size, 0);
});

test('visibility is checked at image arrival and already accepted hidden maps need no new download on return', () => {
  let visible = false;
  const h = harness({ preupload: true, canPreupload: () => visible });
  h.request('antarctic-ridge-v1').succeed(); assert.equal(h.uploads.length, 0);
  const retainedSky = h.sky.map; visible = true;
  h.request('compacted-snow-crust-v2').succeed(); h.request('wind-carved-snow-v1').succeed(); h.api.afterFrame();
  assert.equal(h.uploads.length, 2);
  assert.deepEqual(new Set(h.uploads.map(upload => upload.texture)), new Set([h.accumulation.map, h.snow.map]));
  assert.equal(h.sky.map, retainedSky); assert.equal(h.sky.map.version, 1);
  for (const texture of h.sourceTextures()) assert.equal(texture.version, 1, 'normal rendering can initialize the unchanged texture');
  h.api.prepare(); assert.equal(h.requests.length, 3); assert.equal(h.uploads.length, 2);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
});

test('a visible eligibility predicate preserves the existing three ready uploads', () => {
  const h = harness({ preupload: true, canPreupload: () => true }); h.finish();
  assert.equal(h.uploads.length, 3); assert.deepEqual(new Set(h.uploads.map(upload => upload.texture)), h.sourceTextures());
  for (const texture of h.sourceTextures()) assert.equal(texture.version, 1);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
});

test('an eligibility exception cannot strand resource readiness or discard the normal render retry', () => {
  const h = harness({ preupload: true, canPreupload: () => { throw Error('Eligibility unavailable'); } });
  assert.doesNotThrow(() => h.finish()); assert.equal(h.uploads.length, 0);
  for (const texture of h.sourceTextures()) assert.equal(texture.version, 2);
  assert.equal(h.requests.length, 3); assert.equal(h.timers.size, 0);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  assert.deepEqual(h.statuses.at(-1), { panorama: 'ready', snow: 'ready', crust: 'ready' });
});

test('hidden PNG recovery preserves full original maps without optional upload or stale callback reuse', () => {
  const h = harness({ preupload: true, canPreupload: () => false });
  for (const request of [...h.requests]) request.error(); h.finish('png');
  assert.equal(h.uploads.length, 0); assert.equal(h.requests.length, 6);
  const originals = [...h.sourceTextures()];
  for (const texture of originals) { assert.match(texture.image.url, /\.png$/); assert.equal(texture.version, 1); }
  for (const request of h.requests.filter(request => request.url.endsWith('.webp'))) request.succeed();
  assert.deepEqual([...h.sourceTextures()], originals); assert.equal(h.uploads.length, 0);
  assertDetailConfiguration(h.snow.map, [23, 31]); assertDetailConfiguration(h.accumulation.map, [2.5, 2.5]);
  assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
});

test('optional upload failure leaves configured original maps available for normal-render retry', () => {
  const h = harness({ preupload: 'throws' }); assert.doesNotThrow(() => h.finish());
  assert.equal(h.uploads.length, 3); assert.equal(h.requests.length, 3);
  for (const texture of h.sourceTextures()) assert.equal(texture.version, 2, 'ordinary renderer sees a fresh retry version');
  assert.equal(h.api.degraded(), false); assert.equal(h.api.presentationReady(), true);
  const ordinary = harness(); ordinary.finish(); assert.equal(ordinary.uploads.length, 0);
  for (const texture of ordinary.sourceTextures()) assert.equal(texture.version, 1);
  const newer = harness({ revision: '129', preupload: true }); newer.finish();
  assert.equal(newer.uploads.length, 0); assert.equal(newer.sourceTextures().size, 5);
});

test('PNG recovery and late duplicate callbacks cannot upload stale or rejected images', () => {
  const h = harness({ preupload: true });
  for (const request of [...h.requests]) request.error();
  assert.equal(h.uploads.length, 0); h.finish('png'); assert.equal(h.uploads.length, 3);
  for (const upload of h.uploads) assert.match(upload.texture.image.url, /\.png$/);
  for (const request of h.requests.filter(request => request.url.endsWith('.webp'))) request.succeed();
  assert.equal(h.uploads.length, 3);
  assert.deepEqual(new Set(h.uploads.map(upload => upload.texture)), h.sourceTextures());
  assert.equal(h.api.degraded(), false); assert.equal(h.api.presentationReady(), true);
});

test('WebGL1 retains its exact original texture versions and skips the early-upload path', () => {
  const h = harness({ preupload: true, webgl2: false }); h.finish();
  assert.equal(h.uploads.length, 0); assert.equal(h.sourceTextures().size, 3);
  for (const texture of h.sourceTextures()) assert.equal(texture.version, 1);
  assert.equal(h.api.degraded(), false); assert.equal(h.api.presentationReady(), true);
});

test('context restoration rebuilds only the reflection target and retains shared source maps', () => {
  const h = harness(); h.finish();
  const textures = [...h.sourceTextures()], versions = textures.map(texture => texture.version);
  const refs = [h.sky.map, h.snow.map, h.snow.bumpMap, h.apron.map, h.apron.bumpMap,
    h.accumulation.map, h.accumulation.bumpMap];
  h.api.restore(); h.api.restore();
  assert.equal(h.reflections.length, 3);
  assert.deepEqual(h.reflections.map(target => target.releases), [1, 1, 0]);
  assert.ok(h.reflections.every(target => target.input === h.sky.map));
  assert.equal(h.scene.environment, h.reflections.at(-1).texture);
  assert.deepEqual([...h.sourceTextures()], textures);
  assert.deepEqual(textures.map(texture => texture.version), versions);
  assert.deepEqual([h.sky.map, h.snow.map, h.snow.bumpMap, h.apron.map, h.apron.bumpMap,
    h.accumulation.map, h.accumulation.bumpMap], refs);
  assert.equal(h.requests.length, 3); assert.equal(h.api.presentationReady(), true);
});

test('repeated hidden reflection restores coalesce without changing maps, versions or requests', () => {
  let visible = true;
  const h = harness({ preupload: true, canPreupload: () => visible }); h.finish();
  const maps = [...h.sourceTextures()], versions = maps.map(texture => texture.version), statuses = h.statuses.slice();
  const originalEnvironment = h.scene.environment;
  assert.equal(h.reflections.length, 1); visible = false;
  h.api.restore(); h.api.restore(); h.api.restore();
  assert.equal(h.reflections.length, 1); assert.equal(h.reflections[0].releases, 0);
  assert.equal(h.scene.environment, originalEnvironment); assert.equal(h.api.pendingWork(), true); assert.equal(h.api.presentationReady(), false);
  assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions);
  assert.deepEqual(h.statuses, statuses); assert.equal(h.requests.length, 3); assert.equal(h.uploads.length, 3); assert.equal(h.timers.size, 0);
  visible = true; h.api.afterFrame();
  assert.equal(h.reflections.length, 2); assert.equal(h.reflections[0].releases, 1); assert.equal(h.reflections[1].releases, 0);
  assert.equal(h.scene.environment, h.reflections[1].texture); assert.equal(h.reflections[1].input, h.sky.map);
  assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  h.api.afterFrame(); assert.equal(h.reflections.length, 2);
  assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions);
  assert.equal(h.requests.length, 3); assert.equal(h.uploads.length, 3);
});

test('visible and legacy reflection restore callers retain synchronous reconstruction', () => {
  for (const canPreupload of [undefined, () => true]) {
    const h = harness({ canPreupload }); h.finish();
    const maps = [...h.sourceTextures()], versions = maps.map(texture => texture.version);
    h.api.restore();
    assert.equal(h.reflections.length, 2); assert.equal(h.reflections[0].releases, 1);
    assert.equal(h.scene.environment, h.reflections[1].texture); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.pendingWork(), false);
    h.api.afterFrame(); assert.equal(h.reflections.length, 2);
    assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions); assert.equal(h.requests.length, 3);
  }
});

test('restore eligibility exceptions defer work without stranding the next active frame', () => {
  const h = harness({ canPreupload: () => { throw Error('Eligibility unavailable'); } }); h.finish();
  const maps = [...h.sourceTextures()], versions = maps.map(texture => texture.version);
  assert.doesNotThrow(() => { h.api.restore(); h.api.restore(); });
  assert.equal(h.reflections.length, 1); assert.equal(h.api.pendingWork(), true); assert.equal(h.api.presentationReady(), false);
  assert.doesNotThrow(() => h.api.afterFrame());
  assert.equal(h.reflections.length, 2); assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions); assert.equal(h.requests.length, 3);
  h.api.afterFrame(); assert.equal(h.reflections.length, 2);
});

test('restore before panorama arrival creates no phantom reflection task or later readiness deadlock', () => {
  const h = harness({ canPreupload: () => false });
  h.api.restore(); h.api.restore();
  assert.equal(h.reflections.length, 0); assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), false);
  h.finish();
  assert.equal(h.reflections.length, 1); assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
  assert.equal(h.requests.length, 3); assert.equal(h.timers.size, 0);
});

test('a failed deferred reflection rebuild clears its pending task and permits a later explicit recovery', () => {
  let visible = true;
  const options = { canPreupload: () => visible, reflectionError: false }, h = harness(options); h.finish();
  const maps = [...h.sourceTextures()], versions = maps.map(texture => texture.version);
  visible = false; options.reflectionError = true; h.api.restore(); h.api.restore();
  assert.equal(h.reflectionAttempts(), 1); assert.equal(h.reflections[0].releases, 0); assert.equal(h.api.presentationReady(), false);
  visible = true; h.api.afterFrame();
  assert.equal(h.reflectionAttempts(), 2); assert.equal(h.reflections[0].releases, 1); assert.equal(h.scene.environment, null);
  assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), true);
  h.api.afterFrame(); assert.equal(h.reflectionAttempts(), 2, 'failed rebuild does not become an unbounded frame retry');
  options.reflectionError = false; h.api.restore();
  assert.equal(h.reflectionAttempts(), 3); assert.equal(h.reflections.length, 2); assert.equal(h.scene.environment, h.reflections[1].texture);
  assert.equal(h.api.degraded(), false); assert.equal(h.api.presentationReady(), true);
  assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions); assert.equal(h.requests.length, 3);
});

test('hidden PNG and WebGL1 restoration retains original images and rebuilds once on active return', () => {
  for (const webgl2 of [false, true]) {
    let visible = true;
    const h = harness({ webgl2, canPreupload: () => visible });
    for (const request of [...h.requests]) request.error(); h.finish('png');
    const maps = [...h.sourceTextures()], versions = maps.map(texture => texture.version);
    for (const texture of maps) assert.match(texture.image.url, /\.png$/);
    visible = false; h.api.restore(); h.api.restore(); assert.equal(h.reflections.length, 1); assert.equal(h.api.presentationReady(), false);
    visible = true; h.api.afterFrame(); assert.equal(h.reflections.length, 2); assert.equal(h.reflections[1].input, h.sky.map);
    assert.deepEqual([...h.sourceTextures()], maps); assert.deepEqual(maps.map(texture => texture.version), versions);
    assertDetailConfiguration(h.snow.map, [23, 31]); assertDetailConfiguration(h.accumulation.map, [2.5, 2.5]);
    assert.equal(h.requests.length, 6); assert.equal(h.api.pendingWork(), false); assert.equal(h.api.presentationReady(), true); assert.equal(h.api.degraded(), false);
    h.api.afterFrame(); assert.equal(h.reflections.length, 2);
  }
});

test('unknown Three revisions keep independent linear bump clones instead of assuming upload equivalence', () => {
  for (const revision of ['129', '200', undefined, 128]) {
    const h = harness({ revision }); h.finish();
    assert.equal(h.sourceTextures().size, 5, 'only exact pinned revision string 128 can share');
    for (const material of [h.snow, h.accumulation]) {
      assert.notEqual(material.map, material.bumpMap);
      assert.equal(material.map.image, material.bumpMap.image, 'fallback still uses the same unchanged pixels');
      assert.equal(material.map.encoding, T.sRGBEncoding); assert.equal(material.bumpMap.encoding, T.LinearEncoding);
      assertDetailConfiguration(material.bumpMap, material === h.snow ? [23, 31] : [2.5, 2.5]);
      assert.ok(material.bumpMap.version > 0); assert.equal(material.bumpScale, .035);
    }
    assert.equal(h.apron.map, h.snow.map); assert.equal(h.apron.bumpMap, h.snow.bumpMap);
  }
});

test('pinned r128 shader contract decodes only color and samples bump as raw red', () => {
  assert.equal(T.REVISION, '128', 'upgrading Three requires reviewing hardware sRGB upload before enabling sharing');
  assert.match(T.ShaderChunk.map_fragment, /mapTexelToLinear\s*\(\s*texelColor\s*\)/);
  const bump = T.ShaderChunk.bumpmap_pars_fragment;
  assert.equal((bump.match(/texture2D\(\s*bumpMap\s*,[^;]+\)\.x/g) || []).length, 3);
  assert.doesNotMatch(bump, /TexelToLinear|sRGB|encoding|decode|pow\(/i);
  // In this fixed local renderer, internal format depends only on explicit
  // internalFormat, channel format and type. The r128 RGBA unsigned-byte path
  // selects RGBA8 (32856), not SRGB8_ALPHA8 (35907), before shader decoding.
  const library = fs.readFileSync(path.join(__dirname, '../assets/three.min.js'), 'utf8');
  const formatFunction = library.match(/function O\(n,i,r\)\{([\s\S]+?)\}function H\(/)?.[1];
  assert.ok(formatFunction, 'recheck the local r128 internal-format implementation if the bundle changes');
  assert.match(formatFunction, /6408===i/); assert.match(formatFunction, /5121===r&&\(s=32856\)/);
  assert.doesNotMatch(formatFunction, /encoding|35907|35905|SRGB/);
});
