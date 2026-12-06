// CPU-only, warmed isolated partition measurement; no renderer or network work.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks'),T=require('../assets/three.min.js'),E=require('../js/polar-environment.js');
function original(geometry,positions){
  const core=[],apron=[],indices=geometry.index.array;
  for(let i=0;i<indices.length;i+=3){
    let outside=false;
    for(let corner=0;corner<3;corner++){
      const vertex=indices[i+corner];
      if(Math.hypot(positions.getX(vertex),positions.getZ(vertex))>35)outside=true;
    }
    (outside?apron:core).push(indices[i],indices[i+1],indices[i+2]);
  }
  return [core,apron];
}
function productionPartition(){
  const source=fs.readFileSync(path.join(__dirname,'../js/polar-environment.js'),'utf8');
  const start=source.indexOf('    var coreIndices ='),end=source.indexOf('    var apronGeometry =',start);
  if(start<0||end<start)throw Error('Production partition changed; update this measurement explicitly.');
  return new Function('groundGeometry','positions','var i;\n'+source.slice(start,end)+'\nreturn [coreIndices,apronIndices];');
}
function benchmark(){
  const current=productionPartition(),median=samples=>samples.slice().sort((a,b)=>a-b)[Math.floor(samples.length/2)];
  return [64,96,192,224].map(segments=>{
    const env=E.create({...T,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{terrainSegments:segments,tier:'balanced'},setTimeout:()=>0,clearTimeout(){}});
    const positions=env.group.getObjectByName('displaced-sastrugi-foreground').geometry.attributes.position,geometry=new T.PlaneGeometry(300,300,segments,segments);
    for(let i=0;i<10;i++){original(geometry,positions);current(geometry,positions);}
    const before=[],after=[];
    for(let i=0;i<21;i++)for(const [work,samples] of i%2?[[current,after],[original,before]]:[[original,before],[current,after]]){
      const started=performance.now();work(geometry,positions);samples.push(performance.now()-started);
    }
    return {segments,vertices:positions.count,originalRadiusCalls:geometry.index.count,cachedRadiusCalls:positions.count,beforeMedianMs:median(before),afterMedianMs:median(after),samples:21};
  });
}
module.exports={benchmark};
if(require.main===module)console.log(JSON.stringify({node:process.version,scope:'Isolated warmed CPU partition, not whole-page or frame-rate timing',results:benchmark()},null,2));
