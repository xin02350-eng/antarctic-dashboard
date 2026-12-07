/* Optional lossless bitmap preparation; the original image loader remains the fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneTextures=api.create(root);})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function create(env){
    let support;const inverted=new WeakSet();
    function sharedProof(){
      try{
        const owner=env.parent,signature=Function.prototype.toString.call(env.createImageBitmap);
        if(!owner||owner===env||owner.location.origin!==env.location.origin||typeof owner.ExpeditionView?.render!=='function'||!/^\s*function\s+createImageBitmap\s*\([^)]*\)\s*\{\s*\[native code\]\s*\}\s*$/.test(signature))return null;
        return {owner,key:'red-blue-png-orientation-v1\n'+signature};
      }catch(error){return null;}
    }
    function paint(texture,context,width,height){
      if(!inverted.has(texture)){context.drawImage(texture.image,0,0,width,height);return;}
      context.save();
      try{context.translate(0,height);context.scale(1,-1);context.drawImage(texture.image,0,0,width,height);}
      finally{context.restore();}
    }
    function visible(){
      if(env.document?.hidden||env.document?.documentElement?.dataset.client==='mobile'||/(?:^|[?&])client=mobile(?:&|$)/.test(env.location?.search||''))return false;
      try{const frame=env.frameElement;if(!frame)return true;const r=frame.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<env.parent.innerHeight;}
      catch(error){return true;}
    }
    function supported(){
      if(support)return support;
      const shared=sharedProof();
      // Retain only a positive primitive key in our own application parent. No
      // child objects, promises or images may keep a discarded frame alive.
      try{if(shared&&shared.owner.DMSBitmapProof===shared.key)return support=Promise.resolve(true);}catch(error){/* Verify locally if the parent cannot retain a proof. */}
      support=new Promise(resolve=>{
        let settled=false;const probes=[];
        const finish=value=>{if(settled)return;settled=true;env.clearTimeout(timer);probes.forEach(bitmap=>bitmap.close());if(value&&shared)try{shared.owner.DMSBitmapProof=shared.key;}catch(error){/* Sharing is optional; local preparation remains valid. */}resolve(value);};
        const timer=env.setTimeout(()=>finish(false),750);
        try{
          const canvas=env.document.createElement('canvas');canvas.width=1;canvas.height=2;
          const context=canvas.getContext('2d',{willReadFrequently:true});if(!context){finish(false);return;}
          const pixels=new env.ImageData(new Uint8ClampedArray([255,0,0,255,0,0,255,255]),1,2);
          if(typeof canvas.toBlob!=='function'||typeof context.putImageData!=='function'){finish(false);return;}
          context.putImageData(pixels,0,0);
          canvas.toBlob(blob=>{
          if(settled)return;if(!blob){finish(false);return;}
          Promise.all(['none','flipY'].map(imageOrientation=>Promise.resolve().then(()=>env.createImageBitmap(blob,{imageOrientation,premultiplyAlpha:'none',colorSpaceConversion:'none'})).then(bitmap=>{if(settled){bitmap.close();return null;}probes.push(bitmap);return bitmap;}))).then(bitmaps=>{
            try{
              if(settled)return;
              const expected=[[255,0,0,255,0,0,255,255],[0,0,255,255,255,0,0,255]];
              finish(bitmaps.every((bitmap,i)=>{context.clearRect(0,0,1,2);context.drawImage(bitmap,0,0);return Array.from(context.getImageData(0,0,1,2).data).every((value,j)=>value===expected[i][j]);}));
            }catch(error){finish(false);}
          },()=>finish(false));
          },'image/png');
        }catch(error){finish(false);}
      });
      return support;
    }
    function load(T,renderer,loader,url,onLoad,onError){
      const nativeLoad=()=>loader.load(url,onLoad,undefined,onError);
      if(T.REVISION!=='128'||!renderer.capabilities?.isWebGL2||typeof env.fetch!=='function'||typeof env.createImageBitmap!=='function'||typeof env.ImageData!=='function'||!env.document?.createElement||typeof env.setTimeout!=='function'||typeof env.clearTimeout!=='function'||loader.path||loader.withCredentials||Object.keys(loader.requestHeader||{}).length||!visible())return nativeLoad();
      const texture=new T.Texture(),abort=typeof env.AbortController==='function'?new env.AbortController():null;
      let phase='pending',disposed=false,bitmap,timer,managerEnded=false;
      const manager=loader.manager,resolved=manager?.resolveURL?manager.resolveURL(url):url;
      const end=()=>{if(!managerEnded){managerEnded=true;manager?.itemEnd?.(resolved);}};
      const clear=()=>{if(timer){env.clearTimeout(timer);timer=0;}};
      const complete=()=>{try{onLoad?.(texture);}finally{end();}};
      function fallback(){
        if(disposed||phase!=='pending')return;phase='fallback';clear();abort?.abort();
        try{loader.load(url,image=>{
          if(disposed){image.dispose();return;}
          texture.image=image.image;texture.needsUpdate=true;image.dispose();phase='ready';complete();
        },undefined,error=>{if(disposed)return;phase='error';try{onError?.(error);}finally{end();}});}
        catch(error){phase='error';try{onError?.(error);}finally{end();}}
      }
      texture.addEventListener('dispose',()=>{disposed=true;inverted.delete(texture);clear();abort?.abort();if(bitmap){bitmap.close();bitmap=null;}end();});
      manager?.itemStart?.(resolved);
      let download;
      try{download=env.fetch(resolved,{cache:'force-cache',mode:'no-cors',credentials:'same-origin',...(abort?{signal:abort.signal}:{})});}
      catch(error){fallback();return texture;}
      const capability=supported();capability.then(available=>{if(!available)fallback();});
      Promise.all([capability,Promise.resolve(download).then(response=>{if(!response.ok||response.type==='opaque')throw Error('Texture response unavailable');return response.blob();})]).then(([available,blob])=>{
        if(disposed||phase!=='pending')return;
        if(!available||!visible()){fallback();return;}
        timer=env.setTimeout(fallback,1000);
        let preparation;const flipped=texture.flipY;
        try{preparation=env.createImageBitmap(blob,{imageOrientation:flipped?'flipY':'none',premultiplyAlpha:texture.premultiplyAlpha?'premultiply':'none',colorSpaceConversion:'none'});}
        catch(error){fallback();return;}
        Promise.resolve(preparation).then(image=>{
          if(disposed||phase!=='pending'){image.close();return;}
          if(!image.width||!image.height){image.close();fallback();return;}
          clear();bitmap=image;if(flipped)inverted.add(texture);texture.image=image;texture.needsUpdate=true;phase='ready';complete();
        },fallback);
      },fallback);
      return texture;
    }
    return {load,paint};
  }
  return {create};
});
