/* Surface-following snow deposits. Visual weathering, not a physical snow-load model. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.createPolarSnow = factory;
})(typeof window === 'undefined' ? globalThis : window, function (T, model, material) {
  'use strict';
  var group = new T.Group(); group.name = 'surface-snow-accumulation'; model.group.add(group);
  var patches = [];
  // Every deposit samples the same small integer lattice. Keep full double
  // precision; samples beyond the bounded cache retain the original hash.
  var hashes = new Float64Array(96 * 64), known = new Uint8Array(96 * 64);
  function hash(a, b) {
    var local = a >= 0 && a < 96 && b >= 0 && b < 64, index = local ? a * 64 + b : 0;
    if (local && known[index]) return hashes[index];
    var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453, value = n - Math.floor(n);
    if (local) { hashes[index] = value; known[index] = 1; }
    return value;
  }
  function noise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return (hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx) * (1 - fy) + (hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx) * fy;
  }
  // Closed, softly irregular slabs, rather than white floating particles or intersecting spheres.
  function deposit(name, parent, nx, nz, surface, thickness) {
    var count = (nx + 1) * (nz + 1), baseHeights = new Float64Array(count);
    var direct = T.REVISION === '128' && typeof T.Float32BufferAttribute === 'function' && typeof T.Uint16BufferAttribute === 'function' && typeof T.Uint32BufferAttribute === 'function';
    var positionAttribute = direct ? new T.Float32BufferAttribute(count * 6, 3) : null;
    var colorAttribute = direct ? new T.Float32BufferAttribute(count * 6, 3) : null;
    var uvAttribute = direct ? new T.Float32BufferAttribute(count * 4, 2) : null;
    var indexAttribute = direct ? new (count * 2 > 65536 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute)((nx * nz + nx + nz) * 12, 1) : null;
    var positions = direct ? positionAttribute.array : [], colors = direct ? colorAttribute.array : [], uv = direct ? uvAttribute.array : [], indices = direct ? indexAttribute.array : [];
    var positionAt = 0, colorAt = 0, uvAt = 0, indexAt = 0;
    for (var layer = 0; layer < 2; layer++) for (var z = 0; z <= nz; z++) for (var x = 0; x <= nx; x++) {
      var u = x / nx, v = z / nz, sample = z * (nx + 1) + x;
      // Both layers follow the same deterministic surface. Reusing final x/z
      // retains their exact Float32 values; base y stays double until its offset.
      var p = layer === 0 ? surface(u, v) : new T.Vector3(positions[sample * 3], baseHeights[sample], positions[sample * 3 + 2]);
      if (layer === 0) baseHeights[sample] = p.y;
      var shade = 0.69;
      if (layer === 0) {
        var edge = Math.pow(Math.max(0, Math.sin(u * Math.PI) * Math.sin(v * Math.PI)), 0.65);
        var grain = noise(u * 7.3 + 13, v * 4.1) * 0.6 + noise(u * 28.1, v * 17.7) * 0.27 + noise(u * 81.2, v * 51.3) * 0.13;
        var ridge = Math.pow(Math.max(0, 1 - Math.abs(v - (0.35 + noise(u * 4, 9) * 0.3)) * 2), 1.4);
        p.y += 0.003 + thickness * (0.04 + edge * ridge) * (0.35 + grain);
        shade = 0.79 + edge * 0.14 + grain * 0.06;
      } else p.y += -0.003;
      if (direct) {
        positions[positionAt++] = p.x; positions[positionAt++] = p.y; positions[positionAt++] = p.z;
        uv[uvAt++] = p.x; uv[uvAt++] = p.z;
        colors[colorAt++] = shade * 0.96; colors[colorAt++] = shade * 0.99; colors[colorAt++] = Math.min(1, shade + 0.035);
      } else {
        positions.push(p.x, p.y, p.z); uv.push(p.x, p.z);
        colors.push(shade * 0.96, shade * 0.99, Math.min(1, shade + 0.035));
      }
    }
    function quad(a, b, c, d) {
      if (direct) { indices[indexAt++] = a; indices[indexAt++] = b; indices[indexAt++] = c; indices[indexAt++] = a; indices[indexAt++] = c; indices[indexAt++] = d; }
      else indices.push(a, b, c, a, c, d);
    }
    for (z = 0; z < nz; z++) for (x = 0; x < nx; x++) {
      var a = z * (nx + 1) + x, b = a + 1, c = a + nx + 2, d = a + nx + 1;
      quad(a, d, c, b); quad(a + count, b + count, c + count, d + count);
    }
    for (x = 0; x < nx; x++) {
      quad(x, x + 1, x + 1 + count, x + count);
      a = nz * (nx + 1) + x; quad(a + 1, a, a + count, a + 1 + count);
    }
    for (z = 0; z < nz; z++) {
      a = z * (nx + 1); b = a + nx + 1; quad(b, a, a + count, b + count);
      a += nx; b += nx; quad(a, b, b + count, a + count);
    }
    var geometry = new T.BufferGeometry(); geometry.setAttribute('position', positionAttribute || new T.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', colorAttribute || new T.Float32BufferAttribute(colors, 3)); geometry.setAttribute('uv', uvAttribute || new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(indexAttribute || indices); geometry.computeVertexNormals();
    var mesh = new T.Mesh(geometry, material); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh); patches.push(mesh); return mesh;
  }
  var roof = model.roof.userData;
  function vertex(radius, i, y) { var a = Math.PI / 4 + i * Math.PI * 2 / 3; return new T.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius); }
  // Use the actual roof perimeter rather than reconstructing a different shape.
  // Legacy three-sided models keep their original parameterization and density.
  var hasCorners = Array.isArray(roof.outerCorners) && Array.isArray(roof.innerCorners) &&
    roof.outerCorners.length >= 3 && roof.outerCorners.length === roof.innerCorners.length;
  var sides = hasCorners ? roof.outerCorners.length : 3;
  var roofNX = sides === 4 ? 32 : 40, roofNZ = sides === 4 ? 16 : 20;
  function corner(inner, index) {
    if (hasCorners) return new T.Vector3().fromArray((inner ? roof.innerCorners : roof.outerCorners)[index % sides]);
    return vertex(inner ? roof.innerRadius : roof.outerRadius, index, inner ? roof.peakY : roof.eaveY);
  }
  for (var side = 0; side < sides; side++) {
    (function (side) {
      // Parameterization follows each pitched face; the upper throat stays clear of the PV braces.
      var oa = corner(false, side), ob = corner(false, side + 1);
      var ia = corner(true, side), ib = corner(true, side + 1);
      deposit('roof-snow-' + side, group, roofNX, roofNZ, function (u, v) {
        var along = 0.07 + u * 0.83 + (noise(v * 13, side * 3) - 0.5) * 0.065;
        var lower = 0.018 + noise(u * 17 + side, 3) * 0.12;
        var upper = (side === 2 ? 0.72 : 0.56) - noise(u * 8 + side * 7, 4) * 0.18;
        var uphill = lower + v * (upper - lower);
        return oa.clone().lerp(ob, along).lerp(ia.clone().lerp(ib, along), uphill);
      }, side === 2 ? 0.105 : side === 0 ? 0.075 : 0.045);
    })(side);
  }
  model.power.panels.forEach(function (panel, index) {
    var width = panel.userData.width, y = panel.userData.height / 2 + 0.027;
    deposit('pv-frame-snow-' + index, panel, 40, 10, function (u, v) {
      var breadth = 0.06 + noise(u * 11, index * 7) * 0.12;
      var along = -0.49 + u * (0.63 + index * 0.035) + (noise(v * 12, 7 + index) - 0.5) * 0.018;
      return new T.Vector3(along * width, y, -0.045 + breadth * v);
    }, 0.065 + index * 0.008);
    deposit('pv-frame-drift-fragment-' + index, panel, 16, 8, function (u, v) {
      var along = 0.27 + u * 0.22 + (noise(v * 8, index) - 0.5) * 0.018;
      return new T.Vector3(along * width, y, -0.032 + v * (0.065 + noise(u * 9, index) * 0.04));
    }, 0.045);
    // A shallow drift rests on the lower lip; the active blue cell faces remain legible.
    deposit('pv-lower-lip-snow-' + index, panel, 28, 4, function (u, v) {
      return new T.Vector3((-0.42 + u * 0.70) * width, -y + 0.045, 0.028 + v * (0.025 + noise(u * 12, index) * 0.035));
    }, 0.035);
  });
  deposit('sensor-cap-snow', group, 14, 10, function (u, v) {
    return new T.Vector3(-0.8 + (u - 0.5) * (0.19 + Math.sin(v * Math.PI) * 0.10), 4.945, 0.06 + (v - 0.5) * 0.27);
  }, 0.075);
  group.userData = { depositCount: patches.length, conceptOnly: true };
  return { group: group, patches: patches };
});
