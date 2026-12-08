/* Loopback-only before/after hardware intent probe, absent from public HTML. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),zlib=require('node:zlib');
const {createServer}=require('./serve-scene-startup-probe.cjs'),root=path.resolve(__dirname,'..'),before='637e165a',port=8783;
const original=cp.execFileSync('git',['show',before+':expedition.html'],{cwd:root,encoding:'utf8'}),audit=fs.readFileSync(path.join(root,'tests/fixtures/instrument-intent-audit.js'),'utf8');
const gpu='<script>(function(){var get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type){var context=get.apply(this,arguments);if(/^webgl/.test(type)){document.documentElement.dataset.intentAuditGpuContexts=String(Number(document.documentElement.dataset.intentAuditGpuContexts||0)+1);if(context)try{var ext=context.getExtension("WEBGL_debug_renderer_info"),value=ext?String(context.getParameter(ext.UNMASKED_RENDERER_WEBGL)):"";document.documentElement.dataset.intentAuditBackend=!value?"unknown":/swiftshader|llvmpipe|software|swrast|basic.render/i.test(value)?"software":"other";}catch(error){}}return context;};})();</script>';
const instance=createServer({before,port,injectAudit:false}),delegate=instance.server.listeners('request')[0];instance.server.removeListener('request',delegate);
const failures=new Map();
instance.server.on('request',(req,res)=>{
 const url=new URL(req.url,'http://localhost'),match=/^\/(before\d+|after\d+)\/(expedition|field-frame)\.html$/.exec(url.pathname);
 if(/^\/after24999\/assets\/runtime\/field\./.test(url.pathname)){const count=failures.get('field')||0;failures.set('field',count+1);if(count<3){res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}}
 if(!match)return delegate(req,res);
 const [,mode,page]=match;let html=page==='expedition'?(mode.startsWith('before')?original:fs.readFileSync(path.join(root,'expedition.html'),'utf8')):fs.readFileSync(path.join(root,'field-frame.html'),'utf8');
 html=html.replace('<head>','<head>'+(page==='expedition'?'<script>'+audit+'</script>':gpu));
 let bytes=Buffer.from(html);const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=600'};
 if(/gzip/.test(req.headers['accept-encoding']||'')){bytes=zlib.gzipSync(bytes,{level:9});headers['Content-Encoding']='gzip';}headers['Content-Length']=bytes.length;
 const send=()=>{if(!res.destroyed)res.writeHead(200,headers).end(bytes);};if(page==='field-frame'&&/^(before|after)26/.test(mode))setTimeout(send,600);else send();
});
instance.listen();
