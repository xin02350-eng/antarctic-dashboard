/* R&D milestones and station records are separate evidence. Hardware documents
 * date designs, not a firmware flash or an installation on a particular node.
 * Windows are half-open in the original station clock. Never infer versions from
 * sample density, a restart, voltage changes or a missing transmission. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.InstrumentHistory=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  // The project chronology dates development work, not station deployments.
  // July's photos are explicitly captioned V0.3. The V0.4 design brief also
  // discusses radio sleep and fault isolation, but gives no changeover date.
  const versions=[
    {id:'V0.1',date:['原理验证','Proof of concept'],name:['基础原型','First prototype'],
      text:['主控读取传感器数据，再通过无线模块把读数发回接收端。','The controller reads the sensors and sends the measurements to a receiver by radio.'],
      events:[]},
    {id:'V0.2',date:['2025.12.19','19 Dec 2025'],name:['光伏自供电','Solar supply'],
      text:['光伏板和电池为原型机供电。加装保险丝与接线端子，恢复供电后可自动重启。','A solar panel and battery powered the prototype. The team added fuses, terminal blocks and automatic restart after a power outage.'],
      events:[['2025.12.19',['户外运行','Outdoor test'],['整机连续运行 72 小时。','The prototype ran for 72 hours outdoors.']],
              ['2026.02.05',['定位与休眠','GPS and sleep'],['加装 GPS，每 20 分钟采样一次，其余时间休眠。','The GPS-equipped unit slept between samples taken every 20 minutes.']]]},
    {id:'V0.3',date:['2026.03.26','26 Mar 2026'],name:['PCB 集成','PCB integration'],
      text:['用印制电路板替代面包板。LoRa 无线模块与主控分开供电，加装稳压电容。整机在户外连续测试 72 小时。','A printed circuit board replaced the breadboard. The LoRa radio and controller used separate power supplies with stabilizing capacitors. Outdoor testing lasted 72 hours.'],
      events:[['2026.07.12',['电路改进','Circuit update'],['加装耐低温电池与外壳。无线模块随主控休眠，各路传感器可独立隔离故障。','Cold-rated cells and housing were added. The RA-08 sleeps with the controller. A sensor fault can be isolated.']],
              ['2026.07.20',['低温试验','Cold testing'],['主控、通信模块与传感器在 −30 °C 下连续测试一周。','Controller, radio and sensors were tested at −30 °C for one week.']],
              ['2026.12',['温度循环','Thermal cycling'],['反复降温、回温，观察材料的变化。','The team cooled and warmed the prototype repeatedly to check for changes in its materials.']]]},
    {id:'V0.4',date:['设计方案','Design stage'],name:['低功耗协同','Power management'],
      text:['面向极寒和弱信号环境，改进供电与数据回传。','The design addresses cold-weather power and intermittent radio links.'],
      events:[['01',['低温供电','Cold operation'],['选用钛酸锂电池，支持低温充电。','The design specifies lithium titanate cells for charging in the cold.']],
              ['02',['数据补发','Retransmission'],['断联时保存数据，恢复通信后补发。','Store unsent observations locally and retry when the link recovers.']]]}
  ];
  const periods=[
    {id:'assembly',start:'2026-08-25',end:'2026-09-01',label:['8 月','Aug'],title:['PCB 联调','PCB commissioning'],
      detail:['检查电路板供电和耐低温线材。8 月 25 日，A01 首次记录观测数据。','In August, the team checked the power supply and cold-rated wiring on the two-layer board. The first A01 record dates to 25 August.']},
    {id:'endurance',start:'2026-09-01',end:'2026-11-01',label:['9–10 月','Sep–Oct'],title:['低温长测','Cold endurance'],
      detail:['9 月底至 10 月初测试光伏板。','Solar panel tests ran from late September to early October.']},
    {id:'revision',start:'2026-11-01',end:'2026-12-01',label:['11 月','Nov'],title:['电路修订','Circuit revision'],
      detail:['重新布置电路板上的元件。A01 本月没有观测记录。','The board layout changed. A01 recorded no observations this month.']},
    {id:'cycle',prototype:'V0.3',start:'2026-12-01',end:'2026-12-27',label:['12.01–26','1–26 Dec'],title:['温度循环','Thermal cycling'],
      detail:['12 月 5 日，A01 恢复采集。','A01 resumed sampling on 5 December.']},
    {id:'field',start:'2026-12-27',end:null,label:['12.27 起','From 27 Dec'],title:['野外测试与硬件升级','Field testing and hardware upgrades'],
      detail:['12 月 27 日起，监测装置进入野外测试阶段，同步开展硬件升级。','Field testing of the monitoring station began on 27 December, alongside hardware upgrades.']}
  ];
  // Current work is independent of the last uploaded measurement.
  function currentTrial(station,now=Date.now()){
    const day=new Date(now+8*3600000).toISOString().slice(0,10);
    const entry=period(station,day);
    return entry?.id==='field'?entry:null;
  }
  // Only add a per-station attribution when the acquisition log identifies the
  // hardware and its actual effective dates. Test dates alone are insufficient.
  const installations=[];
  // Endpoints are the last and next days with samples. Only the days strictly
  // between them are eligible for the maintenance hatch on the calendar.
  const maintenance=[
    {station:'a01',from:'2026-10-23',to:'2026-10-27',reason:['设备调试','Device testing']},
    {station:'a01',from:'2026-10-27',to:'2026-12-05',reason:['设备升级调试','Device commissioning']}
  ];
  function gapReason(station,from,to,lang){
    if(!to&&from?.slice(0,10)==='2026-12-26'&&currentTrial(station))
      return lang==='en'?'Field testing and hardware upgrades':'野外测试与硬件升级';
    const entry=maintenance.find(m=>m.station===station&&m.from===from?.slice(0,10)&&m.to===to?.slice(0,10));
    if(entry)return entry.reason[lang==='en'?1:0];
    return lang==='en'?'Observation gap':'采集间断';
  }
  // Dated engineering events are independent of station sample counts.
  const milestones=[
    {station:'a01',day:'2026-08-03',label:['双层板设计','Two-layer PCB design']},
    {station:'a01',day:'2026-08-25',label:['首次采集','First observations']},
    {station:'a01',day:'2026-10-27',label:['短时恢复采集','Brief resumption']},
    {station:'a01',day:'2026-11-16',label:['四层板设计','Four-layer PCB design'],detail:['新增三路光伏电流监测','Three PV current inputs added']},
    {station:'a01',day:'2026-12-05',label:['恢复采集','Sampling resumed']}
  ];
  // No exact day is known for this test, so it only appears on the month card.
  const monthlyNotes=[
    {station:'a01',month:'2026-09',when:['月底','Late Sep'],label:['光伏板测试','Solar panel tests']}
  ];
  function maintenanceDay(station,day){
    return maintenance.find(m=>m.station===station&&day>m.from&&day<m.to);
  }
  const contains=(entry,time)=>time>=entry.start&&(!entry.end||time<entry.end);
  function lookup(station,time,assignments=installations){
    if(typeof time!=='string')return null;
    const match=assignments.filter(entry=>entry.station===station&&contains(entry,time));
    return match.length===1?match[0].version:null;
  }
  function period(station,time){
    return station==='a01'&&typeof time==='string'?periods.find(entry=>contains(entry,time)):undefined;
  }
  function power(row){
    const numeric=v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v));
    if(!numeric(row?.v)||!numeric(row?.a))return null;
    const watts=Number(row.v)*Number(row.a)/1000;
    return Number.isFinite(watts)?Number(watts.toFixed(9)):null;
  }
  function median(values){
    const n=values.length;
    if(!n)return null;
    values.sort((a,b)=>a-b);
    return (values[(n-1)>>1]+values[n>>1])/2;
  }
  // Two documented intervals in the A01 series. Compute all columns over
  // matched samples. The power median is not the product of the medians.
  const caseDates=[['2026-09-07','2026-09-08'],['2026-10-08','2026-10-09']];
  const comparisons=new WeakMap();
  function powerCases(rows,station){
    if(station!=='a01')return [];
    if(comparisons.has(rows))return comparisons.get(rows);
    const days=new Map(caseDates.flat().map(day=>[day,[]]));
    for(const row of rows){
      const group=days.get(row.time?.slice(0,10));
      if(group&&power(row)!==null)group.push(row);
    }
    const pairs=caseDates.filter(pair=>pair.every(day=>days.get(day).length)).map(pair=>pair.map(day=>{
      const samples=days.get(day);
      return {day,n:samples.length,v:median(samples.map(r=>Number(r.v))),
        a:median(samples.map(r=>Number(r.a))),p:median(samples.map(power))};
    }));
    comparisons.set(rows,pairs);return pairs;
  }
  const memo=new WeakMap();
  function summarize(rows,station){
    if(station!=='a01')return [];
    if(memo.has(rows))return memo.get(rows);
    const groups=periods.map(entry=>{
      const subset=rows.filter(row=>contains(entry,row.time));
      const watts=subset.map(power).filter(v=>v!==null),n=watts.length;
      // A01's ambient temperature channel is t. Include the date of its low
      // so the trial notes need no hard-coded temperature or full archive fetch.
      let low=null;
      const minima=new Map();
      for(const row of subset){
        if(row.t==null||typeof row.t==='boolean'||String(row.t).trim()==='')continue;
        const value=Number(row.t);
        if(!Number.isFinite(value))continue;
        if(!low||value<low.value||value===low.value&&row.time<low.time)low={value,time:row.time};
        const day=row.time.slice(0,10);
        if(!minima.has(day)||value<minima.get(day))minima.set(day,value);
      }
      const assigned=new Set(subset.map(row=>lookup(station,row.time)));
      return {id:entry.id,total:subset.length,n,median:median(watts),low,dailyLows:[...minima].sort(([a],[b])=>a.localeCompare(b)),version:assigned.size===1?[...assigned][0]:null};
    });
    memo.set(rows,groups);return groups;
  }
  return {versions,periods,period,currentTrial,lookup,power,powerCases,summarize,gapReason,monthlyNotes,maintenanceDay,milestones};
});
