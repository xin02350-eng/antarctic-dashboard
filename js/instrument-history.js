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
      text:['把传感器、主控和无线模块接通，验证从读数到回传的完整流程。','The first prototype connected sensors, controller and radio to test the path from measurement to reception.'],
      events:[['01',['采集','Acquisition'],['主控读取传感器数据。','The controller reads the sensors.']],
              ['02',['回传','Telemetry'],['无线模块向接收端发送观测值。','The radio transmits observations to the receiver.']]]},
    {id:'V0.2',date:['2025.12.19','19 Dec 2025'],name:['光伏自供电','Solar supply'],
      text:['面包板接入光伏板和电池，增加保险丝与接线端子，断电后可自动重启。','A battery and solar panel powered the breadboard. Fuses, terminal blocks and automatic restart protected the supply.'],
      events:[['2025.12.19',['户外运行','Outdoor test'],['光伏与电池联合供电，连续测试 72 小时。','The prototype ran outdoors for 72 hours on solar and battery power.']],
              ['2026.02.05',['定位与休眠','GPS and sleep'],['加装 GPS，按 20 分钟周期采样，间歇休眠。完成下一版 PCB 设计。','GPS was added. The unit slept between samples taken every 20 minutes. The next PCB was designed.']]]},
    {id:'V0.3',date:['2026.03.26','26 Mar 2026'],name:['PCB 集成','PCB integration'],
      text:['用 PCB 替代面包板，LoRa 与主控分开供电，加装稳压电容。整机在户外连续测试 72 小时。','A PCB replaced the breadboard. Separate LoRa power and stabilizing capacitors were tested outdoors for 72 hours.'],
      events:[['2026.07.12',['电路改进','Circuit update'],['加装耐低温电池与外壳，RA-08 联动休眠，隔离单路传感器故障。','Cold-rated cells and housing were added. The RA-08 sleeps with the controller. A sensor fault can be isolated.']],
              ['2026.07.20',['低温试验','Cold testing'],['主控、通信模块与传感器在 −30 °C 下连续测试一周。','Controller, radio and sensors were tested at −30 °C for one week.']],
              ['2026.12.17',['温度循环','Thermal cycling'],['组会记录了同版原型的降温与回温试验。','The lab reported cooling and warming trials on this revision.']]]},
    {id:'V0.4',date:['设计方案','Design stage'],name:['低功耗协同','Power management'],
      text:['在联动休眠和故障隔离的基础上，进一步考虑低温充电和通信中断时的数据保存。','The design extends coordinated sleep and sensor isolation to address cold charging and interrupted transmissions.'],
      events:[['01',['低温供电','Cold operation'],['选用钛酸锂电池，面向低温充电工况。','The design specifies lithium titanate cells for charging in the cold.']],
              ['02',['数据补发','Retransmission'],['发送失败时本地暂存，待链路恢复后补发。','Store unsent observations locally and retry when the link recovers.']]]}
  ];
  const periods=[
    {id:'assembly',start:'2026-08-25',end:'2026-09-01',label:['8 月','Aug'],title:['PCB 联调','PCB commissioning'],
      detail:['7 月 30 日建成观测网页。8 月 3 日导出双层 PCB 制板文件，装配后检查供电和低温线材。A01 首条归档记录来自 8 月 25 日。','The web display was developed on 30 July. Two-layer PCB files followed on 3 August. Power and wiring were checked before the first archived record on 25 August.']},
    {id:'endurance',start:'2026-09-01',end:'2026-11-01',label:['9–10 月','Sep–Oct'],title:['低温长测','Cold endurance'],
      detail:['比对电池读数、传感器数据和接收日志。9 月底至 10 月初测试光伏板。10 月 27 日有 163 条记录，均缺少电流读数，无法计算功率。','The team cross-checked battery readings, sensor data and receiver logs, and tested solar panels in late September and early October. All 163 samples from 27 October lack current readings, so no power can be calculated for that day.']},
    {id:'revision',start:'2026-11-01',end:'2026-12-01',label:['11 月','Nov'],title:['电路修订','Circuit revision'],
      detail:['11 月 16 日留有 PCB 工程、网表与物料清单。A01 整月没有归档样本，曲线保留空白。','PCB design files, a netlist and a bill of materials are dated 16 November. A01 has no archived samples for this month.']},
    {id:'cycle',prototype:'V0.3',start:'2026-12-01',end:'2027-01-01',label:['12 月','Dec'],title:['温度循环','Thermal cycling'],
      detail:['12 月 5 日恢复采集。12 月 17 日组会记录了 V0.3 原型的降温与回温试验，观察材料在反复温变后的状态。','Collection resumed on 5 December. The 17 December report describes cooling and warming the V0.3 prototype to inspect its materials after repeated cycles.']}
  ];
  // Only add a per-station attribution when the acquisition log identifies the
  // hardware and its actual effective dates. Test dates alone are insufficient.
  const installations=[];
  // A project maintenance annotation and a hardware version are independent.
  // Do not label future outages as an upgrade solely because of their length.
  function gapReason(station,from,to,lang){
    const upgrade=station==='a01'&&from?.slice(0,10)==='2026-10-27'&&to?.slice(0,10)==='2026-12-05';
    if(upgrade)return lang==='en'?'Device commissioning · data gap':'设备升级调试 · 缺测';
    return lang==='en'?'Observation gap':'采集间断';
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
      const assigned=new Set(subset.map(row=>lookup(station,row.time)));
      return {id:entry.id,total:subset.length,n,median:median(watts),version:assigned.size===1?[...assigned][0]:null};
    });
    memo.set(rows,groups);return groups;
  }
  return {versions,periods,period,lookup,power,powerCases,summarize,gapReason};
});
