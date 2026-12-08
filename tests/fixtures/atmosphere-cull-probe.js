(function(){
  'use strict';
  const q=new URLSearchParams(location.search),width=Number(q.get('w'))||1440,height=Number(q.get('h'))||900,dpr=Number(q.get('dpr'))||1.5,still=q.has('still'),counting=q.has('count'),view=q.get('view')||'network',step=Number(q.get('step'))>0?Number(q.get('step')):1000/60,frameCount=Math.min(3600,Math.max(1,Number(q.get('frames'))||180));
  document.body.dataset.view=view;
  document.getElementById('run').onclick=async function(){
    this.disabled=true;const canvas=document.getElementById('surface'),ctx=canvas.getContext('2d'),queue=new Map(),calls={drawImage:0,arc:0,save:0,restore:0,translate:0,rotate:0,setTransform:0};let id=0,paints=0;
    for(const key of Object.keys(calls))if(counting){const native=ctx[key];ctx[key]=function(...args){calls[key]++;return native.apply(this,args);};}
    const clear=ctx.clearRect;ctx.clearRect=function(...args){paints++;return clear.apply(this,args);};
    const media={desktop:{matches:true,addEventListener(){},removeEventListener(){}},reduced:{matches:still,addEventListener(){},removeEventListener(){}}};
    const win={innerWidth:width,innerHeight:height,devicePixelRatio:dpr,navigator:{hardwareConcurrency:8,deviceMemory:8},matchMedia:s=>s.includes('prefers-reduced')?media.reduced:media.desktop,requestAnimationFrame(fn){queue.set(++id,fn);return id;},cancelAnimationFrame:n=>queue.delete(n),addEventListener(){},removeEventListener(){}};
    const controller=ExpeditionAtmosphere.create({window:win,document,host:document.getElementById('host'),canvas,seed:846201});
    const samples=[],callbacks=[];let timestamp=0;
    function advance(timestamp,frame){const active=[...queue.values()];queue.clear();const before=paints,start=performance.now();active.forEach(fn=>fn(timestamp));const elapsed=performance.now()-start;if(paints>before&&frame>30)samples.push(elapsed);callbacks.push(timestamp);}
    if(q.has('real'))await new Promise(resolve=>{let first=null,frame=0;function next(now){if(first===null)first=now;advance(now,frame++);if(now-first>=3000)resolve();else requestAnimationFrame(next);}requestAnimationFrame(next);});
    else for(let frame=0;frame<frameCount;frame++){advance(timestamp,frame);timestamp+=step;}
    const image=ctx.getImageData(0,0,canvas.width,canvas.height),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',image.data))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const output=document.createElement('script');output.type='application/json';output.id='atmosphereCullAudit';output.dataset.ready='true';output.textContent=JSON.stringify({width,height,dpr,still,counting,view,step,frameCount,real:q.has('real'),callbacks,canvas:[canvas.width,canvas.height],hash,calls,paints,samples,medianMs:samples.length?[...samples].sort((a,b)=>a-b)[Math.floor(samples.length/2)]:null,state:controller.state()});document.body.appendChild(output);document.getElementById('status').textContent='完成';
  };
})();
