'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{create}=require('../js/scene-cache-registration.js');
function harness(){
  const timers=new Map(),idle=new Map(),calls=[];let sequence=0,state='ready',kind='earth',observation='ready',documentMode='normal';
  const frame={classList:{contains:name=>name===kind+'-frame'},get contentDocument(){if(documentMode==='throw')throw Error('Unavailable frame');if(documentMode==='empty')return null;return {getElementById:()=>({dataset:{readyState:state}})};}};
  const env={document:{hidden:false,documentElement:{dataset:{}},querySelector(selector){return selector==='.route-page:not([hidden])'?{dataset:{observationState:observation}}:kind?frame:null;}},navigator:{connection:{},serviceWorker:{register(...args){calls.push(args);return Promise.resolve({active:{}});}}},isSecureContext:true,
    setTimeout(fn,ms){timers.set(++sequence,{fn,ms});return sequence;},requestIdleCallback(fn){idle.set(++sequence,fn);return sequence;}};
  const api=create(env);
  return {env,api,calls,timers,idle,scene(next,nextState='ready'){kind=next;state=nextState;},observations(value){observation=value;},frameDocument(value){documentMode=value;},
    timer(){const next=timers.entries().next().value;assert.ok(next);timers.delete(next[0]);assert.equal(next[1].ms,8000);next[1].fn();},
    runIdle(){const next=idle.entries().next().value;assert.ok(next);idle.delete(next[0]);next[1]();}};
}
test('a cache timer from the previous ready scene cannot start storage work while the next scene loads',()=>{
  const h=harness();h.api.ready();h.scene('field','loading');h.timer();if(h.idle.size)h.runIdle();assert.equal(h.calls.length,0);
  h.scene('field','ready');h.api.ready();h.api.ready();assert.equal(h.timers.size,1);h.timer();h.runIdle();assert.equal(h.calls.length,1);
});
test('cache registration rechecks live scene state after idle queueing and resumes from a later readiness event',()=>{
  const h=harness();h.api.ready();h.timer();h.scene('earth','loading');h.runIdle();assert.equal(h.calls.length,0);h.scene('earth','ready');h.api.ready();h.timer();h.runIdle();assert.equal(h.calls.length,1);
});
test('pending data views and empty or inaccessible frame documents remain outside cache preparation',()=>{
  for(const mode of ['data','empty','throw']){const h=harness();if(mode==='data'){h.scene(null);h.observations('loading');}else h.frameDocument(mode);h.api.ready();assert.equal(h.timers.size,0);assert.equal(h.calls.length,0);h.observations('ready');h.frameDocument('normal');h.api.ready();h.timer();h.runIdle();assert.equal(h.calls.length,1);}
});
test('late hidden, data-saving, insecure and mobile states cancel optional cache work without blocking later eligibility',()=>{
  for(const key of ['hidden','saving','2g','insecure','mobile']){const h=harness();h.api.ready();h.timer();if(key==='hidden')h.env.document.hidden=true;if(key==='saving')h.env.navigator.connection.saveData=true;if(key==='2g')h.env.navigator.connection.effectiveType='2g';if(key==='insecure')h.env.isSecureContext=false;if(key==='mobile')h.env.ExpeditionClient={mobile:true};h.runIdle();assert.equal(h.calls.length,0);h.env.document.hidden=false;h.env.navigator.connection.saveData=false;h.env.navigator.connection.effectiveType='4g';h.env.isSecureContext=true;h.env.ExpeditionClient={mobile:false};h.api.ready();h.timer();h.runIdle();assert.equal(h.calls.length,1);}
});
test('browsers without idle callbacks still register only after eligible readiness',()=>{
  const h=harness();delete h.env.requestIdleCallback;h.api.ready();h.scene('field','loading');h.timer();assert.equal(h.calls.length,0);h.scene('field','ready');h.api.ready();h.timer();assert.equal(h.calls.length,1);assert.equal(h.idle.size,0);
});
test('ready, degraded and unavailable scenes all permit optional caching once settled',()=>{
  for(const kind of ['field','earth'])for(const state of ['ready','degraded','unavailable']){const h=harness();h.scene(kind,state);h.api.ready();h.timer();h.runIdle();assert.equal(h.calls.length,1);}
});

test('degraded current-image transfers close every registration stage until they settle',()=>{
  const h=harness();let pending=true;h.env.ExpeditionPreload={pending:view=>view==='dashboard'&&pending};h.scene('field','degraded');h.api.ready();assert.equal(h.timers.size,0);pending=false;h.api.ready();assert.equal(h.timers.size,1);pending=true;h.timer();assert.equal(h.idle.size,0);assert.equal(h.calls.length,0);
  pending=false;h.api.ready();h.timer();pending=true;h.runIdle();assert.equal(h.calls.length,0);pending=false;h.api.ready();h.timer();h.runIdle();assert.equal(h.calls.length,1);
});
