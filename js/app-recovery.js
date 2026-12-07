/* Readable head-inline source; the runtime builder binds URLs and compacts it. */
/* Retry only an unexecuted app resource, after the classic client and DOM. */
  (function(win,doc){
    var ready=doc.readyState==='complete',pending=null,attempted=false,stopped=false;
    function retry(){
      if(!ready||!pending||attempted||stopped||win.DMSAppExecutionStarted===true||!win.ExpeditionClient||doc.documentElement.getAttribute('data-client-incompatible')==='true')return;
      if(pending!==doc.getElementById('dmsAppRuntime')||!pending.parentNode)return;
      attempted=true;
      var copy=doc.createElement('script'),names=['integrity','crossorigin','referrerpolicy'],i,value,src=pending.src,hash=src.indexOf('#'),fragment=hash<0?'':src.slice(hash);
      if(hash>=0)src=src.slice(0,hash);
      copy.id='dmsAppRuntimeRetry';copy.async=false;copy.defer=true;copy.src=src+(src.indexOf('?')<0?'?':'&')+'dms-app-retry=1'+fragment;copy.setAttribute('fetchpriority','high');
      for(i=0;i<names.length;i++){value=pending.getAttribute(names[i]);if(value!==null)copy.setAttribute(names[i],value);}
      if(pending.nonce)copy.nonce=pending.nonce;
      pending.parentNode.insertBefore(copy,pending.nextSibling);
    }
    function resource(event){
      var node=event.target;if(!node||node.tagName!=='SCRIPT'||node.id!=='dmsAppRuntime'||node!==doc.getElementById('dmsAppRuntime')||win.DMSAppExecutionStarted===true)return;
      pending=node;retry();
    }
    doc.addEventListener('error',resource,true);doc.addEventListener('load',resource,true);
    doc.addEventListener('DOMContentLoaded',function(){ready=true;retry();});
    win.addEventListener('pagehide',function(event){stopped=true;if(!event.persisted)pending=null;});
    win.addEventListener('pageshow',function(){stopped=false;retry();});
  })(window,document);
