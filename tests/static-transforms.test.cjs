const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../assets/three.min.js'),{freeze}=require('../js/scene-transforms.js');
test('cached static local transforms retain exact world poses under moving parents and live children',()=>{
  const source=new T.Group();source.name='earth';
  for(let i=0;i<40;i++){const mesh=new T.Mesh(new T.BoxGeometry(1,1,1));mesh.name='part-'+i;mesh.position.set(i*.2,Math.sin(i),-i*.1);mesh.rotation.set(i*.01,.3,i*.04);source.add(mesh);}
  const cached=source.clone(true),moving=cached.children[3];
  assert.equal(freeze(cached,[cached,moving]),39);
  let sourceComposes=0,cachedComposes=0;
  source.traverse(o=>{const update=o.updateMatrix;o.updateMatrix=function(){sourceComposes++;return update.call(this);};});
  cached.traverse(o=>{const update=o.updateMatrix;o.updateMatrix=function(){cachedComposes++;return update.call(this);};});
  for(let frame=0;frame<30;frame++){
    source.rotation.y=cached.rotation.y=frame*.023;
    source.children[3].position.y=moving.position.y=frame*.12;
    source.updateMatrixWorld(true);cached.updateMatrixWorld(true);
    for(let i=0;i<source.children.length;i++)assert.deepEqual(cached.children[i].matrixWorld.elements,source.children[i].matrixWorld.elements);
  }
  assert.ok(cachedComposes<sourceComposes*.1);
  assert.equal(moving.matrixAutoUpdate,true);assert.equal(cached.matrixAutoUpdate,true);
});
