/* Exact r128 terrain buffers, prepared without Three, a renderer or the DOM. */
(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DMSTerrainGeometry=api;})(typeof globalThis==='undefined'?self:globalThis,function(){
  'use strict';
  function create(segments,x,z,heights){
    if(![96,128,192].includes(segments)||x?.length!==segments+1||z?.length!==segments+1||heights?.length!==(segments+1)*(segments+1))throw new RangeError('Unsupported prepared terrain grid');
    var side=segments+1,count=side*side,position=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2),index=new Uint16Array(segments*segments*6),remote=new Uint8Array(count);
    for(var i=0;i<count;i++){
      var a=x[i%side],b=z[Math.floor(i/side)];
      position[i*3]=a;position[i*3+1]=heights[i];position[i*3+2]=b;
      uv[i*2]=a/220+.5;uv[i*2+1]=b/220+.5;
      remote[i]=Math.hypot(position[i*3],position[i*3+2])>35?1:0;
    }
    var offset=0;
    for(var row=0;row<segments;row++)for(var col=0;col<segments;col++){
      var vA=col+side*row,vB=col+side*(row+1),vC=col+1+side*(row+1),vD=col+1+side*row;
      index[offset++]=vA;index[offset++]=vB;index[offset++]=vD;
      index[offset++]=vB;index[offset++]=vC;index[offset++]=vD;
    }
    var coreCount=0;
    for(i=0;i<index.length;i+=3){
      var ia=index[i]*3,ib=index[i+1]*3,ic=index[i+2]*3;
      var cbx=position[ic]-position[ib],cby=position[ic+1]-position[ib+1],cbz=position[ic+2]-position[ib+2];
      var abx=position[ia]-position[ib],aby=position[ia+1]-position[ib+1],abz=position[ia+2]-position[ib+2];
      var nx=cby*abz-cbz*aby,ny=cbz*abx-cbx*abz,nz=cbx*aby-cby*abx;
      // Match BufferAttribute.setXYZ rounding after every triangle addition.
      normal[ia]+=nx;normal[ia+1]+=ny;normal[ia+2]+=nz;
      normal[ib]+=nx;normal[ib+1]+=ny;normal[ib+2]+=nz;
      normal[ic]+=nx;normal[ic+1]+=ny;normal[ic+2]+=nz;
      if(!remote[index[i]]&&!remote[index[i+1]]&&!remote[index[i+2]])coreCount+=3;
    }
    for(i=0;i<normal.length;i+=3){
      var dx=normal[i],dy=normal[i+1],dz=normal[i+2],inverse=1/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1);
      normal[i]=dx*inverse;normal[i+1]=dy*inverse;normal[i+2]=dz*inverse;
    }
    var core=new Uint16Array(coreCount),apron=new Uint16Array(index.length-coreCount),coreAt=0,apronAt=0;
    for(i=0;i<index.length;i+=3){
      if(remote[index[i]]||remote[index[i+1]]||remote[index[i+2]]){apron[apronAt++]=index[i];apron[apronAt++]=index[i+1];apron[apronAt++]=index[i+2];}
      else{core[coreAt++]=index[i];core[coreAt++]=index[i+1];core[coreAt++]=index[i+2];}
    }
    return{version:1,position:position,normal:normal,uv:uv,core:core,apron:apron};
  }
  return{create:create};
});
