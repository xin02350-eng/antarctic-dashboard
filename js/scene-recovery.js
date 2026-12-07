/* Ordered, bounded recovery for the two deferred scene resources. ES5 bootstrap. */
(function(win,doc){
  'use strict';
  var kind=doc.documentElement.getAttribute('data-scene-runtime');if(kind!=='field'&&kind!=='earth')return;
  win.DMSSceneRecovery=true;
  var ready=doc.readyState==='complete',busy=false,stopped=false,disposed=false,threeTried=false,sceneTried=false,announced=null,fallbackShown=false;
  function hasThree(){return !!win.THREE&&typeof win.THREE.WebGLRenderer==='function';}
  function started(){var host=doc.getElementById(kind==='field'?'polarScene':'earthViewport');return win.DMSSceneExecutionStarted===true||!!(host&&host.getAttribute('data-runtime-start-ms'));}
  function supported(){return typeof win.Promise==='function'&&typeof win.URLSearchParams==='function'&&!!(win.Element&&win.Element.prototype.replaceChildren);}
  function language(){return typeof win.URLSearchParams==='function'?new win.URLSearchParams(win.location.search).get('lang')==='en':/(?:^|[?&])lang=en(?:&|$)/.test(win.location.search);}
  function copyText(){var nodes=doc.querySelectorAll('[data-zh]'),key=language()?'data-en':'data-zh',i,value;doc.documentElement.lang=language()?'en':'zh-CN';for(i=0;i<nodes.length;i++){value=nodes[i].getAttribute(key);if(value!==null)nodes[i].textContent=value;}}
  function fallback(){
    if(fallbackShown||stopped||disposed)return;fallbackShown=true;copyText();
    var host=doc.getElementById(kind==='field'?'polarScene':'earthViewport'),notice=doc.getElementById(kind==='field'?'sceneFallback':'globeFallback'),buttons=doc.querySelectorAll(kind==='field'?'[data-view]':'[data-earth-view]'),i;
    if(notice)notice.hidden=false;for(i=0;i<buttons.length;i++)buttons[i].disabled=true;
    if(kind==='field'){var controls=doc.querySelector('.view-controls'),environment=doc.getElementById('environmentStatus');if(controls)controls.setAttribute('aria-label',language()?'Choose instrument view':'选择装置视角');if(environment){environment.setAttribute('role','status');environment.textContent=language()?'Loading polar environment…':'正在加载极地环境…';}}
    if(host){host.setAttribute('data-ready-state','unavailable');host.setAttribute('aria-busy','false');}
    if(kind==='earth'){doc.documentElement.classList.add('earth-unavailable');var status=doc.getElementById('globeStatus');if(status)status.textContent=language()?'3D unavailable':'三维场景不可用';}
    if(win.parent!==win&&typeof win.parent.postMessage==='function')win.parent.postMessage({type:kind==='field'?'dms:field-ready':'dms:earth-ready',state:'unavailable'},win.location.origin);
  }
  function libraryState(ok){
    win.DMSSceneLibraryFailed=!ok;var value=ok?'ready':'failed';if(announced===value)return;announced=value;
    var event=doc.createEvent('Event');event.initEvent('dms:scene-library-state',false,false);win.dispatchEvent(event);
  }
  function retry(id,done){
    var node=doc.getElementById(id);if(!node||!node.parentNode){done();return;}
    busy=true;var copy=doc.createElement('script'),src=node.src,hash=src.indexOf('#'),fragment=hash<0?'':src.slice(hash),names=['integrity','crossorigin','referrerpolicy'],i,value,finished=false;
    if(hash>=0)src=src.slice(0,hash);
    copy.id=id+'Retry';copy.async=false;copy.defer=true;copy.src=src+(src.indexOf('?')<0?'?':'&')+'dms-scene-retry=1'+fragment;copy.setAttribute('fetchpriority','high');
    for(i=0;i<names.length;i++){value=node.getAttribute(names[i]);if(value!==null)copy.setAttribute(names[i],value);}if(node.nonce)copy.nonce=node.nonce;
    copy.onload=copy.onerror=function(){if(finished)return;finished=true;busy=false;copy.onload=copy.onerror=null;if(!stopped&&!disposed)done();};
    node.parentNode.insertBefore(copy,node.nextSibling);
  }
  function scene(){
    if(started())return;if(sceneTried){fallback();return;}sceneTried=true;
    retry('dmsSceneRuntime',function(){if(!started())fallback();});
  }
  function advance(){
    if(!ready||busy||stopped||disposed)return;
    if(hasThree()&&started()){if(threeTried)libraryState(true);return;}
    if(!supported()){libraryState(false);if(!started())fallback();return;}
    if(hasThree()){if(threeTried||win.DMSSceneLibraryFailed)libraryState(true);scene();return;}
    // A partial vendor namespace must not be executed twice.
    if(win.THREE||threeTried){libraryState(false);scene();return;}
    threeTried=true;retry('dmsThreeRuntime',function(){libraryState(hasThree());scene();});
  }
  function resource(event){var node=event.target;if(node&&node.tagName==='SCRIPT'&&(node.id==='dmsThreeRuntime'||node.id==='dmsSceneRuntime')&&node===doc.getElementById(node.id))advance();}
  doc.addEventListener('load',resource,true);doc.addEventListener('error',resource,true);
  doc.addEventListener('DOMContentLoaded',function(){ready=true;advance();});
  win.addEventListener('pagehide',function(event){stopped=true;if(!event.persisted)disposed=true;});
  win.addEventListener('pageshow',function(){if(!disposed){stopped=false;advance();}});
})(window,document);
