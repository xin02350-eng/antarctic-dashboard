/* Unmodified header from 370cded2; test-only. */
  function header() {
    const navItem=(v,i)=>`<a href="${url(v)}" data-route="${v}" ${active===v||(v==='network'&&active==='location')?'aria-current="page"':''}><span class="nav-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span>${labels[v][lang==='zh'?0:1]}</span><span class="nav-arrow" aria-hidden="true">→</span></a>`;
    $('appHeader').innerHTML=`<div class="navigation-rail"><a class="wordmark" href="${url('dashboard')}" data-route="dashboard"><b>DMS<span>POLAR SYSTEMS</span></b></a><nav class="primary-nav" aria-label="${t('主导航','Main navigation')}">${['dashboard','network','sensors','telemetry','analysis','hardware'].map(navItem).join('')}</nav><div class="header-end"><label class="station-select"><span class="sr-only">${t('观测节点','Observation node')}</span><select id="stationSelect">${['a01','a02','a03'].map(s=>`<option value="${s}" ${s===station?'selected':''}>DMS–${s.toUpperCase()}</option>`).join('')}</select></label><button class="language" data-action="language" aria-label="${t('Switch to English','切换中文')}">${t('EN','中')}</button></div></div>`;
    $('appFooter').innerHTML=`<span>DMS / POLAR</span><div>${link('globe',t('全球视野','Global view'))}${link('download',t('客户端下载','Download app'))}<a href="${client?.mobile?'./field-frame.html?profile=instrument&client=mobile&lang='+lang+'&station='+station:'./observatory.html?station='+station}">${t('沉浸现场','Immersive field')} →</a></div><time id="clock"></time>`;
    $('stationSelect').addEventListener('change',e=>navigate(active,e.target.value));
    document.title=`${labels[active][lang==='zh'?0:1]} / DMS`;
    document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.documentElement.dataset.lang=lang;
    document.body.dataset.view=active;
    keepMobileNavigationVisible();
  }
