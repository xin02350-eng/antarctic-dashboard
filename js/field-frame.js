(function(){
  const query=new URLSearchParams(location.search);let station=query.get('station');
  if (/^a0[123]$/.test(station)) window.dispatchEvent(new CustomEvent('polar:station',{detail:station}));
  const en=query.get('lang')==='en';
  if(query.get('client')==='mobile')document.documentElement.setAttribute('data-client','mobile');
  document.documentElement.lang=en?'en':'zh-CN';
  document.documentElement.dataset.language=en?'en':'zh';
  document.querySelectorAll('[data-view]').forEach((b,i)=>{if(en)b.textContent=['Wide','Detail','Above'][i];});
  const controls=document.querySelector('.view-controls');
  if(controls)controls.setAttribute('aria-label',en?'Choose instrument view':'选择装置视角');
  const fallback=document.getElementById('sceneFallback');
  if(fallback)fallback.textContent=en?'3D is temporarily unavailable. Observation records and data remain accessible.':'三维场景暂不可用。观测记录与数据功能仍可正常使用。';
  const environment=document.getElementById('environmentStatus');
  if(environment){environment.setAttribute('role','status');environment.textContent=environment.dataset[en?'en':'zh']||(en?'Loading polar environment…':'正在加载极地环境…');}
  const motion=document.getElementById('motionToggle');
  if(motion){const update=()=>{const paused=motion.getAttribute('aria-pressed')==='true';const label=en?(paused?'Resume scene':'Pause scene'):(paused?'继续场景动画':'暂停场景动画');motion.setAttribute('aria-label',label);motion.setAttribute('title',label);};
  window.addEventListener('polar:motion',update);update();}
  // Same-origin parent refreshes only node metadata on a fully ready shared
  // device. Other configurations and failed/degraded scenes keep normal reloads.
  const valid=value=>/^a0[123]$/.test(value);
  const canReuse=()=>{
    const scene=document.getElementById('polarScene'),data=scene?.dataset;
    return query.get('client')!=='mobile'&&document.documentElement.dataset.client!=='mobile'&&data?.stationReuse==='true'&&data.readyState==='ready'&&data.brandStatus==='ready'&&
      ['balanced','low','economy'].includes(data.initialRenderQuality)&&data.renderQuality===data.initialRenderQuality&&
      data.initialSaveData===String(!!window.navigator?.connection?.saveData);
  };
  window.PolarFieldFrame=Object.freeze({version:1,get station(){return station;},canReuse,
    setStation(value){
      if(!valid(value)||!canReuse())return false;if(value===station)return true;
      try{const url=new URL(location.href);url.searchParams.set('station',value);history.replaceState(history.state,'',url.href);}catch(error){return false;}
      station=value;query.set('station',value);
      window.dispatchEvent(new CustomEvent('polar:station',{detail:value}));
      window.dispatchEvent(new CustomEvent('polar:reset-view'));
      return true;
    }
  });
})();
