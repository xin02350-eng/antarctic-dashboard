/* Prepare likely presentation routes only after the visible scene has settled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PresentationPreload=api;})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function create(env,station){
    const images=new Map(),attempts=new Map();let queued=null,settled=false,stopped=false;
    function eligible(){const n=env.navigator||{};return !stopped&&!env.document.hidden&&!env.ExpeditionClient?.mobile&&!n.connection?.saveData&&!['slow-2g','2g'].includes(n.connection?.effectiveType);}
    function attempt(key,work){const now=Date.now();if(attempts.has(key)&&now-attempts.get(key)<10000)return;attempts.set(key,now);try{Promise.resolve(work()).catch(()=>{});}catch(error){}}
    function intent(view,node=station()){
      if(!eligible())return;
      if(['analysis','telemetry'].includes(view))attempt('history:'+node,()=>env.ObservationLoader?.warm(node));
      if(view==='sensors')attempt('charts',()=>env.ExpeditionDependencies?.warm('charts'));
      if(view==='location')attempt('map',()=>env.ExpeditionDependencies?.warm('map'));
      if(['network','globe'].includes(view))attempt('earth',()=>env.ExpeditionPreload?.('network',true));
      if(view==='hardware')attempt('instrument',()=>env.ExpeditionPreload?.('dashboard',true));
      if(view==='hardware'&&node==='a01'&&env.Image)for(const source of ['./assets/hardware/01-2.jpg','./assets/hardware/01-3.jpg']){
        if(images.has(source)||attempts.has(source)&&Date.now()-attempts.get(source)<10000)continue;attempts.set(source,Date.now());const image=new env.Image();images.set(source,image);image.decoding='async';image.fetchPriority='low';image.src=source;
        image.decode?.().catch(()=>images.delete(source));
      }
    }
    function schedule(){
      if(!settled||!eligible()||queued)return;
      const run=()=>{queued=null;if(!eligible())return;for(const view of ['sensors','network','hardware','location','telemetry'])intent(view);};
      const idle=typeof env.requestIdleCallback==='function';queued={idle,id:idle?env.requestIdleCallback(run,{timeout:3000}):env.setTimeout(run,300)};
    }
    function ready(){settled=true;schedule();env.SceneCache?.ready();}
    function dispose(){stopped=true;if(queued)(queued.idle?env.cancelIdleCallback:env.clearTimeout).call(env,queued.id);queued=null;images.clear();}
    return {intent,ready,resume(){schedule();if(settled)env.SceneCache?.ready();},dispose};
  }
  return {create};
});
