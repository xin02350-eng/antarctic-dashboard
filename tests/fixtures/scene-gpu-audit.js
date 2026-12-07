(function(){
  'use strict';
  const earth=location.pathname.endsWith('/globe-frame.html'),field=location.pathname.endsWith('/field-frame.html')||location.pathname.endsWith('/observatory.html');if(!earth&&!field)return;
  const q=new URLSearchParams(location.search);let enabled=q.has('gpuAudit'),rimMath=q.has('rimMath'),sharedBump=q.has('sharedBump'),snowEnvelope=q.has('snowEnvelope');
  if(parent!==window)try{const p=new URLSearchParams(parent.location.search);enabled=enabled||p.has('gpuAudit');rimMath=rimMath||p.has('rimMath');sharedBump=sharedBump||p.has('sharedBump');snowEnvelope=snowEnvelope||p.has('snowEnvelope');}catch(error){}
  if(!enabled&&!rimMath&&!sharedBump&&!snowEnvelope)return;
  const state={kind:earth?'earth':'field',status:'waiting',supported:false,frames:[],discarded:0,rimMath,sharedBump,snowEnvelope},target=48;
  let output,frameStart=0,frameTime=0,currentFrame;
  function report(){
    if(!document.body)return;
    if(!output){output=document.createElement('script');output.id='sceneGpuAudit';output.type='application/json';document.body.appendChild(output);}
    output.dataset.ready=String(['complete','unsupported','disjoint','timeout','lost'].includes(state.status));output.textContent=JSON.stringify(state);
  }
  if(enabled){const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(callback){return raf.call(window,time=>{frameStart=performance.now();frameTime=time;currentFrame=null;try{return callback(time);}finally{if(currentFrame)currentFrame.callbackMs=performance.now()-frameStart;}});};}
  document.addEventListener('load',event=>{
    if(!event.target?.src?.includes('/assets/three.min.js')||!window.THREE)return;
    const T=window.THREE;
    if(snowEnvelope){
      const Shader=T.ShaderMaterial;
      function CandidateSnow(parameters){
        const q='vec2 q=p*vec2(5.,3.)+vec2(-time*.24,seed);',billow='float billow=n(q)*.6+n(q*2.17)*.28+n(q*5.03)*.12;',bottom='float bottom=.12+n(vec2(p.x*5.-time*.10,seed))*.2;',old=q+'\n'+billow+'\n'+bottom;
        if(parameters?.fragmentShader?.includes(old)){state.snowEnvelopeMaterials=(state.snowEnvelopeMaterials||0)+1;parameters={...parameters,fragmentShader:parameters.fragmentShader.replace(old,['#if defined(HIGH_PRECISION) && defined(GL_FRAGMENT_PRECISION_HIGH)',bottom,'if(p.y<=bottom||p.y>=.97){gl_FragColor=vec4(.59,.66,.73,0.);return;}',q,billow,'#else',q,billow,bottom,'#endif'].join('\n'))};}
        return new Shader(parameters);
      }
      CandidateSnow.prototype=Shader.prototype;T.ShaderMaterial=CandidateSnow;
    }
    if(rimMath){
      const Shader=T.ShaderMaterial;
      function CandidateShader(parameters){
        if(parameters?.fragmentShader?.includes('float veil=pow(edge,3.0)*0.08;float line=pow(edge,12.0)*0.52;')){
          parameters={...parameters,fragmentShader:parameters.fragmentShader.replace('float veil=pow(edge,3.0)*0.08;float line=pow(edge,12.0)*0.52;','float cube=edge*edge*edge;float sixth=cube*cube;float twelfth=sixth*sixth;float veil=cube*0.08;float line=twelfth*0.52;').replace('pow(edge,6.0)','sixth')};state.rimReplaced=true;
        }
        return new Shader(parameters);
      }
      CandidateShader.prototype=Shader.prototype;T.ShaderMaterial=CandidateShader;
    }
    if(!enabled&&!sharedBump)return;
    const Original=T.WebGLRenderer;
    function AuditedRenderer(...args){
      const renderer=new Original(...args),render=renderer.render,gl=renderer.getContext(),ext=enabled&&renderer.capabilities.isWebGL2&&gl.getExtension('EXT_disjoint_timer_query_webgl2');let materialsPatched=false;
      const pending=[];let warm=0,created=0,lastPaint=0,started=0;
      state.supported=!!ext;state.context=renderer.capabilities.isWebGL2?'webgl2':'webgl1';state.status='warming';
      const remove=()=>{while(pending.length)gl.deleteQuery(pending.shift().query);};
      function poll(){
        if(!ext)return;
        if(gl.getParameter(ext.GPU_DISJOINT_EXT)){state.discarded+=pending.length;remove();return;}
        while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
          const entry=pending.shift();entry.frame.gpuMs=gl.getQueryParameter(entry.query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(entry.query);state.frames.push(entry.frame);
        }
      }
      renderer.render=function(scene,camera){
        if(sharedBump&&!materialsPatched&&T.REVISION==='128'&&renderer.capabilities.isWebGL2&&scene.getObjectByName?.('single-axis-observatory')){
          materialsPatched=true;const seen=new Set();state.sharedBumpMaterials=0;
          scene.traverse(object=>{for(const m of Array.isArray(object.material)?object.material:[object.material]){
            if(!m?.isMeshStandardMaterial||!m.map||m.map!==m.bumpMap||seen.has(m))continue;seen.add(m);
            const compile=m.onBeforeCompile,key=m.customProgramCacheKey,defaultKey=T.Material.prototype.customProgramCacheKey;
            m.onBeforeCompile=function(shader,...args){compile.call(this,shader,...args);if(!this.map||this.map!==this.bumpMap||!shader.fragmentShader.includes('#include <map_fragment>')||!shader.fragmentShader.includes('#include <bumpmap_pars_fragment>'))return;
              const map=T.ShaderChunk.map_fragment.replace('texelColor = mapTexelToLinear( texelColor );','polarSharedBumpRed = texelColor.x;\n\ttexelColor = mapTexelToLinear( texelColor );');
              const bump=T.ShaderChunk.bumpmap_pars_fragment.replace('texture2D( bumpMap, vUv ).x','polarSharedBumpRed');
              shader.fragmentShader='float polarSharedBumpRed;\n'+shader.fragmentShader.replace('#include <map_fragment>',map).replace('#include <bumpmap_pars_fragment>',bump);
            };
            m.customProgramCacheKey=function(){return (key===defaultKey?compile.toString():key.call(this))+'|polar-shared-bump:'+(!!this.map&&this.map===this.bumpMap);};m.needsUpdate=true;state.sharedBumpMaterials++;
          }});report();
        }
        if(!enabled)return render.call(this,scene,camera);
        const host=document.getElementById(earth?'earthViewport':'polarScene');if(host?.dataset.readyState!=='ready'||field&&!scene.getObjectByName?.('single-axis-observatory')||['complete','unsupported','disjoint','timeout','lost'].includes(state.status))return render.call(this,scene,camera);
        poll();if(state.frames.length>=target){state.status=ext?'complete':'unsupported';report();return render.call(this,scene,camera);}
        if(!started)started=performance.now();
        if(performance.now()-started>8000||created>=120){remove();state.status=created>=120?'disjoint':'timeout';report();return render.call(this,scene,camera);}
        const interval=lastPaint?frameTime-lastPaint:0;lastPaint=frameTime;
        if(warm++<12)return render.call(this,scene,camera);
        if(pending.length+state.frames.length>=target)return render.call(this,scene,camera);
        const sample={start:frameStart,intervalMs:interval,tier:host.dataset.renderTier||host.dataset.renderQuality,size:renderer.domElement.width+'x'+renderer.domElement.height},query=ext?gl.createQuery():null;
        if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);const start=performance.now();currentFrame=sample;
        try{return render.call(this,scene,camera);}finally{sample.renderMs=performance.now()-start;created++;if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({query,frame:sample});}else state.frames.push(sample);}
      };
      renderer.domElement.addEventListener('webglcontextlost',()=>{remove();state.status='lost';report();});report();return renderer;
    }
    AuditedRenderer.prototype=Original.prototype;T.WebGLRenderer=AuditedRenderer;
  },true);
  document.addEventListener('DOMContentLoaded',report,{once:true});
})();
