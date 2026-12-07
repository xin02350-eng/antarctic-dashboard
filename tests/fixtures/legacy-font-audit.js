(function(){
  'use strict';
  let generation=0;
  async function capture(){
    const revision=++generation;void document.body.offsetWidth;
    try{await document.fonts.ready;}catch(error){}
    const nodes=[...document.querySelectorAll('.hero h1 em,.brand h1,.manifesto p')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
    const entries=nodes.map(element=>{const s=getComputedStyle(element),r=element.getBoundingClientRect();return {text:element.textContent.trim().replace(/\s+/g,' '),family:s.fontFamily,weight:s.fontWeight,size:s.fontSize,style:s.fontStyle,spacing:s.letterSpacing,width:r.width,height:r.height};});
    for(const e of entries)try{await document.fonts.load(e.style+' '+e.weight+' '+e.size+' '+e.family,e.text);}catch(error){}
    if(revision!==generation)return;
    const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=Math.max(600,entries.length*160);const context=canvas.getContext('2d',{willReadFrequently:true});context.fillStyle='#000';context.fillRect(0,0,canvas.width,canvas.height);context.fillStyle='#fff';context.textBaseline='top';
    entries.forEach((e,i)=>{context.font=e.style+' '+e.weight+' '+e.size+' '+e.family;if('letterSpacing' in context)context.letterSpacing=e.spacing==='normal'?'0px':e.spacing;context.fillText(e.text,10,i*160+5);});
    const bytes=context.getImageData(0,0,canvas.width,canvas.height).data,digest=await crypto.subtle.digest('SHA-256',bytes);if(revision!==generation)return;
    let output=document.getElementById('legacyFontAudit');if(!output){output=document.createElement('script');output.type='application/json';output.id='legacyFontAudit';document.body.appendChild(output);}
    const language=document.documentElement.dataset.lang||document.documentElement.lang;
    output.dataset.ready='true';output.dataset.language=language;output.textContent=JSON.stringify({language,entries,hash:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join(''),fontSheet:document.getElementById('legacyFonts')?.href,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight})),resources:performance.getEntriesByType('resource').filter(e=>e.initiatorType==='css'||e.name.endsWith('.woff2')).map(e=>({name:e.name,end:e.responseEnd,transfer:e.transferSize}))});
  }
  window.addEventListener('load',capture);
  document.addEventListener('click',event=>{if(event.target.closest('.lang-switch'))requestAnimationFrame(capture);},true);
})();
