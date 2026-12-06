/* Reproduce GPU pixel equivalence/timing locally. Never modifies telemetry. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),T=require('../assets/three.min.js'),E=require('../js/polar-environment.js');
const guard='\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nif(p.y<.115||p.y>.975){gl_FragColor=vec4(.59,.66,.73,0.);return;}\n#endif\n';
function shaders(){
  const env=E.create({...T,TextureLoader:class{load(){return new T.Texture();}}},{capabilities:{getMaxAnisotropy:()=>8}},new T.Scene(),null,null,{quality:{tier:'balanced',terrainSegments:64},setTimeout:()=>0,clearTimeout(){}});
  const material=env.group.getObjectByName('layered-blowing-snow').children[0].material,candidate=material.fragmentShader;
  if(!candidate.includes(guard)||material.depthWrite||!material.transparent)throw Error('Unexpected snow shader/state');
  const original=candidate.replace(guard,''),originalSha=crypto.createHash('sha256').update(original).digest('hex');
  if(originalSha!=='d2f6edcd3416d3c9eed54491eae133c89ebbb11104c3da1036642e1cd201509a')throw Error('The baseline shader has changed; review the comparison');
  return {original,candidate,originalSha};
}
function serve(port=8778){
  const source=Buffer.from(JSON.stringify(shaders())),html=fs.readFileSync(path.join(__dirname,'../tests/fixtures/snow-shader-probe.html'));
  return http.createServer((request,response)=>{const file=new URL(request.url,'http://localhost').pathname;if(file!=='/'&&file!=='/probe.html'&&file!=='/shaders.json'){response.writeHead(404).end();return;}response.writeHead(200,{'Content-Type':file==='/shaders.json'?'application/json':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(file==='/shaders.json'?source:html);}).listen(port,'127.0.0.1');
}
module.exports={shaders,serve};
if(require.main===module){const port=Number(process.env.SNOW_PROBE_PORT)||8778;serve(port).on('listening',()=>console.log('Snow shader probe: http://127.0.0.1:'+port+'/probe.html'));}
