// Local-only native-browser factory comparison. No renderer or production import.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),before=process.argv[2],port=Number(process.argv[3]||8782);
if(!/^[a-f0-9]{7,40}$/.test(before)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Pass an explicit baseline commit and local port.');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
const old=cp.execFileSync('git',['show',before+':js/polar-snow.js'],{cwd:root,encoding:'utf8'}),next=source('js/polar-snow.js');
function named(text,name){const marker='root.createPolarSnow = factory';if(text.split(marker).length!==2)throw Error('Unexpected snow factory export');return text.replace(marker,'root.'+name+' = factory');}
const files=new Map([
  ['/three.js',source('assets/three.min.js')],['/mast.js',source('js/polar-mast.js')],['/power.js',source('js/polar-power.js')],
  ['/before.js',named(old,'createSnowBefore')],['/after.js',named(next,'createSnowAfter')]
]);
const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><title>积雪构建独立对照</title>
<script defer src="/three.js"></script><script defer src="/mast.js"></script><script defer src="/power.js"></script><script defer src="/before.js"></script><script defer src="/after.js"></script>
<button id="run" disabled>测量积雪构建</button><pre id="results">等待脚本</pre><script>
document.addEventListener('DOMContentLoaded',()=>{const button=document.getElementById('run'),output=document.getElementById('results');button.disabled=false;output.textContent='准备就绪';button.onclick=()=>{
  button.disabled=true;const T=THREE,material=new T.MeshStandardMaterial(),materials=Object.fromEntries(['silver','dark','white','frost','cell','trace','rubber','blade','orange','glow'].map(k=>[k,material]));
  const models={before:createPolarMast(T,materials,createPolarPower),after:createPolarMast(T,materials,createPolarPower)},factories={before:createSnowBefore,after:createSnowAfter},samples={before:[],after:[]};
  for(let iteration=0;iteration<40;iteration++)for(const name of iteration%2?['after','before']:['before','after']){
    const start=performance.now(),result=factories[name](T,models[name],material),duration=performance.now()-start;if(iteration>=8)samples[name].push(duration);
    result.patches.forEach(patch=>{patch.parent.remove(patch);patch.geometry.dispose();});result.group.parent.remove(result.group);
  }
  const summarize=values=>{const sorted=values.slice().sort((a,b)=>a-b);return{count:sorted.length,median:(sorted[15]+sorted[16])/2,min:sorted[0],max:sorted[31]};};
  output.textContent=JSON.stringify({before:summarize(samples.before),after:summarize(samples.after),samples});output.dataset.ready='true';button.disabled=false;
};});</script></html>`;
http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname,body=name==='/benchmark.html'?html:files.get(name);if(body===undefined){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store'}).end(body);}).listen(port,'127.0.0.1',()=>console.log('Snow factory probe: http://127.0.0.1:'+port+'/benchmark.html'));
