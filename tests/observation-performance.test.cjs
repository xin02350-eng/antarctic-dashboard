const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const D=require('../js/expedition-data.js'),createLoader=require('../js/observation-loader.js'),{build}=require('../scripts/build-observation-feeds.cjs');
const strip=rows=>rows.map(({_order,...row})=>row);
function fixture(t){
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'dms-feeds-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const data=Array.from({length:130},(_,i)=>({time:new Date(Date.UTC(2026,10,1)+Math.floor(i/2)*60000).toISOString(),t:i,wind:0,mode:i===0?'S':'N',...(i===0?{x:-70,y:75,n:9}:{})}));
  for(const [id,file] of Object.entries(D.sources))fs.writeFileSync(path.join(directory,file),JSON.stringify(id==='a01'?data:[]));
  build(directory);return {data,feed:JSON.parse(fs.readFileSync(path.join(directory,'assets/observations/a01.latest.json')))};
}
const response=(body,etag='v1',status=200)=>new Response(status===304?null:JSON.stringify(body),{status,headers:{etag}});

test('small feed keeps real newest samples, duplicate ordering, zero values and full-archive statistics',async t=>{
  const {data,feed}=fixture(t),full=D.normalize(data);
  const loader=createLoader(async()=>response(feed),D),latest=await loader.read('a01');
  assert.deepEqual(strip(latest),strip(full.slice(0,100)));
  assert.equal(D.isSnapshot(latest),true);assert.equal(latest.length,100);
  const expected=D.summary(full,'a01'),actual=D.summary(latest,'a01');
  assert.equal(actual.total,130);assert.equal(actual.days,expected.days);assert.equal(actual.latest.t,129);
  assert.deepEqual(actual.coverage,expected.coverage);assert.deepEqual(actual.gps,expected.gps);assert.equal(actual.gps.n,9);
  assert.equal(latest[0].wind,0);assert.equal(actual.first.time,expected.first.time);
});

test('unchanged validation reuses the parsed array without JSON parsing or normalization',async t=>{
  const {feed}=fixture(t),requests=[];let parses=0;
  const loader=createLoader(async(url,options)=>{requests.push({url,options});return requests.length===1?response(feed):response(null,'v1',304);},{...D,normalize(data){parses++;return D.normalize(data);}});
  const first=await loader.read('a01'),next=await loader.read('a01');
  assert.equal(first,next);assert.equal(parses,1);assert.equal(requests[1].options.headers['If-None-Match'],'v1');
});

test('full-history request loads every original record and uses independent validators',async t=>{
  const {feed,data}=fixture(t),urls=[];
  const loader=createLoader(async(url)=>{urls.push(url);return response(url.includes('latest')?feed:data,url.includes('latest')?'short':'full');},D);
  await loader.read('a01');const full=await loader.read('a01',{full:true});
  assert.equal(full.length,130);assert.equal(D.isSnapshot(full),false);assert.deepEqual(strip(full),strip(D.normalize(data)));
  assert.deepEqual(urls,['./assets/observations/a01.latest.json','./data.json']);
});

test('missing or malformed feeds recover through the complete original endpoint',async()=>{
  for(const invalid of [null,{formatVersion:99},'404']){
    const urls=[],data=[{time:'2026-11-01 01:00:00',t:0}];
    const loader=createLoader(async(url)=>{urls.push(url);return url.includes('latest')?(invalid==='404'?new Response('',{status:404}):response(invalid)):response(data);},D);
    assert.equal((await loader.read('a01'))[0].t,0);assert.equal(urls.length,2);
  }
});

test('cancelled feed requests do not start a fallback download',async()=>{
  const controller=new AbortController();let calls=0;
  const loader=createLoader(async()=>{calls++;controller.abort();throw new DOMException('Cancelled','AbortError');},D);
  await assert.rejects(loader.read('a01',{signal:controller.signal}),{name:'AbortError'});assert.equal(calls,1);
});

test('changed metadata is not mistaken for the previous unchanged latest records',async t=>{
  const {feed}=fixture(t);let calls=0;
  const changed=JSON.parse(JSON.stringify(feed));changed.summary.total++;
  const loader=createLoader(async()=>response(++calls===1?feed:changed,'v'+calls),D);
  const first=await loader.read('a01'),next=await loader.read('a01');assert.notEqual(first,next);
  assert.equal(D.summary(next,'a01').total,D.summary(first,'a01').total+1);
});

test('empty nodes stay empty and normalization leaves exclusions and ties unchanged',()=>{
  const raw=[{time:'2026-09-03 20:43:00',t:9},{time:'invalid'},{time:'2026-11-01 00:00:00',t:1},{time:'2026-11-01 00:00:00',t:2},null];
  const copy=JSON.stringify(raw);assert.deepEqual(D.normalize(raw),[{time:raw[3].time,t:2,_order:1},{time:raw[2].time,t:1,_order:0}]);
  assert.equal(JSON.stringify(raw),copy);assert.deepEqual(D.normalize([]),[]);
});
