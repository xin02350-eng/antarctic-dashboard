/* Optical chart treatment. Labels, observations, units and numeric scales are never rewritten. */
(function(root,factory){const api=factory(root.ExpeditionData);if(typeof module==='object'&&module.exports)module.exports=api;else root.ExpeditionCharts=api;})(typeof window==='undefined'?globalThis:window,function(D){
  'use strict';
  // Field screens and compact context charts sit on dark scene backgrounds.
  const palette=Object.freeze({t:'#add9eb',j:'#add9eb',k:'#a4c6e0',h:'#a4c6e0',s:'#d6efff',l:'#d6efff',a:'#b6c9dd',v:'#aedacc',wind:'#9fcbe1',b:'#a5ccff',d:'#c3dbe8',soc:'#96dfdc'});
  const printInk=Object.freeze({t:'#116e80',j:'#156477',k:'#315d8c',h:'#315d8c',s:'#815628',l:'#815628',a:'#45568a',v:'#24618e',wind:'#526493',b:'#365574',d:'#475e73',power:'#146e62',soc:'#177e83'});
  const typeface='"Polar Sans","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const gradients=new WeakMap(),resizeJobs=new WeakMap();
  const color=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value)?value:'#b8d2df';
  const can=(ctx,names)=>ctx&&names.every(name=>typeof ctx[name]==='function');
  const finiteArea=area=>area&&['left','right','top','bottom'].every(key=>Number.isFinite(area[key]))&&area.right>area.left&&area.bottom>area.top;
  const clip=(ctx,area)=>{ctx.beginPath();ctx.rect(area.left,area.top,area.right-area.left,area.bottom-area.top);ctx.clip();};
  const maintenanceAfter=4*24*60*60*1000;
  const observedTime=value=>typeof value==='string'?Date.parse(value.trim().replace(' ','T')):NaN;
  const timelines=new WeakMap();
  function timeline(observations){
    const cached=timelines.get(observations);if(cached&&cached.length===observations.length)return cached;
    const timestamps=observations.map(row=>D?.timestamp?D.timestamp(row):observedTime(row?.time)),gaps=[];let previous=null;
    for(let i=0;i<observations.length;i++){
      const time=timestamps[i];if(!Number.isFinite(time))continue;
      if(previous&&time-previous.time>maintenanceAfter)gaps.push({from:previous.value,to:observations[i].time});
      previous={time,value:observations[i].time};
    }
    const result={timestamps,gaps,previous,length:observations.length};timelines.set(observations,result);return result;
  }
  // Input follows the chart's oldest-to-newest order. Reasons are project copy;
  // timestamps and the four-day threshold always come from actual records.
  function gapIntervals(observations,now=Date.now()){
    const cached=timeline(observations),gaps=cached.gaps.slice(),previous=cached.previous;
    if(previous&&now-previous.time>maintenanceAfter)gaps.push({from:previous.value,to:null});
    return gaps;
  }
  function gapSeries(observations,values,labels){
    const data=[],ticks=[],spans=[],times=[],timestamps=timeline(observations).timestamps;
    for(let i=0;i<observations.length;i++){
      if(i&&timestamps[i]-timestamps[i-1]>maintenanceAfter){
        const from=data.length-1;data.push(null);ticks.push('');times.push((timestamps[i-1]+timestamps[i])/2);spans.push({from,to:data.length});
      }
      data.push(values[i]);ticks.push(labels[i]);times.push(timestamps[i]);
    }
    return {data,labels:ticks,spans,times};
  }
  function gapBands(chart){
    const area=chart?.chartArea,settings=chart?.options?.plugins?.polarOptics,x=chart?.scales?.x;
    if(!finiteArea(area)||!settings?.gaps?.length||typeof x?.getPixelForValue!=='function')return [];
    let index=0;
    return settings.gaps.map(gap=>{
      let left,right;
      if(x.type==='linear'){left=x.getPixelForValue(observedTime(gap.from));right=gap.to?x.getPixelForValue(observedTime(gap.to)):area.right;}
      else if(gap.to){const span=settings.spans?.[index++];left=span?x.getPixelForValue(span.from):NaN;right=span?x.getPixelForValue(span.to):NaN;}
      else {left=area.right-16;right=area.right;}
      return {left:Math.max(area.left,left),right:Math.min(area.right,right)};
    });
  }
  function gapLabelPositions(bands,area){
    if(!finiteArea(area))return [];
    const placed=[];
    return bands.map(band=>{
      const width=Math.min(280,Math.max(220,band.right-band.left-16),area.right-area.left-12);
      const left=Math.max(area.left+6,Math.min((band.left+band.right-width)/2,area.right-width-6));
      let lane=0;
      while(placed.some(p=>p.lane===lane&&left<p.left+p.width+8&&left+width+8>p.left))lane++;
      const position={left,width,lane,top:area.top+8+Math.min(lane*72,Math.max(0,area.bottom-area.top-64))};
      placed.push(position);return position;
    });
  }
  function annotateGaps(canvas,gaps,language='zh',area,width,bands=[]){
    const plot=canvas?.parentElement,document=canvas?.ownerDocument;
    if(!plot||!document?.createElement)return;
    let note=Array.from(plot.children).find(node=>node.getAttribute('data-gap-chart')===canvas.id);
    const noteId=canvas.id+'-maintenance';
    // The main graph has a visible legend. Reuse it for assistive technology
    // instead of announcing a second copy of every missing interval.
    const legend=canvas.id==='signalChart'&&plot.nextElementSibling;
    if(gaps.length&&legend?.id==='signalGaps'){
      note?.remove();canvas.setAttribute?.('aria-describedby',legend.id);return;
    }
    if(!gaps.length){note?.remove();if([noteId,'signalGaps'].includes(canvas.getAttribute?.('aria-describedby')))canvas.removeAttribute('aria-describedby');return;}
    if(!note){
      note=document.createElement('div');note.className='chart-maintenance';note.setAttribute('role','note');note.setAttribute('data-gap-chart',canvas.id);
      note.id=noteId;plot.appendChild(note);
    }
    canvas.setAttribute?.('aria-describedby',noteId);
    const period=value=>String(value).slice(0,10);
    const positions=gapLabelPositions(bands,area);
    while(note.children.length>gaps.length)note.lastElementChild.remove();
    for(let i=0;i<gaps.length;i++){
      const gap=gaps[i];let label=note.children[i];
      if(!label){label=document.createElement('div');label.className='chart-maintenance-period';note.appendChild(label);}
      const text=(gap.reason||(language==='en'?'Observation gap':'采集间断'))+'\n'+period(gap.from)+' — '+(gap.to?period(gap.to):language==='en'?'present':'至今');
      if(label.textContent!==text)label.textContent=text;
      label.setAttribute('data-gap-from',period(gap.from));label.setAttribute('data-gap-to',gap.to?period(gap.to):'present');
      const position=positions[i];
      if(position){label.style.left=position.left+'px';label.style.top=position.top+'px';label.style.width=position.width+'px';}
    }
  }
  function shadeGaps(chart){
    const area=chart?.chartArea,ctx=chart?.ctx,settings=chart?.options?.plugins?.polarOptics,x=chart?.scales?.x;
    if(!settings?.gaps?.length||!finiteArea(area)||typeof x?.getPixelForValue!=='function'||!can(ctx,['save','restore','beginPath','rect','clip','fillRect','moveTo','lineTo','stroke','setLineDash']))return;
    const bands=gapBands(chart),paper=settings.paper;
    ctx.save();
    try{
      clip(ctx,area);ctx.fillStyle=paper?'#728cce18':'#b5c6ee16';ctx.lineWidth=1;
      for(const {left,right} of bands){
        if(!Number.isFinite(left)||!Number.isFinite(right))continue;
        ctx.fillRect(left,area.top,Math.max(2,right-left),area.bottom-area.top);
        // Hatching keeps missing time distinct from the area under an observation curve.
        if(right-left>12){
          ctx.save();clip(ctx,{left,right,top:area.top,bottom:area.bottom});
          const height=area.bottom-area.top;
          ctx.beginPath();ctx.strokeStyle=paper?'#5c72a923':'#b5c6ee24';ctx.setLineDash([]);
          for(let x=left-height;x<right;x+=13){ctx.moveTo(x,area.bottom);ctx.lineTo(x+height,area.top);}
          ctx.stroke();ctx.restore();
        }
        ctx.strokeStyle=paper?'#526eabb0':'#b5c6eeb0';ctx.setLineDash([4,4]);
        ctx.beginPath();ctx.moveTo(left,area.top);ctx.lineTo(left,area.bottom);ctx.moveTo(right,area.top);ctx.lineTo(right,area.bottom);ctx.stroke();
      }
    }finally{ctx.restore();}
  }
  function fill(context,lineColor,mini=false){
    const ink=color(lineColor),chart=context&&context.chart,ctx=chart&&chart.ctx,area=chart&&chart.chartArea;
    if(!area||!Number.isFinite(area.top)||!Number.isFinite(area.bottom)||area.bottom<=area.top||!can(ctx,['createLinearGradient']))return ink+'10';
    // The scriptable fill runs repeatedly during hover. Reuse its optical layer until the plot resizes.
    let cached=gradients.get(chart);
    const dpr=Number.isFinite(chart.currentDevicePixelRatio)&&chart.currentDevicePixelRatio>0?chart.currentDevicePixelRatio:1;
    const key=[area.top,area.bottom,dpr,ink,mini?1:0].join(':');
    if(cached&&cached.ctx===ctx&&cached.key===key)return cached.value;
    const value=ctx.createLinearGradient(0,area.top,0,area.bottom);
    if(!value||typeof value.addColorStop!=='function')return ink+'10';
    value.addColorStop(0,ink+(mini?'2b':'35'));value.addColorStop(.55,ink+(mini?'0a':'12'));value.addColorStop(1,ink+'00');
    cached={ctx,key,value};gradients.set(chart,cached);return value;
  }
  function configure(config,channelKey,mini=false){
    if(!config||typeof config!=='object')return config;
    const mobile=!mini&&typeof window==='object'&&!!(window.ExpeditionClient?.mobile||window.document?.documentElement?.getAttribute('data-client')==='mobile');
    const compact=mobile&&window.innerHeight>0&&window.innerHeight<540;
    const paper=!mini&&!mobile,swatches=paper?printInk:palette;
    const datasets=config.data?.datasets||[],paired=!mini&&!!datasets[1];
    const ink=paired&&paper?'#215985':mini&&typeof window==='object'&&!window.ExpeditionClient?.mobile?'#356784':swatches[channelKey]||swatches.t;
    for(const [index,dataset] of datasets.entries()){
      if(!dataset||typeof dataset!=='object')continue;
      const reference=paired&&index===1,stroke=reference?(paper?'#9d542e':'#ffc593'):ink;
      Object.assign(dataset,{borderColor:stroke,backgroundColor:paper||paired?stroke:context=>fill(context,ink,mini),borderWidth:mini?1.4:reference?1.6:paper?2:1.9,borderCapStyle:'round',borderJoinStyle:'round',pointRadius:0,pointHoverRadius:mini?0:3.5,pointHoverBackgroundColor:paper?'#fff':'#07131f',pointHoverBorderColor:paper||paired?stroke:'#edf6fc',pointHoverBorderWidth:1.8,pointHitRadius:12});
      // Joining measurements directly avoids spline overshoot. No baseline fill
      // suggests a physical zero where the visible y axis starts above/below it.
      if(paper||paired){dataset.tension=0;dataset.fill=false;}
      if(paired){dataset.borderDash=reference?[5,4]:[];dataset.spanGaps=false;}
    }
    const options=config.options||(config.options={});
    options.animation=false;options.responsive=true;options.maintainAspectRatio=false;
    options.resizeDelay=120;
    options.devicePixelRatio=()=>Math.max(1,Math.min(mini?1.25:1.5,Number(typeof window==='object'?window.devicePixelRatio:1)||1));
    // Miniatures are buttons, not eleven extra hover surfaces. Their parent
    // remains clickable and keyboard-accessible without Chart pointer work.
    if(mini)options.events=[];
    const layout=options.layout||(options.layout={});
    layout.padding={top:mini?2:compact?6:8,right:mini?2:7,bottom:0,left:0};
    const plugins=options.plugins||(options.plugins={});
    const optics=plugins.polarOptics||(plugins.polarOptics={});
    optics.paper=paper;
    if(optics.periods?.length||optics.nextPhase)layout.padding.top=optics.periods?.length&&optics.nextPhase?57:32;
    const tooltip=plugins.tooltip||(plugins.tooltip={});
    Object.assign(tooltip,{enabled:!mini,backgroundColor:'#081925fa',titleColor:'#a8c0d1',bodyColor:'#edf6fc',padding:{top:11,right:14,bottom:12,left:14},cornerRadius:4,borderColor:ink+'66',borderWidth:1,displayColors:false,caretSize:0,caretPadding:14,bodySpacing:6,titleMarginBottom:7,titleFont:{family:typeface,size:mobile?13:12,weight:'normal'},bodyFont:{family:typeface,size:mobile?14:13,weight:'600'}});
    if(paper)Object.assign(tooltip,{backgroundColor:'#142c40f7',titleColor:'#ccdeea',bodyColor:'#ffffff',borderColor:'#142c40',cornerRadius:3});
    if(paired){
      // Both traces use the same ordered sample indices. Use each row's own raw
      // value and caption; a missing value must not inherit its neighbour's unit or time.
      const callbacks=tooltip.callbacks||(tooltip.callbacks={});
      callbacks.label=item=>{
        if(!Number.isFinite(item.raw))return '';
        const label=item.dataset.label||'',split=label.indexOf(' / ');
        const name=split<0?label:label.slice(0,split),unit=split<0?'':label.slice(split+3);
        return name+'   '+item.raw+(unit?' '+unit:'');
      };
      callbacks.labelColor=item=>({backgroundColor:item.dataset.borderColor,borderColor:item.dataset.borderColor,borderWidth:0});
      Object.assign(tooltip,{displayColors:true,boxWidth:9,boxHeight:9,boxPadding:6});
      if(paper)Object.assign(tooltip,{backgroundColor:'#fffffff7',borderColor:'#9fadb9',bodyColor:'#142c40',titleColor:'#425d70'});
    }
    const scales=options.scales||(options.scales={});
    for(const key of ['x','y']){
      const scale=scales[key]||(scales[key]={});scale.display=!mini;
      const grid=scale.grid||(scale.grid={});
      // A zero reference is stronger only when the existing numeric scale actually contains it.
      Object.assign(grid,{color:key==='y'?context=>context?.tick?.value===0?'#b2dceb42':'#adcfe624':'#adcfe613',drawTicks:false});
      const border=scale.border||(scale.border={});border.display=false;
      const title=scale.title||(scale.title={});
      Object.assign(title,{display:!mini&&!!title.text,color:'#c0d7e4',padding:{top:compact?6:8,bottom:compact?6:8},font:{family:typeface,size:mobile?13:12,weight:'normal',lineHeight:1.4}});
      const ticks=scale.ticks||(scale.ticks={});
      Object.assign(ticks,{color:'#a6bfd0',padding:mobile?8:10,sampleSize:24,font:{family:typeface,size:mobile?12:11,weight:'normal'}});
      if(paper){
        // A quiet rectangular coordinate frame with a stronger zero reference.
        scale.alignToPixels=true;
        Object.assign(grid,{drawTicks:true,tickLength:4,tickWidth:1,tickColor:'#8b9fad',
          color:key==='y'?context=>context?.tick?.value===0?'#9aacb9':'#dce4e9':'#e9eef2'});
        Object.assign(border,{display:true,width:1,color:'#92a5b3'});
        title.color='#314b60';title.font.weight=500;
        ticks.color='#425d70';ticks.font.weight=500;
      }
      // Keep labels readable in the short landscape viewport without altering data or axis names.
      if(compact)ticks.maxTicksLimit=Math.min(Number(ticks.maxTicksLimit)||4,4);
      if(mobile&&key==='x'){
        ticks.autoSkipPadding=Math.max(Number(ticks.autoSkipPadding)||0,14);
        if(window.innerWidth>0&&window.innerWidth<=800)ticks.maxTicksLimit=Math.min(Number(ticks.maxTicksLimit)||4,window.innerWidth<=640?2:3);
      }
    }
    return config;
  }
  function drawPeriods(chart){
    const periods=chart.options?.plugins?.polarOptics?.periods,area=chart.chartArea,axis=chart.scales?.x,ctx=chart.ctx;
    const next=chart.options?.plugins?.polarOptics?.nextPhase;
    if(!finiteArea(area)||(!next&&!periods?.length))return;
    ctx.save();
    try{
      ctx.font='500 12px '+typeface;
      ctx.textBaseline='middle';ctx.textAlign='center';
      if(next){
        const y=area.top-(periods?.length?50:25);
        const width=Math.min(area.right-area.left,ctx.measureText(next).width+26);
        const left=area.right-width;
        ctx.fillStyle='#e1e6f7';
        ctx.fillRect(left,y,width,21);
        ctx.fillStyle='#344c78';
        ctx.fillText(next,left+width/2,y+11,width-12);
        ctx.fillStyle='#627ba9';
        ctx.fillRect(area.right-2,y,2,area.top-y-4);
      }
      if(!periods?.length||axis?.type!=='linear')return;
      for(const [index,period] of periods.entries()){
        const x=Math.max(area.left,axis.getPixelForValue(period.from)),end=Math.min(area.right,axis.getPixelForValue(period.to));
        if(end<=x)continue;
        ctx.fillStyle=index%2?'#bfdfe3':'#dfebf2';
        ctx.fillRect(x,area.top-24,Math.max(0,end-x-1),20);
        const label=end-x>ctx.measureText(period.label).width+9?period.label:period.short;
        if(label&&end-x>ctx.measureText(label).width+3){
          ctx.fillStyle='#21445c';ctx.fillText(label,(x+end)/2,area.top-14);
        }
        if(x>area.left+1){
          ctx.setLineDash([3,4]);ctx.strokeStyle='#496c894d';ctx.lineWidth=1;
          ctx.beginPath();ctx.moveTo(x,area.top);ctx.lineTo(x,area.bottom);ctx.stroke();
        }
      }
    }finally{ctx.restore();}
  }
  function finish(mini=false){return {id:'polarOptics',beforeDatasetsDraw(chart){if(!mini){drawPeriods(chart);shadeGaps(chart);}},afterDraw(chart){
    if(mini)return;
    const settings=chart?.options?.plugins?.polarOptics;
    annotateGaps(chart?.canvas,settings?.gaps||[],settings?.language||'zh',chart?.chartArea,chart?.width,gapBands(chart));
  },beforeInit(chart){
    if(typeof chart?._doResize!=='function'||typeof chart.update!=='function')return;
    // Chart.js 4.4.1 leaves its private resize debounce alive after destroy().
    // Own that timer from before the first resize, and release it with the canvas.
    const state={timer:null,stopped:false},delay=Math.max(0,Number(chart.options?.resizeDelay)||0);
    resizeJobs.set(chart,state);
    chart._doResize=mode=>{
      if(state.stopped)return 0;
      clearTimeout(state.timer);
      if(delay)state.timer=setTimeout(()=>{state.timer=null;if(!state.stopped)chart.update(mode);},delay);
      else chart.update(mode);
      return delay;
    };
  },beforeDestroy(chart){
    const state=resizeJobs.get(chart);
    if(!state)return;
    state.stopped=true;clearTimeout(state.timer);resizeJobs.delete(chart);
  },afterDatasetsDraw(chart){
    const ctx=chart&&chart.ctx,area=chart&&chart.chartArea;
    if(!finiteArea(area)||!can(ctx,['save','restore','beginPath','rect','clip','arc','fill','stroke']))return;
    const datasets=chart.data?.datasets;if(!datasets||typeof chart.getDatasetMeta!=='function')return;
    const dataset=datasets[0],meta=chart.getDatasetMeta(0);
    if(!dataset||dataset.hidden||!meta||meta.hidden)return;
    const paper=chart.options?.plugins?.polarOptics?.paper;
    const samples=dataset.data,tail=meta.data&&meta.data[meta.data.length-1],last=samples&&samples[samples.length-1];
    // Never search backwards for a point: a missing final sample must remain visibly missing.
    if(tail&&!tail.skip&&Number.isFinite(last)){
      const position=typeof tail.getProps==='function'?tail.getProps(['x','y'],true):tail;
      const x=position?.x,y=position?.y;
      if(Number.isFinite(x)&&Number.isFinite(y)&&x>=area.left&&x<=area.right&&y>=area.top&&y<=area.bottom){
        const ink=color(dataset.borderColor);ctx.save();
        try{
          // The newest sample normally sits exactly on the plot boundary.
          // Let its marker extend into the existing padding without moving the data.
          ctx.shadowBlur=0;
          if(!mini){ctx.fillStyle=paper?'#fff':'#07131f';ctx.strokeStyle=ink;ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.stroke();}
          ctx.fillStyle=mini||paper?ink:'#edf6fc';ctx.beginPath();ctx.arc(x,y,mini?1.4:1.8,0,Math.PI*2);ctx.fill();
        }finally{ctx.restore();}
      }
    }
    if(mini||typeof chart.getActiveElements!=='function'||!can(ctx,['moveTo','lineTo','setLineDash']))return;
    const active=chart.getActiveElements();if(!Array.isArray(active))return;
    const item=active.find(item=>{
      const index=item?.datasetIndex??0,series=datasets[index],point=item?.element;
      if(!Number.isInteger(index)||index<0||!Number.isInteger(item?.index)||item.index<0||!point||point.skip||series?.hidden||!Number.isFinite(series?.data?.[item.index]))return false;
      const seriesMeta=index===0?meta:chart.getDatasetMeta(index);
      return !!seriesMeta&&!seriesMeta.hidden;
    });
    if(!item)return;
    const x=item.element.x,y=item.element.y;
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<area.left||x>area.right||y<area.top||y>area.bottom)return;
    const dpr=Number.isFinite(chart.currentDevicePixelRatio)&&chart.currentDevicePixelRatio>0?chart.currentDevicePixelRatio:1;
    const opticalX=(Math.round(x*dpr)+.5)/dpr,opticalY=(Math.round(y*dpr)+.5)/dpr;
    ctx.save();
    try{
      clip(ctx,area);ctx.shadowBlur=0;ctx.lineWidth=1/dpr;ctx.strokeStyle=paper?'#3e617bb8':'#9be9f29c';ctx.setLineDash([3,4]);
      // A small aperture keeps the real observation unobscured instead of drawing a cross over it.
      const gap=7;
      ctx.beginPath();
      if(opticalY-gap>area.top){ctx.moveTo(opticalX,area.top);ctx.lineTo(opticalX,opticalY-gap);}
      if(opticalY+gap<area.bottom){ctx.moveTo(opticalX,opticalY+gap);ctx.lineTo(opticalX,area.bottom);}
      ctx.stroke();
      ctx.strokeStyle=paper?'#3e617b85':'#9be9f264';ctx.beginPath();
      if(opticalX-gap>area.left){ctx.moveTo(area.left,opticalY);ctx.lineTo(opticalX-gap,opticalY);}
      ctx.stroke();
      // Solid registration ticks are one physical pixel, including on high-DPI displays.
      ctx.setLineDash([]);ctx.strokeStyle=paper?'#215985':'#9eeefa';ctx.beginPath();ctx.moveTo(opticalX,area.bottom-5);ctx.lineTo(opticalX,area.bottom);ctx.moveTo(area.left,opticalY);ctx.lineTo(area.left+5,opticalY);ctx.stroke();
    }finally{ctx.restore();}
  }};}
  return {fill,finish,configure,typeface,palette,gapIntervals,gapSeries,annotateGaps,gapBands,gapLabelPositions};
});
