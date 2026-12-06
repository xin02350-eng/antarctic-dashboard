/* Serve the current app at the root without first downloading a retired home. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),normalize=text=>text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const marker='<!-- Generated from expedition.html by scripts/build-home-entry.cjs. -->\n';
function entranceFor(file='index.html'){
  const network=file==='network.html';
  return `  <script id="${network?'network':'home'}-compatibility-entry">
  (function(){
    var query=new URLSearchParams(location.search);
    var mobile=query.get('client')==='mobile'||(window.matchMedia('(pointer: coarse)').matches&&Math.min(window.innerWidth,window.innerHeight)<=768);
    if(query.get('legacy')==='1'||(!window.matchMedia('(min-width: 769px)').matches&&!mobile)){
      if(typeof location.replace==='function')location.replace('./${network?'network':'index'}-legacy.html'+location.search+location.hash);
    }${network?"else window.ExpeditionEntry={file:'network.html',view:'network'};":''}
  })();
  </script>
`;
}
const entrance=entranceFor();
function generate(directory=root,file='index.html'){
  const canonical=normalize(fs.readFileSync(path.join(directory,'expedition.html'),'utf8'));
  const viewport=canonical.match(/<meta name="viewport"[^>]*>\n/);
  if(!viewport)throw Error('Current app viewport is missing.');
  const legacy=file.replace('.html','-legacy.html');
  if(!fs.existsSync(path.join(directory,legacy)))throw Error('The original entry must be preserved as '+legacy+' first.');
  return canonical.replace(viewport[0],viewport[0]+marker+entranceFor(file));
}
function build({directory=root,check=false}={}){
  for(const file of ['index.html','network.html']){
    const html=generate(directory,file),destination=path.join(directory,file);
    if(check){if(normalize(fs.readFileSync(destination,'utf8'))!==html)throw Error(file+' is stale. Run node scripts/build-home-entry.cjs.');}
    else fs.writeFileSync(destination,html);
  }
  return generate(directory);
}
module.exports={generate,build,entrance,entranceFor,marker};
if(require.main===module){try{const html=build({check:process.argv.includes('--check')});console.log(JSON.stringify({entry:'index.html',bytes:Buffer.byteLength(html),canonical:'expedition.html',legacy:'index-legacy.html'}));}catch(error){console.error(error.message);process.exitCode=1;}}
