'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{shaders}=require('./serve-snow-shader-probe.cjs');
const root=path.resolve(__dirname,'..'),original=shaders().candidate;
const billow='float billow=n(q)*.6+n(q*2.17)*.28+n(q*5.03)*.12;',bottom='float bottom=.12+n(vec2(p.x*5.-time*.10,seed))*.2;',old=billow+'\n'+bottom;
if(!original.includes(old))throw Error('Original snow expression changed');
let candidate=original.replace(old,['#if defined(HIGH_PRECISION) && defined(GL_FRAGMENT_PRECISION_HIGH)',bottom,'if(p.y<=bottom||p.y>=.97){gl_FragColor=vec4(.59,.66,.73,0.);return;}',billow,'#else',billow,bottom,'#endif'].join('\n'));
if(process.env.SNOW_ENVELOPE_VARIANT!=='q-before-bottom'){
  const q='vec2 q=p*vec2(5.,3.)+vec2(-time*.24,seed);';
  candidate=original.replace(q+'\n'+old,['#if defined(HIGH_PRECISION) && defined(GL_FRAGMENT_PRECISION_HIGH)',bottom,'if(p.y<=bottom||p.y>=.97){gl_FragColor=vec4(.59,.66,.73,0.);return;}',q,billow,'#else',q,billow,bottom,'#endif'].join('\n'));
}
let html=fs.readFileSync(path.join(root,'tests/fixtures/snow-shader-probe.html'),'utf8');
const from="let f='precision '+precision+' float;\\n'+fragment;",to="let f='precision '+precision+' float;\\n'+(precision==='highp'?'#define HIGH_PRECISION\\n':'#define MEDIUM_PRECISION\\n')+fragment;";
if(!html.includes(from))throw Error('Probe precision prefix changed');html=html.replace(from,to);
const source=JSON.stringify({original,candidate,originalSha:crypto.createHash('sha256').update(original).digest('hex')});
http.createServer((req,res)=>{const file=new URL(req.url,'http://localhost').pathname;if(!['/','/probe.html','/shaders.json'].includes(file)){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':file==='/shaders.json'?'application/json':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(file==='/shaders.json'?source:html);}).listen(8778,'127.0.0.1',()=>console.log('Envelope shader probe: http://127.0.0.1:8778/probe.html'));
