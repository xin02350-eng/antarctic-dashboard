(function(){
  'use strict';
  const mode=new URLSearchParams(location.search).get('mode')||'main',button=document.getElementById('run'),status=document.getElementById('status'),ticks=[];
  let done=false,started=0;
  function tick(){ticks.push(performance.now());if(!done)requestAnimationFrame(tick);}requestAnimationFrame(tick);
  function enable(){if(ticks.length<5){requestAnimationFrame(enable);return;}button.disabled=false;status.textContent='已就绪 / '+mode;}requestAnimationFrame(enable);
  const sha=async array=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',array.buffer))).map(x=>x.toString(16).padStart(2,'0')).join('');
  button.onclick=async function(){
    button.disabled=true;started=performance.now();status.textContent='计算中';
    const geometry=new THREE.PlaneGeometry(300,300,192,192);geometry.rotateX(-Math.PI/2);
    const positions=geometry.attributes.position,uv=geometry.attributes.uv,side=Math.round(Math.sqrt(positions.count)),x=new Float64Array(side),z=new Float64Array(side);
    for(let i=0;i<side;i++){const a=positions.getX(i),b=positions.getZ(i*side);x[i]=Math.sign(a)*150*Math.pow(Math.abs(a)/150,1.6);z[i]=Math.sign(b)*150*Math.pow(Math.abs(b)/150,1.6);}
    const setupMs=performance.now()-started,workStart=performance.now();let heights,workerComputeMs=null;
    if(mode==='worker'){
      const result=await new Promise((resolve,reject)=>{const worker=new Worker('./worker.js'),deadline=setTimeout(()=>{worker.terminate();reject(Error('Worker timed out'));},5000);worker.onmessage=event=>{clearTimeout(deadline);worker.terminate();resolve(event.data);};worker.onerror=event=>{clearTimeout(deadline);worker.terminate();reject(Error(event.message));};worker.postMessage({x:x.buffer,z:z.buffer});});
      heights=new Float64Array(result.heights);workerComputeMs=result.computeMs;
    }else{
      heights=new Float64Array(positions.count);for(let i=0;i<heights.length;i++)heights[i]=PolarEnvironment.heightAt(x[i%side],z[Math.floor(i/side)]);
    }
    const heightWaitMs=performance.now()-workStart,applyStart=performance.now();
    for(let i=0;i<positions.count;i++){const a=x[i%side],b=z[Math.floor(i/side)];positions.setXYZ(i,a,heights[i],b);uv.setXY(i,a/220+.5,b/220+.5);}
    geometry.computeVertexNormals();const finished=performance.now(),applyMs=finished-applyStart;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));done=true;
    const around=ticks.filter(time=>time>started-30&&time<finished+60),gaps=around.slice(1).map((time,i)=>time-around[i]);
    const result={mode,setupMs,heightWaitMs,workerComputeMs,applyMs,totalMs:finished-started,maxFrameGapMs:Math.max(...gaps),frames:around.length,heightsSha256:await sha(heights),positionsSha256:await sha(geometry.attributes.position.array),normalsSha256:await sha(geometry.attributes.normal.array),uvSha256:await sha(uv.array)};
    const output=document.createElement('script');output.id='terrainWorkerAudit';output.type='application/json';output.dataset.complete='true';output.textContent=JSON.stringify(result);document.body.appendChild(output);status.textContent=JSON.stringify(result,null,2);
  };
})();
