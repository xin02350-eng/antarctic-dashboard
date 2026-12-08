/* Loopback-only timing observer; no application APIs or graphics calls wrapped. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),zlib=require('node:zlib'),{createServer}=require('./serve-scene-startup-probe.cjs');
const root=path.resolve(__dirname,'..'),args=process.argv.slice(2);let before='d52d4d6d279e0b77dd718a6fa93ab5f3b84000ba',port=8784;
for(let i=0;i<args.length;i++){if(args[i]==='--before')before=args[++i];else if(args[i]==='--port')port=Number(args[++i]);else throw Error('Unknown probe option: '+args[i]);}
if(!/^[a-f0-9]{7,40}$/.test(before)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid probe configuration.');
const observation='<script>window.addEventListener("message",function(e){var f=document.querySelector(".route-page:not([hidden]) iframe.field-frame");if(e.origin===location.origin&&f&&e.source===f.contentWindow&&e.data&&e.data.type==="dms:field-ready"&&e.data.state==="ready"&&!document.documentElement.dataset.sceneReadyMs){document.documentElement.dataset.sceneReadyMs=performance.now().toFixed(1);document.documentElement.dataset.bitmapProofReady=String(typeof window.DMSBitmapProof==="string");}});</script>';
const baseline=new Map(['expedition','index','network'].map(name=>[name,cp.execFileSync('git',['show',before+':'+name+'.html'],{cwd:root,encoding:'utf8'})]));
const instance=createServer({before,port,injectAudit:false}),delegate=instance.server.listeners('request')[0];
instance.server.removeListener('request',delegate);
instance.server.on('request',(req,res)=>{
  const match=/^\/(before\d+|after\d+)\/(expedition|index|network)\.html$/.exec(new URL(req.url,'http://localhost').pathname);
  if(!match)return delegate(req,res);
  const html=match[1].startsWith('after')?fs.readFileSync(path.join(root,match[2]+'.html'),'utf8'):baseline.get(match[2]);
  let body=Buffer.from(html.replace('<head>','<head>'+observation));
  const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=600'};
  if(/gzip/.test(req.headers['accept-encoding']||'')){body=zlib.gzipSync(body,{level:9});headers['Content-Encoding']='gzip';}
  headers['Content-Length']=body.length;res.writeHead(200,headers).end(body);
});
instance.listen();
