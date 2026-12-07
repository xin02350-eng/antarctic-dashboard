/* Readable head-inline source; the runtime builder binds URLs and compacts it. */
window.ExpeditionTerrainWorkerURL='./assets/runtime/terrain.RUNTIME.js'; // runtime-preload:terrain
  /* Inline so selecting the critical lane never adds a blocking script request. */
  (function(){
    const requested=new Map(),completed=new Map(),loading=new Set(),lanes=new Map();
    const laneKey=view=>view==='globe'?'network':view;
    function load(href,as,priority='high'){
      if(requested.has(href)){if(priority!=='low')requested.get(href).fetchPriority=priority;return completed.get(href);}
      const link=document.createElement('link');link.rel='preload';link.as=as;link.href=href;link.fetchPriority=priority;
      requested.set(href,link);
      loading.add(href);
      const ready=new Promise(resolve=>{link.onload=()=>{loading.delete(href);resolve(true);};link.onerror=()=>{loading.delete(href);resolve(false);};});completed.set(href,ready);
      if(as==='image')link.type='image/webp';document.head.appendChild(link);
      return ready;
    }
    // Reuse this same lane for the first in-site scene switch. Only requested
    // routes warm their assets; refresh/language changes never add duplicate links.
    window.ExpeditionPreload=function(view,background=false){
      if(!window.matchMedia('(min-width:769px)').matches&&!['mobile','desktop'].includes(new URLSearchParams(location.search).get('client'))&&!window.ExpeditionClient?.mobile)return;
      const device=view==='dashboard',earth=['network','globe'].includes(view);
      if(!device&&!earth)return;
      const key=laneKey(view),resources=lanes.get(key)||new Set();lanes.set(key,resources);
      function preload(href,as,priority='high'){resources.add(href);return load(href,as,priority);}
      const priority=background?'low':'high';
      const pending=[preload('./assets/three.min.js','script',priority)];
      if(device)pending.push(preload('./assets/runtime/field.RUNTIME.js','script',priority)); // runtime-preload:field
      if(earth)pending.push(preload('./assets/runtime/earth.RUNTIME.js','script',priority)); // runtime-preload:earth
      // The frame's deferred scripts wait for its stylesheet. Start that small
      // request alongside its runtime, not one iframe navigation later.
      pending.push(preload(device?'./css/field-finish.css?v=20261008t':'./css/earth-frame.css?v=20261008t','style',priority));
      pending.push(preload(device?'./assets/polar/antarctic-glacier-storm-v4.webp':'./assets/geo/earth-surface-v1.webp?v=3568ac12e1d2','image',priority));
      // A complete field reveal needs both original snow materials. Discover them
      // before iframe construction, below the priority of the UI and scene scripts.
      if(device){
        // Warm the small original mark with the next instrument's assets, without
        // competing with the current first scene's critical requests.
        if(background)pending.push(preload('./assets/polar/hanyu-zhice-brand-v1.webp','image','low'));
        pending.push(preload('./assets/polar/compacted-snow-crust-v2.webp','image','low'));
        pending.push(preload('./assets/polar/wind-carved-snow-v1.webp','image','low'));
      }
      if(!background)window.TerrainPreparation?.begin();
      return Promise.all(pending);
    };
    window.ExpeditionPreload.pending=view=>[...(lanes.get(laneKey(view))||[])].some(href=>loading.has(href));
    window.ExpeditionPreload.settled=view=>Promise.all(Array.from(lanes.get(laneKey(view))||[],href=>completed.get(href)));
    window.ExpeditionPreload(window.ExpeditionEntry?.view||new URLSearchParams(location.search).get('view')||'dashboard');
  })();
