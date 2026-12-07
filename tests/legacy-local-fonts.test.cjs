'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),{parse}=require('acorn');
const fonts=require('../scripts/build-legacy-home-fonts.cjs'),root=path.join(__dirname,'..'),read=file=>fonts.normalize(fs.readFileSync(path.join(root,file),'utf8')),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
test('retained home changes only its font delivery block and preserves the original page byte for byte',()=>{
  const source=read('index-legacy.html');assert.equal(hash(fonts.restoreEntry(source)),'0e1a45edd21e420be8b872117b31dc5eafea8e12c5beb843a2dd99108818afd7');assert.ok(source.includes(fonts.after));assert.doesNotMatch(source,/fonts\.googleapis\.com|fonts\.gstatic\.com/);
});
test('modern and compatibility face definitions preserve the exact original family, weights, display and unicode ranges',()=>{
  const m=fonts.validate(),reverse=new Map(m.fonts.map(f=>['./'+f.file,f.url]));
  for(const [file,original]of [['modern.css','source-modern.css'],['compatible.css','source-compatible.css']]){const css=read(fonts.DIR+'/'+file),restored=css.replace(/url\((\.\/[^)]+)\)/g,(_,url)=>{assert.ok(reverse.has(url));return 'url('+reverse.get(url)+')';});assert.equal(restored,read(fonts.DIR+'/'+original));assert.doesNotMatch(css,/https?:|@import/);assert.equal((css.match(/@font-face/g)||[]).length,781);}
  assert.equal(m.licenses.length,5);assert.equal(new Set(m.fonts.map(f=>f.family)).size,5);
});
test('ES5 font selector loads one local stylesheet with original asynchronous activation and no external fallback request',()=>{
  const code=fonts.after.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>parse(code,{ecmaVersion:5}));
  for(const mode of ['variable','static','missing','throw']){const links=[],window={};if(mode!=='missing')window.CSS={supports(property,value){assert.equal(property,'font-variation-settings');assert.equal(value,'normal');if(mode==='throw')throw Error('Unavailable feature query');return mode==='variable';}};
    const document={createElement(tag){assert.equal(tag,'link');return {};},head:{appendChild(link){links.push(link);}}};vm.runInNewContext(code,{window,document});assert.equal(links.length,1);const link=links[0];assert.equal(link.href,'./'+fonts.DIR+'/'+(mode==='variable'?'modern.css':'compatible.css'));assert.equal(link.rel,'stylesheet');assert.equal(link.media,'print');link.onload.call(link);assert.equal(link.media,'all');
  }
  assert.ok(fonts.after.includes('<noscript><link href="./'+fonts.DIR+'/fonts.css" rel="stylesheet"></noscript>'));
});
