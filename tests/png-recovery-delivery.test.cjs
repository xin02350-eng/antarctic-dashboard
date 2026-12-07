'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {decode}=require('./helpers/png-rgba.cjs'),root=path.resolve(__dirname,'..'),manifest=require('../assets/polar/png-recovery.manifest.json');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
test('compatible PNG recovery preserves every source pixel and reduces each original file',()=>{
  let before=0,after=0;
  for(const image of manifest.images){const bytes=fs.readFileSync(path.join(root,image.file)),decoded=decode(bytes);
    assert.equal(bytes.length,image.output.bytes);assert.equal(sha(bytes),image.output.sha256);assert.equal(decoded.width,image.width);assert.equal(decoded.height,image.height);assert.equal(sha(decoded.rgba),image.rgbaSha256);
    assert.ok(image.output.bytes<image.source.bytes*.96);assert.ok(!decoded.chunks.includes('caBX'),'derived delivery does not copy an invalidated source signature');before+=image.source.bytes;after+=image.output.bytes;
  }
  assert.equal(manifest.images.length,3);assert.ok(before-after>=440000);
});
