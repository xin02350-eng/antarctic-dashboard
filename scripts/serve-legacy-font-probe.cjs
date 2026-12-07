'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),cp=require('node:child_process'),fonts=require('./build-legacy-home-fonts.cjs');
const root=path.resolve(__dirname,'..');
function createServer({before='1063b33f',port=8786}={}){
  if(!/^[a-f0-9]{7,40}$/.test(before))throw Error('Use an explicit baseline commit');
  const original=cp.execFileSync('git',['show',before+':index-legacy.html'],{cwd:root,encoding:'utf8'}).replace(/\r\n?/g,'\n');
  const audit=fs.readFileSync(path.join(root,'tests/fixtures/legacy-font-audit.js'),'utf8'),manifest=fonts.validate(),map=new Map(manifest.fonts.map(f=>[f.url,f.file]));
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost'),match=/^\/(before\d+|after\d+|blocked\d+)\/(.*)$/.exec(url.pathname);if(!match){res.writeHead(404).end();return;}
    const [,mode,tail]=match,file=tail||'index-legacy.html';let bytes,type=types[path.extname(file)];
    if(file==='__font_reference.css'){const source=url.searchParams.get('fontMode')==='compatible'?'source-compatible.css':'source-modern.css';bytes=Buffer.from(fs.readFileSync(path.join(root,fonts.DIR,source),'utf8').replace(/url\((https:[^)]+)\)/g,(_,font)=>'url(./'+fonts.DIR+'/'+map.get(font)+')'));type='text/css; charset=utf-8';}
    else{
      const target=path.resolve(root,file),allowed=/^(?:assets|css|js)\//.test(file)||/^[\w-]+\.(?:html|json|webmanifest)$/.test(file);if(!allowed||!target.startsWith(root+path.sep)||!type){res.writeHead(403).end();return;}
      try{bytes=Buffer.from(file==='index-legacy.html'&&!mode.startsWith('after')?original:fs.readFileSync(target));}catch{res.writeHead(404).end();return;}
    }
    if(file==='index-legacy.html'){
      let html=bytes.toString('utf8').replace(/\r\n?/g,'\n');const compatible=url.searchParams.get('fontMode')==='compatible';
      if(mode.startsWith('before'))html=html.replace(fonts.before,'  <link id="legacyFonts" href="./__font_reference.css?fontMode='+(compatible?'compatible':'modern')+'" rel="stylesheet" media="print" onload="this.media=\'all\'">');
      if(mode.startsWith('after')&&compatible)html=html.replace("window.CSS.supports('font-variation-settings','normal')",'false');
      bytes=Buffer.from(html.replace('<head>','<head><script>'+audit+'</script>'));
    }
    const headers={'Content-Type':type,'Cache-Control':'public,max-age=600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; img-src 'self' data: blob:; worker-src 'self' blob:"};
    if(/(?:javascript|text\/|json)/.test(type)&&/gzip/.test(req.headers['accept-encoding']||'')){bytes=zlib.gzipSync(bytes);headers['Content-Encoding']='gzip';}headers['Content-Length']=bytes.length;res.writeHead(200,headers).end(bytes);
  });return {server,listen(){server.listen(port,'127.0.0.1',()=>console.log('Legacy font probe: http://127.0.0.1:'+port+'/before1/index-legacy.html?legacy=1 and /after1/'));}};
}
module.exports={createServer};if(require.main===module)createServer().listen();
