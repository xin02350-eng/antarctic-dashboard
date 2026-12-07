/* Keep repeat presentations independent of static-asset round trips. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneCache=api.create(root);})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function create(env){
    let started=false;
    function settled(){
      if(typeof env.document.querySelector!=='function')return true;
      try{
        const frame=env.document.querySelector('.route-page:not([hidden]) .field-frame:not([hidden]),.route-page:not([hidden]) .earth-frame:not([hidden])');
        if(!frame)return env.document.querySelector('.route-page:not([hidden])')?.dataset.observationState!=='loading';
        const earth=frame.classList.contains('earth-frame'),host=frame.contentDocument?.getElementById(earth?'earthViewport':'polarScene');
        if(host?.dataset.readyState==='degraded'&&env.ExpeditionPreload?.pending?.(earth?'network':'dashboard')===true)return false;
        return ['ready','degraded','unavailable'].includes(host?.dataset.readyState);
      }catch(error){return false;}
    }
    function eligible(){const connection=env.navigator?.connection;return !env.document.hidden&&!env.ExpeditionClient?.mobile&&!!env.navigator?.serviceWorker&&env.isSecureContext&&!connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType)&&settled();}
    function ready(){
      if(started||!eligible())return;
      started=true;
      const state=value=>{if(env.document.documentElement)env.document.documentElement.dataset.sceneCache=value;};
      const register=()=>{
        if(!eligible()){started=false;return;}
        state('preparing');
        env.navigator.serviceWorker.register('./scene-cache-worker.js',{scope:'./',updateViaCache:'none'}).then(registration=>{
          if(registration?.active)state('ready');
          const worker=registration?.installing||registration?.waiting;
          worker?.addEventListener('statechange',()=>{if(worker.state==='activated')state('ready');else if(worker.state==='redundant')state('unavailable');});
        }).catch(()=>{started=false;state('unavailable');});
      };
      // Let the first scene switch and its low-priority preloads finish before
      // filling persistent storage. This work must not compete with the demo.
      env.setTimeout(()=>{if(!eligible()){started=false;return;}if(env.requestIdleCallback)env.requestIdleCallback(register,{timeout:5000});else register();},8000);
    }
    return {ready};
  }
  return {create};
});
