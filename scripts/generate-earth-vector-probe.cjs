// Local-only rejected format experiment; not a production asset builder.
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),surface=require('../js/earth-surface.js');
const root=path.resolve(__dirname,'..'),directory=path.resolve(process.argv[2]||'tmp/earth-vector-probe'),w=4096,h=2048;
fs.mkdirSync(directory,{recursive:true});
const geography=Object.fromEntries(['countries','geolines','rivers'].map(name=>[name,JSON.parse(fs.readFileSync(path.join(root,'assets/geo',name+'.json'),'utf8'))]));
function build(single,directAlpha=false){
  const n=value=>single?Number(Math.fround(value).toPrecision(9)).toString():String(value),project=p=>surface.project(...p,w,h),out=['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="4096" height="2048" viewBox="0 0 4096 2048">'];
  const color=value=>!directAlpha&&value.length===9?'stroke="'+value.slice(0,7)+'" stroke-opacity="'+parseInt(value.slice(7),16)/255+'"':'stroke="'+value+'"';
  out.push('<defs><linearGradient id="latitude" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="2048">');
  for(const [offset,c]of [[0,'#040b16'],[.12,'#06111d'],[.30,'#081a29'],[.42,'#0b2030'],[.50,'#0d2434'],[.58,'#0b2030'],[.70,'#081a29'],[.88,'#06111d'],[1,'#040b16']])out.push('<stop offset="'+offset+'" stop-color="'+c+'"/>');
  out.push('</linearGradient></defs><path d="M0 0H4096V2048H0Z" fill="url(#latitude)"/>');
  for(const feature of geography.countries.features){
    const polygons=feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:[];
    for(const polygon of polygons)for(const offset of [-w,0,w]){
      let d='',min=Infinity,max=-Infinity;
      for(const ring of polygon){let last=null,polar=ring.some(p=>Math.abs(p[1])===90);for(let i=0;i<ring.length;i++){let [x,y]=project(ring[i]);if(last!==null&&!polar){while(x-last>w/2)x-=w;while(x-last<-w/2)x+=w;}d+=(i?'L':'M')+n(x+offset)+' '+n(y);min=Math.min(min,x+offset);max=Math.max(max,x+offset);last=x;}d+='Z';}
      if(max>=-1&&min<=w+1)out.push('<path fill="'+(feature.properties?.ADM0_A3==='ATA'?'#29404b':'#193644')+'" fill-rule="evenodd" d="'+d+'"/>');
    }
  }
  for(let i=0;i<=36;i++)out.push('<path fill="none" stroke-width=".8" '+color(i%3?'#80bedb0b':'#80bedb20')+' d="M'+n(i*w/36)+' 0V2048"/>');
  for(let i=0;i<=18;i++)out.push('<path fill="none" stroke-width=".8" '+color(i===9?'#a1d8ed35':'#80bedb12')+' d="M0 '+n(i*h/18)+'H4096"/>');
  const paths=features=>(features||[]).flatMap(feature=>surface.lines(feature.geometry)).map(ring=>{let d='',last=null;for(const p of ring){const[x,y]=project(p);d+=(last===null||Math.abs(x-last)>w/2?'M':'L')+n(x)+' '+n(y);last=x;}return d;});
  const sets={countries:paths(geography.countries.features),geolines:paths(geography.geolines.features),rivers:paths(geography.rivers.features)};
  out.push('<defs>');for(const [kind,items]of Object.entries(sets))items.forEach((d,i)=>out.push('<path id="'+kind+i+'" d="'+d+'"/>'));out.push('</defs>');
  for(const [kind,c,width]of [['countries','#76cad440',4.2],['countries','#91ced5',1.15],['geolines','#96d2f022',.8],['rivers','#78beeb35',.9]])for(let i=0;i<sets[kind].length;i++)out.push('<use xlink:href="#'+kind+i+'" fill="none" stroke-linejoin="round" stroke-width="'+width+'" '+color(c)+'/>');
  out.push('</svg>');return out.join('');
}
for(const [name,single,alpha]of [['full',false,false],['float32',true,false],['direct',true,true]]){const svg=build(single,alpha),file=path.join(directory,name+'.svg');fs.writeFileSync(file,svg);console.log(path.basename(file),JSON.stringify({raw:Buffer.byteLength(svg),gzip:zlib.gzipSync(svg,{level:9}).length}));}
