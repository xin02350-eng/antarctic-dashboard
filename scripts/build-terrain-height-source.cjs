/* Share the exact pure height program with the optional preparation worker. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),normalize=text=>text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
function generate(directory=root){
  const source=normalize(fs.readFileSync(path.join(directory,'js/polar-environment.js'),'utf8')),start=source.indexOf("  'use strict';"),end=source.indexOf('  function create(',start);
  if(start<0||end<start)throw Error('Terrain height source boundaries changed.');
  const body=source.slice(start,end);if(!body.includes('function terrainSignature()'))throw Error('Terrain identity function missing.');
  const hash=crypto.createHash('sha256').update(body).digest('hex'),text='/*! Generated exact terrain height source; edit js/polar-environment.js. Source '+hash+' */\n'+body;
  new vm.Script(text);return{text,hash};
}
function build({directory=root,check=false}={}){const result=generate(directory),file=path.join(directory,'js/terrain-height.generated.js');if(check){if(!fs.existsSync(file)||normalize(fs.readFileSync(file,'utf8'))!==result.text)throw Error('Terrain height source is stale. Run node scripts/build-terrain-height-source.cjs first.');}else fs.writeFileSync(file,result.text);return result;}
module.exports={generate,build};
if(require.main===module){try{const result=build({check:process.argv.includes('--check')});console.log(JSON.stringify({terrainHeightSource:result.hash,bytes:Buffer.byteLength(result.text)}));}catch(error){console.error(error.message);process.exitCode=1;}}
