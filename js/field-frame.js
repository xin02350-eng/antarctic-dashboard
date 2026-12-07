(function(){
  const query=new URLSearchParams(location.search);let station=query.get('station');
  if (/^a0[123]$/.test(station)) window.dispatchEvent(new CustomEvent('polar:station',{detail:station}));
  let language=query.get('lang')==='en'?'en':'zh',en=language==='en';
  if(query.get('client')==='mobile')document.documentElement.setAttribute('data-client','mobile');
  const controls=document.querySelector('.view-controls');
  const fallback=document.getElementById('sceneFallback');
  const environment=document.getElementById('environmentStatus');
  const motion=document.getElementById('motionToggle');
  function updateMotion(){if(!motion)return;const paused=motion.getAttribute('aria-pressed')==='true';const label=en?(paused?'Resume scene':'Pause scene'):(paused?'继续场景动画':'暂停场景动画');motion.setAttribute('aria-label',label);motion.setAttribute('title',label);}
  function translate(){
    en=language==='en';document.documentElement.lang=en?'en':'zh-CN';document.documentElement.dataset.language=language;
    document.querySelectorAll('[data-view]').forEach((b,i)=>{b.textContent=(en?['Wide','Detail','Above']:['全景','近景','俯瞰'])[i];});
    if(controls)controls.setAttribute('aria-label',en?'Choose instrument view':'选择装置视角');
    if(fallback)fallback.textContent=en?'3D is temporarily unavailable. Observation records and data remain accessible.':'三维场景暂不可用。观测记录与数据功能仍可正常使用。';
    if(environment){environment.setAttribute('role','status');environment.textContent=environment.dataset[language]||(en?'Loading polar environment…':'正在加载极地环境…');}
    updateMotion();
  }
  translate();if(motion)window.addEventListener('polar:motion',updateMotion);
  // Same-origin parent refreshes node and language on a fully ready shared
  // device. Other configurations and failed/degraded scenes keep normal reloads.
  const valid=value=>/^a0[123]$/.test(value);
  const canReuse=()=>{
    const scene=document.getElementById('polarScene'),data=scene?.dataset;
    return query.get('client')!=='mobile'&&document.documentElement.dataset.client!=='mobile'&&data?.stationReuse==='true'&&data.readyState==='ready'&&data.brandStatus==='ready'&&
      ['balanced','low','economy'].includes(data.initialRenderQuality)&&data.renderQuality===data.initialRenderQuality&&
      data.initialSaveData===String(!!window.navigator?.connection?.saveData);
  };
  function setPresentation(next){
    if(!next||!valid(next.station)||!['zh','en'].includes(next.language)||!canReuse())return false;
    const nodeChanged=next.station!==station,languageChanged=next.language!==language;if(!nodeChanged&&!languageChanged)return true;
    try{const url=new URL(location.href);url.searchParams.set('station',next.station);url.searchParams.set('lang',next.language);history.replaceState(history.state,'',url.href);}catch(error){return false;}
    station=next.station;language=next.language;query.set('station',station);query.set('lang',language);
    if(languageChanged)translate();if(nodeChanged)window.dispatchEvent(new CustomEvent('polar:station',{detail:station}));
    window.dispatchEvent(new CustomEvent('polar:reset-view'));return true;
  }
  window.PolarFieldFrame=Object.freeze({version:1,get station(){return station;},get language(){return language;},canReuse,setPresentation,
    setStation(value){return setPresentation({station:value,language});}
  });
})();
