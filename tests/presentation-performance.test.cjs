const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../js/expedition-data.js'),createLoader=require('../js/observation-loader.js'),{prefixChange}=require('../js/record-updates.js'),preload=require('../js/presentation-preload.js');
const hash=async text=>crypto.createHash('sha256').update(text).digest('hex');
function fixture(){const raw=Array.from({length:130},(_,i)=>({time:new Date(Date.UTC(2026,10,1)+i*60000).toISOString(),t:i,mode:'N'})),body=JSON.stringify(raw),all=D.normalize(raw),records=all.slice(0,100).sort((a,b)=>a._order-b._order).map(({_order,...row})=>row);return {raw,body,feed:{formatVersion:1,station:'a01',source:'data.json',sourceRevision:crypto.createHash('sha256').update(body).digest('hex'),records,summary:D.summary(all,'a01')}};}
const response=body=>new Response(body,{headers:{etag:'test'}});
const deferred=()=>{let resolve;return {promise:new Promise(r=>resolve=r),resolve};};

test('prepared history is shared and eligible only for the exact latest source revision',async()=>{
  const f=fixture(),network=deferred(),calls=[];let feed=f.feed;
  const loader=createLoader(async file=>{calls.push(file);return file.includes('latest')?response(JSON.stringify(feed)):network.promise;},D,{hash});
  await loader.read('a01');assert.equal(loader.peek('a01'),null);
  const warming=loader.warm('a01'),foreground=loader.read('a01',{full:true});network.resolve(response(f.body));
  const full=await foreground;assert.equal(await warming,full);assert.equal(loader.peek('a01'),full);assert.equal(full.length,130);
  assert.equal(calls.filter(file=>file==='./data.json').length,1);
  feed={...feed,sourceRevision:'f'.repeat(64)};await loader.read('a01');assert.equal(loader.peek('a01'),null);
});

test('leaving a page cancels its consumer without cancelling shared background preparation',async()=>{
  const f=fixture(),network=deferred(),controller=new AbortController();
  const loader=createLoader(async file=>file.includes('latest')?response(JSON.stringify(f.feed)):network.promise,D,{hash});
  await loader.read('a01');const warming=loader.warm('a01'),consumer=loader.read('a01',{full:true,signal:controller.signal});
  const rejected=assert.rejects(consumer,{name:'AbortError'});controller.abort();await rejected;
  network.resolve(response(f.body));await warming;assert.equal(loader.peek('a01').length,130);
});

test('background preparation joins an already running foreground history download',async()=>{
  const f=fixture(),network=deferred();let fullRequests=0;
  const loader=createLoader(async file=>{if(file.includes('latest'))return response(JSON.stringify(f.feed));fullRequests++;return network.promise;},D,{hash});
  await loader.read('a01');const reading=loader.read('a01',{full:true}),warming=loader.warm('a01');
  network.resolve(response(f.body));await Promise.all([reading,warming]);assert.equal(fullRequests,1);
});

test('cancelled digest work cannot publish a stale full-history cache entry',async()=>{
  const f=fixture(),digest=deferred(),started=deferred(),controller=new AbortController();let first=true;
  const loader=createLoader(async file=>response(file.includes('latest')?JSON.stringify(f.feed):f.body),D,{hash:text=>{if(first){first=false;started.resolve();return digest.promise;}return hash(text);}});
  await loader.read('a01');const reading=loader.read('a01',{full:true,signal:controller.signal});const rejected=assert.rejects(reading,{name:'AbortError'});
  await started.promise;controller.abort();digest.resolve(f.feed.sourceRevision);await rejected;assert.equal(loader.peek('a01'),null);
});

