/*! Generated exact terrain height source; edit js/polar-environment.js. Source 143fed6179b825c9136309ed7d684166e0acb80e2ae32daaa860d2bc5997a398 */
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
