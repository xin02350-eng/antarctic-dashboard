'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),names=['countries','geolines','rivers'],normalize=s=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function generate(directory=root){
  const files=[],images=[];
  for(const name of names){
    const source='assets/geo/'+name+'.json',text=normalize(fs.readFileSync(path.join(directory,source),'utf8')),original=JSON.parse(text);
    assert.equal(original.type,'FeatureCollection');assert.ok(Array.isArray(original.features));
    const reduced={...original,features:original.features.map(feature=>{
      const properties=feature.properties===null?null:Object.fromEntries(Object.entries(feature.properties||{}).filter(([key])=>name==='countries'&&key==='ADM0_A3'||/license|copyright|attribution|source/i.test(key)));
      return {...feature,properties};
    })},output=JSON.stringify(reduced)+'\n',parsed=JSON.parse(output);
    original.features.forEach((feature,index)=>{assert.deepEqual(parsed.features[index].geometry,feature.geometry);if(name==='countries')assert.equal(parsed.features[index].properties?.ADM0_A3,feature.properties?.ADM0_A3);});
    const file='assets/geo/surface-'+name+'.json';files.push({file,text:output});images.push({name,source:{file:source,sha256:sha(text),bytes:Buffer.byteLength(text),gzipBytes:zlib.gzipSync(text,{level:9}).length},output:{file,sha256:sha(output),bytes:Buffer.byteLength(output),gzipBytes:zlib.gzipSync(output,{level:9}).length},features:original.features.length});
  }
  const manifest={formatVersion:1,generator:'scripts/build-earth-geography.cjs',normalization:'UTF-8 without BOM; LF line endings',purpose:'Earth fallback painting only; original datasets are retained. Geometry, feature order and country fill codes are unchanged.',renderer:{file:'js/earth-surface.js',sha256:sha(normalize(fs.readFileSync(path.join(directory,'js/earth-surface.js'),'utf8')))},datasets:images};
  files.push({file:'assets/geo/earth-geography.manifest.json',text:JSON.stringify(manifest,null,2)+'\n'});return{files,manifest};
}
function build({directory=root,check=false}={}){const result=generate(directory);for(const item of result.files){const file=path.join(directory,item.file);if(check){if(!fs.existsSync(file)||normalize(fs.readFileSync(file,'utf8'))!==item.text)throw Error('Earth geography is stale: '+item.file);}else fs.writeFileSync(file,item.text);}return result.manifest;}
module.exports={generate,build};
if(require.main===module){const manifest=build({check:process.argv.includes('--check')});console.log(JSON.stringify(manifest.datasets.map(d=>({name:d.name,before:d.source.gzipBytes,after:d.output.gzipBytes}))));}
