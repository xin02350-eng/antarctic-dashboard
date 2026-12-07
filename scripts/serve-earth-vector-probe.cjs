// Local-only format/raster comparison; binds an explicit loopback allowlist.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),directory=path.resolve(process.argv[2]||'tmp/earth-vector-probe');
const files=new Map([['/baseline.webp',fs.readFileSync(path.resolve(root,'assets/geo/earth-surface-v1.webp'))],['/full.svg',fs.readFileSync(path.join(directory,'full.svg'))],['/float32.svg',fs.readFileSync(path.join(directory,'float32.svg'))]]);
files.set('/direct.svg',fs.readFileSync(path.join(directory,'direct.svg')));files.set('/three.js',fs.readFileSync(path.resolve(root,'assets/three.min.js')));files.set('/earth-surface.js',fs.readFileSync(path.resolve(root,'js/earth-surface.js')));
for(const name of ['countries','geolines','rivers'])files.set('/'+name+'.json',fs.readFileSync(path.resolve(root,'assets/geo/'+name+'.json')));
const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><title>地球贴图格式对照</title><style>body{font:16px system-ui;background:#101923;color:#def;padding:20px}button{font:inherit;padding:12px}canvas{width:44vw;height:22vw;border:1px solid #345;margin-right:10px}pre{white-space:pre-wrap}</style><button id="run">比较地球贴图</button><p>原始 WebP / 当前矢量候选</p><canvas id="reference" width="4096" height="2048"></canvas><canvas id="candidate" width="4096" height="2048"></canvas><pre id="results">准备就绪</pre><script>
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const load=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
document.getElementById('run').onclick=async()=>{const button=document.getElementById('run'),output=document.getElementById('results');button.disabled=true;output.removeAttribute('data-ready');try{
  const reference=document.getElementById('reference').getContext('2d',{willReadFrequently:true}),candidate=document.getElementById('candidate').getContext('2d',{willReadFrequently:true});
  const start=performance.now(),original=await load('/baseline.webp');reference.drawImage(original,0,0,4096,2048);const a=reference.getImageData(0,0,4096,2048).data,baseline={sha256:await hash(a),duration:performance.now()-start};const comparisons=[];
  for(const file of ['/full.svg','/float32.svg','/direct.svg','native-canvas']){const begin=performance.now();let image;
    if(file==='native-canvas'){const geography=Object.fromEntries(await Promise.all(['countries','geolines','rivers'].map(async key=>[key,await (await fetch('/'+key+'.json')).json()])));image=EarthSurface.texture(THREE,{capabilities:{getMaxAnisotropy:()=>8}},geography).image;}else image=await load(file);
    candidate.clearRect(0,0,4096,2048);candidate.drawImage(image,0,0,4096,2048);const b=candidate.getImageData(0,0,4096,2048).data;let channels=0,pixels=0,max=0,sum=0,square=0;
    for(let i=0;i<a.length;i+=4){let changed=false;for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);if(d){channels++;changed=true;max=Math.max(max,d);sum+=d;square+=d*d;}}if(changed)pixels++;}
    comparisons.push({file,sha256:await hash(b),differentPixels:pixels,differentChannels:channels,maxDifference:max,meanAbsolute:sum/a.length,rmse:Math.sqrt(square/a.length),duration:performance.now()-begin});
  }
  output.textContent=JSON.stringify({baseline,comparisons});output.dataset.ready='true';
}catch(error){output.textContent=String(error);output.dataset.ready='error';}finally{button.disabled=false;}};
</script><script src="/three.js"></script><script src="/earth-surface.js"></script></html>`;
http.createServer((req,res)=>{const file=new URL(req.url,'http://localhost').pathname;let body=file==='/probe.html'?Buffer.from(html):files.get(file);if(!body){res.writeHead(404).end();return;}const type=file.endsWith('.svg')?'image/svg+xml':file.endsWith('.webp')?'image/webp':file.endsWith('.json')?'application/json':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8',headers={'Content-Type':type,'Cache-Control':'no-store'};if(!file.endsWith('.webp')){body=zlib.gzipSync(body,{level:9});headers['Content-Encoding']='gzip';}headers['Content-Length']=body.length;res.writeHead(200,headers).end(body);}).listen(8782,'127.0.0.1',()=>console.log('Earth vector probe: http://127.0.0.1:8782/probe.html'));
