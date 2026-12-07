/* Pure bounded preparation: no renderer, DOM, observation data or polling. */
(function(scope){
  'use strict';
  var started=false;
  scope.onmessage=function(event){
    if(started)return;started=true;
    var requested=event.data&&event.data.first===128?[128,192,96]:[192,128,96];
    try{
      for(var item=0;item<requested.length;item++){
        var segments=requested[item],side=segments+1,x=new Float64Array(side),z=new Float64Array(side),sample=new Float32Array(1),heights=new Float64Array(side*side);
        for(var axis=0;axis<side;axis++){
          // Match r128's Float32 plane vertices before its X rotation, then
          // retain the original full-double nonlinear axis transform.
          sample[0]=axis*(300/segments)-150;var a=sample[0];
          x[axis]=Math.sign(a)*150*Math.pow(Math.abs(a)/150,1.6);
          sample[0]=-(axis*(300/segments)-150);sample[0]=-sample[0];var b=sample[0];
          z[axis]=Math.sign(b)*150*Math.pow(Math.abs(b)/150,1.6);
        }
        for(var i=0;i<heights.length;i++)heights[i]=heightAt(x[i%side],z[Math.floor(i/side)]);
        scope.postMessage({segments:segments,signature:terrainSignature(),x:x,z:z,heights:heights},[x.buffer,z.buffer,heights.buffer]);
      }
    }finally{scope.close();}
  };
})(self);
