/* Desktop application: route-driven views and explicit lifecycle ownership. */
(function () {
  'use strict';
  const client=window.ExpeditionClient;
  // Desktop uses scene particles and composited snow tiles, without a second full-screen canvas.
  if(!client?.mobile)window.ExpeditionAtmosphere?.destroy?.();
  const clientQuery=client?.mobile?'&client=mobile':new URLSearchParams(location.search).get('client')==='desktop'?'&client=desktop':'';
  let viewRoot=null;
  let headerState=null;
  const D=window.ExpeditionData, globalIds=new Set(['view','content','appHeader','appFooter','stationSelect','clock','recordWorkspace','telemetryData','mapStyle']);
  const $=id=>globalIds.has(id)?document.getElementById(id):viewRoot?.querySelector('#'+id);
  const viewQuery=selector=>viewRoot?.querySelector(selector);
  const views=['dashboard','network','location','sensors','telemetry','calendar','hardware','analysis','globe','download','evolution'];
  const labels={calendar:['观测日历','Calendar'],evolution:['设备演进','Evolution'],dashboard:['任务现场','Mission'],network:['观测网络','Network'],location:['节点定位','Location'],sensors:['观测曲线','Trends'],telemetry:['观测档案','Records'],hardware:['实物展示','Instruments'],analysis:['数据分析','Analysis'],globe:['全球视野','Globe'],download:['客户端','Client']};
  let lang='zh';try{lang=localStorage.getItem('anx-lang')==='en'?'en':'zh';}catch(e){}
  let active='dashboard', station='a01', channel=null, compareKey=null, range='100', photo=0, deviceView='photos', instrumentSeen=false;
  let rows=[],status='loading',generation=0,controller,charts=[],map, networkRows={}, refreshing=false,paintFrame,earthObserver,fieldObserver;
  let tableRenderJob=null;
  let renderedView=null,chartRenderJob=null,chartRenderGeneration=0;
  const chartStates=new WeakMap();
  let selectedDay=null;
  const historyBook=window.InstrumentHistory;
  let activeVersion=2,activeTrial=null,activePhoto=3,stationExpanded=false;
  const localize=pair=>pair[lang==='zh'?0:1];
  const scenePreparations=new WeakMap();let sceneIntentGeneration=0;
  const trendSlices=new WeakMap(),chartTimelines=new WeakMap();
  const presentation=window.PresentationPreload?.create(window,()=>station);
  const t=(zh,en)=>lang==='zh'?zh:en;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=(v,d=1)=>D.valid(v)?Number(v).toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
  const date=(v,full=false)=>v?esc(String(v).replace('T',' ').slice(0,full?19:16)):'—';
  const url=(view,node=station)=>'./expedition.html?view='+view+'&station='+node+clientQuery;
  const link=(view,text,cls='')=>`<a class="${cls}" href="${url(view)}" data-route="${view}">${text}</a>`;
  const pageNames={calendar:['观测日历','Observation calendar'],evolution:['设备演进','Instrument evolution'],sensors:['观测曲线','Observation series'],telemetry:['观测档案','Records'],network:['观测网络','Network'],location:['节点定位','Location'],hardware:['实物展示','Instruments'],analysis:['数据分析','Analysis'],globe:['全球视野','Global view']};
  const title=()=>`<header class="page-title"><div><h1>${pageNames[active][lang==='zh'?0:1]}</h1></div>${active==='analysis'?phaseStatus():''}</header>`;
  const note=()=> status==='error'?t('数据读取失败，请重试','Data unavailable — retry'):status==='loading'?t('读取观测记录…','Loading observations…'):client?.offline(station)?t('离线快照 · 非实时','Offline snapshot · Not live'):({empty:t('等待首组观测','Awaiting first observation'),historical:t('历史观测数据','Historical observations'),updated:t('最近已更新','Recently updated')})[!rows.length?'empty':Date.now()-D.time(rows[0].time)>86400000?'historical':'updated'];
  function fieldPause(){
    const phase=historyBook.currentTrial(station);
    return !!(phase&&status==='ready'&&rows.length&&rows[0].time.slice(0,10)==='2026-12-26'&&!client?.offline(station));
  }
  function phaseCaption(phase){return localize(phase.label)+' · '+localize(phase.title);}
  function phaseStatus(){
    const phase=historyBook.currentTrial(station);
    if(!phase)return '';
    const paused=fieldPause()&&(['sensors','telemetry'].includes(active)||active==='dashboard'&&client?.mobile);
    const text=phaseCaption(phase)+(paused?t('，数据暂停更新',', updates paused'):'');
    return `<a class="data-badge field-status" href="${url('evolution')}&amp;phase=${phase.id}" data-route="evolution" data-phase="${phase.id}"><i></i>${esc(text)}</a>`;
  }
  const badge=()=>status==='ready'&&rows.length&&!client?.offline(station)&&phaseStatus()||`<span class="data-badge ${status==='error'?'error':status!=='ready'||!rows.length?'waiting':client?.offline(station)||Date.now()-D.time(rows[0].time)>86400000?'history':''}"><i></i>${note()}</span>`;
  const metric=(name,value,unit='',small='')=>`<div class="metric"><span>${name}</span><strong>${value}<small>${unit}</small></strong>${small?`<p>${small}</p>`:''}</div>`;
  function header() {
    const headerNode=$('appHeader'),footerNode=$('appFooter'),key=[active,station,lang,clientQuery,!!client?.mobile].join('|');
    // Observation updates do not change this chrome. Preserve desktop controls
    // while keeping the existing mobile refresh and navigation-rail behavior.
    if(client?.mobile||!headerState||headerState.key!==key||headerState.header!==headerNode||headerState.footer!==footerNode){
      const navItem=(v,i)=>`<a href="${url(v)}" data-route="${v}" ${active===v||(v==='network'&&active==='location')?'aria-current="page"':''}><span class="nav-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span>${labels[v][lang==='zh'?0:1]}</span><span class="nav-arrow" aria-hidden="true">→</span></a>`;
      $('appHeader').innerHTML=`<div class="navigation-rail"><a class="wordmark" href="${url('dashboard')}" data-route="dashboard"><b>DMS<span>POLAR SYSTEMS</span></b></a><nav class="primary-nav" aria-label="${t('主导航','Main navigation')}">${['dashboard','network','sensors','telemetry','calendar','analysis','hardware','evolution'].map(navItem).join('')}</nav><div class="header-end"><label class="station-select"><span class="sr-only">${t('观测节点','Observation node')}</span><select id="stationSelect">${['a01','a02','a03'].map(s=>`<option value="${s}" ${s===station?'selected':''}>DMS–${s.toUpperCase()}</option>`).join('')}</select></label><button class="language" data-action="language" aria-label="${t('Switch to English','切换中文')}">${t('EN','中')}</button></div></div>`;
      $('appFooter').innerHTML=`<span>DMS / POLAR</span><div>${link('globe',t('全球视野','Global view'))}${link('download',t('客户端下载','Download app'))}<a href="${client?.mobile?'./field-frame.html?profile=instrument&client=mobile&lang='+lang+'&station='+station:'./observatory.html?station='+station}">${t('沉浸现场','Immersive field')} →</a></div><time id="clock"></time>`;
      $('stationSelect').addEventListener('change',e=>navigate(active,e.target.value));
      headerState={key,header:headerNode,footer:footerNode};
    }
    document.title=`${labels[active][lang==='zh'?0:1]} / DMS`;
    document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.documentElement.dataset.lang=lang;
    document.body.dataset.view=active;
    keepMobileNavigationVisible();
  }
  function keepMobileNavigationVisible(){
    if(!client?.mobile)return;
    const nav=$('appHeader').querySelector('.primary-nav');
    if(!nav)return;
    const width=nav.clientWidth,limit=nav.scrollWidth-width;
    if(width<=0||limit<=0)return;
    const selected=nav.querySelector('[aria-current="page"]');
    if(!selected)return;
    // Move only the overflowing rail, never the document or scene beneath it.
    const current=nav.scrollLeft,rail=nav.getBoundingClientRect(),item=selected.getBoundingClientRect();
    const left=rail.left+nav.clientLeft,right=left+width;
    const delta=item.right-item.left>width||item.left<left?item.left-left:item.right>right?item.right-right:0;
    if(!delta)return;
    const next=Math.max(0,Math.min(limit,current+delta));
    if(next!==current)nav.scrollLeft=next;
  }
  function scene(profile='instrument',hidden=false) {return `<iframe class="field-frame"${hidden?' hidden':''} title="${t('原创极地监测装置交互场景','Interactive polar instrument scene')}" src="./field-frame.html?station=${station}&lang=${lang}&profile=${profile}${clientQuery}&v=20261226zc" loading="eager"></iframe>`;}
  function earthScene(){return `<iframe class="earth-frame" title="${t('三维地球，可旋转与缩放','Interactive globe, rotate and zoom')}" src="./globe-frame.html?lang=${lang}${clientQuery}&v=20261226zf" loading="eager"></iframe>`;}
  function orbitalNetwork(){return `${earthScene()}<div class="orbital-copy"><div class="orbital-heading"><h1>${t('观测<em>网络</em>','Observation<em>network</em>')}</h1></div><div class="orbital-actions">${link('location',t('测站地图','Station map')+' →','solid-link')}</div><small>${t('南京 → 哈尔滨 → 南极','Nanjing → Harbin → Antarctica')}</small></div>`;}
  // A compact trace of recent measured values. Missing observations and time
  // gaps break the line. The chart workspace owns the full interactive series.
  function trace(key){
    const points=rows.slice(0,32).reverse(),values=points.map(point=>D.valid(point[key])?Number(point[key]):null);
    const measured=values.filter(value=>value!==null);if(measured.length<2)return '';
    const low=Math.min(...measured),high=Math.max(...measured),span=high-low;
    const start=D.timestamp(points[0]),duration=D.timestamp(points[points.length-1])-start;
    let path='',last,previous;
    values.forEach((value,i)=>{
      if(value===null){previous=null;last=null;return;}
      const x=2+92*(duration>0?(D.timestamp(points[i])-start)/duration:i/(values.length-1)),y=span?23-(value-low)*19/span:13.5;
      const join=previous&&D.timestamp(points[i])-D.timestamp(previous)<=4*86400000;
      path+=(join?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);previous=points[i];last={x,y};
    });
    return `<svg class="observation-trace" aria-hidden="true" viewBox="0 0 98 27" fill="none"><path d="${path}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>${last?`<circle cx="${last.x}" cy="${last.y}" r="2" fill="currentColor"/>`:''}</svg>`;
  }
  function summaryToggle(){
    return `<button type="button" class="station-toggle" data-action="station-details" aria-expanded="${stationExpanded}" aria-controls="stationDetails">${lang==='zh'?(stationExpanded?'收起':'详情'):(stationExpanded?'Less':'Details')}<span aria-hidden="true"></span></button>`;
  }
  function fieldStrip(definitions,latest){
    const fields=[[2,2],[7,2],[6,3]];
    return `<div class="field-strip">
      <header class="strip-header"><h2>${typeof fieldPause==='function'&&fieldPause()?t('数据暂停更新','Updates paused'):t('最新观测','Latest observations')}</h2>${summaryToggle()}<div>${badge()}<time>${date(latest.time,true)}</time></div></header>
      <div class="strip-readings">${fields.map(([i,precision])=>{
        const c=definitions[i];
        return `<a class="strip-reading" href="${url('sensors')}&amp;sensor=${c.key}" data-route="sensors" data-sensor="${c.key}"><span>${c[lang]}</span><div><strong>${n(latest[c.key],precision)}<small>${c.unit}</small></strong>${trace(c.key)}</div></a>`;
      }).join('')}</div></div>`;
  }
  function revisionLink(label,cls=''){
    return link('evolution',label+' →','revision-link '+cls);
  }
  function revisionDetail(version){
    const drawings=['radio','solar','pcb','modular'];
    const illustration=[
      t('面包板与外接传感器','Breadboard and sensors'),
      t('光伏板','Solar panel'),
      t('PCB 布局示意','PCB layout'),
      t('模块更换构想','Module exchange concept')
    ][activeVersion];
    const features=version.events.filter(([stamp])=>stamp.length===2);
    const timeline=version.events.filter(([stamp])=>stamp.length!==2);
    const overview=features.length?`<div class="revision-features">${features.map(([num,name,description])=>
      `<div><strong><span>${num}</span>${localize(name)}</strong><p>${localize(description)}</p></div>`).join('')}</div>`:'';
    const events=timeline.length?`<ol class="revision-notes">${timeline.map(([stamp,title,detail])=>`
      <li><div><span>${stamp}</span><strong>${localize(title)}</strong></div><p>${localize(detail)}</p></li>`).join('')}</ol>`:'';
    return `<div class="revision-copy"><div class="revision-description"><p>${localize(version.text)}</p></div>${overview}${events}</div>
      <figure class="revision-study">
        <img width="520" height="360" src="./assets/hardware/revision-studies.svg?v=13#${drawings[activeVersion]}" alt="${localize(version.name)} · ${illustration}">
        <figcaption>${version.id} &nbsp; / &nbsp; ${illustration}</figcaption>
      </figure>`;
  }
  function versionRail(){
    return `<section class="revision-rail">
      <header><div><span class="research-index">01 / DEVELOPMENT</span><h1>${t('设备演进','Instrument evolution')}</h1></div></header>
      <div class="revision-steps">${historyBook.versions.map((v,i)=>`<button type="button" data-revision="${i}" aria-pressed="${activeVersion===i}"><span>${v.id}</span><strong>${localize(v.name)}</strong><small>${localize(v.date)}</small></button>`).join('')}</div>
      <div class="revision-abstract" aria-live="polite">${revisionDetail(historyBook.versions[activeVersion])}</div>
    </section>`;
  }
  function trialData(){
    if(station!=='a01'||status!=='ready')return [];
    return D.isSnapshot(rows)?D.summary(rows,station).trials||[]:historyBook.summarize(rows,station);
  }
  function temperatureTrace(summary){
    const samples=summary?.dailyLows;
    if(!Array.isArray(samples)||samples.length<2||!Number.isFinite(summary.low?.value))return '';
    const points=samples.filter(pair=>Array.isArray(pair)&&/^\d{4}-\d\d-\d\d$/.test(pair[0])&&Number.isFinite(pair[1]));
    if(points.length<2)return '';
    const times=points.map(([day])=>Date.parse(day+'T00:00:00Z')/86400000);
    const start=times[0],span=times[times.length-1]-start;
    if(!Number.isFinite(span)||span<=0||times.some((d,i)=>!Number.isFinite(d)||(i&&d<=times[i-1])))return '';
    const low=summary.low.value,high=Math.max(...points.map(pair=>pair[1]));
    const coords=points.map(([,v],i)=>[4+332*(times[i]-start)/span,high===low?31:55-48*(v-low)/(high-low)]);
    const line=coords.map(([x,y],i)=>(i&&times[i]-times[i-1]===1?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join('');
    const isolated=coords.map(([x,y],i)=>times[i]-times[i-1]!==1&&times[i+1]-times[i]!==1?`<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor"/>`:'').join('');
    const mark=coords[points.findIndex(([day])=>day===summary.low.time.slice(0,10))];
    return `<div class="trial-plot">
      <div><span>${t('每日最低气温','Daily minimum temperature')}</span><strong>${n(low,2)} <small>°C</small></strong></div>
      <svg viewBox="0 0 340 62" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 7H336M4 31H336M4 55H336" stroke="currentColor" opacity=".19" stroke-dasharray="2 4"/>
        <path d="${line}" stroke="currentColor" stroke-width="1.75" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
        ${isolated}${mark?`<circle cx="${mark[0]}" cy="${mark[1]}" r="3.4" stroke="#fff" fill="#ac5f27"/>`:''}
      </svg>
      <div><time>${points[0][0].slice(5)}</time><span>${t('最低值','Minimum')} · ${date(summary.low.time).slice(5)}</span><time>${points[points.length-1][0].slice(5)}</time></div>
    </div>`;
  }
  function labRuns(){
    // Legacy site e5b1462ef, July 24–August 4. Its outside sensor was j.
    // Daily aggregates only; these records are separate from the current A01 feed.
    const days=historyBook.benchDays;
    const counts=days.reduce((s,d)=>s+d[1],0),valid=days.reduce((s,d)=>s+d[2],0);
    const low=Math.min(...days.map(d=>d[3]).filter(Number.isFinite));
    const temp=v=>Number.isFinite(v)?n(v,1):'—';
    return `<div class="lab-runs">
      <article><header><h3>${t('面包板原型 · 低温测试','Breadboard · Cold testing')}</h3><time>2026.07.24 – 08.04</time></header>
        <strong>${t('累计十余天','Over 10 days')}</strong>
        <p>${t('在实验室复现面包板原型，检查防潮封装、传感器采集与无线回传。低温箱试验中，444 条环境温度读数低于 −25 °C。','Cold-chamber tests checked moisture protection, sensing and radio transmission. There were 444 air temperature readings below −25 °C.')}</p>
        <details><summary>${t('每日记录','Daily log')} · ${counts}${t(' 条',' records')} &nbsp; / &nbsp; ${t('最低环境温度','Lowest air temperature')} ${temp(low)} °C</summary>
        <table><thead><tr>${[t('日期','Date'),t('记录数','Records'),t('温度读数','Readings'),t('最低 °C','Min °C'),t('最高 °C','Max °C')].map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead>
        <tbody>${days.map(([day,count,readings,min,max])=>`<tr><th scope="row">${day}</th><td>${count}</td><td>${readings}</td><td>${temp(min)}</td><td>${temp(max)}</td></tr>`).join('')}</tbody></table>
        <small>${t('共 '+valid+' 条环境温度读数，缺测以横线表示。',valid+' air temperature readings. Dashes indicate missing values.')}</small></details>
      </article>
      <article><header><h3>${t('PCB 原型 · 长期放电测试','PCB prototype · Discharge test')}</h3><time>2026.08.25 – 10.21</time></header>
        <strong>56.75 ${t('天','days')}</strong>
        <p>${t('实验室长测期间，环境温度最低达 −31.3 °C。结合任务电流和休眠时长，估算整机累计耗电量。','The lowest ambient reading was −31.3 °C. Task currents and sleep intervals were used to estimate total charge consumption.')}</p>
        <details><summary>${t('完整放电报告 15,079 条','15,079 discharge reports')} &nbsp; / &nbsp; ${t('估算耗电量','Estimated charge used')} 34.92 Ah</summary>
        <p>${t('8 月 25 日 10:34 至 10 月 21 日 04:31，按每轮任务的电流和时长积分，休眠电流按 18.005 mA 计。','From 25 Aug 10:34 to 21 Oct 04:31, each task’s current and duration were integrated with an assumed sleep current of 18.005 mA.')}</p></details>
      </article>
    </div>`;
  }
  function trialPanel(){
    if(station!=='a01')return `<section class="trial-report"><h2>${t('本站暂无试验记录','No trials for this station')}</h2><a class="revision-link" data-route="evolution" data-node="a01" href="${url('evolution','a01')}">${t('查看 A01 记录','See A01 records')} →</a></section>`;
    const byPeriod=trialData(),highlight=historyBook.periods.find(p=>p.id===activeTrial)||historyBook.currentTrial(station)||historyBook.periods[3];
    const selected=byPeriod.find(p=>p.id===highlight.id);
    const extra=[],plot=temperatureTrace(selected);
    if(selected?.total>selected?.n)extra.push(t('共 '+n(selected.total,0)+' 条记录，'+n(selected.total-selected.n,0)+' 条缺少电压或电流',n(selected.total,0)+' records, '+n(selected.total-selected.n,0)+' missing voltage or current'));
    if(!plot&&selected?.low&&Number.isFinite(selected.low.value))extra.push(t('最低环境温度 ','Lowest air temperature ')+n(selected.low.value,2)+' °C · '+date(selected.low.time));
    if(selected?.version)extra.push(esc(selected.version));
    const watts=x=>Number.isFinite(x)?n(x,3):'—';
    const chartUrl=url('sensors')+'&sensor=power&range=all';
    return `<section class="trial-report">
      <header class="research-heading"><div><span class="research-index">02 / 2026</span><h2>${t('试验与功率记录','Trials and power observations')}</h2></div>
      <a href="${chartUrl}" data-route="sensors" data-sensor="power" data-range="all" class="revision-link">${t('查看功率曲线','View power series')} →</a></header>
      ${labRuns()}
      <div class="trial-compose">
        <div class="trial-ledger">
          <div class="trial-head"><span>${t('时段','Period')}</span><span>${t('同期试验','Trial')}</span><span>${t('有效样本','Samples')}</span><span>${t('功率中位数','Median power')}</span></div>
          ${historyBook.periods.map(p=>{
            const summary=byPeriod.find(d=>d.id===p.id);
            return `<button type="button" class="trial-row" data-trial="${p.id}" aria-pressed="${highlight.id===p.id}">
              <span>${localize(p.label)}</span><strong>${localize(p.title)}${p.prototype?'<small>'+esc(p.prototype)+'</small>':''}</strong><span>${summary?n(summary.n,0):'—'}</span><b>${watts(summary?.median)}${summary?.n?' W':''}</b></button>`;
          }).join('')}
          <p class="trial-method">${t('仅统计同时记录电压和电流的样本。','Only samples with both voltage and current are included.')}</p>
        </div>
        <article class="trial-note" aria-live="polite">
          <header><h3>${localize(highlight.title)}</h3><span>2026 &nbsp; / &nbsp; ${localize(highlight.label)}</span></header>
          <p>${localize(highlight.detail)}</p>
          ${plot||(selected?.total===0?'<span class="trial-empty" aria-hidden="true"></span>':'')}
          ${extra.length?`<footer>${extra.join('<br>')}</footer>`:''}
        </article>
      </div>
    </section>`;
  }
  const fieldPhotos=[
    ['prototype-wiring.jpg','原型接线','Prototype wiring','逐一检查传感器接线、供电和无线回传。','Checking sensor wiring, power and radio telemetry.'],
    ['moisture-barrier.jpg','防潮封装','Moisture protection','用密封袋和干燥剂隔离水汽。','A sealed bag and desiccant limit moisture during cold testing.'],
    ['cold-chamber.jpg','低温箱测试','Chamber testing','降温后检查接线和传感器读数。','Checking connections and sensor readings inside the cold chamber.'],
    ['power-bench.png','功耗测试','Power testing','用示波器观察唤醒与发送过程，以 50 Hz 采集电压和电流。','Observing wake-up and transmission on an oscilloscope and sampling voltage and current at 50 Hz.']
  ];
  function labFocus(){
    const [src,zh,en,cn,eng]=fieldPhotos[activePhoto];
    return `<a class="lab-original" href="./assets/hardware/${src}" target="_blank" rel="noopener" aria-label="${t('查看原图','Open original')} · ${t(zh,en)}">
      <img src="./assets/hardware/${src}" alt="${t(zh,en)}" loading="lazy" decoding="async" fetchpriority="low">
      <span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 4h6v6m0-6-9 9M10 5H4v15h15v-6"/></svg></span>
    </a><figcaption><b>${t(zh,en)}</b><p>${t(cn,eng)}</p></figcaption>`;
  }
  function labPlates(){
    return `<section class="lab-plates"><header class="research-heading"><div><span class="research-index">04 / TESTING</span>
      <h2>${t('从接线到整机试验','From wiring to system tests')}</h2></div>${link('hardware',t('实物展示','Instruments')+' →','revision-link')}</header>
      <div class="lab-album">
        <figure class="lab-focus" aria-live="polite">${labFocus()}</figure>
        <div class="lab-index" role="group" aria-label="${t('试验照片','Test photos')}">
        ${fieldPhotos.map(([src,zh,en],i)=>`<button type="button" data-lab-photo="${i}" aria-pressed="${i===activePhoto}">
          <img src="./assets/hardware/${src}" alt="" loading="lazy" decoding="async" fetchpriority="low">
          <span>0${i+1}</span><strong>${t(zh,en)}</strong>
        </button>`).join('')}
        </div>
      </div>
    </section>`;
  }
  function boardComparison(){
    const designs=[
      ['2026-08-03',t('电池电流监测','Battery current'),t('双层板，1 路电池电流检测','Two-layer board with one battery current sensor')],
      ['2026-11-16',t('新增三路光伏监测','Three solar inputs added'),t('四层板，1 路电池和 3 路光伏电流检测','Four-layer board with one battery and three solar current sensors')]
    ];
    return `<section class="board-study">
      <div class="board-copy"><span class="research-index">03 / PCB</span>
        <h2>${t('从双层板到四层板','Two layers to four')}</h2>
        <p>${t('三块光伏板朝向不同。分别测量每块板的电流，就能比较同一时刻各朝向的输出。','Measuring each panel separately lets us compare output across three orientations at the same time.')}</p>
        <div class="board-key"><span>${t('电池电流','Battery current')}</span><span>${t('光伏电流','Solar current')}</span></div>
      </div>
      ${designs.map(([day,label,description])=>`<figure><img src="./assets/hardware/board-${day}.svg?v=2" loading="lazy" width="240" height="234" alt="${description}"><figcaption><time datetime="${day}">${day}</time><b>${label}</b></figcaption></figure>`).join('')}
    </section>`;
  }
  function evolution(){
    return `<div class="evolution-page">${versionRail()}${trialPanel()}${boardComparison()}${labPlates()}</div>`;
  }
  function recordSummary(summary) {
    const period=summary.first?.time&&summary.latest?.time?
      date(summary.first.time).slice(0,10)+' — '+date(summary.latest.time).slice(0,10):'—';
    const total=status==='ready'?summary.total.toLocaleString(lang==='zh'?'zh-CN':'en-US'):'—';
    return `<dl class="record-summary">
      <div><dt>${t('观测时段','Observation period')}</dt><dd>${period}</dd></div>
      <div><dt>${t('归档记录','Records')}</dt><dd>${total}</dd></div>
    </dl>`;
  }
  function stationDetails(s,c,r){
    return `<section id="stationDetails" aria-label="${t('测站详情','Station details')}" ${stationExpanded?'':'hidden'}>
      ${stationExpanded?`${recordSummary(s)}
    <section class="mission-ribbon" aria-label="${t('测站概况','Station overview')}"><div class="ribbon-identity"><b>${t('测站定位','Station location')}</b>${link('location',t('地图','View location')+' →')}</div>${metric(t('纬度','Last latitude'),s.gps?n(Math.abs(s.gps.x),6):'—',s.gps?(s.gps.x<0?'°S':'°N'):'')}${metric(t('经度','Last longitude'),s.gps?n(Math.abs(s.gps.y),6):'—',s.gps?(s.gps.y<0?'°W':'°E'):'')}${metric(t('定位时间','GPS time'),date(s.gps?.time))}${metric(t('观测跨度','Time span'),s.days??'—',t('天','days'))}</section>
    <section class="overview-lower"><div class="observation-intro"><h2>${t('环境温度','Air temperature')}</h2><p>${rows.length?t('最近 '+Math.min(rows.length,100)+' 条记录','Latest '+Math.min(rows.length,100)+' records'):''}</p>${rows.length?`<time>${date(rows[Math.min(rows.length,100)-1]?.time)}<br>— ${date(r.time)}</time>`:''}<div class="observation-links">${link('telemetry',t('观测档案','Data archive')+' →','quiet-link')}${link('hardware',t('实物展示','Instrument')+' →','quiet-link')}</div></div><div class="overview-chart"><div class="chart-box"><canvas id="overviewChart" aria-label="${t('最近100条环境温度曲线','Air temperature trend')}" role="img"></canvas></div></div></section>
    <section class="detail-strip">${metric(t('舱内温度','Cabin temperature'),n(r[c[0].key]),'°C')}${metric(t('舱内湿度','Cabin humidity'),n(r.k),'%RH')}${metric(t('环境湿度','Air humidity'),n(r.h),'%RH')}${metric(t('太阳辐射','Solar irradiance'),n(r[c[4].key],0),'W/m²')}${metric(t('运行模式','Operating mode'),mode(r.mode),'')}</section>`:''}
    </section>`;
  }
  function overview() {
    const s=D.summary(rows,station),c=D.channels(station),r=s.latest;
    const mobile=client?.mobile;
    const manifesto=`<p class="hero-manifesto">${t('未知之境，需要探索者的脚步；<br>无人之地，需要第一组观测数据。','The unknown calls for explorers.<br>Uncharted lands call for the first observations.')}</p>`;
    const readings=mobile?`<div class="hero-telemetry">
      <div class="field-readout"><span>${t('环境温度','Air temperature')}</span><strong>${n(r[c[2].key],2)}<small>°C</small></strong></div>
      <div class="hero-status">${badge()}<time>${date(r.time)}</time></div>${summaryToggle()}</div>`:fieldStrip(c,r);
    const panel=`<section class="hero-field-notes" id="observations">${mobile?manifesto:''}${readings}</section>`;
    return `<section class="field-hero" aria-label="${t('极地监测任务现场','Polar monitoring field')}">
      <div class="mission-stage">${scene('hero')}</div><div class="field-vignette"></div>
      <div class="hero-copy">
        ${mobile?'':`<div class="mission-id"><i></i>${t('极地环境观测','Polar observatory')}</div>`}
        <h1>${t('始于监测，<br><em>走向未知</em>','From Monitoring,<br><em>Toward the Unknown</em>')}</h1>
        ${mobile?'':manifesto}
        <div class="hero-actions">
          ${link('sensors',t('开启探索','Explore')+' →','solid-link hero-enter')}
          ${mobile?'':revisionLink(t('设备演进','Evolution'),'archive-link')}
        </div>
      </div>
      ${mobile?`${panel}<a class="hero-scroll" href="#observations"><span>${t('最新观测','Observations')}</span><span aria-hidden="true">↓</span></a>`:''}
    </section>${mobile?'':panel}${stationDetails(s,c,r)}`;
  }
  function mode(v){return ({N:t('正常','Normal'),S:t('待机','Standby'),E:t('应急','Emergency')})[String(v).toUpperCase()]|| (v?esc(v):t('等待数据','Awaiting data'));}
  function referenceFor(definition,defs){
    return defs.find(other=>other.unit===definition.unit&&other.key!==definition.key);
  }
  function comparisonControl(other,interval){
    if(!other||client?.mobile)return '';
    const enabled=other.key===compareKey,available=!!D.valueRange(interval,other.key).count;
    return `<button type="button" class="comparison" data-compare="${other.key}" aria-pressed="${enabled}" ${available?'':'disabled'}>
      <span aria-hidden="true"></span>${t('对照','Compare')} · ${other[lang]}
    </button>`;
  }
  function prepareTimeline(interval){
    let cached=chartTimelines.get(interval);
    if(!cached){
      const ordered=interval.slice().reverse();
      cached={ordered,labels:ordered.map(row=>String(row.time).slice(0,16))};
      chartTimelines.set(interval,cached);
    }
    return cached;
  }
  function seriesChannels(){
    const defs=D.channels(station);
    defs.push({key:'power',zh:'估算功率',en:'Derived power',unit:'W',color:'#23586e'});
    if(station==='a01'||rows.some(row=>D.valid(row.soc)))defs.push({key:'soc',zh:'电池电量',en:'Battery SOC',unit:'%',color:'#177e83'});
    return defs;
  }
  function sampleValue(row,key){
    if(key==='soc')return D.chargeAt(rows,station,row);
    return key==='power'?historyBook.power(row):row?.[key];
  }
  function trialLabel(p){
    return (p.prototype?p.prototype+' ':'')+localize(p.title);
  }
  function trialLink(phase,label){
    return `<a class="revision-link" href="${url('evolution')}&amp;phase=${phase.id}" data-route="evolution" data-phase="${phase.id}">${label}</a>`;
  }
  function periodRibbon(interval){
    if(station!=='a01'||client?.mobile||!interval.length)return '';
    const first=interval[interval.length-1].time,last=interval[0].time;
    const shown=historyBook.periods.filter(p=>p.start<=last&&(!p.end||p.end>first));
    if(!shown.length)return '';
    const compact=range==='all'&&shown.length>1;
    return `<div class="phase-guide"><span>${t('同期试验','Lab activity')}</span>${shown.map(p=>`<a class="period-anchor" aria-label="${localize(p.label)} · ${trialLabel(p)}" data-route="evolution" data-phase="${p.id}" href="${url('evolution')}&amp;phase=${p.id}"><time>${localize(p.label)}</time>${compact?'':trialLabel(p)}</a>`).join('')}</div>`;
  }
  function powerComparison(interval){
    if(channel!=='power'||range!=='all'||client?.mobile||status!=='ready')return '';
    const pairs=historyBook.powerCases(interval,station);
    if(!pairs.length)return '';
    return `<section class="power-comparison" aria-labelledby="powerShiftTitle">
      <header><h2 id="powerShiftTitle">${t('功率变化前后','Power shifts')}</h2><span>A01 &nbsp; / &nbsp; 2026</span></header>
      <table><thead><tr><th scope="col">${t('日期','Date')}</th><th scope="col">${t('样本','Samples')}</th><th scope="col">${t('电压','Voltage')} <small>V</small></th><th scope="col">${t('电流','Current')} <small>mA</small></th><th scope="col">${t('功率','Power')} <small>W</small></th></tr></thead>
      ${pairs.map(pair=>`<tbody>${pair.map(d=>`<tr><th scope="row"><time datetime="${d.day}">${d.day.slice(5)}</time></th><td>${n(d.n,0)}</td><td>${n(d.v,3)}</td><td>${n(d.a,1)}</td><td><strong>${n(d.p,3)}</strong></td></tr>`).join('')}</tbody>`).join('')}</table>
      <p class="power-note">${t('电压、电流和功率均为同批样本的日中位数。','Values are daily medians from the same samples.')}</p>
    </section>`;
  }
  // A single stroke weight keeps the channel marks legible at 16–19px.
  const channelMarks={
    temperature:'M14 13.8V5a3 3 0 0 0-6 0v8.8a5 5 0 1 0 6 0ZM11 9v9m6-12h2m-2 4h1.5',
    humidity:'M12 2.8C10 6 5 11 5 14.4a7 7 0 0 0 14 0C19 11 14 6 12 2.8ZM8.6 14.6a3.5 3.5 0 0 0 3.3 3.3',
    solar:'M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 0 1 8.8 0ZM12 2v2.4m0 15.2V22M2 12h2.4m15.2 0H22M5 5l1.7 1.7m10.6 10.6L19 19M5 19l1.7-1.7M17.3 6.7 19 5',
    a:'M2 12h4l3-8 5.5 16 3.5-8h4',
    v:'M13.8 2 4.9 13.5h6.5L10 22l9.1-11.6h-6.6Z',
    wind:'M3 8.4h8a2.8 2.8 0 1 0-2.8-2.8M2 12h16a3.2 3.2 0 1 0-3.2-3.2M4 15.7h8a2.6 2.6 0 1 1-2.6 2.6',
    b:'M5.6 19a9.5 9.5 0 1 1 12.8 0ZM12 5.8v1.7M5.4 12h1.7m9.8 0h1.7M12 13l4-5M13 13a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    d:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16.5 7.5l-3 6-6 3 3-6Z',
    power:'M3 19V9m6 10V5m6 14v-7m6 7V7',
    soc:'M4 6.5h13a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM22 10v4M6 10v4m4-4v4m4-4v4'
  };
  function channelButton(c,precision){
    const mark=({j:'temperature',t:'temperature',k:'humidity',h:'humidity',l:'solar',s:'solar'})[c.key]||c.key;
    const value=n(sampleValue(rows[0],c.key),precision);
    return `<button type="button" data-channel="${c.key}" aria-pressed="${c.key===channel}">
      <svg class="sensor-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${channelMarks[mark]||channelMarks.a}"/></svg>
      <span>${c[lang]}</span><b>${value}</b><small>${c.unit}</small>
    </button>`;
  }
  function sensors() {
    const defs=seriesChannels();if(!defs.some(c=>c.key===channel))channel=defs[2].key;
    const selected=defs.find(c=>c.key===channel),interval=visibleTrend(),stats=D.valueRange(['soc','power'].includes(channel)?interval.map(r=>({[channel]:sampleValue(r,channel)})):interval,channel);
    const precision=key=>['v','power'].includes(key)?3:['wind','t','j','k','h','soc'].includes(key)?2:1;
    const other=referenceFor(selected,defs);
    if(!other||other.key!==compareKey||status==='ready'&&!D.valueRange(interval,other.key).count)compareKey=null;
    const extent=interval.length?date(interval[interval.length-1].time)+' — '+date(interval[0].time):'—';
    const periods=!client?.mobile&&interval.length?
      (window.ExpeditionCharts?.gapIntervals(prepareTimeline(interval).ordered)||[]).filter(gap=>gap.to||!fieldPause()):[];
    const pause=fieldPause()?historyBook.currentTrial(station):null;
    const pausedNote=pause?trialLink(pause,phaseCaption(pause)+t('，数据暂停更新',' · Updates paused')+' →'):'';
    const compactNotes=periods.length||pause?`<aside id="signalGaps" class="period-notes">${periods.length?`<strong>${t('缺测时段','Observation gaps')}</strong>`:''}
      ${periods.map(gap=>`<time>${date(gap.from).slice(0,10)} — ${gap.to?date(gap.to).slice(0,10):t('至今','present')} · ${historyBook.gapReason(station,gap.from,gap.to,lang)}</time>`).join('')}${pausedNote}</aside>`:'';
    const compactChannels=client?.mobile?'':`<label class="variable-picker"><span>${t('观测变量','Variable')}</span>
      <select data-variable aria-label="${t('选择观测变量','Select observation variable')}">${defs.map(c=>`<option value="${c.key}" ${channel===c.key?'selected':''}>${c[lang]} · ${c.unit}</option>`).join('')}</select>
    </label>`;
    return `${title()}<div class="trend-workspace">${compactChannels}<aside class="channel-list" aria-label="${t('选择观测通道','Select a channel')}">${defs.map(c=>channelButton(c,precision(c.key))).join('')}</aside><section class="signal-stage"><div class="signal-top"><div class="signal-identity ${compareKey?'paired':''}"><h2>${selected[lang]}</h2><div class="signal-value">${n(sampleValue(rows[0],channel),precision(channel))}<small>${selected.unit}</small></div></div><div class="range-control" role="group" aria-label="${t('曲线范围','Chart range')}">${[['100',t('最近 100 条','Last 100')],['24h',t('近 24 小时','Last 24h')],['all',t('全部趋势','Full trend')]].map(([v,l])=>`<button data-range="${v}" aria-pressed="${range===v}">${l}</button>`).join('')}</div></div><div class="series-period"><span>${t('时段','Period')}</span><time>${extent}</time>${comparisonControl(other,interval)}</div><div class="chart-box featured-chart ${compactNotes?'has-periods':''}"><canvas id="signalChart" role="img" aria-label="${selected[lang]}"></canvas>${stats.count||compareKey||status==='error'?'':`<p class="chart-empty">${interval.length?t('此时段暂无有效读数','No readings in this period'):note()}</p>`}</div>${compactNotes}${periodRibbon(interval)}${channel==='power'?`<p class="power-note">${t('功率（W）= 电压（V）× 电流（mA）÷ 1000，正负号表示电流方向。','Power (W) = voltage (V) × current (mA) ÷ 1000. The sign indicates current direction.')}</p>`:''}<div class="signal-stats">${metric(t('区间最低','Minimum'),stats.count?n(stats.min,precision(channel)):'—',selected.unit)}${metric(t('区间最高','Maximum'),stats.count?n(stats.max,precision(channel)):'—',selected.unit)}${metric(t('有效 / 总记录','Valid / total'),stats.count.toLocaleString()+' / '+interval.length.toLocaleString())}<span>${interval.length&&!fieldPause()?badge():''}</span></div></section></div>${powerComparison(interval)}`;
  }
  function archiveNotice(phase){
    return `<a class="archive-notice" href="${url('evolution')}&amp;phase=${phase.id}" data-route="evolution" data-phase="${phase.id}">
      <strong><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55"><circle cx="12" cy="12" r="9.5"/><path d="M10 8v8m4-8v8" stroke-width="2.4"/></svg>${t('数据暂停更新','Updates paused')}</strong>
      <span><time datetime="${phase.start}">${localize(phase.label)}</time>${localize(phase.title)}</span>
      <b aria-hidden="true">→</b>
    </a>`;
  }
  function archive() {
    const paused=fieldPause();
    const stage=station==='a01'&&rows.length&&!historyBook.currentTrial(station)?historyBook.period(station,rows[0].time):null;
    return `${title()}${paused?archiveNotice(historyBook.currentTrial(station)):recordMaintenance()}<div class="archive-toolbar"><div>${rows.length&&!paused?badge():''}<span id="recordCount"></span>${stage&&!client?.mobile?trialLink(stage,t('同期试验','Trial')+' · '+trialLabel(stage)+' →'):''}</div><div class="archive-actions"><button type="button" class="export-records" data-action="export-records" ${rows.length&&status==='ready'?'':'disabled'}>${t('导出 CSV','Export CSV')} ⇩</button><button class="outline-button" data-action="refresh">↻ ${t('刷新','Refresh')}</button></div></div>`;
  }
  function csvRecords(allowed,keys){
    // Preserve original time strings and numeric precision, excluding UI-only gap rows.
    const field=value=>{
      const raw=String(value??'');
      const safe=/^[\s\u0000-\u001f]*[=+@-]/.test(raw)&&!Number.isFinite(Number(raw))?"'"+raw:raw;
      return '"'+safe.replace(/"/g,'""')+'"';
    };
    const columns=['time',...keys];
    return [columns.map(field).join(','),...allowed.map(row=>columns.map(key=>field(row[key])).join(','))].join('\r\n');
  }
  function exportRecords(){
    if(status!=='ready'||!rows.length)return;
    const allowed=window.DMS_TELEMETRY_ACCESS.visibleRows(rows);
    const file=new Blob(['\uFEFF',csvRecords(allowed,D.tableKeys(rows,station))],{type:'text/csv;charset=utf-8'});
    const href=URL.createObjectURL(file),a=document.createElement('a');
    a.href=href;a.download='DMS-'+station.toUpperCase()+'-'+String(rows[0].time).slice(0,10)+'-'+allowed.length+'.csv';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
  }
  function recordMaintenance(){
    if(client?.mobile||status!=='ready'||!rows.length||typeof fieldPause==='function'&&fieldPause()||!window.ExpeditionCharts?.gapIntervals([rows[0]]).some(gap=>gap.to===null))return '';
    return `<p class="record-maintenance" role="status">${t('采集间断 · 最近一次采集已超过 4 天','Observation gap · over four days since last sample')}</p>`;
  }
  function syncRecordMaintenance(){
    const toolbar=active==='telemetry'&&viewQuery('.archive-toolbar');if(!toolbar)return;
    const existing=viewQuery('.record-maintenance'),markup=recordMaintenance();
    if(!markup)existing?.remove();else if(!existing)toolbar.insertAdjacentHTML('beforebegin',markup);
  }
  function cancelTableRender(){
    tableRenderJob?.();
    tableRenderJob=null;
  }
  function tableRows(list,keys,previous){
    return list.map((r,i)=>{
      const newer=i?list[i-1]:previous;
      return maintenanceRow(newer,r,keys)+observationRow(r,keys,newer);
    }).join('');
  }
  function observationRow(r,keys,newer){
    const book=typeof historyBook==='undefined'?null:historyBook;
    const context=recordTransition(book,newer,r);
    return `<tr><th scope="row">${date(r.time,true)}${context?`<small class="record-period">${esc(context)}</small>`:''}</th>${keys.map(k=>`<td>${k==='mode'?`<span class="mode-label">${mode(r[k])}</span>`:r[k]===null||r[k]===undefined||r[k]===''?'—':esc(r[k])}</td>`).join('')}</tr>`;
  }
  function recordTransition(book,newer,row){
    if(!book||!row)return '';
    const revision=book.lookup(station,row.time);
    if(revision&&(!newer||revision!==book.lookup(station,newer.time)))return revision;
    // The toolbar already names the latest period. Label only older boundaries.
    const phase=book.period(station,row.time);
    if(!phase)return '';
    if(!newer)return client?.mobile?localize(phase.title):'';
    return phase.id!==book.period(station,newer.time)?.id?localize(phase.title):'';
  }
  function maintenanceRow(newer,older,keys){
    return !client?.mobile&&newer&&older&&D.time(newer.time)-D.time(older.time)>4*86400000?`<tr class="maintenance-table-row"><td colspan="${keys.length+1}"><div class="maintenance-row-content"><span>${date(older.time,true)} — ${date(newer.time,true)}</span><small>${typeof historyBook!=='undefined'?historyBook.gapReason(station,older.time,newer.time,lang):t('采集间断','Observation gap')}</small></div></td></tr>`:'';
  }
  function tableReading(scroll,state){
    if(!scroll||!state)return null;
    const reading={left:scroll.scrollLeft,top:scroll.scrollTop,row:null,offset:0,trailing:0};if(reading.top<=1)return reading;
    const table=scroll.querySelector('table'),items=scroll.querySelectorAll('tbody tr:not(.maintenance-table-row)');if(!items.length)return reading;
    const edge=scroll.getBoundingClientRect().top+scroll.clientTop+(table.tHead?.getBoundingClientRect().height||0);
    let low=0,high=items.length;while(low<high){const middle=(low+high)>>1;if(items[middle].getBoundingClientRect().bottom<=edge)low=middle+1;else high=middle;}
    const index=Math.min(low,items.length-1),rect=items[index].getBoundingClientRect();reading.row=state.allowed[index];reading.offset=rect.top-edge;reading.trailing=Math.ceil(scroll.clientHeight/Math.max(1,rect.height))+2;return reading;
  }
  function tableAnchor(allowed,reading){
    if(!reading?.row)return -1;const time=String(reading.row.time),identity=JSON.stringify(reading.row);let fallback=-1;
    for(let i=0;i<allowed.length;i++)if(String(allowed[i].time)===time){if(fallback<0)fallback=i;if(JSON.stringify(allowed[i])===identity)return i;}return fallback;
  }
  function restoreTableReading(scroll,reading,index){
    scroll.scrollLeft=reading?.left||0;if(!reading||reading.top<=1||index<0){scroll.scrollTop=0;return;}
    const table=scroll.querySelector('table'),row=scroll.querySelectorAll('tbody tr:not(.maintenance-table-row)')[index];if(!row)return;
    const edge=scroll.getBoundingClientRect().top+scroll.clientTop+(table.tHead?.getBoundingClientRect().height||0);scroll.scrollTop+=row.getBoundingClientRect().top-edge-reading.offset;
  }
  // The full dataset stays available for export. Only materialize rows near
  // the viewport, with maintenance notes occupying their own scroll positions.
  function archiveSlice(items,top,height,rowHeight){
    const visible=Math.floor(top/rowHeight);
    const start=Math.max(0,Math.floor(visible/32)*32-32);
    const end=Math.min(items,start+96+Math.ceil(height/rowHeight));
    return {start,end};
  }
  function windowedArchive(scroll,table,state,keys,previous){
    const {allowed}=state;
    const entries=[];
    for(let i=0;i<allowed.length;i++){
      if(i&&!client?.mobile&&D.timestamp(allowed[i-1])-D.timestamp(allowed[i])>4*86400000)entries.push(~i);
      entries.push(i);
    }
    const body=table.tBodies[0];
    const step=48;
    let start=-1,end=-1;
    const spacer=count=>count?`<tr aria-hidden="true" class="archive-spacer"><td colspan="${keys.length+1}" style="height:${count*step}px"></td></tr>`:'';
    const paint=()=>{
      const next=archiveSlice(entries.length,scroll.scrollTop,scroll.clientHeight,step);
      if(next.start===start&&next.end===end)return;
      ({start,end}=next);
      let html=spacer(start);
      for(let pos=start;pos<end;pos++){
        const key=entries[pos],index=key<0?~key:key;
        const markup=key<0?maintenanceRow(allowed[index-1],allowed[index],keys):
          observationRow(allowed[index],keys,allowed[index-1]);
        html+=markup.replace('<tr','<tr aria-rowindex="'+(pos+2)+'"');
      }
      body.innerHTML=html+spacer(entries.length-end);
    };
    table.setAttribute('aria-rowcount',String(entries.length+1));
    table.setAttribute('aria-busy','false');
    scroll.classList.add('archive-window');
    scroll.style.setProperty('--record-height',step+'px');
    let top=0;
    if(previous?.entries&&previous.station===station&&previous.position>0){
      const pos=Math.floor(previous.position/step),key=previous.entries[pos];
      if(key!==undefined){
        const anchor=previous.allowed[key<0?~key:key];
        const index=tableAnchor(allowed,{row:anchor});
        const target=entries.indexOf(index);
        if(index>=0&&target>=0)top=(target-(key<0&&entries[target-1]===~index?1:0))*step+previous.position%step;
      }
    }
    state.entries=entries;
    body.innerHTML=spacer(entries.length);
    scroll.scrollTop=top;
    paint();
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;
    resize?.observe(scroll);
    scroll.addEventListener('scroll',paint,{passive:true});
    tableRenderJob=()=>{
      state.position=scroll.scrollTop;
      resize?.disconnect();
      scroll.removeEventListener('scroll',paint);
    };
  }
  function renderTable() {
    cancelTableRender();
    const allowed=window.DMS_TELEMETRY_ACCESS.visibleRows(rows),keys=D.tableKeys(rows,station);
    const windowed=allowed.length>500;
    const maintenanceCount=windowed||client?.mobile?0:window.ExpeditionCharts.gapIntervals(allowed.slice().reverse()).filter(gap=>gap.to).length;
    const meta=Object.fromEntries(D.channels(station).map(c=>[c.key,c]));
    Object.assign(meta,{mode:{zh:'模式',en:'Mode'},x:{zh:'纬度',en:'Latitude',unit:'°'},y:{zh:'经度',en:'Longitude',unit:'°'},n:{zh:'卫星数',en:'Satellites'}});
    const total=D.summary(rows,station).total;
    const count=$('recordCount');
    const limited=allowed.length<total;
    if(count)count.textContent=total?(limited?t('最新 '+allowed.length+' 条 / 共 '+n(total,0)+' 条','Latest '+allowed.length+' of '+n(total,0)):t('共 '+n(total,0)+' 条',n(total,0)+' records')):'';
    const gate=$('recordWorkspace').querySelector('.telemetry-access');
    if(gate)gate.hidden=!limited&&!window.DMS_TELEMETRY_ACCESS.isUnlocked();
    const host=$('telemetryData'),previous=host._dmsTableState,signature=JSON.stringify([station,lang,keys,allowed.length?'':status]);
    const saved=host._dmsTableCache;
    if(saved){host.replaceChildren(saved.scroll);saved.scroll.scrollTop=saved.top;saved.scroll.scrollLeft=saved.left;host._dmsTableCache=null;}
    const oldScroll=host.querySelector('.table-scroll'),compatible=oldScroll&&!windowed&&!previous?.entries&&previous?.signature===signature;
    let table=oldScroll?.querySelector('table'),body=table?.tBodies?.[0];
    if(compatible&&previous.complete&&previous.rows===rows&&previous.allowed.length===allowed.length)return;
    if(compatible&&previous.complete&&allowed.length>=previous.allowed.length){
      const delta=window.RecordUpdates?.prefixChange(previous.allowed,allowed);
      if(delta){
        const top=oldScroll.scrollTop,anchor=body.firstElementChild,beforeTop=anchor?.getBoundingClientRect().top;
        if(delta.added){
          const lastAdded=allowed[delta.added-1],prior=previous.allowed[0];
          body.insertAdjacentHTML('afterbegin',tableRows(allowed.slice(0,delta.added),keys)+maintenanceRow(lastAdded,prior,keys));
          // The former first row may now start a different trial period.
          const heading=anchor?.cells[0],label=recordTransition(historyBook,lastAdded,prior);
          if(heading){
            heading.querySelector('.record-period')?.remove();
            if(label)heading.insertAdjacentHTML('beforeend',`<small class="record-period">${esc(label)}</small>`);
          }
        }
        let remaining=delta.removed;while(remaining&&body.lastElementChild){const tail=body.lastElementChild;if(!tail.classList.contains('maintenance-table-row'))remaining--;tail.remove();}
        while(body.lastElementChild?.classList.contains('maintenance-table-row'))body.lastElementChild.remove();
        // Include any anchoring the browser already applied during insertion.
        if(top>1&&anchor?.isConnected)oldScroll.scrollTop+=anchor.getBoundingClientRect().top-beforeTop;else if(top<=1)oldScroll.scrollTop=0;
        table.setAttribute('aria-rowcount',String(allowed.length+maintenanceCount+1));table.setAttribute('aria-busy','false');
        host._dmsTableState={rows,allowed,station,signature,cursor:allowed.length,complete:true};return;
      }
    }
    const html=`<div class="table-scroll" tabindex="0" role="region" aria-label="${t('观测数据表，支持上下及横向滚动','Observation table, vertically and horizontally scrollable')}"><table aria-rowcount="${allowed.length+maintenanceCount+1}" aria-busy="false"><thead><tr><th scope="col">${t('采集时间','Observed at')}<small>↓ ${t('最新优先','Newest first')}</small></th>${keys.map(k=>`<th scope="col">${esc(meta[k]?.[lang]||k.toUpperCase())}<small>${esc(meta[k]?.unit||'')}</small></th>`).join('')}</tr></thead><tbody>${windowed?'':tableRows(allowed,keys)}</tbody></table>${!allowed.length&&status!=='error'?`<div class="empty-state">${note()}</div>`:''}</div>`;
    const reset=!previous||previous.station!==station||allowed.length<previous.allowed.length;
    const reading=reset||previous.entries?null:tableReading(oldScroll,previous);
    const left=reset?0:oldScroll?.scrollLeft||0;
    const state={rows,allowed,station,signature,complete:true};
    host.innerHTML=html;
    host._dmsTableState=state;
    const scroll=host.querySelector('.table-scroll');
    if(windowed)windowedArchive(scroll,scroll.querySelector('table'),state,keys,previous);
    else restoreTableReading(scroll,reading,tableAnchor(allowed,reading));
    scroll.scrollLeft=left;
  }
  function network(view=active) {
    const s=D.summary(rows,station),gps=s.gps;
    return `${view==='location'?`<h1 class="sr-only">${t('节点定位','Station location')}</h1>`:''}<div class="network-toolbar"><div class="view-tabs">${link('network',t('三维地球','3D globe'),view==='network'?'selected':'')}${link('location',t('节点定位','Location'),view==='location'?'selected':'')}${link('globe',t('全球视野','Globe'))}</div>${badge()}</div><section class="atlas"><div id="atlasMap" aria-label="${t('实际观测节点地图','Actual observation locations')}"></div><div class="atlas-dossier"><h2>DMS—${station.toUpperCase()}</h2><div class="coordinates"><b>${gps?n(gps.x,6):'—'}<small>${t('纬度','Latitude')}</small></b><b>${gps?n(gps.y,6):'—'}<small>${t('经度','Longitude')}</small></b></div><p>${t('卫星数','Satellites')} <strong>${gps?.n??'—'}</strong></p><p class="muted">${t('最近有效定位','Latest valid position')}<br>${date(gps?.time)}</p>${link('dashboard',t('进入任务现场','Open mission')+' →','solid-link')}</div><span class="map-caption">${t('拖动平移 · 滚轮缩放','Drag to pan · Scroll to zoom')}</span></section><section class="node-roster">${['a01','a02','a03'].map(id=>{const data=networkRows[id]||[],sum=D.summary(data,id);return `<a href="${url(view,id)}" data-route="${view}" data-node="${id}" class="node-entry ${id===station?'selected':''}"><div><h3>DMS—${id.toUpperCase()}</h3><p>${networkRows[id]===null?t('读取失败','Unavailable'):sum.latest?.time?t('最近采集 ','Last reading ')+date(sum.latest.time):''}</p></div><div><b>${networkRows[id]===null?'—':sum.total.toLocaleString()}</b><small>${networkRows[id]===null?'':t('记录','RECORDS')}</small></div><span>→</span></a>`;}).join('')}</section>`;
  }
  function hardware() {
    const s=D.summary(rows,station),r=s.latest,c=D.channels(station);
    if(deviceView==='concept')instrumentSeen=true;
    const photoName=i=>i===0?t('整机外观','Exterior'):t('内部细节','Interior detail');
    const photoSource=i=>'./assets/hardware/01-'+(i===0?'2':'3')+'.jpg';
    const drawing=client?.mobile?'':`<figure class="assembly-plate">
      <img src="./assets/hardware/station-elevation.svg?v=2#blueprint" alt="${t('三面光伏、环境监测舱和地面锚定结构示意','Concept drawing of the solar array, instrument enclosure and foundation')}" width="360" height="460" decoding="async">
      <figcaption>${t('结构示意 · 非比例图','Schematic · not to scale')}</figcaption>
      <ol class="drawing-key"><li>${t('三面光伏','Solar array')}</li><li>${t('监测舱','Enclosure')}</li><li>${t('锚固','Anchor')}</li></ol>
    </figure>`;
    const gallery=station==='a01'?`<div class="hardware-photo"><div class="photo-stage"><a class="photo-original" href="${photoSource(photo)}" target="_blank" rel="noopener" aria-label="${t('查看原图','Open original photograph')} · ${photoName(photo)}"><img class="hardware-main-image" src="${photoSource(photo)}" alt="DMS-A01 ${t('硬件实拍','hardware photograph')} ${photo+1}" width="1279" height="1706" decoding="async"><span class="photo-open">${t('查看原图','Original')} ↗</span></a><div class="photo-caption"><span>${photoName(photo)}</span></div></div><div class="photo-rail" role="group" aria-label="${t('选择实物照片','Choose a hardware photograph')}">${[0,1].map(i=>`<button data-photo="${i}" aria-pressed="${photo===i}" aria-label="${t('查看实物照片','View hardware photograph')} ${i+1}"><span class="photo-preview"><img src="${photoSource(i)}" alt="" width="1279" height="1706" decoding="async"></span><span class="photo-caption"><span>${photoName(i)}</span><span class="photo-select" aria-hidden="true">→</span></span></button>`).join('')}</div><div class="photo-controls"><button data-action="previous-photo" aria-label="${t('上一张','Previous photo')}">←</button><span class="photo-index" aria-live="polite">0${photo+1} / 02</span><button data-action="next-photo" aria-label="${t('下一张','Next photo')}">→</button></div></div>`:`<div class="empty-state"><h2>${t('暂无实物照片','No photographs available')}</h2></div>`;
    return `${title()}<div class="device-tabs view-tabs"><button data-device="photos" aria-pressed="${deviceView==='photos'}">${t('实物照片','Photos')}</button><button data-device="concept" aria-pressed="${deviceView==='concept'}">${t('三维结构','3D structure')}</button></div><div class="hardware-showcase ${deviceView==='photos'?'photo-layout':'concept-layout'} ${station==='a01'&&deviceView==='photos'?'has-photos':''}"><section class="instrument-stage ${deviceView==='photos'?'photo-mode':''}">${instrumentSeen?scene('instrument',deviceView!=='concept'):''}${deviceView==='photos'?gallery:`<div class="instrument-legend"><ol><li><b>01</b><span>${t('三面光伏','Tri-face solar')}</span></li><li><b>02</b><span>${t('环境监测舱','Environmental enclosure')}</span></li><li><b>03</b><span>${t('通信与地面锚定','Communication & foundation')}</span></li></ol><p>${t('结构示意 · 非比例图','Schematic · not to scale')}</p></div>`}</section>${deviceView==='photos'&&station==='a01'?drawing:''}<div class="engineering-sheet"><section class="hardware-file"><h2>${t('工程档案','Engineering file')}</h2><dl>${[[t('设备编号','Designation'),'DMS–'+station.toUpperCase()],[t('防护等级','Enclosure'),'IP66'],[t('电池','Battery'),t('钛酸锂电池','Lithium titanate')],[t('通信','Communication'),'GPS / LoRa'],[t('安装方式','Mounting'),t('地面测试场地 · 锚定','Ground test site · anchor')]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section><section class="hardware-telemetry"><h2>${t('测站读数','Station readings')}</h2><div class="hardware-metrics">${metric(t('电压','Voltage'),n(r.v,3),'V')}${metric(t('电流','Current'),n(r.a),'mA')}${metric(t('舱内温度','Cabin temperature'),n(r[c[0].key]),'°C')}${metric(t('太阳辐射','Solar irradiance'),n(r[c[4].key],0),'W/m²')}</div><p>${badge()} · ${date(r.time)}</p></section></div></div>`;
  }
  function samplingCalendar(summary){
    if(!summary.total)return '';
    const days=D.dailyCounts(rows,station);
    if(!days?.length)return '';
    const first=days[0][0],last=days[days.length-1][0],counts=new Map(days);
    const start=new Date(first+'T00:00:00Z'),end=new Date(last+'T00:00:00Z');
    if(!Number.isFinite(+start)||!Number.isFinite(+end))return '';
    const months=[],oneDay=86400000,windowStart=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-11,1));
    // Keep calendar math on the recorded date. Neither snapshots nor the full
    // series require another request to explain days between observations.
    const from=start>windowStart?start:windowStart;
    const firstKey=from.toISOString().slice(0,10);
    const peak=Math.max(...days.filter(([day])=>day>=firstKey).map(([,count])=>count));
    // Show a newly announced trial on the day after the last sample without
    // creating a record, a full-day outage or a longer observation span.
    const nextKey=new Date(+end+oneDay).toISOString().slice(0,10);
    const nextTrial=historyBook.period(station,nextKey);
    const showStart=nextTrial?.start===nextKey&&!nextTrial.end;
    const calendarEnd=showStart?nextKey:last;
    const lastCursor=+end+(showStart?oneDay:0);
    const activeDay=selectedDay&&selectedDay>=firstKey&&selectedDay<=calendarEnd?selectedDay:calendarEnd;
    const scale=100/(1+Math.round((lastCursor-from)/oneDay));
    const markPosition=i=>((i+.5)*scale).toFixed(4)+'%';
    const short=iso=>iso.slice(5).replace('-','.');
    const gaps=[],bars=[];
    let available=0,activeLabel='';
    for(let cursor=+from;cursor<=lastCursor;cursor+=oneDay){
      const day=new Date(cursor),iso=day.toISOString().slice(0,10),count=counts.get(iso)||0;
      const monthKey=iso.slice(0,7);
      if(!months.length||months[months.length-1].key!==monthKey){
        const mondayIndex=(new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),1)).getUTCDay()+6)%7;
        const events=historyBook.milestones.filter(e=>e.station===station&&e.day.startsWith(monthKey)&&e.day<=last);
        months.push({key:monthKey,cells:[],phases:new Set(),events,offset:mondayIndex+day.getUTCDate()-1});
      }
      const group=months[months.length-1],bin=count?Math.ceil(4*count/peak):0;
      const phase=historyBook.period(station,iso),version=historyBook.lookup(station,iso);
      const event=group.events.find(e=>e.day===iso);
      const maintenance=!count&&historyBook.maintenanceDay(station,iso);
      const pending=iso>last;
      const kind=pending?'trial-start':count?'':maintenance?'service':'interruption';
      bars.push({count,kind});
      if(phase)group.phases.add(phase);
      const notes=[iso];
      if(!pending)notes.push(count+t(' 条记录',count===1?' record':' records'));
      if(count)available++;
      else if(!pending){
        const reason=maintenance?localize(maintenance.reason):t('采集间断','Observation gap');
        const prev=gaps[gaps.length-1];
        if(prev&&prev.kind===kind&&prev.reason===reason&&prev.until===cursor){
          prev.end=iso;prev.until+=oneDay;prev.length++;
        }else gaps.push({kind,reason,start:iso,end:iso,until:cursor+oneDay,length:1});
        notes.push(reason);
      }
      if(version)notes.push(t('测站版本 ','Station ')+version);
      if(phase)notes.push(trialLabel(phase));
      if(event)notes.push(localize(event.label),event.detail?localize(event.detail):'');
      const label=notes.filter(Boolean).join(' · ');
      if(iso===activeDay)activeLabel=label;
      group.cells.push(`<button type="button" data-day="${iso}" data-marker="${markPosition(bars.length-1)}" class="day-count level-${bin}${kind?' '+kind:''}${event||phase?.start===iso&&phase.id==='field'?' milestone':''}" aria-pressed="${iso===activeDay}" aria-label="${esc(label)}" title="${esc(label)}" tabindex="${iso===activeDay?0:-1}">${day.getUTCDate()}</button>`);
    }
    const weekdays=lang==='zh'?['一','二','三','四','五','六','日']:['M','T','W','T','F','S','S'];
    const totalDays=1+Math.round((end-from)/oneDay);
    const monthCard=group=>{
      const phases=[...group.phases];
      const stage=phases.map((p,i)=>{
        const prefix=p.start.startsWith(group.key)&&(i>0||p.id==='field')?short(p.start)+' ':'';
        return trialLink(p,prefix+esc(trialLabel(p))+' →');
      });
      const entries=group.events.map(e=>`<div><time datetime="${e.day}">${short(e.day)}</time>${esc(localize(e.label))}</div>`).join('');
      const notes=historyBook.monthlyNotes.filter(e=>e.station===station&&e.month===group.key)
        .map(e=>`<div><span>${esc(localize(e.when))}</span>${esc(localize(e.label))}</div>`).join('');
      return `<div class="calendar-month"><h3>${group.key}</h3><div class="calendar-grid">
        ${weekdays.map(day=>`<span aria-hidden="true">${day}</span>`).join('')}${'<i aria-hidden="true"></i>'.repeat(group.offset)}${group.cells.join('')}
      </div>${stage.length||entries||notes?`<div class="calendar-phase">${stage[0]||''}${entries}${notes}${stage.slice(1).join('')}</div>`:''}</div>`;
    };
    const gapList=gaps.map(gap=>{
      const span=short(gap.start)+(gap.end===gap.start?'':' – '+short(gap.end));
      return `<li class="${gap.kind}"><i aria-hidden="true"></i><span>${esc(gap.reason)}</span><time>${span}</time><b>${gap.length}${t(' 天',gap.length===1?' day':' days')}</b></li>`;
    }).join('');
    const timeline=`<div class="calendar-overview">
      <div class="calendar-span">
        <span>${t('有记录','Days with data')}</span>
        <strong aria-label="${available} / ${totalDays}${t(' 天',' days')}">${available}<small> / ${totalDays}${t(' 天',' days')}</small></strong>
        <time>${firstKey} — ${last}</time>
      </div>
      <div class="calendar-volume">
        <div><span>${t('每日记录数','Daily records')}</span><span>${t('峰值 ','Peak ')}${peak}</span></div>
        <div class="volume-plot" aria-hidden="true">
          <svg viewBox="0 0 ${bars.length*10} 100" preserveAspectRatio="none">
            ${bars.map(({count,kind},i)=>{
              if(!count)return kind==='trial-start'?'':`<line class="${kind}" x1="${10*i}" x2="${10*i+10}" y1="100" y2="100" vector-effect="non-scaling-stroke"/>`;
              const height=100*count/peak;
              return `<rect class="${kind}" x="${10*i+1.5}" y="${100-height}" width="7" height="${height}"/>`;
            }).join('')}
          </svg>
          <i style="left:${markPosition(Math.round((Date.parse(activeDay)-from)/oneDay))}"></i>
        </div>
        <div class="volume-months" aria-hidden="true">${months.map(m=>`<span style="width:${m.cells.length*scale}%">${m.key.slice(-2)}${t(' 月','')}</span>`).join('')}</div>
      </div>
    </div>`;
    return `<section class="sampling" aria-label="${t('观测日历','Observation calendar')}">
      ${timeline}
      <div class="calendar-months">${months.map(monthCard).join('')}</div>
      ${gapList?`<ul class="calendar-gaps">${gapList}</ul>`:''}
      <div class="calendar-key"><span>${t('记录数','Records')}</span><span>1</span><i></i><i></i><i></i><i></i><span>${peak}</span>
      <output aria-live="polite">${esc(activeLabel)}</output></div>
    </section>`;
  }
  function calendar(){
    const summary=D.summary(rows,station);
    const body=samplingCalendar(summary);
    if(body)return title()+body;
    const message=summary.total?t('暂无每日汇总','Daily totals unavailable'):note();
    return title()+(status==='error'?'':`<section class="empty-state">${message}</section>`);
  }
  function analysis() {
    const s=D.summary(rows,station);
    if(!s.total)return title()+(status==='error'?'':`<section class="empty-state">${note()}</section>`);
    const groups=D.analysisGroups(station),coverage=D.groupCoverage(rows,station);
    const modes=[[s.firstS,t('首次待机','First standby')],[s.firstE,t('首次应急','First emergency')]]
      .filter(([r])=>r?.time).sort(([a],[b])=>D.time(a.time)-D.time(b.time));
    const period=historyBook.currentTrial(station)||historyBook.period(station,s.latest.time);
    const trials=station!=='a01'?'':period?trialLink(period,t('试验与功率记录','Trials and power')+' →'):revisionLink(t('试验与功率记录','Trials and power'));

    return `${title()}<section class="analysis-summary">
      <div class="analysis-total"><strong>${n(s.total,0)}</strong><p>${t('累计记录','Records')}</p></div>
      <div>${metric(t('观测跨度','Time span'),s.days??'—',t('天','days'))}${metric(t('数据类别','Data types'),s.channels,'')}${metric(t('最近采集','Last observation'),date(s.latest.time),'')}</div>
    </section>
    <section class="analysis-body"><div class="coverage">
      <div class="section-heading"><h2>${t('数据覆盖率','Data coverage')}</h2><span>${t('记录数 / 占比','Records / share')}</span></div>
      ${groups.map((g,i)=>{
        const count=coverage[i],pct=count/s.total*100;
        return `<div class="coverage-row"><span>0${i+1}</span><b>${g[lang]}</b><div class="coverage-track"><i style="width:${pct}%"></i></div><small>${n(count,0)}</small><strong>${n(pct)}%</strong></div>`;
      }).join('')}
      <p class="method-note">${t('每组至少一项有读数，即计入该组。','A record counts toward a group if it contains at least one reading in that group.')}</p>
    </div>
    <aside class="energy-panel">
      ${s.soc==null?`<div class="energy-ring" style="--charge:0%"><div><strong>—</strong><span>% SOC</span></div></div>`:`<a class="energy-ring" style="--charge:${s.soc??0}%" href="${url('sensors')}&amp;sensor=soc&amp;range=all" data-route="sensors" data-sensor="soc" data-range="all" aria-label="${t('电池电量曲线','Battery SOC trend')} ${n(s.soc,2)}%">
        <div><strong>${n(s.soc,2)}</strong><span>% SOC</span></div>
      </a>`}
      ${s.voltage!=null?`<p>${n(s.voltage,3)} V</p>`:''}
    </aside></section>
    <section class="chronology">
      <dl class="measurement-dates">${[[s.first,t('首次采集','First observation')],...modes].map(([r,l])=>`<div><dt>${l}</dt><dd><time>${date(r.time)}</time></dd></div>`).join('')}</dl>
      <div class="chronology-links">${link('calendar',t('观测日历','Calendar')+' →','revision-link')}${trials}</div>
    </section>`;
  }
  function globe() {
    return `<section class="globe-stage">${earthScene()}<div class="globe-copy"><h1>${t('全球<br><em>视野</em>','Global<br><em>perspective</em>')}</h1><p>${t('观测路线示意 · 非实际部署','Illustrative route, not deployment sites')}</p>${link('network',t('观测网络','Network')+' →','solid-link')}</div></section>`;
  }
  function download() {
    if(client?.native)return `<section class="download-story"><div><h1>DMS<br><em>${t('极地任务客户端','Polar field client')}</em></h1><a class="solid-link" href="https://xin02350-eng.github.io/antarctic-dashboard/expedition.html?client=mobile">${t('打开网页版','Open web app')} →</a><dl><div><dt>ANDROID</dt><dd>2.0.2 ${t('预览版','Preview')}</dd></div><div><dt>${t('界面','INTERFACE')}</dt><dd>${t('本地加载','Bundled locally')}</dd></div><div><dt>${t('显示方式','DISPLAY')}</dt><dd>${t('横屏','Landscape')}</dd></div></dl><details class="download-help"><summary>${t('版本说明','About this version')}</summary><p>${t('联网时更新观测数据，离线时显示上次保存的数据。可更新同签名的 2.0.0 / 2.0.1 预览版，不能覆盖原版 1.7。','Offline mode shows the last saved observations. Updates same-signed 2.0.0 / 2.0.1 previews, not the original 1.7 app.')}</p></details></div><div class="download-art" aria-hidden="true"><div class="orbit-line"></div><span>DMS</span></div></section>`;
    return `<section class="download-story"><div><h1>${t('极地观测<em>安卓客户端</em>','Polar Observatory<em>Android app</em>')}</h1><a class="solid-link" href="./install.html">${t('下载 Android 2.0.2 预览版','Download Android 2.0.2 preview')} ⇩</a><a class="quiet-link" href="./expedition.html?view=dashboard&station=${station}&client=mobile">${t('打开网页版','Open web app')} →</a><dl><div><dt>ANDROID</dt><dd>5.1+</dd></div><div><dt>${t('安装包','PACKAGE')}</dt><dd>8.86 MiB</dd></div><div><dt>${t('显示方式','DISPLAY')}</dt><dd>${t('横屏 / 全屏','Landscape / Full screen')}</dd></div></dl><p class="muted">${t('可更新同签名的 2.0.0 / 2.0.1 预览版，不能覆盖原 1.7。','Updates same-signed 2.0.0 / 2.0.1 previews, not the original 1.7 app.')}</p><details class="download-help"><summary>${t('安装与兼容说明','Installation and compatibility')}</summary><p>${t('需要 Chrome / Android System WebView 90+。预览版使用调试签名，真机兼容性尚未充分验证。请保留旧应用和数据。','Requires Chrome / Android System WebView 90+. This debug-signed preview has limited device testing. Keep the original app and its data.')}</p><p><a href="./apk/DMS-antarctic.apk">${t('原版 1.7 安装包','Original 1.7 APK')}</a> · <a href="https://cdn.jsdelivr.net/gh/xin02350-eng/antarctic-dashboard@bb40a21/apk/DMS-antarctic.apk">${t('原版镜像','Original mirror')}</a></p></details></div><div class="download-art" aria-hidden="true"><div class="orbit-line"></div><span>DMS</span></div></section>`;
  }
  function cancelChartRender(){
    chartRenderGeneration++;
    if(!chartRenderJob)return;
    if(chartRenderJob.idle)window.cancelIdleCallback(chartRenderJob.id);else clearTimeout(chartRenderJob.id);
    chartRenderJob=null;
  }
  function preserveChartSurfaces(draft){
    // The DOM patcher removes attributes absent from its draft. Keep Chart's
    // backing-store dimensions so updating copy cannot clear a live canvas.
    charts.forEach(chart=>{
      const canvas=chart.canvas,next=canvas?.id&&draft.querySelector('#'+canvas.id);
      if(!next)return;
      ['width','height','style'].forEach(name=>{const value=canvas.getAttribute(name);if(value!==null)next.setAttribute(name,value);});
    });
  }
  function destroyView(preserveCharts=false){
    cancelTableRender();
    window.ExpeditionDependencies?.cancelCharts();
    // Retain one detached table, so other routes never scan its cells and a
    // return to the same archive does not rebuild it or lose the reading position.
    if(active!=='telemetry'){
      const host=$('telemetryData'),scroll=host?.querySelector('.table-scroll');
      if(scroll){host._dmsTableCache={scroll,top:scroll.scrollTop,left:scroll.scrollLeft};scroll.remove();}
    }
    cancelChartRender();
    viewQuery('.field-frame')?.contentWindow?.postMessage({type:'dms:field-visibility',visible:false},location.origin);
    viewQuery('.earth-frame')?.contentWindow?.postMessage({type:'dms:earth-visibility',visible:false},location.origin);
    window.ExpeditionActions?.destroy();window.ExpeditionSpecular?.destroy();earthObserver?.disconnect();earthObserver=null;fieldObserver?.disconnect();fieldObserver=null;
    if(!preserveCharts){charts.forEach(c=>c.destroy());charts=[];}
    if(map){map.remove();map=null;}
  }
  function finishSurfaces(){
    window.ExpeditionIcons?.mount();
    if(client?.mobile){window.ExpeditionSpecular?.mount();window.ExpeditionActions?.mount();}
  }
  function observeEarth(){
    const frame=viewQuery('.earth-frame');if(!frame)return;
    const send=visible=>frame.contentWindow?.postMessage({type:'dms:earth-visibility',visible},location.origin);
    let lastVisibility;
    const measure=()=>{const r=frame.getBoundingClientRect();return !document.hidden&&document.documentElement.dataset.clientPortrait!=='true'&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;};
    const sync=()=>{lastVisibility=measure();send(lastVisibility);};
    frame.onload=sync;sync();
    if(typeof window.IntersectionObserver==='function'){earthObserver=new IntersectionObserver(sync,{threshold:0});earthObserver.observe(frame);}
    else{const onScroll=()=>{if(measure()!==lastVisibility)sync();};window.addEventListener('scroll',onScroll,{passive:true});earthObserver={disconnect(){window.removeEventListener('scroll',onScroll);}};}
  }
  function fieldVisibility(frame,notify=true){
    const r=frame.getBoundingClientRect(), coveredTop=$('appHeader').getBoundingClientRect().bottom;
    const visible=!document.hidden&&document.documentElement.dataset.clientPortrait!=='true'&&r.width>0&&r.height>0&&r.bottom>coveredTop&&r.top<innerHeight;
    if(notify)frame.contentWindow?.postMessage({type:'dms:field-visibility',visible},location.origin);
    return visible;
  }
  function observeField(){
    const frame=viewQuery('.field-frame');if(!frame)return;
    let lastVisibility;
    const sync=()=>{
      lastVisibility=fieldVisibility(frame);
      const doc=frame.contentDocument, state=doc?.getElementById('polarScene')?.dataset.readyState;
      if(['ready','degraded','unavailable'].includes(state)||doc?.getElementById('sceneFallback')?.hidden===false)frame.closest('.mission-stage')?.classList.add('is-ready');
    };
    frame.onload=sync;sync();
    if(typeof window.IntersectionObserver==='function'){fieldObserver=new IntersectionObserver(()=>fieldVisibility(frame),{threshold:0,rootMargin:`-${Math.ceil($('appHeader').getBoundingClientRect().height)}px 0px 0px 0px`});fieldObserver.observe(frame);}
    else{const onScroll=()=>{if(fieldVisibility(frame,false)!==lastVisibility)lastVisibility=fieldVisibility(frame);};window.addEventListener('scroll',onScroll,{passive:true});fieldObserver={disconnect(){window.removeEventListener('scroll',onScroll);}};}
  }
  function instrumentChannels(){
    const gps=D.summary(rows,station).gps;
    return `<section class="instrument-channels"><div><h2>${t('监测项目','Measurements')}</h2><p>${t('舱内外温湿度、风速、风向、气压、太阳辐射、电压和电流','Temperature and humidity inside and outside the enclosure, wind speed and direction, pressure, solar irradiance, voltage and current')}</p>${station==='a01'&&!client?.mobile?revisionLink(t('查看设备演进','Instrument evolution')):''}</div><div><h2>${t('测站位置','Station location')}</h2><p class="gps-reading">${gps?n(Math.abs(gps.x),6)+(gps.x<0?'°S':'°N')+' / '+n(Math.abs(gps.y),6)+(gps.y<0?'°W':'°E'):t('暂无定位','No GPS fix')}</p>${gps?`<p>${date(gps.time)}${gps.n!=null?' · '+t('卫星数','Satellites')+' '+esc(gps.n):''}</p>`:''}${link('location',t('查看地图','View map')+' →')}</div></section>`;
  }
  function networkSummary(){
    const s=D.summary(rows,station),r=s.latest,c=D.channels(station);
    if(!s.total)return '';
    return `<section class="network-summary">${metric(t('舱内温度','Cabin temperature'),n(r[c[0].key]),'°C')}${metric(t('系统电压','System voltage'),n(r.v,3),'V')}${metric('SOC',n(s.soc,2),'%')}${metric(t('观测跨度','Observation span'),s.days??'—',t('天','days'))}<div class="network-trend"><span>${t('舱内温度 · 近 48 次','Cabin temperature · Last 48')}</span><div><canvas id="networkTrend" role="img" aria-label="${t('舱内温度趋势','Cabin temperature trend')}"></canvas></div></div></section>`;
  }
  function render() {
    if(['dashboard','network','globe'].includes(active)||active==='hardware'&&deviceView==='concept')window.TerrainPreparation?.begin();
    window.ExpeditionPreload?.(active==='hardware'&&deviceView==='concept'?'dashboard':active);
    const preserveCharts=active===renderedView;
    cancelAnimationFrame(paintFrame);destroyView(preserveCharts);header();
    document.documentElement.dataset.paper=client?.mobile?'false':'true';
    const renderers={dashboard:overview,sensors,telemetry:archive,network,location:network,hardware,analysis,calendar,globe,download,evolution};
    // Finish the detached draft first; connected scene frames must never be removed just to update a readout.
    const draft=document.createElement('div');draft.innerHTML=renderers[active]();
    if(active==='network'){const atlas=draft.querySelector('.atlas');atlas.classList.add('orbital-atlas');atlas.innerHTML=orbitalNetwork();}
    if(active==='hardware')draft.insertAdjacentHTML('beforeend',instrumentChannels());
    if(active==='network')draft.querySelector('.atlas').insertAdjacentHTML('afterend',networkSummary());
    if(status==='ready'&&client?.offline(station)&&active!=='dashboard')draft.insertAdjacentHTML('afterbegin',`<div class="offline-banner" role="status">${t('离线快照 · 非实时','Offline snapshot · Not live')} <time>${date(rows[0]?.time)}</time><button data-action="refresh">${t('重新连接','Reconnect')}</button></div>`);
    if(status==='error')draft.insertAdjacentHTML('afterbegin',`<div class="error-banner" role="alert">${t('观测数据读取失败','Observations unavailable')} <button data-action="refresh">${t('重试','Retry')}</button></div>`);
    if(preserveCharts)preserveChartSurfaces(draft);
    viewRoot=window.ExpeditionView.route($('view'),active);
    viewRoot.dataset.observationState=status;
    if(['dashboard','network'].includes(active))consumePreparedScene(viewRoot.querySelector(active==='dashboard'?'.field-frame':'.earth-frame'));
    window.ExpeditionView.renderDraft(viewRoot,draft);
    if(active==='calendar'&&client?.mobile&&(!preserveCharts||!selectedDay)){
      const strip=viewQuery('.calendar-months');
      const month=strip?.querySelector('[aria-pressed=true]')?.closest('.calendar-month');
      if(month)strip.scrollLeft=month.offsetLeft;
    }
    renderedView=active;
    observeEarth();observeField();
    $('recordWorkspace').hidden=active!=='telemetry';
    if(active==='telemetry')renderTable();
    paintFrame=requestAnimationFrame(()=>{if(active==='location')drawMap();drawVisibleCharts();});
    finishSurfaces();
    if(client?.mobile)window.ExpeditionAtmosphere?.setView(active);
    tick();
    if(status!=='loading')presentation?.resume();
  }
  function chartLoadState(canvas,state){
    const host=canvas?.parentElement;if(!host)return;
    let message=host.querySelector('.chart-load-state');
    if(state==='ready'){message?.remove();host.removeAttribute('aria-busy');return;}
    if(!message){message=document.createElement('div');message.className='chart-load-state';message.setAttribute('role','status');host.appendChild(message);}
    host.setAttribute('aria-busy',String(state==='loading'));
    message.replaceChildren(document.createTextNode(state==='error'?t('曲线暂未加载','Chart unavailable'):t('正在读取曲线…','Loading chart…')));
    if(state==='error'){const button=document.createElement('button');button.className='outline-button';button.dataset.action='retry-charts';button.textContent=t('重试','Retry');message.appendChild(button);}
  }
  function requestCharts(retry=false){
    const canvas=$({dashboard:'overviewChart',sensors:'signalChart',network:'networkTrend'}[active]);
    if(!canvas)return;
    if(!window.ExpeditionDependencies){chartLoadState(canvas,'error');return;}
    window.ExpeditionDependencies.watchCharts(canvas,state=>{
      chartLoadState(canvas,state);
      if(state==='ready')drawVisibleCharts();
    },{immediate:active==='sensors',retry});
  }
  function drawVisibleCharts(){
      cancelChartRender();
      // Keep unchanged plots. Selecting a channel reuses the one main graph.
      charts=charts.filter(chart=>{if(viewRoot?.contains(chart.canvas))return true;chart.destroy();return false;});
      if(document.hidden)return;
      if(!window.Chart){requestCharts();return;}
      viewRoot?.querySelectorAll?.('.chart-load-state').forEach(message=>{message.parentElement?.removeAttribute('aria-busy');message.remove();});
      if(active==='dashboard')drawChart('overviewChart',D.channels(station)[2],rows.slice(0,100));
      if(active==='sensors'){
        const defs=seriesChannels(),trend=visibleTrend(),prepared=prepareTimeline(trend);
        drawChart('signalChart',defs.find(c=>c.key===channel),trend,false,prepared.ordered,prepared.labels);
      }
      if(active==='network')drawChart('networkTrend',D.channels(station)[0],rows.slice(0,48),true);
  }
  function visibleTrend(){
    let cached=trendSlices.get(rows);if(!cached){cached=new Map();trendSlices.set(rows,cached);}if(cached.has(range))return cached.get(range);
    let trend;if(range==='all')trend=rows;
    else if(range==='24h'){const cutoff=D.timestamp(rows[0])-86400000;let low=0,high=rows.length;while(low<high){const middle=(low+high)>>1;if(D.timestamp(rows[middle])>=cutoff)low=middle+1;else high=middle;}trend=rows.slice(0,low);}
    else trend=rows.slice(0,100);cached.set(range,trend);return trend;
  }
  function drawChart(id,c,list,mini=false,preparedRows,preparedLabels) {
    const canvas=$(id);if(!canvas||!window.Chart||!c)return;
    const other=id==='signalChart'&&compareKey?referenceFor(c,D.channels(station)):null;
    const pair=other&&other.key===compareKey?other:null;
    const variable=pair?c[lang]+' / '+pair[lang]:c[lang];
    const axisTime=lang==='zh'?'采集时间':'Observation time',axisValue=variable+(c.unit?' ('+c.unit+')':'');
    canvas.setAttribute?.('aria-label',mini?c[lang]:variable+(lang==='zh'?'折线图；横轴：':' trend; horizontal axis: ')+axisTime+(lang==='zh'?'；纵轴：':'; vertical axis: ')+axisValue);
    const existing=charts.find(chart=>chart.canvas===canvas),signature=[station,lang,range,c.key,mini,pair?.key].join(':');
    const previous=existing&&chartStates.get(existing);
    const ordered=preparedRows||list.slice().reverse();
    const maintenanceEnabled=!window.ExpeditionClient?.mobile&&!mini;
    const timeAxis=maintenanceEnabled&&!!window.ExpeditionCharts?.gapSeries&&ordered.length>1&&D.time(ordered[0].time)<D.time(ordered[ordered.length-1].time);
    const timeLabel=(value,full=false)=>{const d=new Date(Number(value)),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+(full?' '+p(d.getHours())+':'+p(d.getMinutes()):'');};
    const gaps=maintenanceEnabled?(window.ExpeditionCharts?.gapIntervals(ordered)||[]).map(gap=>({
      ...gap,reason:window.InstrumentHistory?.gapReason(station,gap.from,gap.to,lang)
    })):[],gapKey=JSON.stringify(gaps);
    if(previous?.rows===rows&&previous.signature===signature){
      if(existing.options.plugins?.polarOptics)existing.options.plugins.polarOptics.gaps=gaps;
      if(maintenanceEnabled)window.ExpeditionCharts?.annotateGaps(canvas,gaps,lang,existing.chartArea,existing.width,window.ExpeditionCharts.gapBands(existing));
      if(previous.gapKey!==gapKey){existing.draw?.();previous.gapKey=gapKey;}
      return;
    }
    const rawValues=ordered.map(r=>c.key==='soc'?D.chargeAt(rows,station,r):c.key==='power'?historyBook.power(r):D.valid(r[c.key])?Number(r[c.key]):null),rawLabels=preparedLabels||ordered.map(r=>String(r.time).slice(0,16));
    const series=maintenanceEnabled&&window.ExpeditionCharts?.gapSeries?window.ExpeditionCharts.gapSeries(ordered,rawValues,rawLabels):{data:rawValues,labels:rawLabels,spans:[]};
    const config={type:'line',plugins:window.ExpeditionCharts?[window.ExpeditionCharts.finish(mini)]:[],
      data:{labels:timeAxis?series.times:series.labels,datasets:[{
        label:c[lang]+' / '+c.unit,data:series.data,
        borderColor:c.color,backgroundColor:context=>window.ExpeditionCharts?window.ExpeditionCharts.fill(context,c.color):c.color+'0c',
        borderWidth:mini?1.4:1.8,pointRadius:0,pointHoverRadius:4,pointHoverBackgroundColor:'#e2fffa',pointHoverBorderColor:c.color,
        pointHoverBorderWidth:2,pointHitRadius:12,fill:'start',spanGaps:false,tension:.12
      }]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},
        plugins:{polarOptics:{gaps,spans:series.spans,language:lang},legend:{display:false},tooltip:{enabled:!mini,backgroundColor:'#111e2af5',titleColor:'#adbfca',bodyColor:'#e1ebf1',padding:12,cornerRadius:9,borderColor:'#d3e5ef2e',borderWidth:1,titleFont:{family:window.ExpeditionCharts?.typeface||'sans-serif',size:11,weight:'normal'},bodyFont:{family:window.ExpeditionCharts?.typeface||'sans-serif',size:13}}},
        scales:{x:{display:!mini,title:{display:!mini,text:axisTime},grid:{display:!mini},ticks:{color:'#9bb0be',maxTicksLimit:6,maxRotation:0,callback:function(value){return this.getLabelForValue(value).slice(5,16);}}},
          y:{display:!mini,title:{display:!mini,text:axisValue},grid:{color:'#bbd4e610'},border:{display:false},ticks:{color:'#9bb0be',maxTicksLimit:5}}}
      }
    };
    if(c.key==='soc'){
      config.data.datasets[0].spanGaps=false;
      config.data.datasets[0].tension=0;
      if(range==='all')Object.assign(config.options.scales.y,{min:0,max:100});
    }
    if(id==='signalChart'&&timeAxis&&range==='all'&&window.InstrumentHistory&&station==='a01'){
      config.options.plugins.polarOptics.periods=window.InstrumentHistory.periods.map(p=>({
        from:D.time(p.start+' 00:00:00'),to:p.end?D.time(p.end+' 00:00:00'):D.time(ordered[ordered.length-1].time),label:trialLabel(p),short:localize(p.label)
      }));
      config.options.plugins.polarOptics.station=station;
    }
    // The field milestone follows the last measurement in every range.
    if(id==='signalChart'&&fieldPause())config.options.plugins.polarOptics.nextPhase=phaseCaption(historyBook.currentTrial(station));
    if(pair){
      const samples=ordered.map(r=>D.valid(r[pair.key])?Number(r[pair.key]):null);
      const reference=maintenanceEnabled&&window.ExpeditionCharts?.gapSeries?window.ExpeditionCharts.gapSeries(ordered,samples,rawLabels).data:samples;
      config.data.datasets.push({label:pair[lang]+' / '+pair.unit,data:reference,spanGaps:false,fill:false,tension:0});
    }
    // Read the original numeric sample so tooltips retain precision and pair each
    // reading with its unit, including after switching to a linear time axis.
    config.options.plugins.tooltip.callbacks={
      label:item=>Number.isFinite(item.raw)?c[lang]+'   '+(c.key==='soc'?n(item.raw,2):item.raw)+(c.unit?' '+c.unit:''):''
    };
    if(timeAxis){
      Object.assign(config.options.scales.x,{type:'linear',min:series.times[0],max:!config.options.plugins.polarOptics.nextPhase&&gaps.some(gap=>gap.to===null)?Date.now():series.times[series.times.length-1]});
      const shortWindow=config.options.scales.x.max-series.times[0]<3*86400000;
      config.options.scales.x.ticks.callback=value=>shortWindow?timeLabel(value,true).slice(5):timeLabel(value);
      // Anchor ticks to the displayed time interval. Default epoch steps otherwise
      // label short field series at arbitrary minutes.
      config.options.scales.x.afterBuildTicks=axis=>{
        const count=Math.max(2,Math.min(6,Math.floor((axis.width||300)/(shortWindow?115:105))+1));
        const from=axis.min,to=axis.max;
        axis.ticks=Array.from({length:count},(_,i)=>({value:i===count-1?to:Math.round(from+(to-from)*i/(count-1))}));
      };
      config.options.plugins.tooltip.callbacks.title=items=>{
        if(!items.length)return '';
        const stamp=timeLabel(items[0].parsed.x,true),book=window.InstrumentHistory;
        const period=book?.period(station,stamp),version=book?.lookup(station,stamp);
        return [stamp,version,period&&trialLabel(period)].filter(Boolean).join(' · ');
      };
    }
    if(existing){
      const next=window.ExpeditionCharts?.configure(config,c.key,mini)||config;
      existing.data=next.data;existing.options=next.options;existing.update('none');
      chartStates.set(existing,{rows,signature,gapKey});
    }else{
      const chart=new Chart(canvas,window.ExpeditionCharts?.configure(config,c.key,mini)||config);
      charts.push(chart);chartStates.set(chart,{rows,signature,gapKey});
    }
  }
  function mapLoadState(host,state){
    host.setAttribute('aria-busy',String(state==='loading'));
    host.innerHTML=`<div class="empty-state" role="status">${state==='error'?t('地图暂不可用，坐标与记录仍可查看。','Map unavailable. Coordinates and records remain accessible.'):t('正在读取地理底图…','Loading geographic map…')}${state==='error'?`<p><button class="outline-button" data-action="retry-map">${t('重试地图','Retry map')}</button></p>`:''}</div>`;
  }
  function drawMap(retry=false){
    const host=$('atlasMap');if(active!=='location'||!host||map)return;
    const dependencies=window.ExpeditionDependencies;
    if(!dependencies){mapLoadState(host,'error');return;}
    if(dependencies.state('map')!=='ready'){
      if(dependencies.state('map')==='error'&&!retry){mapLoadState(host,'error');return;}
      mapLoadState(host,'loading');
      dependencies.load('map',{retry}).then(()=>{if(active==='location'&&$('atlasMap')===host&&!map)drawMap();},()=>{if(active==='location'&&$('atlasMap')===host&&!map)mapLoadState(host,'error');});
      return;
    }
    if(!window.L){mapLoadState(host,'error');return;}
    host.removeAttribute('aria-busy');
    host.replaceChildren();
    const gps=D.summary(rows,station).gps, center=gps?[Number(gps.x),Number(gps.y)]:[-75,0];
    try{
      map=L.map(host,{zoomControl:true,scrollWheelZoom:true});map.setView(center,gps?7:2);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
      Object.entries({...networkRows,[station]:rows}).forEach(([id,data])=>{const p=D.summary(data||[],id).gps;if(!p)return;L.circleMarker([Number(p.x),Number(p.y)],{radius:id===station?9:5,color:'#bdedda',weight:2,fillColor:'#9bd5c0',fillOpacity:.6}).addTo(map).bindPopup(`<strong>DMS–${id.toUpperCase()}</strong><br>${date(p.time)}<br><a href="${url('dashboard',id)}">${t('进入任务现场','Open mission')}</a>`);});
      if(!gps)host.insertAdjacentHTML('beforeend',`<div class="map-empty-note">${t('暂无 GPS 定位，地图仅示意观测区域。','No GPS fix. The map shows the study area only.')}</div>`);
    }catch(e){try{map?.remove();}catch(ignore){}map=null;mapLoadState(host,'error');}
  }
  function sameObservations(left,right){
    if(left===right)return true;
    if(!Array.isArray(left)||!Array.isArray(right)||left.length!==right.length)return false;
    for(let i=0;i<left.length;i++){
      const a=left[i],b=right[i];if(a===b)continue;
      if(!a||!b)return false;
      const keys=Object.keys(a);if(keys.length!==Object.keys(b).length)return false;
      for(const key of keys){
        if(!Object.prototype.hasOwnProperty.call(b,key))return false;
        const value=a[key],other=b[key];
        if(value!==other&&(!(value&&other&&typeof value==='object'&&typeof other==='object')||JSON.stringify(value)!==JSON.stringify(other)))return false;
      }
    }
    return true;
  }
  function sameObservationPayload(left,right){return left===right||(!D.isSnapshot(left)&&!D.isSnapshot(right)&&sameObservations(left,right));}
  function requiresHistory(){return active==='telemetry'?(window.DMS_TELEMETRY_ACCESS?.isUnlocked?.()??true):active==='sensors'&&range!=='100';}
  function viewNeedsHistory(data=rows){if(!D.isSnapshot(data))return false;const summary=D.summary(data,station);return active==='telemetry'&&!Array.isArray(summary.tableKeys)||active==='analysis'&&!Array.isArray(summary.groupCoverage)||station==='a01'&&active==='evolution'&&!Array.isArray(summary.trials);}
  function showPreparedHistory(){
    const prepared=!client?.mobile&&window.ObservationLoader?.peek(station);if(!prepared)return false;
    rows=prepared;networkRows[station]=rows;status='ready';render();load(true);return true;
  }
  async function fetchObservations(id,signal,full=requiresHistory()){
    if(client?.native)return D.normalize(await client.readObservations(D.sources[id],signal));
    let timer;
    const timeout=new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('Observation request timed out')),15000);});
    const read=(async()=>{
      if(window.ObservationLoader&&!client?.mobile)return window.ObservationLoader.read(id,{full,signal});
      const options={cache:'no-store'};if(signal)options.signal=signal;
      const response=await fetch('./'+D.sources[id],options);if(!response.ok)throw Error('HTTP '+response.status);
      return D.normalize(await response.json());
    })();
    try{return await Promise.race([read,timeout]);}finally{clearTimeout(timer);}
  }
  async function load(quiet=false){
    const request=++generation,requestStation=station;if(controller)controller.abort();controller=typeof AbortController==='function'?new AbortController():null;const localController=controller;
    if(!quiet){status='loading';rows=[];render();}refreshing=true;
    try{
      const wasOffline=client?.offline(requestStation);
      let next=await fetchObservations(requestStation,localController?.signal);if(request!==generation)return;
      if((requiresHistory()||viewNeedsHistory(next))&&D.isSnapshot(next)){next=await fetchObservations(requestStation,localController?.signal,true);if(request!==generation)return;}
      const unchanged=quiet&&status==='ready'&&wasOffline===client?.offline(requestStation)&&sameObservationPayload(next,rows);
      if(!unchanged)rows=next;networkRows[requestStation]=rows;status='ready';refreshing=false;if(!unchanged)render();
      else if(['dashboard','sensors'].includes(active))drawVisibleCharts();
      else if(active==='telemetry')syncRecordMaintenance();
      if(!['dashboard','network','globe'].includes(active)&&!(active==='hardware'&&deviceView==='concept'))presentation?.ready();
      presentation?.resume();
      if(active==='network'||active==='location'){
        let networkChanged=false;
        await Promise.all(Object.keys(D.sources).filter(id=>id!==requestStation).map(async id=>{try{const other=await fetchObservations(id,localController?.signal);if(request===generation&&!sameObservationPayload(other,networkRows[id])){networkRows[id]=other;networkChanged=true;}}catch(e){if(request===generation&&networkRows[id]!==null){networkRows[id]=null;networkChanged=true;}}}));
        if(request===generation&&networkChanged)render();
      }
    }catch(e){if(request!==generation)return;localController?.abort();rows=[];status='error';refreshing=false;render();}
  }
  function readRoute(){const p=new URLSearchParams(location.search),entry=window.ExpeditionEntry;active=entry&&location.pathname?.split('/').pop()===entry.file&&views.includes(entry.view)?entry.view:views.includes(p.get('view'))?p.get('view'):'dashboard';station=Object.prototype.hasOwnProperty.call(D.sources,p.get('station'))?p.get('station'):'a01';if(active==='sensors'&&p.has('sensor')&&(D.channels(station).some(c=>c.key===p.get('sensor'))||['power','soc'].includes(p.get('sensor')))){channel=p.get('sensor');range=['all','24h'].includes(p.get('range'))?p.get('range'):'100';}if(active==='evolution')activeTrial=p.has('phase')&&historyBook.periods.some(p1=>p1.id===p.get('phase'))?p.get('phase'):null;}
  function navigate(view,node=station,sensor,phase){
    if(view==='hardware'&&active!=='hardware')deviceView='photos';
    if(view!==active||node!==station)stationExpanded=false;
    const changed=node!==station;active=view;station=node;
    history.pushState({},'',url(view,node)+(sensor?'&sensor='+encodeURIComponent(sensor)+(range==='all'?'&range=all':''):'')+(phase?'&phase='+encodeURIComponent(phase):''));
    if(changed){channel=null;compareKey=null;selectedDay=null;const lock=document.querySelector('.access-lock');if(lock&&!lock.hidden)lock.click();load();}
    else if((requiresHistory()||viewNeedsHistory())&&D.isSnapshot(rows)){if(!showPreparedHistory())load();}
    else{render();if(['network','location'].includes(view))load(true);}
    $('content').focus({preventScroll:true});window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  // Prepare an explicitly requested scene through its normal preload/cache lane.
  // A hidden instrument can parse its page while its GPU bootstrap stays inert.
  function preloadNetworkIntent(e){
    const connection=window.navigator?.connection;
    if(document.hidden||connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType))return;
    if(e.type==='pointerover'&&e.pointerType==='touch')return;
    if(e.type==='pointerdown'&&e.button!==0)return;
    if(e.type!=='pointerdown'&&active==='dashboard'&&viewQuery('.mission-stage:not(.is-ready)'))return;
    const a=e.target?.closest?.('a[data-route]');
    if(a&&['network','globe'].includes(a.dataset.route))window.ExpeditionPreload?.(a.dataset.route);
    if(a)presentation?.intent(a.dataset.route,a.dataset.node||station);
    if(a)prepareRouteIntent(a.dataset.route,a.dataset.node||station,['focusin','pointerdown'].includes(e.type));
    const b=e.target?.closest?.('button');if(b?.dataset.range&&b.dataset.range!=='100')presentation?.intent('telemetry');
    if(b?.dataset.device==='concept')prepareInstrumentIntent();
  }
  function prepareInstrumentIntent(){
    if(active!=='hardware'||deviceView!=='photos'||instrumentSeen||client?.mobile)return;
    const stage=viewQuery('.instrument-stage.photo-mode');if(!stage)return;
    if(stage.querySelector('.field-frame'))return;
    try{
      stage.insertAdjacentHTML('afterbegin',scene('instrument',true));const frame=stage.querySelector('.field-frame');if(!frame)return;
      rememberPreparedScene(frame,'field');
      window.ExpeditionPreload?.('dashboard');
    }catch(error){/* Actual selection retains its normal frame path. */}
  }
  function discardFailedInstrument(){
    if(client?.mobile)return;
    const frame=viewQuery('.instrument-stage .field-frame');if(!frame?.hidden)return;
    if(consumePreparedScene(frame))instrumentSeen=false;
  }
  function rememberPreparedScene(frame,kind){
    if(!frame)return;const preparation={pending:true,kind};scenePreparations.set(frame,preparation);frame.addEventListener('load',()=>{preparation.pending=false;},{once:true});
  }
  function consumePreparedScene(frame){
    const preparation=frame&&scenePreparations.get(frame);if(!preparation)return false;scenePreparations.delete(frame);if(preparation.pending)return false;
    try{
      const doc=frame.contentDocument;if(doc&&doc.readyState!=='complete')return false;
      const child=frame.contentWindow,host=doc?.getElementById(preparation.kind==='earth'?'earthViewport':'polarScene');
      const started=preparation.kind==='earth'?child?.DMSSceneExecutionStarted===true:child?.PolarFieldFrame?.version===1;
      if(host&&host.dataset.readyState!=='unavailable'&&started&&typeof child.THREE?.WebGLRenderer==='function'&&child.DMSSceneLibraryFailed!==true)return false;
    }catch(error){/* A failed speculative page must not consume the real selection. */}
    frame.remove();return true;
  }
  function prepareRouteIntent(view,node,explicit=false){
    if(!['dashboard','network'].includes(view)||active===view||typeof window.ExpeditionView?.prepare!=='function'||client?.mobile||node!==station)return;
    const origin={active,station,lang,generation:sceneIntentGeneration};
    if(view==='dashboard')window.TerrainPreparation?.begin();
    try{Promise.resolve(window.ExpeditionPreload?.(view,true)).then(results=>{
      // A failed preload is not a failed scene. Explicit intent may prepare the
      // original frame, whose ordered script recovery can retry transient errors.
      // Hover alone still requires successful hints and never starts recovery.
      if(!Array.isArray(results)||results.includes(false)&&!explicit||document.hidden||client?.mobile||active!==origin.active||station!==origin.station||lang!==origin.lang||sceneIntentGeneration!==origin.generation)return;
      const connection=window.navigator?.connection;if(connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType))return;
      const page=window.ExpeditionView.prepare($('view'),view);if(!page||page.childNodes.length)return;
      const draft=document.createElement('div');draft.innerHTML=view==='dashboard'?overview():network('network');
      if(view==='network'){const atlas=draft.querySelector('.atlas');atlas.classList.add('orbital-atlas');atlas.innerHTML=orbitalNetwork();atlas.insertAdjacentHTML('afterend',networkSummary());}
      window.ExpeditionView.prepare($('view'),view,draft);
      rememberPreparedScene(page.querySelector(view==='dashboard'?'.field-frame':'.earth-frame'),view==='dashboard'?'field':'earth');
    }).catch(()=>{});}catch(error){/* Navigation retains its original construction path. */}
  }
  document.addEventListener('focusin',preloadNetworkIntent);
  document.addEventListener('pointerover',preloadNetworkIntent,{passive:true});
  document.addEventListener('pointerdown',preloadNetworkIntent,{passive:true});
  if(!('PointerEvent' in window))document.addEventListener('mouseover',preloadNetworkIntent,{passive:true});
  document.addEventListener('change',event=>{
    if(active!=='sensors'||!event.target.matches?.('select[data-variable]'))return;
    const selected=seriesChannels().find(def=>def.key===event.target.value);
    if(selected)selectVariable(selected.key);
  });
  function syncSeriesRoute(){
    history.replaceState(history.state,'',url('sensors')+'&sensor='+encodeURIComponent(channel)+(range==='100'?'':'&range='+range));
  }
  function selectVariable(key){
    if(key===channel)return;
    channel=key;compareKey=null;
    syncSeriesRoute();
    render();window.scrollTo({top:0,behavior:'smooth'});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-route]');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();if(a.dataset.sensor&&a.dataset.route==='sensors'){channel=a.dataset.sensor;compareKey=null;range=a.dataset.range==='all'?'all':'100';}if(a.dataset.route==='evolution')activeTrial=a.dataset.phase||null;navigate(a.dataset.route,a.dataset.node||station,a.dataset.sensor,a.dataset.phase);
      if(a.dataset.phase)viewQuery('.trial-compose')?.scrollIntoView({block:'start',behavior:'instant'});return;}
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.action==='station-details'){
      stationExpanded=!stationExpanded;
      render();
      const toggle=viewQuery('.station-toggle');
      toggle?.focus({preventScroll:true});
      if(stationExpanded)viewQuery('#observations')?.scrollIntoView({block:'start',behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    if(b.dataset.revision!==undefined){
      activeVersion=Number(b.dataset.revision);
      const rail=b.closest('.revision-rail'),version=historyBook.versions[activeVersion];
      rail.querySelectorAll('[data-revision]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
      rail.querySelector('.revision-abstract').innerHTML=revisionDetail(version);
      return;
    }
    if(b.dataset.labPhoto!==undefined){
      const album=b.closest('.lab-album');
      activePhoto=Number(b.dataset.labPhoto);
      album.querySelectorAll('[data-lab-photo]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
      album.querySelector('.lab-focus').innerHTML=labFocus();
      return;
    }
    if(b.dataset.trial){
      activeTrial=b.dataset.trial;
      const report=b.closest('.trial-report'),fragment=document.createElement('div');fragment.innerHTML=trialPanel();
      report.querySelectorAll('[data-trial]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
      report.querySelector('.trial-note').replaceChildren(...fragment.querySelector('.trial-note').childNodes);
      if(active==='evolution')history.replaceState(history.state,'',url('evolution')+'&phase='+encodeURIComponent(activeTrial));
      return;
    }
    if(b.dataset.day&&active==='calendar'){
      const current=viewQuery('.day-count[aria-pressed=true]');
      if(current){current.tabIndex=-1;current.setAttribute('aria-pressed','false');}
      selectedDay=b.dataset.day;b.tabIndex=0;b.setAttribute('aria-pressed','true');
      const cursor=viewQuery('.volume-plot i');
      if(cursor)cursor.style.left=b.dataset.marker;
      const output=viewQuery('.calendar-key output');if(output)output.textContent=b.getAttribute('aria-label');
      return;
    }
    if(b.dataset.compare&&active==='sensors'){
      compareKey=compareKey===b.dataset.compare?null:b.dataset.compare;render();
    }
    if(b.dataset.channel)selectVariable(b.dataset.channel);
    if(b.dataset.range&&b.dataset.range!==range){range=b.dataset.range;syncSeriesRoute();if(requiresHistory()&&D.isSnapshot(rows)){if(!showPreparedHistory())load();}else render();}
    if(b.dataset.device){if(b.dataset.device==='concept')discardFailedInstrument();deviceView=b.dataset.device;render();}
    if(b.dataset.photo!==undefined){photo=Number(b.dataset.photo)===1?1:0;render();viewQuery('.photo-original')?.focus({preventScroll:true});}
    if(b.dataset.action==='language'){lang=lang==='zh'?'en':'zh';try{localStorage.setItem('anx-lang',lang);}catch(e){}document.documentElement.dataset.lang=lang;window.dispatchEvent(new Event('anx:langchange'));render();}
    if(b.dataset.action==='export-records'&&active==='telemetry')exportRecords();
    if(b.dataset.action==='refresh')load(true);
    if(b.dataset.action==='retry-charts')requestCharts(true);
    if(b.dataset.action==='retry-map')drawMap(true);
    if(['previous-photo','next-photo'].includes(b.dataset.action)){photo=photo===0?1:0;render();}
  });
  document.addEventListener('keydown',event=>{
    if(active!=='calendar'||!event.target.matches?.('.day-count'))return;
    const days=Array.from(viewRoot.querySelectorAll('.day-count')),i=days.indexOf(event.target);
    const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7,Home:-i,End:days.length-1-i}[event.key];
    if(!Number.isInteger(step))return;
    event.preventDefault();const next=days[Math.max(0,Math.min(days.length-1,i+step))];next.click();next.focus();
  });
  document.addEventListener('visibilitychange',()=>{const frame=viewQuery('.field-frame');if(frame)fieldVisibility(frame);if(document.hidden)cancelChartRender();else{drawVisibleCharts();presentation?.resume();}});
  // Keep text from scrolling through the transparent scene navigation.
  let headerRaised;
  function syncHeaderContrast(){
    const raised=window.scrollY>24;
    if(raised===headerRaised)return;
    headerRaised=raised;
    $('appHeader').classList.toggle('over-content',raised);
  }
  window.addEventListener('scroll',syncHeaderContrast,{passive:true});
  window.addEventListener('pageshow',syncHeaderContrast);
  syncHeaderContrast();
  window.addEventListener('dms:client-orientation',()=>{const frame=viewQuery('.field-frame');if(frame)fieldVisibility(frame);earthObserver?.disconnect();observeEarth();});
  window.addEventListener('message',e=>{
    if(e.origin===location.origin&&['ready','degraded','unavailable'].includes(e.data?.state)){
      const visibleFrame=e.data.type==='dms:earth-ready'?viewQuery('.earth-frame'):e.data.type==='dms:field-ready'?viewQuery('.field-frame'):null;
      if(visibleFrame&&e.source===visibleFrame.contentWindow)presentation?.ready();
    }
    const frame=viewQuery('.field-hero .field-frame');
    if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
    if(e.data?.type==='dms:field-ready'&&['ready','degraded','unavailable'].includes(e.data.state))frame.closest('.mission-stage')?.classList.add('is-ready');
    if(e.data?.type==='dms:field-scroll'){const delta=e.data.deltaY;if(Number.isFinite(delta))window.scrollBy({top:Math.max(-innerHeight,Math.min(innerHeight,delta)),left:0,behavior:'instant'});}
  });
  window.addEventListener('anx:telemetryaccess',()=>{if(active==='telemetry'){if(requiresHistory()&&D.isSnapshot(rows)){if(!showPreparedHistory())load();}else{renderTable();finishSurfaces();}}});
  window.addEventListener('popstate',()=>{stationExpanded=false;const before=station;readRoute();if(before!==station){compareKey=null;selectedDay=null;if(active!=='sensors'||!new URLSearchParams(location.search).has('sensor'))channel=null;const lock=document.querySelector('.access-lock');if(lock&&!lock.hidden)lock.click();load();}else if((requiresHistory()||viewNeedsHistory())&&D.isSnapshot(rows)){if(!showPreparedHistory())load();}else{render();if(['network','location'].includes(active))load(true);}});
  window.addEventListener('pagehide',event=>{sceneIntentGeneration++;if(!event.persisted)presentation?.dispose();});
  window.addEventListener('pageshow',()=>presentation?.resume());
  function tick(){const clock=$('clock');if(clock)clock.textContent=new Date().toISOString().slice(11,19)+' UTC';}
  setInterval(tick,1000);setInterval(()=>{if(!document.hidden&&!refreshing)load(true);},60000);
  // Desktop panes can be narrower than a phone in landscape. Width changes
  // reflow this document without destroying the user's selection or 3D state.
  // Chart.js rasterizes text once. Refresh charts that painted before the font arrived.
  document.fonts?.load?.('500 13px "Polar Sans"').then(()=>{
    for(const chart of charts)chart.update('none');
  }).catch(()=>{});
  readRoute();
  document.documentElement.dataset.lang=lang;window.dispatchEvent(new Event('anx:langchange'));load();
})();
