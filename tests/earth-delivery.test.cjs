'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file)),manifest=JSON.parse(read('assets/geo/earth-surface-v1.manifest.json'));
test('Earth delivery matches its complete hash, dimensions and lossless bitstream declaration',()=>{
  const bytes=read(manifest.output.file);assert.equal(bytes.length,manifest.output.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.output.sha256);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
  let payload;for(let offset=12;offset+8<=bytes.length;){const length=bytes.readUInt32LE(offset+4);assert.ok(offset+8+length<=bytes.length);if(bytes.toString('ascii',offset,offset+4)==='VP8L')payload=bytes.subarray(offset+8,offset+8+length);offset+=8+length+(length&1);}
  assert.ok(payload);assert.equal(payload[0],0x2f);const bits=payload.readUInt32LE(1);assert.equal((bits&16383)+1,manifest.width);assert.equal(((bits>>>14)&16383)+1,manifest.height);assert.equal(bits>>>29,0);assert.equal(manifest.lossless,true);
  assert.equal(manifest.width,4096);assert.equal(manifest.height,2048);assert.ok(manifest.output.bytes<manifest.deliveryOptimization.previousBytes);assert.equal(manifest.deliveryOptimization.rgbaSha256,'9118f63065fcfcc007a0bf2c1a064b52c0b14f679ddf81365b93af329040dc04');
});
test('the content version agrees in parent preload, frame preload, both loaders and verified cache',()=>{
  const url=manifest.output.url,expected='./'+manifest.output.file+'?v='+manifest.output.sha256.slice(0,12);assert.equal(url,expected);
  for(const file of ['index.html','network.html','expedition.html','globe-frame.html','js/expedition-globe.js'])assert.ok(read(file).toString('utf8').includes(url),file);
  const generated=require('../scripts/build-scene-cache.cjs').generate(),resource=generated.resources.find(item=>item.url==='./'+manifest.output.file);
  assert.equal(resource.sha256,manifest.output.sha256);assert.equal(resource.bytes,manifest.output.bytes);assert.ok(resource.searches.includes('?v='+manifest.output.sha256.slice(0,12)));
});
