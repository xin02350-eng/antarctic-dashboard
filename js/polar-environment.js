/* Hybrid environment: original panoramic artwork + textured real 3D foreground. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PolarEnvironment = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  // Reuse nearby integer noise hashes without changing a single terrain value.
  // The bounded Float64 cache leaves distant samples on the original path.
  var latticeValues=new Float64Array(256*256),latticeReady=new Uint8Array(256*256);
  function latticeHash(a,b){
    var local=a>=-128&&a<128&&b>=-128&&b<128,index=local?(a+128)*256+b+128:0;
    if(local&&latticeReady[index])return latticeValues[index];
    var n=Math.sin(a*127.1+b*311.7)*43758.5453,value=n-Math.floor(n);
    if(local){latticeValues[index]=value;latticeReady[index]=1;}return value;
  }
  function noise(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = latticeHash(ix, iz) * (1 - fx) + latticeHash(ix + 1, iz) * fx;
    var b = latticeHash(ix, iz + 1) * (1 - fx) + latticeHash(ix + 1, iz + 1) * fx;
    return a * (1 - fz) + b * fz;
  }
  function fbm(x, z) {
    return noise(x, z) * 0.52 + noise(x * 2.07 + 7, z * 2.07) * 0.26 + noise(x * 4.17, z * 4.17 + 11) * 0.14 + noise(x * 8.31, z * 8.31) * 0.08;
  }
  function heightAt(x, z) {
    // Outside either axis bound the original radial blend is already exactly one.
    // Retain the original hypot and clamp throughout the transition square.
    var blend = Math.abs(x) >= 3.5 || Math.abs(z) >= 3.5 ? 1 : Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.5) / 3));
    var warp = fbm(x * 0.28, z * 0.28) * 2;
    var ridges = Math.pow(1 - Math.abs(noise(x * 0.6 + warp, z * 2.2) * 2 - 1), 4) * 0.17;
    var dunes = (fbm(x * 0.085, z * 0.13) - 0.48) * 1.9;
    return -0.055 + blend * (dunes + ridges);
  }
  function terrainSignature() {
    return [heightAt.toString(), fbm.toString(), noise.toString(), latticeHash.toString(), Object.prototype.toString.call(latticeValues), latticeValues.length, latticeReady.length].join('\n');
  }
  function create(T, renderer, scene, onStatus, accumulationMaterial, options) {
    options = options || {};
    var quality = options.quality || { tier: 'balanced', terrainSegments: 192 };
    var group = new T.Group(); group.name = 'antarctic-environment'; scene.add(group);
    var loader = new T.TextureLoader(), reflectionTarget, panoramaTexture, detailStarted = false, reflectionPending = false, reflectionFailed = false;
    var textureSource = options.textures || (typeof window !== 'undefined' && window.SceneTextures);
    // These are all same-origin images. Match the HTML/CSS preload request so
    // the loader consumes that download instead of requesting a CORS variant.
    if (loader.setCrossOrigin) loader.setCrossOrigin(undefined);
    // Equal-size, lossless delivery copies: original PNGs remain the recovery path.
    // No detail is resampled, and a blocked/unsupported WebP never removes a texture.
    function loadTexture(name, onLoad, onError) {
      var complete = false, acceptedTexture, reported = false, fallbackStarted = false, deadline;
      var schedule = options.setTimeout || (typeof setTimeout === 'function' && setTimeout);
      var cancel = options.clearTimeout || (typeof clearTimeout === 'function' && clearTimeout);
      function report() { if (!complete && !reported) { reported = true; onError(); } }
      function clearDeadline() { if (deadline && cancel) cancel(deadline); deadline = null; }
      function accept(texture) {
        if (complete) { if (texture !== acceptedTexture) texture.dispose(); return; }
        complete = true; acceptedTexture = texture; clearDeadline(); onLoad(texture);
      }
      // A stalled connection must not hold the scene behind an endless spinner.
      // Do not cancel the original request: a late success restores full quality.
      // Only an actual format/network failure starts the larger PNG recovery.
      if (schedule) {
        deadline = schedule(report, name === 'antarctic-ridge-v1' ? 6000 : 10000);
        if (deadline && deadline.unref) deadline.unref();
      }
      var failure = function () {
        if (complete || fallbackStarted) return;
        fallbackStarted = true;
        loader.load('./assets/polar/' + name + '.png', accept, undefined, function () { clearDeadline(); report(); });
      };
      var url = './assets/polar/' + name + '.webp';
      // These maps retain repeat/mipmap sampling, so GL1 still uses r128's
      // original power-of-two canvas normalization before its ordinary upload.
      if (textureSource) textureSource.load(T, renderer, loader, url, accept, failure, { allowWebGL1Resize: true });
      else loader.load(url, accept, undefined, failure);
    }
    var skyMaterial = new T.MeshBasicMaterial({ color: 0xf4fbff, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false });
    // Grade the plate at sampling time, retaining the untouched local sky
    // texture and avoiding a separate full-screen color pass.
    skyMaterial.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nfloat y = dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722)); diffuseColor.rgb = mix(vec3(y), diffuseColor.rgb, 0.86);');
    };
    var skyGeometry = new T.SphereGeometry(450, 64, 40), skyUV = skyGeometry.attributes.uv;
    // The ridge is a single wide photograph-like plate, not a 360° capture.
    // Preserve its central framing, compress only the peripheral view and
    // never reach a texture edge, even in an ultra-wide instrument viewport.
    function ridgeU(u) {
      var center = 0.535, offset = (0.5 - u) * 4.15;
      var shoulder = 0.34, excess = Math.abs(offset) - shoulder;
      if (excess <= 0) return center + offset;
      var margin = (offset < 0 ? center : 1 - center) - shoulder - 0.004;
      var distance = shoulder + excess / Math.sqrt(1 + excess * excess / (margin * margin));
      return center + (offset < 0 ? -distance : distance);
    }
    for (var skyVertex = 0; skyVertex < skyUV.count; skyVertex++) {
      skyUV.setXY(skyVertex, ridgeU(skyUV.getX(skyVertex)), (skyUV.getY(skyVertex) - 0.5) * 7.4 + 0.305);
    }
    var sky = new T.Mesh(skyGeometry, skyMaterial);
    // Opaque foreground depth rejects covered panorama samples. Keep the
    // original depth test/no depth write; transparent storm layers follow.
    sky.name = 'original-polar-panorama'; sky.rotation.y = Math.PI / 2 + 0.65; sky.renderOrder = 1000; group.add(sky);
    var resources = { panorama: 'loading', snow: 'loading', crust: accumulationMaterial ? 'loading' : 'ready' };
    function status(key, value) { resources[key] = value; if (onStatus) onStatus(Object.assign({}, resources)); }
    function bumpTexture(texture) {
      // r128 uploads ordinary color/bump images as identical raw RGB(A) bytes.
      // Only mapTexelToLinear decodes color; the bump shader samples raw red.
      // Share that upload, not a second identical GPU image. Recheck this when
      // upgrading Three: later revisions may use hardware sRGB decoding.
      if (T.REVISION === '128') return texture;
      var bump = texture.clone(); bump.encoding = T.LinearEncoding; bump.needsUpdate = true;
      return bump;
    }
    function reuseBumpCenter(material) {
      if (T.REVISION !== '128' || !renderer.capabilities || renderer.capabilities.isWebGL2 !== true || !material.map || material.map !== material.bumpMap) return;
      if (typeof window !== 'undefined' && (window.document && window.document.documentElement.dataset.client === 'mobile' || /(?:^|[?&])client=mobile(?:&|$)/.test(window.location && window.location.search || ''))) return;
      var map = T.ShaderChunk.map_fragment, bump = T.ShaderChunk.bumpmap_pars_fragment;
      var decode = 'texelColor = mapTexelToLinear( texelColor );', center = 'texture2D( bumpMap, vUv ).x';
      if (map.indexOf(decode) === -1 || bump.indexOf(center) === -1) return;
      map = map.replace(decode, 'polarSharedBumpRed = texelColor.x;\n\t' + decode);
      bump = bump.replace(center, 'polarSharedBumpRed');
      var compile = material.onBeforeCompile, key = material.customProgramCacheKey, defaultKey = T.Material.prototype.customProgramCacheKey;
      material.onBeforeCompile = function (shader) {
        compile.apply(this, arguments);
        if (!this.map || this.map !== this.bumpMap || shader.fragmentShader.indexOf('#include <map_fragment>') === -1 || shader.fragmentShader.indexOf('#include <bumpmap_pars_fragment>') === -1) return;
        // The shared r128 texture yields the same raw red at vUv. Save it before
        // color decoding; retain both offset samples and all normal arithmetic.
        shader.fragmentShader = 'float polarSharedBumpRed;\n' + shader.fragmentShader.replace('#include <map_fragment>', map).replace('#include <bumpmap_pars_fragment>', bump);
      };
      material.customProgramCacheKey = function () { return (key === defaultKey ? compile.toString() : key.call(this)) + '|polar-shared-bump:' + (!!this.map && this.map === this.bumpMap); };
      material.needsUpdate = true;
    }
    function uploadReadyTexture(texture) {
      // Upload the original ready image while the other downloads are pending,
      // instead of making the first visible draw upload every large map at once.
      // Keep all image bytes, mipmaps and configured sampling parameters intact.
      // WebGL1 retains the original path: its early-upload pixel probe differs.
      if (T.REVISION !== '128' || !renderer.capabilities || renderer.capabilities.isWebGL2 !== true || typeof renderer.initTexture !== 'function' || !texture.image || !texture.version) return;
      try {
        // Keep ready images for normal rendering when an inactive scene returns.
        if (options.canPreupload && !options.canPreupload()) return;
        renderer.initTexture(texture);
      }
      catch (error) { texture.needsUpdate = true; } // The ordinary render path can retry an optional warm-up.
    }
    function rebuildReflection() {
      if (!panoramaTexture) return;
      reflectionPending = false; reflectionFailed = false;
      if (reflectionTarget) reflectionTarget.dispose();
      var pmrem, input = panoramaTexture, reducedInput;
      try {
        // Reflection is deliberately diffuse. Filtering the full panorama wastes
        // startup GPU time without adding visible detail to these rough surfaces.
        if (typeof document !== 'undefined' && panoramaTexture.image) {
          var sample = document.createElement('canvas'); sample.width = quality.tier === 'balanced' ? 512 : 256; sample.height = sample.width / 2;
          var paint = sample.getContext('2d');
          if (paint) { if (textureSource && textureSource.paint) textureSource.paint(panoramaTexture, paint, sample.width, sample.height); else paint.drawImage(panoramaTexture.image, 0, 0, sample.width, sample.height); reducedInput = new T.CanvasTexture(sample); reducedInput.encoding = T.sRGBEncoding; input = reducedInput; }
        }
        pmrem = new T.PMREMGenerator(renderer);
        reflectionTarget = pmrem.fromEquirectangular(input); scene.environment = reflectionTarget.texture;
      } catch (error) {
        // Restricted WebGL1 / software drivers must retain usable diffuse lighting.
        scene.environment = null; reflectionTarget = null; reflectionFailed = true;
      } finally { if (pmrem) pmrem.dispose(); if (reducedInput) reducedInput.dispose(); }
    }
    loadTexture('antarctic-ridge-v1', function (texture) {
      texture.encoding = T.sRGBEncoding; texture.wrapS = T.ClampToEdgeWrapping; panoramaTexture = texture;
      skyMaterial.color.setHex(0xf4fbff); skyMaterial.map = texture; skyMaterial.needsUpdate = true;
      uploadReadyTexture(texture);
      reflectionPending = true; status('panorama', 'ready');
    }, function () { skyMaterial.color.setHex(0x10263e); status('panorama', 'error'); });
    function loadCrust() { if (accumulationMaterial) loadTexture('compacted-snow-crust-v2', function (texture) {
      texture.encoding = T.sRGBEncoding; texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.repeat.set(2.5, 2.5);
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      accumulationMaterial.map = texture;
      var bump = bumpTexture(texture);
      accumulationMaterial.bumpMap = bump; accumulationMaterial.bumpScale = 0.035;
      reuseBumpCenter(accumulationMaterial);
      accumulationMaterial.needsUpdate = true; uploadReadyTexture(texture); status('crust', 'ready');
    }, function () { status('crust', 'error'); }); }

    // Same exact terrain function; a bounded grid avoids Uint32 element indices
    // on WebGL1 and halves CPU construction / GPU vertex work on normal devices.
    var segments = Math.min(224, Math.max(64, quality.terrainSegments || 192));
    var preparation = null, preparedGeometry = null;
    try {
      if (T.REVISION === '128' && typeof window !== 'undefined' && window.parent !== window && window.parent.location.origin === window.location.origin && window.parent.TerrainPreparation?.version === 1 &&
          window.document.documentElement.dataset.client !== 'mobile' && !/(?:^|[?&])client=mobile(?:&|$)/.test(window.location.search) && typeof window.parent.ExpeditionView?.render === 'function') {
        preparation = window.parent.TerrainPreparation;
        preparedGeometry = preparation.readGeometry?.(terrainSignature(), segments) || null;
      }
    } catch (error) { /* Already-ready buffers are optional; never wait for them. */ }
    if (preparedGeometry?.version !== 1) preparedGeometry = null;
    var groundGeometry, positions, uv, coreIndices, apronIndices;
    if (preparedGeometry) {
      groundGeometry = new T.BufferGeometry(); groundGeometry.type = 'PlaneGeometry';
      groundGeometry.parameters = { width: 300, height: 300, widthSegments: segments, heightSegments: segments };
      // r128 identifies GL index types with instanceof. Copy into this scene's
      // realm and keep the parent's prepared cache immutable for other frames.
      groundGeometry.setAttribute('position', new T.Float32BufferAttribute(preparedGeometry.position, 3));
      groundGeometry.setAttribute('normal', new T.Float32BufferAttribute(preparedGeometry.normal, 3));
      groundGeometry.setAttribute('uv', new T.Float32BufferAttribute(preparedGeometry.uv, 2));
      positions = groundGeometry.attributes.position; uv = groundGeometry.attributes.uv;
      positions.needsUpdate = true; groundGeometry.attributes.normal.needsUpdate = true; groundGeometry.attributes.normal.needsUpdate = true;
      coreIndices = new T.Uint16BufferAttribute(preparedGeometry.core, 1); apronIndices = new T.Uint16BufferAttribute(preparedGeometry.apron, 1);
      group.userData.terrainPrepared = true;
    } else {
      groundGeometry = new T.PlaneGeometry(300, 300, segments, segments); groundGeometry.rotateX(-Math.PI / 2);
      positions = groundGeometry.attributes.position; uv = groundGeometry.attributes.uv;
      // Every row/column repeats the same input coordinate. Retain the full
      // double result for height sampling before positions are rounded to Float32.
      var side = Math.round(Math.sqrt(positions.count)), warpedX = new Float64Array(side), warpedZ = new Float64Array(side);
      for (var axis = 0; axis < side; axis++) {
        var axisX = positions.getX(axis), axisZ = positions.getZ(axis * side);
        warpedX[axis] = Math.sign(axisX) * 150 * Math.pow(Math.abs(axisX) / 150, 1.6);
        warpedZ[axis] = Math.sign(axisZ) * 150 * Math.pow(Math.abs(axisZ) / 150, 1.6);
      }
      var preparedHeights = null;
      try {
        preparedHeights = preparation?.read(terrainSignature(), warpedX, warpedZ) || null;
      } catch (error) { /* Preparation is optional; use the existing calculation immediately. */ }
      group.userData.terrainPrepared = !!preparedHeights;
      for (var i = 0; i < positions.count; i++) {
        var x = warpedX[i % side], z = warpedZ[Math.floor(i / side)];
        positions.setXYZ(i, x, preparedHeights ? preparedHeights[i] : heightAt(x, z), z); uv.setXY(i, x / 220 + 0.5, z / 220 + 0.5);
      }
      groundGeometry.computeVertexNormals();
      // Only the remote apron blends into the painted distance. The 35m core never fades.
      coreIndices = []; apronIndices = []; var indices = groundGeometry.index.array;
      // Shared vertices keep the same rounded Float32 positions throughout this
      // split. Classify each once instead of repeating hypot for every triangle.
      var remoteVertices = new Uint8Array(positions.count);
      for (i = 0; i < positions.count; i++) {
        remoteVertices[i] = Math.hypot(positions.getX(i), positions.getZ(i)) > 35 ? 1 : 0;
      }
      for (i = 0; i < indices.length; i += 3) {
        var outside = remoteVertices[indices[i]] || remoteVertices[indices[i + 1]] || remoteVertices[indices[i + 2]];
        var bucket = outside ? apronIndices : coreIndices;
        bucket.push(indices[i], indices[i + 1], indices[i + 2]);
      }
    }
    group.userData.terrainGeometryPrepared = !!preparedGeometry;
    // The foreground is always opaque and depth-writing, at every camera angle.
    // A backdrop is never a substitute for the surface supporting the instrument.
    var snowMaterial = new T.MeshStandardMaterial({ color: new T.Color(0x91a9bf).convertSRGBToLinear(), roughness: 0.98, metalness: 0.0, envMapIntensity: 0.16 });
    var apronGeometry = new T.BufferGeometry();
    Object.keys(groundGeometry.attributes).forEach(function (key) { apronGeometry.setAttribute(key, groundGeometry.attributes[key]); });
    apronGeometry.setIndex(apronIndices); groundGeometry.setIndex(coreIndices);
    var apronMaterial = snowMaterial.clone(); apronMaterial.transparent = true; apronMaterial.depthWrite = false;
    apronMaterial.onBeforeCompile = function (shader) {
      shader.vertexShader = 'varying vec3 apronWorld;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\napronWorld=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader = 'varying vec3 apronWorld;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a*=1.-smoothstep(36.,115.,length(apronWorld.xz));');
    };
    var apron = new T.Mesh(apronGeometry, apronMaterial); apron.name = 'distant-snow-transition'; group.add(apron);
    var snow = new T.Mesh(groundGeometry, snowMaterial); snow.name = 'displaced-sastrugi-foreground'; snow.receiveShadow = true; group.add(snow);
    function loadSnow() { loadTexture('wind-carved-snow-v1', function (texture) {
      texture.encoding = T.sRGBEncoding; texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.repeat.set(23, 31);
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      snowMaterial.map = apronMaterial.map = texture;
      // Color decoding stays in the map shader; micro-relief samples raw red.
      var bump = bumpTexture(texture);
      snowMaterial.bumpMap = bump; snowMaterial.bumpScale = 0.035; snowMaterial.needsUpdate = true;
      apronMaterial.bumpMap = bump; apronMaterial.bumpScale = 0.035; apronMaterial.needsUpdate = true;
      reuseBumpCenter(snowMaterial); reuseBumpCenter(apronMaterial);
      uploadReadyTexture(texture);
      status('snow', 'ready');
    }, function () { status('snow', 'error'); }); }

    // Transparent low-lying snow haze, shaped by world-space noise; never a screen-white wash.
    var haze = new T.Mesh(new T.PlaneGeometry(110, 100), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader: 'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 p;uniform float time;float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}void main(){vec2 q=p*vec2(5.,34.)-vec2(time*.38,0.);float a=n(q)*.65+n(q*2.03)*.35;float edge=smoothstep(0.,.12,p.x)*(1.-smoothstep(.88,1.,p.x))*smoothstep(0.,.15,p.y)*(1.-smoothstep(.80,1.,p.y));gl_FragColor=vec4(.43,.55,.68,smoothstep(.25,.80,a)*edge*.52);}'
    }));
    haze.rotation.x = -Math.PI / 2; haze.position.set(0, 0.55, -20); haze.renderOrder = 2; group.add(haze);
    // Sparse, world-space wind plumes provide middle-distance parallax. Their soft edges
    // and low opacity avoid replacing the landscape with an opaque screen-space wash.
    var plumeTime = { value: 0 }, plumes = new T.Group(); plumes.name = 'layered-blowing-snow'; group.add(plumes);
    for (i = 0; i < 3; i++) {
      var plumeMaterial = new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.DoubleSide,
        uniforms: { time: plumeTime, seed: { value: i * 7.31 }, strength: { value: 0.20 + i * 0.035 } },
        vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: [
          'varying vec2 p;uniform float time,seed,strength;',
          'float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}',
          'float n(vec2 v){vec2 a=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}',
          'void main(){',
          '#ifdef GL_FRAGMENT_PRECISION_HIGH',
          // Beyond these padded UV bounds the original envelope is zero. Keep
          // its RGB/alpha write and calculation order for all remaining pixels.
          'if(p.y<.115||p.y>.975){gl_FragColor=vec4(.59,.66,.73,0.);return;}',
          '#endif',
          'vec2 q=p*vec2(5.,3.)+vec2(-time*.24,seed);',
          'float billow=n(q)*.6+n(q*2.17)*.28+n(q*5.03)*.12;',
          'float bottom=.12+n(vec2(p.x*5.-time*.10,seed))*.2;',
          'float envelope=smoothstep(0.,.18,p.x)*(1.-smoothstep(.75,1.,p.x))*smoothstep(bottom,bottom+.15,p.y)*(1.-smoothstep(.48,.97,p.y));',
          'float gust=.65+.35*sin(time*.43+seed);',
          'gl_FragColor=vec4(.59,.66,.73,smoothstep(.28,.74,billow)*envelope*strength*gust);}'
        ].join('\n')
      });
      var plume = new T.Mesh(new T.PlaneGeometry(85 + i * 16, 5 + i * 2), plumeMaterial);
      plume.position.set(-8 + i * 6, 1.4 + i * 0.65, -14 - i * 21); plume.rotation.y = -0.21; plumes.add(plume);
    }
    // Start independent material downloads together, before the scene is revealed.
    // The scene calls prepare after construction; legacy callers may still use afterFrame.
    function prepare() {
      if (!detailStarted) { detailStarted = true; loadCrust(); loadSnow(); }
    }
    function afterFrame() {
      if (!detailStarted) { prepare(); return; }
      if (reflectionPending) { reflectionPending = false; rebuildReflection(); }
    }
    function restoreReflection() {
      if (!panoramaTexture) return;
      reflectionPending = true;
      // Legacy callers retain synchronous restoration. The owned scene can
      // defer hidden work until its existing active-frame preparation step.
      if (!options.canPreupload) { rebuildReflection(); return; }
      try { if (options.canPreupload()) rebuildReflection(); }
      catch (error) { /* The next active frame still performs required recovery. */ }
    }
    function presentationReady() {
      return detailStarted && !reflectionPending && resources.panorama !== 'loading' && resources.snow !== 'loading' && resources.crust !== 'loading';
    }
    return { group: group, heightAt: heightAt, prepare: prepare, afterFrame: afterFrame, presentationReady: presentationReady,
      degraded: function () { return reflectionFailed || resources.panorama === 'error' || resources.snow === 'error' || resources.crust === 'error'; },
      pendingWork: function () { return !detailStarted || reflectionPending; }, restore: restoreReflection, update: function (time, camera) {
      // Follow yaw only: the sphere seam stays behind the lens. The bounded
      // offset is continuous across the atan2 cut and returns after one orbit.
      // Pitch, foreground terrain, snow, lighting and occlusion stay in world space.
      var yaw = Math.atan2(camera.position.x, camera.position.z);
      sky.rotation.y = Math.PI / 2 + yaw - 0.18 * Math.sin(yaw - 0.65);
      sky.position.copy(camera.position); haze.material.uniforms.time.value = time; plumeTime.value = time;
    } };
  }
  return { create: create, heightAt: heightAt, noise: noise, terrainSignature: terrainSignature };
});
