'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n'),hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const original={
  'a02.html':'04626c583930d36122dd84f9cc72dd632c497b630ba59106e2110f6fdc0a8897',
  'dashboard.html':'a52ec8607959346192ae1c667e19c47ebb89b30434499bc611dca66e7ea73dc6',
  'dashboard-a02.html':'e84c6d357a37ed726732eb5418d88f789d4309aa1b75ef4142e8f223bf8769e1',
  'dashboard-a03.html':'e1ceab983747ad7362b20243d6586758bb0ebde6e351e39e4598202b43863dc4',
  'location.html':'41b2fcacf73baac71d92d6cd92beb467d8fc890a775c4285bbf23c70be3ceb6b',
  'location-a02.html':'ffb7e4ab22a247558eccb840537598241470dbe1d0c268ecee4b2ddfff99b2c7',
  'location-a03.html':'2b6298a2bce0506a3b74005f3b1eae808a67fd94da29619ffde5ba4fb064a8ea',
  'network-legacy.html':'ba13456af919d466b71f2e2ae07c16699470248cfa93dd3400429feb3cc5a69a',
  'sensors.html':'84bd027bb657cb4c3affef08d3f50174acc115e3f5fd020a74558d9ab0b2b076',
  'sensors-a02.html':'66785f90899363628ef87e2d9b333709a18931bab9e7f427a7b88772ec7c6280',
  'sensors-a03.html':'12b0a44e80c37438d0ac62f118031ec758bca74340e076dd48fa896a6431c512'
};
test('legacy pages change only library delivery URLs, preserving all layout/copy/handlers',()=>{
  for(const [file,digest] of Object.entries(original)){
    const source=read(file);assert.doesNotMatch(source,/https:\/\/unpkg\.com\/leaflet|https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js/);
    const restored=source.replaceAll('./js/polar-shell.js?v=20261226s','./js/polar-shell.js?v=20261005b').replaceAll('./assets/vendor/leaflet-1.9.4/leaflet.css','https://unpkg.com/leaflet/dist/leaflet.css').replaceAll('./assets/vendor/leaflet-1.9.4/leaflet.js','https://unpkg.com/leaflet/dist/leaflet.js').replaceAll('./assets/vendor/chart-4.6.2/chart.umd.min.js','https://cdn.jsdelivr.net/npm/chart.js');
    assert.equal(hash(restored),digest,file+' retains the original page apart from delivery URLs');
  }
});
test('pinned vendor files equal the original CDN responses and preserve modern Chart bytes',()=>{
  for(const [file,digest] of Object.entries({
    'assets/vendor/leaflet-1.9.4/leaflet.js':'db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a',
    'assets/vendor/leaflet-1.9.4/leaflet.css':'a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6',
    'assets/vendor/chart-4.6.2/chart.umd.min.js':'3f288f4f26882c26b58931fb586a9b4f30370b5de38d69dc005b0bd05b08e113'
  }))assert.equal(hash(fs.readFileSync(path.join(root,file))),digest,file);
  assert.equal(hash(read('assets/chart.umd.min.js')),'d2af8974e95271638772e9e9524db5b9a6f58d6ec2d5d781400447b4a31c681e','modern Chart distribution is unchanged');
  assert.ok(read('assets/vendor/chart-4.6.2/LICENSE.md').includes('Permission is hereby granted'));
});
test('all relative map image URLs and the chart source map resolve locally',()=>{
  for(const match of read('assets/vendor/leaflet-1.9.4/leaflet.css').matchAll(/url\(["']?(images\/[^)"']+)["']?\)/g))assert.ok(fs.existsSync(path.join(root,'assets/vendor/leaflet-1.9.4',match[1])));
  assert.ok(fs.existsSync(path.join(root,'assets/vendor/chart-4.6.2/chart.umd.min.js.map')));
});
