/* Local-only observations. No scene constructor, geometry or renderer method is replaced. */
(function(){
 'use strict';
 const nativeMode=new URLSearchParams(location.search).has('nativeAudit'),frames=new WeakMap(),documents=new WeakMap();let sequence=0,output,nativeOutput,warming=false,focused=false,clickAt=0;
 const result={focus:null,beforeClick:null,completed:null};
 function token(map,value){if(!value)return null;if(!map.has(value))map.set(value,++sequence);return map.get(value);}
 function read(){
  const frame=document.querySelector('.route-page:not([hidden]) .instrument-stage .field-frame');if(!frame)return null;
  try{const doc=frame.contentDocument,host=doc?.getElementById('polarScene');return {frame:token(frames,frame),document:token(documents,doc),hidden:frame.hidden,ready:doc?.readyState,scene:host?{...host.dataset}:null,gpuContexts:doc?.documentElement.dataset.intentAuditGpuContexts||'0',backend:doc?.documentElement.dataset.intentAuditBackend||'unknown',canvases:doc?.querySelectorAll('canvas').length||0};}catch(error){return {frame:token(frames,frame),hidden:frame.hidden,error:String(error)};}
 }
 function report(){if(!output)return;result.current=read();output.textContent=JSON.stringify(result);if(nativeOutput)nativeOutput.textContent='INTENT_AUDIT:'+JSON.stringify({warm:output.dataset.assetsWarm==='true',focus:result.focus,completed:result.completed,current:result.current});}
 function warm(){
  if(warming||document.querySelector('.route-page:not([hidden])')?.dataset.observationState!=='ready')return;warming=true;
  Promise.resolve(window.ExpeditionPreload?.('dashboard',true)).then(()=>{output.dataset.assetsWarm='true';report();});
 }
 document.addEventListener('DOMContentLoaded',()=>{
  output=document.createElement('script');output.type='application/json';output.id='instrumentIntentAudit';document.body.appendChild(output);
  if(nativeMode){const panel=document.createElement('section');panel.style.cssText='position:fixed;left:8px;bottom:8px;z-index:5000;width:700px;max-height:110px;overflow:auto;background:#fff;color:#000;font:11px monospace';const button=document.createElement('button');button.textContent='准备三维结构测试';button.onclick=()=>document.querySelector('button[data-device="concept"]')?.focus();nativeOutput=document.createElement('pre');nativeOutput.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';panel.append(button,nativeOutput);document.body.appendChild(panel);}
  const view=document.getElementById('view');new MutationObserver(()=>{warm();report();}).observe(view,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-observation-state']});
  view.addEventListener('load',()=>report(),true);warm();report();
 });
 document.addEventListener('focusin',event=>{
  if(focused||event.target?.closest?.('button')?.dataset.device!=='concept')return;focused=true;
  setTimeout(()=>{result.focus=read();output.dataset.focusCheckpoint='true';report();},1000);
 },true);
 document.addEventListener('click',event=>{
  if(event.target?.closest?.('button')?.dataset.device!=='concept')return;
  clickAt=performance.now();result.beforeClick=read();
  function ready(){const state=read();if(state?.scene?.readyState==='ready'&&state.scene.qualityState==='ready'&&state.scene.brandStatus==='ready'){result.completed={...state,duration:performance.now()-clickAt};output.dataset.complete='true';report();setTimeout(report,3000);}else if(performance.now()-clickAt<30000)requestAnimationFrame(ready);}
  requestAnimationFrame(ready);
 },true);
})();
