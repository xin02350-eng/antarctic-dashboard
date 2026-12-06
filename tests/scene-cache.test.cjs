'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{create}=require('../js/scene-cache-policy.js'),registration=require('../js/scene-cache-registration.js'),{build,generate}=require('../scripts/build-scene-cache.cjs');
const vm=require('node:vm');
const scope='https://example.test/polar/',hash=text=>crypto.createHash('sha256').update(text).digest('hex');
const item=(url,body,kind='asset',text=false)=>({url,sha256:hash(body),bytes:Buffer.byteLength(body),kind,text});
function harness(resources){
  const stores=new Map(),calls=[],timers=new Map(),waits=[];let backend,sequence=0,activated=0,claimed=0;
  const caches={async keys(){return [...stores.keys()];},async delete(key){return stores.delete(key);},async open(name){if(!stores.has(name))stores.set(name,new Map());const data=stores.get(name);return {async match(key){return data.get(typeof key==='string'?key:key.url)?.clone();},async put(key,response){data.set(typeof key==='string'?key:key.url,response.clone());}};}};
  const env={scope,caches,crypto:crypto.webcrypto,fetch:async(req,options)=>{calls.push({url:typeof req==='string'?req:req.url,options});return backend(req,options);},setTimeout(fn){timers.set(++sequence,fn);return sequence;},clearTimeout(id){timers.delete(id);},async skipWaiting(){activated++;},clients:{async claim(){claimed++;}}};
  const config={version:'one',resources,navigationTimeout:2200};
  return {env,config,calls,stores,timers,waits,event:{waitUntil(work){waits.push(work);}},backend(fn){backend=fn;},policy(version='one',next=resources){return create(env,{...config,version,resources:next});},state(){return {activated,claimed};}};
}

test('static cache excludes observations, uploads, external URLs and unrelated paths',()=>{
  const h=harness([item('./scene.webp','pixels'),item('./index.html','entry','document')]),p=h.policy();
  assert.ok(p.resource(new Request(scope+'scene.webp')));assert.ok(p.resource(new Request(scope)));
  for(const url of ['data.json','assets/observations/a01.latest.json','api/upload','other.html'])assert.equal(p.resource(new Request(scope+url)),null);
  assert.equal(p.resource(new Request(scope+'scene.webp',{method:'POST',body:'private'})),null);
  assert.equal(p.resource(new Request('https://other.test/polar/scene.webp')),null);
  assert.equal(p.resource(new Request(scope+'scene.webp?v=unknown-new-release')),null);
});

test('a complete verified installation serves original scene bytes without network or query fragmentation',async()=>{
  const h=harness([item('./scene.webp','pixels'),item('./field-frame.html','<html>original</html>','frame')]);
  h.backend(req=>new Response(String(req).includes('scene.webp')?'pixels':'<html>original</html>'));
  const p=h.policy();await p.install();assert.equal(h.state().activated,1);const count=h.calls.length;
  h.backend(()=>{throw Error('network unavailable');});
  const response=await p.respond(new Request(scope+'field-frame.html?profile=hero&lang=zh'),h.event);
  assert.equal(await response.text(),'<html>original</html>');assert.equal(await (await p.respond(new Request(scope+'scene.webp'),h.event)).text(),'pixels');assert.equal(h.calls.length,count);
});

test('changed releases reuse only equal revision bytes and cannot replace a working cache with corruption',async()=>{
  const first=[item('./scene.webp','pixels'),item('./runtime.js','v1')],h=harness(first);h.backend(req=>new Response(String(req).endsWith('runtime.js')?'v1':'pixels'));
  const p=h.policy();await p.install();const count=h.calls.length;
  h.backend(()=>new Response('v2'));
  const next=h.policy('two',[first[0],item('./runtime.js','v2')]);await next.install();assert.equal(h.calls.length,count+1);
  h.backend(()=>new Response('corrupted'));
  await assert.rejects(h.policy('bad',[item('./runtime.js','expected')]).install(),/integrity/);assert.equal(h.state().activated,2);
  assert.equal(await (await p.respond(new Request(scope+'runtime.js'),h.event)).text(),'v1');
});

