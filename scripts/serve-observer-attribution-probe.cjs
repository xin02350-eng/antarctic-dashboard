/* Loopback-only controls for source attribution. No application/observer code. */
'use strict';
const http=require('node:http');
const pages={
  '/blank.html':'<!doctype html><html><head><meta charset="utf-8"><title>Observer control</title></head><body><h1>Static control</h1><p>No application scripts or observer code.</p></body></html>',
  '/frames.html':'<!doctype html><html><head><meta charset="utf-8"><title>Observer frame control</title></head><body><h1>Static iframe control</h1><iframe title="Static child" src="/blank.html"></iframe></body></html>'
};
function createServer(port=8784){
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Use an explicit unprivileged loopback port.');
  const server=http.createServer((req,res)=>{let pathname;try{pathname=new URL(req.url,'http://localhost').pathname;}catch(error){res.writeHead(400).end();return;}const body=pages[pathname];res.writeHead(body?200:404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(body||'Not found');});
  return{server,listen(){server.listen(port,'127.0.0.1',()=>console.log('Observer attribution control: http://127.0.0.1:'+port+'/blank.html'));}};
}
module.exports={createServer};
if(require.main===module)createServer(process.argv[2]===undefined?8784:Number(process.argv[2])).listen();
