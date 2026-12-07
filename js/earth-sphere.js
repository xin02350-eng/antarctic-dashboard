/*! Sphere layout adapted from Three.js r128, Copyright 2010-2021 Three.js Authors.
 * SPDX-License-Identifier: MIT. See assets/vendor/three-0.128.0/LICENSE. */
/* Exact bounded r128 spheres without intermediate vertex/grid/index arrays. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EarthSphere=api;})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const buffered=new WeakSet();
  function create(T,radius,width,height){
    if(T.REVISION!=='128'||typeof Reflect==='undefined'||!Reflect||typeof Reflect.construct!=='function'||!((radius===100&&width===75&&height===75)||(radius===100.7&&width===96&&height===64)))return new T.SphereGeometry(radius,width,height);
    const geometry=Reflect.construct(T.BufferGeometry,[],T.SphereGeometry),side=width+1,count=side*(height+1);
    geometry.type='SphereGeometry';geometry.parameters={radius,widthSegments:width,heightSegments:height,phiStart:0,phiLength:2*Math.PI,thetaStart:0,thetaLength:Math.PI};
    const position=new T.Float32BufferAttribute(count*3,3),normal=new T.Float32BufferAttribute(count*3,3),uv=new T.Float32BufferAttribute(count*2,2),index=new T.Uint16BufferAttribute(width*(height-1)*6,1);
    const cosPhi=new Float64Array(side),sinPhi=new Float64Array(side);
    for(let col=0;col<=width;col++){const phi=0+(col/width)*(2*Math.PI);cosPhi[col]=Math.cos(phi);sinPhi[col]=Math.sin(phi);}
    for(let row=0;row<=height;row++){
      const v=row/height,theta=0+v*Math.PI,sinTheta=Math.sin(theta),cosTheta=Math.cos(theta),offset=row===0?.5/width:row===height?-.5/width:0;
      for(let col=0;col<=width;col++){
        const i=row*side+col,x=-radius*cosPhi[col]*sinTheta,y=radius*cosTheta,z=radius*sinPhi[col]*sinTheta,inverse=1/(Math.sqrt(x*x+y*y+z*z)||1);
        position.setXYZ(i,x,y,z);normal.setXYZ(i,x*inverse,y*inverse,z*inverse);uv.setXY(i,col/width+offset,1-v);
      }
    }
    let at=0;
    for(let row=0;row<height;row++)for(let col=0;col<width;col++){
      const a=row*side+col+1,b=row*side+col,c=(row+1)*side+col,d=c+1;
      if(row!==0){index.array[at++]=a;index.array[at++]=b;index.array[at++]=d;}
      if(row!==height-1){index.array[at++]=b;index.array[at++]=c;index.array[at++]=d;}
    }
    geometry.setIndex(index);geometry.setAttribute('position',position);geometry.setAttribute('normal',normal);geometry.setAttribute('uv',uv);buffered.add(geometry);return geometry;
  }
  return{create,owns:geometry=>buffered.has(geometry)};
});