test('integrity validation normalizes text line endings and retries a stale HTTP cache',async()=>{
  const h=harness([item('./runtime.js','one\ntwo\n','asset',true)]);h.backend((_,options)=>new Response(options.cache==='reload'?'one\r\ntwo\r\n':'outdated'));
  const p=h.policy();await p.install();assert.deepEqual(h.calls.map(call=>call.options.cache),['force-cache','reload']);
  assert.equal(await (await p.respond(new Request(scope+'runtime.js'),h.event)).text(),'one\r\ntwo\r\n');
});

test('entry documents prefer new HTML and bound slow/failing navigation with the complete cached shell',async()=>{
  const h=harness([item('./expedition.html','cached shell','document')]),p=h.policy();h.backend(()=>new Response('cached shell'));await p.install();
  const request=new Request(scope+'expedition.html?view=network&station=a01');h.backend(()=>new Response('new deployment'));
  assert.equal(await (await p.respond(request,h.event)).text(),'new deployment');
  assert.ok(!h.stores.has(p.name),'new entry cannot be mixed with previous cached scripts/styles');
  h.backend(()=>new Response('cached shell'));await p.install();
  h.backend(()=>{throw Error('connection reset');});assert.equal(await (await p.respond(request,h.event)).text(),'cached shell');
  h.backend(()=>new Promise(()=>{}));const pending=p.respond(request,h.event);await new Promise(setImmediate);assert.equal(h.timers.size,1);[...h.timers.values()][0]();
  assert.equal(await (await pending).text(),'cached shell');assert.equal(h.timers.size,0);
});

test('stale browser HTTP HTML cannot erase verified current scene assets',async()=>{
  const h=harness([item('./expedition.html','current shell','document'),item('./scene.webp','pixels')]),p=h.policy();
  h.backend(req=>new Response(String(req).includes('scene.webp')?'pixels':'current shell'));await p.install();
  h.backend((req,options)=>new Response(options?.cache==='no-cache'?'current shell':'stale HTTP shell'));
  const response=await p.respond(new Request(scope+'expedition.html?view=network'),h.event);
  assert.equal(await response.text(),'current shell');assert.ok(h.stores.has(p.name));
  const requests=h.calls.length;h.backend(()=>{throw Error('offline');});
  assert.equal(await (await p.respond(new Request(scope+'scene.webp'),h.event)).text(),'pixels');assert.equal(h.calls.length,requests);
});

test('failed HTML revalidation retains the verified shell and assets',async()=>{
  const h=harness([item('./expedition.html','current shell','document'),item('./scene.webp','pixels')]),p=h.policy();
  h.backend(req=>new Response(String(req).includes('scene.webp')?'pixels':'current shell'));await p.install();
  h.backend((req,options)=>{if(options?.cache==='no-cache')throw Error('origin unavailable');return new Response('stale HTTP shell');});
  assert.equal(await (await p.respond(new Request(scope+'expedition.html'),h.event)).text(),'current shell');assert.ok(h.stores.has(p.name));
});

test('matching HTML keeps the fast path without another validation request',async()=>{
  const h=harness([item('./expedition.html','current shell','document')]),p=h.policy();h.backend(()=>new Response('current shell'));await p.install();
  const count=h.calls.length;assert.equal(await (await p.respond(new Request(scope+'expedition.html'),h.event)).text(),'current shell');assert.equal(h.calls.length,count+1);assert.ok(h.stores.has(p.name));
});

test('a late new HTML response cannot clear assets after the cached shell has been shown',async()=>{
  const h=harness([item('./expedition.html','cached shell','document'),item('./scene.webp','pixels')]),p=h.policy();
  h.backend(req=>new Response(String(req).includes('scene.webp')?'pixels':'cached shell'));await p.install();
  let unlock,entered;const gate=new Promise(resolve=>unlock=resolve),started=new Promise(resolve=>entered=resolve);
  h.env.crypto={subtle:{digest(){entered();return gate;}}};
  const future=()=>({ok:true,redirected:false,type:'basic',clone:future,arrayBuffer:async()=>new TextEncoder().encode('future shell').buffer});
  h.backend(()=>future());const reading=p.respond(new Request(scope+'expedition.html'),h.event);await started;
  assert.equal(h.timers.size,1);[...h.timers.values()][0]();assert.equal(await (await reading).text(),'cached shell');
  unlock(Uint8Array.from(Buffer.from(hash('future shell'),'hex')).buffer);for(let i=0;i<30;i++)await Promise.resolve();
  assert.ok(h.stores.has(p.name),'late unused HTML must not invalidate the visible cached release');
});

