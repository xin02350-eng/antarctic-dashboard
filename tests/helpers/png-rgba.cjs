'use strict';
// Independent bounded decoder for the project's opaque, non-interlaced RGB8 PNGs.
const assert=require('node:assert/strict'),zlib=require('node:zlib');
const crcTable=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let bit=0;bit<8;bit++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(bytes){let n=0xffffffff;for(const byte of bytes)n=crcTable[(n^byte)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
function decode(bytes){
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const data=[],chunks=[];let width,height,ended=false;
  for(let offset=8;offset<bytes.length;){
    assert.ok(offset+12<=bytes.length);const size=bytes.readUInt32BE(offset),end=offset+8+size;assert.ok(end+4<=bytes.length);
    const type=bytes.toString('ascii',offset+4,offset+8),body=bytes.subarray(offset+8,end);assert.equal(crc(bytes.subarray(offset+4,end)),bytes.readUInt32BE(end));chunks.push(type);
    if(type==='IHDR'){assert.equal(chunks.length,1);assert.equal(size,13);width=body.readUInt32BE(0);height=body.readUInt32BE(4);assert.ok(width>0&&width<=4096&&height>0&&height<=4096);assert.deepEqual(Array.from(body.subarray(8)),[8,2,0,0,0]);}
    else if(type==='IDAT'){assert.ok(width&&height);data.push(body);}
    else if(type==='IEND'){assert.equal(size,0);assert.equal(end+4,bytes.length);ended=true;}
    else assert.equal(type[0],type[0].toLowerCase(),'unsupported critical PNG chunk');
    offset=end+4;
  }
  assert.ok(ended&&data.length);const stride=width*3,raw=zlib.inflateSync(Buffer.concat(data),{maxOutputLength:height*(stride+1)});assert.equal(raw.length,height*(stride+1));
  const rgb=Buffer.allocUnsafe(height*stride),rgba=Buffer.allocUnsafe(width*height*4);
  const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
  for(let y=0;y<height;y++){
    const filter=raw[y*(stride+1)];assert.ok(filter<=4);
    for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=3?rgb[i-3]:0,b=y?rgb[i-stride]:0,c=y&&x>=3?rgb[i-stride-3]:0;
      rgb[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}
  }
  for(let i=0,j=0;i<rgb.length;i+=3,j+=4){rgba[j]=rgb[i];rgba[j+1]=rgb[i+1];rgba[j+2]=rgb[i+2];rgba[j+3]=255;}
  return {width,height,rgba,chunks};
}
module.exports={decode};
