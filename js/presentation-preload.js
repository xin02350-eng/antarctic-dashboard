/* Prepare likely presentation routes only after the visible scene has settled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PresentationPreload=api;})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function create(env,station){
    const images=new Map(),attempts=new Map(),primed=new Set(),inflightScenes=new Set(),currentWaits=new Map();let queued=null,settled=false,stopped=false,waiting=false,deadline=0;
    function eligible(){const n=env.navigator||{};return !stopped&&!env.document.hidden&&!env.ExpeditionClient?.mobile&&!n.connection?.saveData&&!['slow-2g','2g'].includes(n.connection?.effectiveType);}
    function attempt(key,work){const now=Date.now();if(attempts.has(key)&&now-attempts.get(key)<10000)return;attempts.set(key,now);try{Promise.resolve(work()).catch(()=>{});}catch(error){}}
    function photos(node=station()){
      if(node!=='a01'||!env.Image)return;
      for(const source of ['./assets/hardware/01-2.jpg','./assets/hardware/01-3.jpg']){
        if(images.has(source)||attempts.has(source)&&Date.now()-attempts.get(source)<10000)continue;attempts.set(source,Date.now());const image=new env.Image();images.set(source,image);image.decoding='async';image.fetchPriority='low';image.src=source;
        image.decode?.().catch(()=>images.delete(source));
      }
    }
    function intent(view,node=station()){
      if(!eligible())return;
      if(view==='telemetry')attempt('history:'+node,()=>env.ObservationLoader?.warm(node));
      if(view==='sensors')attempt('charts',()=>env.ExpeditionDependencies?.warm('charts'));
      if(view==='location')attempt('map',()=>env.ExpeditionDependencies?.warm('map'));
      if(['network','globe'].includes(view))attempt('earth',()=>env.ExpeditionPreload?.('network',true));
      if(['dashboard','hardware'].includes(view))attempt('instrument',()=>env.ExpeditionPreload?.('dashboard',true));
      if(view==='hardware')photos(node);
    }
    function waitCurrent(view){
      if(currentWaits.has(view))return !!currentWaits.get(view);
      try{
        const work=env.ExpeditionPreload?.settled?.(view);if(!work||typeof work.then!=='function')return false;
        currentWaits.set(view,work);
        // One completion per scene also bounds stale or rejected optional hints.
        const finish=()=>{if(currentWaits.get(view)!==work)return;currentWaits.set(view,null);if(!stopped){schedule();if(settled)env.SceneCache?.ready();}};
        work.then(finish,finish);return true;
      }catch(error){return false;}
    }
    function visibleScene(){
      const frame=env.document.querySelector?.('.route-page:not([hidden]) .field-frame:not([hidden]),.route-page:not([hidden]) .earth-frame:not([hidden])');
      if(!frame){const page=env.document.querySelector?.('.route-page:not([hidden])');return {view:null,ready:page?.dataset.observationState!=='loading'};}
      const earth=frame.classList.contains('earth-frame');
      try{const state=frame.contentDocument?.getElementById(earth?'earthViewport':'polarScene')?.dataset.readyState,view=earth?'network':'dashboard';let blocked=false;
        try{blocked=state==='degraded'&&env.ExpeditionPreload?.pending?.(view)===true&&waitCurrent(view);}catch(error){}
        return {view,ready:['ready','degraded','unavailable'].includes(state)&&!blocked,complete:state==='ready'};}
      catch(error){return {view:earth?'network':'dashboard',ready:false};}
    }
    function queue(work){
      if(queued||!eligible()||!visibleScene().ready)return;
      const idle=typeof env.requestIdleCallback==='function';queued={idle,id:idle?env.requestIdleCallback(()=>{queued=null;if(eligible()&&visibleScene().ready)work();},{timeout:3000}):env.setTimeout(()=>{queued=null;if(eligible()&&visibleScene().ready)work();},300)};
    }
    function remaining(){
      const visible=visibleScene();if(visible.complete&&visible.view)inflightScenes.delete(visible.view);
      for(const view of ['sensors','network'])intent(view);
      // Keep other automatic image/map transfers behind the next scene.
      // Explicit hardware intent still starts its original photos immediately.
      // Full history is optional: reserve its download/parse work for data intent.
      if(!inflightScenes.size){intent('hardware');intent('location');}
    }
    function primary(view){
      if(primed.has(view)){remaining();return;}
      waiting=true;inflightScenes.add(view);let finished=false;
      const finish=()=>{if(finished||stopped)return;finished=true;waiting=false;if(deadline)env.clearTimeout(deadline);deadline=0;primed.add(view);queue(remaining);};
      const complete=()=>{const pending=inflightScenes.delete(view);if(finished){if(pending&&!stopped)queue(remaining);}else finish();};
      if(typeof env.setTimeout==='function')deadline=env.setTimeout(finish,6000);
      attempts.set(view==='dashboard'?'instrument':'earth',Date.now());
      try{Promise.resolve(env.ExpeditionPreload?.(view,true)).then(complete,complete);}catch(error){complete();}
    }
    function schedule(){
      if(!settled||!eligible()||queued||waiting)return;
      const scene=visibleScene();if(!scene.ready)return;if(scene.view)primed.add(scene.view);
      queue(()=>{intent('sensors');primary(visibleScene().view==='network'?'dashboard':'network');});
    }
    function ready(){settled=true;schedule();env.SceneCache?.ready();}
    function dispose(){stopped=true;if(queued)(queued.idle?env.cancelIdleCallback:env.clearTimeout).call(env,queued.id);if(deadline)env.clearTimeout(deadline);deadline=0;queued=null;images.clear();inflightScenes.clear();currentWaits.clear();}
    return {intent,ready,resume(){schedule();if(settled)env.SceneCache?.ready();},dispose};
  }
  return {create};
});
