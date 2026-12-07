(function(){
  'use strict';
  document.addEventListener('DOMContentLoaded',function(){
    const output=document.createElement('script');output.id='navigationBudgetAudit';output.type='application/json';document.body.appendChild(output);
    const deadline=performance.now()+20000;
    function read(){
      const frame=document.querySelector('.route-page:not([hidden]) iframe:not([hidden])');let host;
      try{host=frame?.contentDocument?.querySelector('#polarScene,#earthViewport');}catch(error){}
      const complete=host?.dataset.readyState==='ready'&&(host.id!=='polarScene'||host.dataset.brandStatus==='ready');
      if(complete){output.dataset.ready='true';output.textContent=JSON.stringify({readyMs:performance.now(),origin:performance.timeOrigin,fcp:performance.getEntriesByType('paint').find(e=>e.name==='first-contentful-paint')?.startTime,scene:{...host.dataset}});return;}
      if(performance.now()>deadline){output.dataset.ready='error';output.textContent=JSON.stringify({error:'Scene readiness timed out'});return;}
      requestAnimationFrame(read);
    }requestAnimationFrame(read);
  },{once:true});
})();
