// Isolated loopback startup/pixel probe. Never loaded by the public application.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const entries=['index.html','network.html','expedition.html','field-frame.html','globe-frame.html','observatory.html'];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
function createServer({before='bb8b6eb0',port=8781,failEarthSurface=false,failCompactGeography=false,failBrand=false,failSnowWebp=false,failPolarWebp=false,appFailures=0,appFailureMode='status',threeFailures=0,fieldFailures=0,earthFailures=0,sceneRetryDelay=0,fieldRuntimeDelay=0,earthRuntimeDelay=0,earthSurfaceDelay=0,countriesDelay=0,sharedAssetBase=null,cacheWorker=false,injectAudit=true,fieldSurfaceDelay=0,terrainRuntimeDelay=0,blockTerrainWorkers=false,observationDelay=0}={}){
  if(!/^[a-f0-9]{7,40}$/.test(before))throw Error('Use an explicit Git commit hash for --before.');
  if(!Number.isInteger(appFailures)||appFailures< -1||!['status','empty','syntax','runtime'].includes(appFailureMode))throw Error('Invalid app failure probe configuration.');
  if(sharedAssetBase!==null&&!/^\/run\d+\/$/.test(sharedAssetBase))throw Error('Shared assets must use a loopback run prefix.');
  if(cacheWorker&&(injectAudit||sharedAssetBase))throw Error('Real cache probes require unchanged entry bytes.');
  const audit=fs.readFileSync(path.join(root,'tests/fixtures/scene-chain-audit.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'tests/fixtures/scene-gpu-audit.js'),'utf8');
  const baseline=new Map([...entries,'js/polar-scene.js','assets/geo/earth-surface-v1.webp',...['antarctic-glacier-storm-v4','compacted-snow-crust-v2','wind-carved-snow-v1'].map(name=>'assets/polar/'+name+'.png'),...(cacheWorker?['scene-cache-worker.js']:[])].map(file=>[file,cp.execFileSync('git',['show',before+':'+file],{cwd:root,maxBuffer:8*1024*1024})]));
  const appAttempts=new Map(),sceneAttempts=new Map(),requests=[];
  const server=http.createServer((req,res)=>{
    const match=/^\/(run\d+|before\d+|after\d+)\/(.*)$/.exec(new URL(req.url,'http://localhost').pathname);
    if(!match){res.writeHead(404).end();return;}
    const [,mode,source]=match,file=source||'index.html',target=path.resolve(root,file),type=types[path.extname(target)];
    if(cacheWorker&&file==='__cache_requests'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(requests.filter(request=>request.mode===mode)));return;}
    const record=cacheWorker?{mode,file,url:req.url,start:Date.now(),fetchMode:req.headers['sec-fetch-mode'],destination:req.headers['sec-fetch-dest']}:null;if(record)requests.push(record);
    const group=file==='assets/three.min.js'?'three':/^assets\/runtime\/field\.[a-f0-9]+\.js$/.test(file)?'field':/^assets\/runtime\/earth\.[a-f0-9]+\.js$/.test(file)?'earth':null;
    const limit=group&&({three:threeFailures,field:fieldFailures,earth:earthFailures})[group];
    if(limit){const key=mode+':'+group,attempts=sceneAttempts.get(key)||0;sceneAttempts.set(key,attempts+1);if(limit<0||attempts<limit){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}}
    if(appFailures&&/^assets\/runtime\/app\.[a-f0-9]+\.js$/.test(file)){
      const attempts=appAttempts.get(mode)||0;appAttempts.set(mode,attempts+1);
      if(appFailures<0||attempts<appFailures){
        const body=appFailureMode==='syntax'?'var broken =':appFailureMode==='runtime'?'window.DMSAppExecutionStarted=true;document.getElementById("appHeader").setAttribute("data-partial-app","true");throw new Error("Intentional probe runtime failure");':'';
        res.writeHead(appFailureMode==='status'?503:200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':appFailureMode==='empty'?'public,max-age=600':'no-store'}).end(body);return;
      }
    }
    if(file==='scene-cache-worker.js'&&!cacheWorker){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    if(failEarthSurface&&file==='assets/geo/earth-surface-v1.webp'){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    if(failCompactGeography&&/^assets\/geo\/surface-(?:countries|geolines|rivers)\.json$/.test(file)){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    if(failBrand&&file==='assets/polar/hanyu-zhice-brand-v1.webp'){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    if(failSnowWebp&&/^assets\/polar\/(?:wind-carved-snow-v1|compacted-snow-crust-v2)\.webp$/.test(file)){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    if(failPolarWebp&&/^assets\/polar\/(?:antarctic-glacier-storm-v4|antarctic-aurora-v1|antarctic-daylight-v1|antarctic-ridge-v1|wind-carved-snow-v1|compacted-snow-crust-v2)\.webp$/.test(file)){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}
    const publicPath=cacheWorker&&file==='scene-cache-worker.js'||(!file.includes('/')?/^(?:[\w-]+\.html|data(?:02|03)?\.json|manifest\.webmanifest)$/.test(file):/^(?:assets|css|js)\//.test(file));
    if(!target.startsWith(root+path.sep)||!publicPath||!type){res.writeHead(403).end();return;}
    // Compare native HTTP-cache visits without a previously installed worker.
    const wait=file==='assets/observations/a01.latest.json'?observationDelay:/^assets\/runtime\/terrain\.[a-f0-9]+\.js$/.test(file)?terrainRuntimeDelay:group&&new URL(req.url,'http://localhost').searchParams.has('dms-scene-retry')?sceneRetryDelay:/^assets\/polar\/(?:wind-carved-snow-v1|compacted-snow-crust-v2)\.webp$/.test(file)?fieldSurfaceDelay:file==='assets/geo/countries.json'?countriesDelay:file==='assets/geo/earth-surface-v1.webp'?earthSurfaceDelay:/^assets\/runtime\/earth\.[a-f0-9]+\.js$/.test(file)?earthRuntimeDelay:/^assets\/runtime\/field\.[a-f0-9]+\.js$/.test(file)?fieldRuntimeDelay:0;
    function reply(){
    if(res.destroyed)return;
    let bytes;try{bytes=mode.startsWith('before')&&baseline.has(file)?baseline.get(file):fs.readFileSync(target);}catch{res.writeHead(404).end();return;}
    if(injectAudit&&entries.includes(file)){const base=sharedAssetBase&&['field-frame.html','globe-frame.html'].includes(file)?'<base href="'+sharedAssetBase+'">':'';let html=bytes.toString('utf8');if(sharedAssetBase&&['index.html','network.html','expedition.html'].includes(file))html=html.replaceAll('./assets/',sharedAssetBase+'assets/').replaceAll('./css/',sharedAssetBase+'css/');bytes=Buffer.from(html.replace('<head>','<head>'+base+'<script>'+audit+'</script>'));}
    const headers={'Content-Type':type,'Cache-Control':'public,max-age=600'};
    if(blockTerrainWorkers)headers['Content-Security-Policy']="worker-src 'none'";
    if(/(?:javascript|text\/|json)/.test(type)&&/gzip/.test(req.headers['accept-encoding']||'')){bytes=zlib.gzipSync(bytes,{level:9});headers['Content-Encoding']='gzip';}
    headers['Content-Length']=bytes.length;if(record){record.reply=Date.now();record.bytes=bytes.length;}res.writeHead(200,headers).end(bytes);
    }
    if(wait>0)setTimeout(reply,wait);else reply();
  });
  return {server,listen(){server.listen(port,'127.0.0.1',()=>console.log('Startup probe: http://127.0.0.1:'+port+'/before1/expedition.html?view=dashboard&client=desktop and /after1/'));}};
}
module.exports={createServer};
if(require.main===module){const args=process.argv.slice(2),options={};for(let i=0;i<args.length;i++){if(args[i]==='--before')options.before=args[++i];else if(args[i]==='--port')options.port=Number(args[++i]);else if(args[i]==='--fail-earth-surface')options.failEarthSurface=true;else if(args[i]==='--fail-brand')options.failBrand=true;else if(args[i]==='--fail-three-runtime')options.threeFailures=Number(args[++i]);else if(args[i]==='--fail-field-runtime')options.fieldFailures=Number(args[++i]);else if(args[i]==='--fail-earth-runtime')options.earthFailures=Number(args[++i]);else if(args[i]==='--fail-app-runtime')options.appFailures=Number(args[++i]);else if(args[i]==='--app-failure-mode')options.appFailureMode=args[++i];else if(args[i]==='--fail-snow-webp')options.failSnowWebp=true;else if(args[i]==='--delay-earth-runtime')options.earthRuntimeDelay=Number(args[++i]);else if(args[i]==='--delay-field-runtime')options.fieldRuntimeDelay=Number(args[++i]);else if(args[i]==='--delay-earth-surface')options.earthSurfaceDelay=Number(args[++i]);else if(args[i]==='--delay-countries')options.countriesDelay=Number(args[++i]);else throw Error('Unknown option: '+args[i]);}createServer(options).listen();}
