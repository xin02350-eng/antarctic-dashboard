/* Resize the final drawing buffer once; keep CSS size and render quality exact. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneSurface=api;})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const sizes=new WeakMap();
  function apply(renderer,width,height,ratio){
    const canvas=renderer.domElement,previous=sizes.get(renderer);
    const actualRatio=typeof renderer.getPixelRatio==='function'?renderer.getPixelRatio():ratio;
    if(renderer.xr?.isPresenting){renderer.setPixelRatio(ratio);renderer.setSize(width,height);sizes.delete(renderer);return false;}
    const unchanged=previous&&previous.width===width&&previous.height===height&&previous.ratio===ratio&&actualRatio===ratio&&canvas?.width===Math.floor(width*ratio)&&canvas?.height===Math.floor(height*ratio);
    if(!unchanged){
      if(typeof renderer.setDrawingBufferSize==='function')renderer.setDrawingBufferSize(width,height,ratio);
      else{renderer.setPixelRatio(ratio);renderer.setSize(width,height);}
      sizes.set(renderer,{width,height,ratio});
    }
    if(canvas?.style){if(canvas.style.width!==width+'px')canvas.style.width=width+'px';if(canvas.style.height!==height+'px')canvas.style.height=height+'px';}
    return !unchanged;
  }
  return Object.freeze({apply});
});
