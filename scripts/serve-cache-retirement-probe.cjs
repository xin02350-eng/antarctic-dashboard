'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),policies={before:cp.execFileSync('git',['show','f9987665:js/scene-cache-policy.js'],{cwd:root}),after:fs.readFileSync(path.join(root,'js/scene-cache-policy.js'))},blob=Buffer.alloc(2*1024*1024,51),phases=new Map(),requests=[];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),body=(file,phase)=>file==='scene.bin'?blob:Buffer.from(file==='entry.html'?'<!doctype html>release-'+phase:'body{color:#dce9ec}/*release-'+phase+'*/');
const resources=phase=>['entry.html','style.css','scene.bin'].map(file=>({url:'./'+file,sha256:sha(body(file,phase)),text:file!=='scene.bin',kind:file==='entry.html'?'document':'asset'}));
const html='<!doctype html><meta charset="utf-8"><title>缓存更新隔离实验</title><style>body{font:18px system-ui;padding:30px}button{font:inherit;padding:10px}pre{white-space:pre-wrap}</style><button id="run">运行缓存迁移</button><pre id="status">已就绪</pre><script src="./policy.js"></script><script src="./lab.js"></script>';
http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),parts=url.pathname.split('/').filter(Boolean),prefix=parts[0]||'after-default',file=parts[1]||'',phase=phases.get(prefix)||1;let bytes,type='text/javascript; charset=utf-8';
 if(file==='advance'){phases.set(prefix,2);bytes=Buffer.from('{}');type='application/json';}
 else if(file==='config.json'){bytes=Buffer.from(JSON.stringify({one:{version:'one',resources:resources(1)},two:{version:'two',resources:resources(2)}}));type='application/json';}
 else if(file==='requests'){bytes=Buffer.from(JSON.stringify(requests.filter(r=>r.prefix===prefix)));type='application/json';}
 else if(!file){bytes=Buffer.from(html);type='text/html; charset=utf-8';}
 else if(file==='policy.js')bytes=policies[prefix.startsWith('before')?'before':'after'];
 else if(file==='worker.js'){
   const version=Number(url.searchParams.get('phase'))||phase,policy=policies[prefix.startsWith('before')?'before':'after'].toString('utf8');
   bytes=Buffer.from(policy+'\nconst p=SceneCachePolicy.create({scope:self.registration.scope,caches,crypto,fetch:fetch.bind(self),setTimeout:setTimeout.bind(self),clearTimeout:clearTimeout.bind(self),skipWaiting:()=>self.skipWaiting(),clients:self.clients},'+JSON.stringify({version:version===1?'one':'two',resources:resources(version)})+');self.addEventListener("install",e=>e.waitUntil(p.install()));self.addEventListener("activate",e=>e.waitUntil(p.activate()));self.addEventListener("fetch",e=>{if(p.resource(e.request))e.respondWith(p.respond(e.request,e).catch(()=>fetch(e.request)));});');
 }
 else if(file==='lab.js')bytes=fs.readFileSync(path.join(root,'tests/fixtures/cache-retirement-probe.js'));
 else if(['entry.html','style.css','scene.bin'].includes(file)){if(file==='scene.bin'&&phase===2&&!prefix.includes('available')){requests.push({prefix,file,phase,status:503,bytes:0});res.writeHead(503,{'Cache-Control':'no-store'}).end();return;}bytes=body(file,phase);type=file==='scene.bin'?'application/octet-stream':file==='entry.html'?'text/html':'text/css';requests.push({prefix,file,phase,status:200,bytes:bytes.length});}
 else{res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'Cache-Control':'no-store'}).end(bytes);
}).listen(8789,'127.0.0.1',()=>console.log('Retirement probe: http://127.0.0.1:8789/before1/ and /after1/'));
