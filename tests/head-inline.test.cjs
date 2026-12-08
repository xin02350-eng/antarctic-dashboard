'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),zlib=require('node:zlib'),vm=require('node:vm'),{parse}=require('acorn');
const {SOURCE_GROUPS,INLINE_SOURCES,buildRuntimeBundles,normalizeSource,syntaxFingerprint,resolveRuntimePreloads}=require('../scripts/build-runtime-bundles.cjs'),root=path.resolve(__dirname,'..'),read=file=>normalizeSource(fs.readFileSync(path.join(root,file),'utf8')),hash=text=>crypto.createHash('sha256').update(text).digest('hex');

test('all managed delivered heads retain exact resolved source syntax, classic recovery and no extra script requests',()=>{
  const manifest=JSON.parse(read('assets/runtime/manifest.json'));
  const entries=[...['expedition.html','index.html','network.html'].map(file=>({file,ids:['terrainPreparation','scenePreload','appRecovery']})),...['field-frame.html','globe-frame.html'].map(file=>({file,ids:['sceneRecovery']}))];
  for(const {file,ids}of entries){const html=read(file);for(const id of ids){const definition=INLINE_SOURCES[id];
    const source=read(definition.file),resolved=resolveRuntimePreloads(source,definition.file,manifest),body=html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))?.[1]?.trim();assert.ok(body,id+' in '+file);
    assert.equal(syntaxFingerprint(body,parse),syntaxFingerprint(resolved,parse));assert.equal(hash(source),manifest.inlineScripts[id].sourceSha256);assert.equal(hash(body),manifest.inlineScripts[id].outputSha256);assert.ok(Buffer.byteLength(body)<Buffer.byteLength(resolved));assert.ok(!body.includes('.RUNTIME.js'));if(definition.classic)parse(body,{ecmaVersion:5});
    assert.ok(!new RegExp('<script[^>]+src=["\'][^"\']*'+definition.file.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(html));
  }if(ids.includes('terrainPreparation')){assert.ok(html.indexOf('id="terrainPreparation"')<html.indexOf('id="scenePreload"'));assert.ok(html.indexOf('id="appRecovery"')<html.indexOf('id="dmsAppRuntime"'));}else assert.ok(html.indexOf('id="sceneRecovery"')<html.indexOf('id="dmsThreeRuntime"'));}
});

function fixture(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dms-head-test-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));fs.mkdirSync(path.join(dir,'js'));
  for(const file of new Set(Object.values(SOURCE_GROUPS).flat()))fs.writeFileSync(path.join(dir,file),'(function(){window.order.push("bundle");})();\n');
  const sources={terrainPreparation:'(function(){ var value = 1; window.terrainValue = value; })();\n',scenePreload:'window.asset = "./assets/runtime/field.RUNTIME.js"; // runtime-preload:field\n',appRecovery:'(function(){ var value = "original"; window.recovered = value; })();\n',sceneRecovery:'(function(){ var value = "original"; window.frameMarker = value; })();\n'};
  for(const [id,definition]of Object.entries(INLINE_SOURCES))fs.writeFileSync(path.join(dir,definition.file),sources[id]);
  fs.writeFileSync(path.join(dir,'expedition.html'),'<html><head><meta name="kept" content="original">'+Object.keys(sources).map(id=>'<script nonce="fixed" id="'+id+'">/* old output */</script>').join('')+'</head><body><p>原来的界面</p></body></html>');return{dir,sources};
}

test('generation is idempotent, preserves surrounding markup/security attributes and checks readable-source changes',async t=>{
  const {dir}=fixture(t),before=fs.readFileSync(path.join(dir,'expedition.html'),'utf8'),manifest=await buildRuntimeBundles({rootDir:dir}),after=fs.readFileSync(path.join(dir,'expedition.html'),'utf8'),strip=s=>s.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/g,'$1$2');assert.equal(strip(after),strip(before));
  const window={order:[]};for(const match of after.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))vm.runInNewContext(match[1],{window});assert.equal(window.asset,manifest.bundles.field.src);assert.equal(window.terrainValue,1);assert.equal(window.recovered,'original');await buildRuntimeBundles({rootDir:dir,check:true});
  fs.appendFileSync(path.join(dir,'js/app-recovery.js'),'\nwindow.changed = true;\n');await assert.rejects(buildRuntimeBundles({rootDir:dir,check:true}),/stale/);
});

test('unsafe HTML delimiters and modern syntax in the classic recovery source fail the build',async t=>{
  const {dir}=fixture(t);fs.writeFileSync(path.join(dir,'js/app-recovery.js'),'const modern = 1;');await assert.rejects(buildRuntimeBundles({rootDir:dir}),{name:'SyntaxError'});
  fs.writeFileSync(path.join(dir,'js/app-recovery.js'),'var text = "</script>";');await assert.rejects(buildRuntimeBundles({rootDir:dir}),/Closing script tag/);
});

test('delivered entry gzip budgets retain compact heads without changing browser runtime files',()=>{
  // Includes the shared pending-resource hints that protect foreground images.
  for(const file of ['expedition.html','index.html','network.html'])assert.ok(zlib.gzipSync(read(file),{level:9}).length<=4750,file+' head exceeded 4750 gzip bytes');
  for(const [file,budget]of [['field-frame.html',3100],['globe-frame.html',3000]])assert.ok(zlib.gzipSync(read(file),{level:9}).length<=budget,file+' frame exceeded its gzip budget');
});