test('statistics keep zero/missing values and cached summaries still age correctly',()=>{
  const rows=D.normalize([{time:'2026-11-01 00:00:00',t:0},{time:'2026-11-01 00:01:00',t:null},{time:'2026-11-01 00:02:00',t:-2},{time:'2026-11-01 00:03:00',t:'5'}]);
  assert.deepEqual(D.valueRange(rows,'t'),{count:3,min:-2,max:5});const stats=D.valueRange(rows,'t');stats.min=99;assert.equal(D.valueRange(rows,'t').min,-2);
  const now=D.timestamp(rows[0]);assert.equal(D.summary(rows,'a01',now).state,'updated');assert.equal(D.summary(rows,'a01',now+2*86400000).state,'historical');
  const keys=D.tableKeys(rows,'a01');keys.push('not-a-sensor');assert.ok(!D.tableKeys(rows,'a01').includes('not-a-sensor'));
});

test('prefix patches preserve the public window and reject corrected historical measurements',()=>{
  const r=n=>({time:String(n),t:n,_order:n}),before=[r(3),r(2),r(1)],next=[r(4),r(3),r(2)];
  assert.deepEqual(prefixChange(before,next),{added:1,removed:1});assert.deepEqual(prefixChange(before,[r(5),r(4),...before]),{added:2,removed:0});
  assert.equal(prefixChange(before,[r(3),{...r(2),t:999},r(1)]),null);assert.equal(prefixChange(before,Array.from({length:100},(_,i)=>r(i))),null);
  assert.deepEqual(prefixChange(before,before.map(row=>({...row,_order:row._order+100}))),{added:0,removed:0});
});

test('route warming waits for the visible scene and respects constrained connections',async()=>{
  const calls=[],queue=[];let images=0;
  const env={document:{hidden:false},navigator:{connection:{}},ExpeditionClient:{mobile:false},requestIdleCallback:fn=>{queue.push(fn);return queue.length;},cancelIdleCallback(){},ObservationLoader:{warm:id=>calls.push('history:'+id)},ExpeditionDependencies:{warm:id=>calls.push(id)},ExpeditionPreload:(id,background)=>calls.push(id+':'+background),Image:class{constructor(){images++;}decode(){return Promise.resolve();}}};
  const p=preload.create(env,()=> 'a01');assert.equal(calls.length,0);p.resume();assert.equal(queue.length,0);
  p.ready();assert.equal(queue.length,1);queue.shift()();assert.ok(calls.includes('network:true'));assert.ok(!calls.includes('history:a01'));await new Promise(setImmediate);queue.shift()();assert.ok(!calls.includes('history:a01'));assert.ok(calls.includes('dashboard:true'));assert.equal(images,2);
  p.ready();queue.shift()();assert.equal(images,2);const count=calls.length;env.navigator.connection.saveData=true;p.intent('analysis');assert.equal(calls.length,count);p.dispose();
});

test('a rapid route change upgrades an arriving short feed before rendering the archive',async()=>{
  const source=fs.readFileSync(path.join(__dirname,'../js/expedition-app.js'),'utf8'),code=source.slice(source.indexOf('  async function load(quiet='),source.indexOf('  function readRoute()'));
  const f=fixture(),short=D.attachSummary(D.normalize(f.feed.records),'a01',f.feed.summary),full=D.normalize(f.raw),arrival=deferred(),seen=[];let requests=0;
  const context=vm.createContext({active:'dashboard',station:'a01',range:'100',rows:[],status:'loading',generation:0,controller:null,AbortController,refreshing:false,client:{offline:()=>false},D,networkRows:{},presentation:null,
    fetchObservations:()=>++requests===1?arrival.promise:Promise.resolve(full),render(){seen.push(context.rows.length);},sameObservationPayload:(a,b)=>a===b,drawVisibleCharts(){},syncRecordMaintenance(){},requiresHistory:()=>context.active==='telemetry'});
  vm.runInContext(code,context);const loading=context.load();context.active='telemetry';arrival.resolve(short);await loading;
  assert.equal(context.rows.length,130);assert.equal(requests,2);assert.ok(!seen.includes(100));
});
