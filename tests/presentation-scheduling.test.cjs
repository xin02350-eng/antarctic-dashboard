'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{create}=require('../js/presentation-preload.js');
const flush=()=>new Promise(setImmediate);
function deferred(){let resolve;const promise=new Promise(yes=>resolve=yes);return {promise,resolve};}
function harness(view='dashboard'){
  const idle=new Map(),timers=new Map(),calls=[],pending=deferred();let sequence=0,state='ready',current=view;
  const frame={classList:{contains:name=>name==='earth-frame'&&current==='network'},contentDocument:{getElementById:()=>({dataset:{readyState:state}})}};
  const env={document:{hidden:false,querySelector:selector=>selector==='.route-page:not([hidden])'?{dataset:{observationState:state}}:current?frame:null},navigator:{connection:{}},ExpeditionClient:{mobile:false},
    requestIdleCallback(callback){idle.set(++sequence,callback);return sequence;},cancelIdleCallback(id){idle.delete(id);},setTimeout(callback,ms){timers.set(++sequence,{callback,ms});return sequence;},clearTimeout(id){timers.delete(id);},
    ExpeditionPreload(name,background){calls.push('scene:'+name+':'+background);return pending.promise;},
    ObservationLoader:{warm:node=>calls.push('history:'+node)},ExpeditionDependencies:{warm:name=>calls.push(name)},Image:class{set src(value){calls.push('image:'+value);}decode(){return Promise.resolve();}}};
  const p=create(env,()=> 'a01');return {env,p,calls,idle,timers,pending,scene(next,nextState='ready'){current=next;state=nextState;},runIdle(){const next=idle.entries().next().value;assert.ok(next,'scheduled idle callback');idle.delete(next[0]);next[1]();},fire(ms){const next=[...timers].find(([,entry])=>entry.ms===ms);assert.ok(next,'pending timer '+ms);timers.delete(next[0]);next[1].callback();}};
}
test('a visible field warms the next earth lane and small photos before map and full history',async()=>{
  const h=harness();h.p.ready();h.runIdle();assert.deepEqual(h.calls.slice(0,2),['charts','scene:network:true']);assert.equal(h.calls.filter(c=>c.startsWith('image:')).length,2);assert.equal(h.idle.size,0);
  h.pending.resolve();await flush();h.runIdle();assert.ok(h.calls.includes('history:a01'));assert.ok(h.calls.includes('map'));assert.equal(h.calls.filter(c=>c.startsWith('image:')).length,2);assert.equal(h.timers.size,0);
});
test('a visible earth starts the field lane first, and explicit mission intent is immediate',()=>{
  const h=harness('network');h.p.ready();h.runIdle();assert.deepEqual(h.calls.slice(0,2),['charts','scene:dashboard:true']);
  const intent=harness('network');intent.p.intent('dashboard');assert.deepEqual(intent.calls,['scene:dashboard:true']);assert.equal(intent.idle.size,0);
});

test('analysis intent uses the current complete summary without competing full-history speculation',()=>{
  const h=harness();h.p.intent('analysis');assert.deepEqual(h.calls,[]);h.p.intent('telemetry');assert.deepEqual(h.calls,['history:a01']);
});
test('new visible scene loading suspends automatic work while explicit data intent remains available',async()=>{
  const h=harness();h.p.ready();h.runIdle();h.scene('network','loading');h.pending.resolve();await flush();assert.equal(h.idle.size,0);h.p.resume();assert.equal(h.idle.size,0);
  h.p.intent('telemetry');assert.ok(h.calls.includes('history:a01'));h.scene('network');h.p.ready();h.runIdle();assert.ok(h.calls.includes('map'));
});
test('a stalled scene preload releases small work after the deadline but defers bulk speculation until completion',async()=>{
  const h=harness('network');h.p.ready();h.runIdle();assert.equal([...h.timers.values()][0].ms,6000);h.fire(6000);h.runIdle();assert.ok(!h.calls.includes('map'));assert.ok(!h.calls.includes('history:a01'));
  h.pending.resolve();await flush();assert.equal(h.idle.size,1);h.runIdle();assert.ok(h.calls.includes('map'));assert.ok(h.calls.includes('history:a01'));await flush();assert.equal(h.idle.size,0);
});

test('explicit map/history intent remains immediate while automatic scene preparation is pending',()=>{
  const h=harness('network');h.p.ready();h.runIdle();h.fire(6000);h.runIdle();h.p.intent('location');h.p.intent('telemetry');assert.ok(h.calls.includes('map'));assert.ok(h.calls.includes('history:a01'));
});

test('a fully ready foreground scene releases the bulk gate even if its preload event never settles',async()=>{
  const h=harness('network');h.p.ready();h.runIdle();h.fire(6000);h.runIdle();h.scene('dashboard');h.p.ready();h.runIdle();assert.ok(h.calls.includes('map'));assert.ok(h.calls.includes('history:a01'));
  h.pending.resolve();await flush();assert.equal(h.idle.size,0);
});

test('a visible degraded scene with pending maps keeps automatic bulk downloads deferred',()=>{
  const h=harness('network');h.p.ready();h.runIdle();h.fire(6000);h.runIdle();h.scene('dashboard','degraded');h.p.ready();h.runIdle();assert.ok(!h.calls.includes('map'));assert.ok(!h.calls.includes('history:a01'));
  h.scene('dashboard','ready');h.p.ready();h.runIdle();assert.ok(h.calls.includes('map'));assert.ok(h.calls.includes('history:a01'));
});
test('hidden, constrained and mobile pages do not start speculative work',()=>{
  for(const configure of [h=>h.env.document.hidden=true,h=>h.env.navigator.connection.saveData=true,h=>h.env.navigator.connection.effectiveType='2g',h=>h.env.ExpeditionClient.mobile=true]){const h=harness();configure(h);h.p.ready();assert.equal(h.idle.size,0);assert.equal(h.calls.length,0);}
});
test('disposal cancels idle/deadline ownership and ignores late completion',async()=>{
  const h=harness();h.p.ready();h.runIdle();const calls=h.calls.slice();h.p.dispose();assert.equal(h.timers.size,0);h.pending.resolve();await flush();assert.equal(h.idle.size,0);assert.deepEqual(h.calls,calls);
  const queued=harness();queued.p.ready();queued.p.dispose();assert.equal(queued.idle.size,0);
});
test('non-3D foreground data loading prevents competing automatic preparations',async()=>{
  const h=harness();h.p.ready();h.runIdle();h.scene(null,'loading');h.pending.resolve();await flush();assert.equal(h.idle.size,0);
  h.p.intent('telemetry');assert.ok(h.calls.includes('history:a01'));h.p.resume();assert.equal(h.idle.size,0);h.scene(null,'ready');h.p.resume();h.runIdle();assert.ok(h.calls.includes('map'));
});