test('cache miss storage keeps a separate response while the browser consumes its stream',async()=>{
  const resource=item('./scene.webp','pixels'),h=harness([resource]),p=h.policy();h.backend(()=>new Response('pixels'));
  const response=await p.respond(new Request(scope+'scene.webp'),h.event);assert.equal(await response.text(),'pixels');await Promise.all(h.waits);
  h.backend(()=>{throw Error('offline');});assert.equal(await (await p.respond(new Request(scope+'scene.webp'),h.event)).text(),'pixels');
});

test('activation keeps the preceding release and never removes another application cache',async()=>{
  const h=harness([]);await h.env.caches.open('unrelated');for(const version of ['old','previous','current'])await h.env.caches.open(h.policy(version).name);
  await h.policy('current').activate();const names=await h.env.caches.keys();assert.ok(names.includes('unrelated'));assert.ok(names.includes(h.policy('previous').name));assert.ok(!names.includes(h.policy('old').name));assert.equal(h.state().claimed,1);
});

test('registration waits for a settled scene, remains optional and skips mobile/constrained connections',async()=>{
  const work=[],delays=[],calls=[],env={document:{hidden:false},navigator:{connection:{},serviceWorker:{register(...args){calls.push(args);return Promise.resolve();}}},isSecureContext:true,setTimeout(fn,ms){delays.push({fn,ms});},requestIdleCallback(fn){work.push(fn);}};
  const p=registration.create(env);assert.equal(work.length,0);p.ready();p.ready();assert.equal(delays.length,1);assert.equal(delays[0].ms,8000);delays.shift().fn();assert.equal(work.length,1);await work.shift()();assert.equal(calls[0][0],'./scene-cache-worker.js');assert.equal(calls[0][1].updateViaCache,'none');
  for(const condition of [{ExpeditionClient:{mobile:true}},{navigator:{...env.navigator,connection:{saveData:true}}},{isSecureContext:false},{document:{hidden:true}}]){registration.create({...env,...condition}).ready();assert.equal(work.length,0);}
});

test('the generated worker agrees with current release bytes and contains no observation resources',()=>{
  assert.doesNotThrow(()=>build({check:true}));const result=generate();assert.ok(result.resources.some(r=>r.url.includes('earth-surface')));assert.ok(result.resources.some(r=>r.url.includes('wind-carved-snow')));
  assert.ok(result.resources.every(r=>!/^https?:/.test(r.url)&&!/(?:data(?:02|03)?\.json|\.latest\.json|\.apk)$/.test(r.url)));
});

test('the generated worker binds browser timers to its global and recovers cached entry navigation',async()=>{
  const generated=generate(),h=harness([]),handlers=new Map(),timers=new Map();let sequence=0,response;
  const sandbox={URL,TextEncoder,Uint8Array,Request,Response,crypto:crypto.webcrypto,caches:h.env.caches,registration:{scope},clients:h.env.clients,
    fetch(){return new Promise(()=>{});},skipWaiting(){},addEventListener(name,handler){handlers.set(name,handler);},
    setTimeout(fn){assert.equal(this.registration?.scope,scope);timers.set(++sequence,fn);return sequence;},clearTimeout(id){assert.equal(this.registration?.scope,scope);timers.delete(id);}};
  sandbox.self=sandbox;vm.runInNewContext(generated.code,sandbox);
  const entry=generated.resources.find(item=>item.url==='./expedition.html'),cache=await h.env.caches.open('dms-scenes:/polar/:'+generated.version);
  await cache.put(new URL(entry.url,scope).href+'?dms-revision='+entry.sha256,new Response('complete cached shell'));
  handlers.get('fetch')({request:new Request(scope+'expedition.html?view=network'),waitUntil(){},respondWith(work){response=work;}});
  await new Promise(setImmediate);assert.equal(timers.size,1);[...timers.values()][0]();assert.equal(await (await response).text(),'complete cached shell');
});
