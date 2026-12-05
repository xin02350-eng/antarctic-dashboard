/* Cache static local transforms; parent/world transforms remain fully live. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneTransforms=api;})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function freeze(root,dynamic=[]){
    if(!root?.traverse)return 0;
    const live=new Set(dynamic);let count=0;
    root.traverse(object=>{if(live.has(object))return;object.updateMatrix();object.matrixAutoUpdate=false;count++;});
    return count;
  }
  return Object.freeze({freeze});
});
