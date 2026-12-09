/* Loopback-only transient preload failure; never shipped in the entry. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),zlib=require('node:zlib');
const {createServer}=require('./serve-scene-startup-probe.cjs'),root=path.resolve(__dirname,'..'),before='6413c997',port=8786;
const baseline=cp.execFileSync('git',['show',before+':expedition.html'],{cwd:root,encoding:'utf8'});
const audit=fs.readFileSync(path.join(root,'tests/fixtures/route-intent-audit.js'),'utf8')+`
(function(){
 const events=[];let output;
 function report(){if(output)output.textContent=JSON.stringify({events,links:[...document.querySelectorAll('link[rel="preload"]')].map(link=>({href:link.getAttribute('href'),priority:link.fetchPriority})),pending:window.ExpeditionPreload?.pending('network')});}
 function resource(event){const link=event.target;if(link?.tagName==='LINK'&&link.rel==='preload'){events.push({url:link.getAttribute('href'),event:event.type});report();}}
 document.addEventListener('load',resource,true);document.addEventListener('error',resource,true);
 document.addEventListener('DOMContentLoaded',()=>{output=document.createElement('script');output.type='application/json';output.id='hintRetryAudit';document.body.appendChild(output);report();});
 document.addEventListener('focusin',()=>setTimeout(report,0));document.addEventListener('pointerdown',()=>setTimeout(report,0));
})();`;
const gpu=`(function(){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type){if(/^webgl/.test(type))document.documentElement.dataset.routeAuditGpu=String(Number(document.documentElement.dataset.routeAuditGpu||0)+1);return get.apply(this,arguments);};})();`;
const instance=createServer({before,port,earthFailures:1,fieldFailures:1,injectAudit:false}),delegate=instance.server.listeners('request')[0];instance.server.removeListener('request',delegate);
instance.server.on('request',(req,res)=>{
 const match=/^\/(before\d+|after\d+)\/(expedition|field-frame|globe-frame)\.html$/.exec(new URL(req.url,'http://localhost').pathname);if(!match)return delegate(req,res);
 let html=match[2]==='expedition'&&match[1].startsWith('before')?baseline:fs.readFileSync(path.join(root,match[2]+'.html'),'utf8');html=html.replace('<head>','<head><script>'+(match[2]==='expedition'?audit:gpu)+'</script>');
 let bytes=Buffer.from(html),headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=600'};
 if(/gzip/.test(req.headers['accept-encoding']||'')){bytes=zlib.gzipSync(bytes,{level:9});headers['Content-Encoding']='gzip';}
 headers['Content-Length']=bytes.length;res.writeHead(200,headers).end(bytes);
});instance.listen();
