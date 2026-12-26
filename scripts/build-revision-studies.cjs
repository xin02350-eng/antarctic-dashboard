// Oblique technical illustrations, in the native 520 x 360 study coordinate system.
// Screen right is the long board edge. Positive height lifts parts off the plane.
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../assets/hardware/revision-studies.svg');
const original=fs.readFileSync(path.join(__dirname,'revision-pcb.svg'),'utf8').replace(/\r\n/g,'\n');
const head=original.slice(0,original.indexOf('  <g id="via">'));
const keep=original.slice(original.indexOf('  <g id="via"'),original.indexOf('  <g id="plate"'))+original.slice(original.indexOf('  <g id="sink"'),original.indexOf('</defs>'));
const white='#c5ecfc', ice='#87c9e0',teal='#7be1ed',gold='#f8c177',dark='#061726';
let Y=207, defs='',art='';
const fmt=n=>+n.toFixed(2);
const P=(x,y,z=0)=>[fmt(260+.94*x-.84*y),fmt(Y+.39*x+.50*y-z)];
const pt=(...a)=>P(...a).join(' ');
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const paint=c=>c.startsWith('@')?'url(#'+c.slice(1)+')':c;
const line=(d,c=ice,w=1,extra='')=>'<path d="'+d+'" stroke="'+paint(c)+'" stroke-width="'+w+'" '+extra+'/>';
const pathD=points=>'M'+points.map(a=>pt(...a)).join('L');
const stroke=(points,...a)=>line(pathD(points),...a);
const poly=(points,c,border=ice,w=1)=>line(pathD(points)+'Z',border,w,'fill="'+paint(c)+'"');
const rect=(x,y,w,h,c,border='none',r=0,weight=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+paint(c)+'" stroke="'+paint(border)+'" stroke-width="'+weight+'"/>';
const plane=(x,y,z,content,scale=1)=>'<g transform="matrix('+[.94*scale,.39*scale,-.84*scale,.50*scale,...P(x,y,z)].map(fmt).join(' ')+')">'+content+'</g>';
const use=(id,x=0,y=0)=>'<use xlink:href="#'+id+'" x="'+x+'" y="'+y+'"/>';
const dot=(x,y,r,f,b='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+paint(f)+'" stroke="'+paint(b)+'" stroke-width="'+w+'"/>';
const at=(x,y,z,content)=>'<g transform="translate('+pt(x,y,z)+')">'+content+'</g>';
const symbol=(id,code)=>{defs+='<g id="'+id+'">'+code+'</g>\n'};
const gradient=(id,list,vertical=false)=>{defs+='<linearGradient id="'+id+'" x2="'+(vertical?0:1)+'" y2="'+(vertical?1:0)+'">'+list.map((c,i)=>'<stop offset="'+fmt(i/(list.length-1))+'" stop-color="'+c+'"/>').join('')+'</linearGradient>\n'};
gradient('steel',['#4e768f','#ecfbff','#baddeb','#688ea6','#e1f7ff','#7099af']);
gradient('alloy',['#5c869f','#e4f7fc','#8caec0','#466984']);
gradient('brass',['#ad632f','#ffdd9e','#ffbf64','#7f482b']);
gradient('front',['#15425e','#2b5973','#123047','#1b4965']);
gradient('edge',['#183348','#061424','#10263b']);
gradient('coat',['#1d4f6a','#0d324d','#184560','#09233a']);
gradient('black',['#3b566b','#122539','#0b1928'],true);
gradient('cellWall',['#0b2843','#20527a','#5096b9','#2d6d97','#11365a','#0a2137','#051b2f']);
gradient('pvBlue',['#164974','#12365b','#102849','#0c233e'],true);
gradient('whiteBody',['#aed0db','#82acbe','#6994ad','#b9d9e6']);
gradient('whiteSide',['#658ba2','#385e77','#658fa2']);
gradient('breadTop',['#739eb7','#c2d9e3','#8fb6c7']);
gradient('plateau',['#254f6b','#09273e','#102f46']);
const style={pcb:['@board','@front','@edge',white],metal:['@steel','@whiteSide','@edge',white],black:['@black','#162c3e','#071626','#65879d'],base:['@plateau','@front','@edge',ice],pale:['@breadTop','@whiteBody','@whiteSide',white],copper:['@brass','#b27039','#72452b','#fdd6a0']};
function block(x,y,z,w,h,depth,material='pcb',cut=0){
 const [top,left,right,edge]=style[material],a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,k=cut;
 const face=(u,v,color)=>poly([[...u,z-depth],[...v,z-depth],[...v,z],[...u,z]],color,edge,.75);
 return (depth?face([a+k,d],[b-k,d],left)+face([b,d-k],[b,c+k],right)+(cut?face([b-k,d],[b,d-k],left)+face([a,d-k],[a+k,d],right)+face([b-k,c],[b,c+k],left):''):'')+
 plane(x,y,z,line('M'+[-w/2+k,-h/2]+'H'+(w/2-k)+'l'+k+' '+k+'v'+(h-2*k)+'l-'+k+' '+k+'H'+(-w/2+k)+'l-'+k+' -'+k+'v-'+(h-2*k)+'Z',edge,1.3,'fill="'+paint(top)+'"'));
}
function guides(x,y,high,low=0){return stroke([[x,y,high],[x,y,low]],'#a8dbe5',.9,'stroke-dasharray="3 5" opacity=".8"')}
function leader(x,y,dx,dy,ex){
 return line('M'+x+' '+y+'l'+dx+' '+dy+'h'+ex,'#9acadd',1)+dot(x,y,2.6,gold)+dot(x+dx+ex,y+dy,2,gold);
}
function chip(x,y,z,size){
 const k=size/100;
 return plane(x,y,z,rect(-49,-49,98,98,dark,'#516f82',3)+line('M-44-53h91M-44 53h91','@brass',14,'stroke-dasharray="2 5"')+line('M-53-44v91M53-44v91',gold,14,'stroke-dasharray="2 5"'),k)+block(x,y,z+5,size*.93,size*.93,5,'black',2)+plane(x,y,z+5,dot(-33,-32,4,white)+rect(-40,-40,80,80,'none','#587587',3)+line('M-18-8h37M-18 0h23M-18 8h31','#87a6b6',2),k);
}
symbol('smd',rect(-6,-3,12,6,'#061a28','#96bccd',1,.6)+rect(-6,-3,3,6,'@steel')+rect(3,-3,3,6,'@steel'));
symbol('bolt',dot(0,0,7.8,'#0b243a','#abd8ec',.75)+dot(0,0,5.6,'@steel','#e3f7ff',.7)+line('M-3 0H3M0-3V3','#224057',1.6));
symbol('contact',rect(-3,-3,6,6,'#896237',gold,1,.6)+dot(0,0,1.65,'#112337'));
symbol('port',rect(-3.4,-3.4,6.8,6.8,'#537589','#e1f4fb',.8,.5)+rect(-2.1,-2.1,4.2,4.2,'#061c30'));
symbol('rows',repeat(27,i=>use('port',i*10-130,0)));
symbol('vias',repeat(12,i=>dot(i*6,0,1.5,'#07192a','#95bcca',.65)));
symbol('passives',repeat(4,i=>use('smd',0,i*9)));
symbol('radioWaves',repeat(3,i=>{let a=11+i*7;return line('M'+a+' -'+a+'q'+a+' '+a+' 0 '+2*a+'M-'+a+' -'+a+'q-'+a+' '+a+' 0 '+2*a,ice,1.4,'opacity="'+(1-i*.2)+'"')}));
function board(x,y,z,w,h){
 return block(x,y,z,w,h,6,'pcb',5)+plane(x,y,z,rect(-w/2+4,-h/2+4,w-8,h-8,'none','#83bacb',3,.7)+
 [-1,1].map(sign=>[-1,1].map(s=>dot(sign*(w/2-10),s*(h/2-10),4.1,dark,gold,1.9)).join('')).join(''));
}
function pole(x,y,z,r,h,metal='@brass'){
 const cap=cy=>'<ellipse cy="'+cy+'" rx="'+r+'" ry="'+fmt(r*.48)+'" fill="'+paint(metal)+'" stroke="#b8dded" stroke-width=".75"/>';
 return at(x,y,z,cap(0)+rect(-r,-h,2*r,h,metal)+cap(-h));
}
function jumper(a,b,h,c){
 let [x,y]=P(...a),[u,v]=P(...b),m=fmt((x+u)*.5),top=fmt(Math.min(y,v)-h);
 let d='M'+x+' '+y+'C'+[x,y-h,m+fmt((x-m)*.7),top,m,top].map(fmt)+'S'+[u,v-h,u,v].map(fmt);
 return line(d,'#051625',5.6)+line(d,c,3.7)+line(d,'#fff',.85,'opacity=".49" transform="translate(-.6 -1)"')+
 [a,b].map(p=>at(...p,rect(-2.6,-8,5.2,9,'@brass','#6a4628',1,.65))).join('');
}
function study(id,content){art+='<g id="'+id+'" class="diagram">\n'+content+'\n</g>\n'}

// V0.1: populated breadboard. Rails, both headers and wire endpoints share one grid.
Y=198;
let radio=block(0,0,-24,312,172,6,'base',8)+block(0,0,-4,306,166,20,'pale',6);
for(const [y,h] of [[-70,23],[-32,54],[32,54],[70,23]]){
 radio+=block(0,y,0,304,h,4,'pale',2);
}
radio+=plane(0,0,0,repeat(5,i=>use('rows',0,12+10*i)+use('rows',0,-12-10*i))+
 use('rows',0,70)+use('rows',0,-70)+
 line('M-141 62H141M-141-78H141','#a15935',1.75)+line('M-141-62H141M-141 78H141','#237098',1.75)+
 line('M-145 70h7m-3.5-3.5v7M-145-70h7m-3.5-3.5v7','#713b1b',1.7));
radio+=plane(-31,0,.3,rect(-73,-41,150,86,'#14304383','none',6));
for(const x of [-100,-90,-80,-70,-60,-50,-40,-30,-20,-10,0,10,20,30,40,60,70,80,90,100,110,120]){
 radio+=pole(x,-32,0,1.5,16)+pole(x,32,0,1.5,16);
}
radio+=block(-30,32,15,148,7,7,'black')+block(90,32,15,70,7,7,'black');
radio+=board(-30,0,22,162,80);
radio+=plane(-30,0,22,repeat(15,i=>use('contact',-70+i*10,32)+use('contact',-70+i*10,-32))+
 line('M-66-7h23l9 9H9M-65-10h24l9 9H3M-62 10h23l8 8h36','#74c2d1',1)+use('passives',-34,-15)+
 line('M51 18v-36h6v32h6v-32h6v32h6v-32',gold,2.2));
radio+=block(-107,0,33,22,25,11,'metal',1)+block(-83,19,28,12,10,6,'black')+block(-83,-19,28,12,10,6,'black');
radio+=chip(-44,-3,22,21);
radio+=block(-8,0,32,51,44,10,'metal',3)+plane(-8,0,32,rect(-22,-19,44,38,'none','#28435a',2)+line('M-14-8H10M-14-3H16M-14 7H4','#224962',2.2)+dot(15,9,2.5,'#547086'));
radio+=board(93,0,22,78,80)+plane(93,0,22,repeat(6,i=>use('contact',-23+i*10,32)+use('contact',-23+i*10,-32))+use('passives',-27,-12));
radio+=chip(93,2,22,35)+pole(119,-16,22,7.6,12)+pole(119,-16,34,4.6,73,'@alloy')+pole(119,-16,107,4.5,6,'@black')+at(119,-16,110,use('radioWaves'));
radio+=jumper([-100,32,22],[-100,70,0],28,gold)+jumper([-80,32,22],[-80,70,0],25,'#306d8b');
radio+=jumper([30,-32,22],[70,-32,22],28,teal)+jumper([10,-32,22],[90,-32,22],49,gold);
radio+=jumper([100,32,22],[100,70,0],33,gold)+jumper([120,32,22],[120,70,0],38,'#347c9a');

// V0.1: the wiring photograph shows a bench setup, not a single dev kit.
// Fan out the probes in front of the breadboard so their connectors are visible.
symbol('socket',rect(-6,-6,12,12,'#265e6a','#b2eff5',1)+dot(0,0,4.5,'@steel')+line('M-2 2L2-2',dark,1.3));
function terminals(x,y,z,n){
 return block(x,y,z+13,15,n*13,13,'base',1)+plane(x,y,z+13,repeat(n,i=>use('socket',0,(i-(n-1)/2)*13)));
}
function cable(d,color,w=2.8){
 return line(d,'#021321',w+2)+line(d,color,w)+line(d,'#fff',.6,'opacity=".48" transform="translate(0 -.7)"');
}
const harness=['#71c6d1','#df9553','#8eabd9','#f7cc85'];
radio+=terminals(-134,-17,0,4)+terminals(-135,42,0,2);
radio+=plane(72,-53,1,repeat(5,i=>use('contact',i*10,0)));
radio+=block(-58,-62,14,54,26,8,'base',2)+chip(-58,-62,14,16);
radio+=plane(-58,-62,14,repeat(3,i=>use('smd',15,i*7-7)));
radio+=jumper([-32,-32,22],[-42,-62,14],36,'#ffbd6a')+jumper([-60,-32,22],[-69,-62,14],42,'#82d2df');
radio+=jumper([-134,-35,13],[-90,-32,22],34,'#6ad0de')+jumper([-134,-23,13],[-80,-32,22],49,'#fcaf67');
radio+=jumper([40,32,22],[90,32,22],36,'#97b8de')+jumper([20,32,22],[80,32,22],46,'#e49e61');
radio+=jumper([-40,32,22],[-50,70,0],32,teal)+jumper([-30,32,22],[-30,70,0],29,gold);
radio='<g transform="translate(11 -19) scale(.94 .87)">'+radio+'</g>';
Y=0;
function benchItem(x,y,draw){return '<g transform="translate('+(x-260)+' '+y+')">'+draw+'</g>'}
radio+=repeat(4,i=>cable('M'+(131+i*9)+' '+(156+i*3)+'C'+(69-i*6)+' '+(143+i*3)+' '+(19-i*5)+' '+(227+i*6)+' '+(92-i*3)+' '+(243+i*5)+'L'+(127+i*5)+' '+(252+i*3),harness[i]));
radio+=cable('M356 188C446 245 499 171 466 115S370 72 394 54','#669cb9',4);
radio+=benchItem(396,62,block(0,0,0,65,55,9,'black',6)+block(0,0,5,58,48,5,'pale',5)+plane(0,0,5,rect(-24,-19,48,38,'none','#33546b',4)+dot(0,0,10,'none','#254b64',1.6)+line('M0-15V15M-15 0H15','#254b64',1.5)));
radio+=repeat(4,i=>cable('M'+(180+i*9)+' '+(174+i*4)+'C'+(138+i*6)+' 246 '+(250+i*4)+' '+(220+i*5)+' '+(254+i*3)+' '+(265+i*3),harness[3-i]));
radio+=cable('M302 208C364 216 383 244 413 233Q482 211 407 269','#87aabf',4.5);
radio+=benchItem(125,267,board(0,0,0,84,53)+chip(-8,-2,1,26)+terminals(25,0,1,3)+plane(-29,-10,0,use('passives'),.7));
radio+=benchItem(250,290,block(0,0,0,79,56,8,'black',3)+block(0,0,21,77,55,20,'pale',3)+
 plane(0,0,21,repeat(12,i=>rect(-33+i*5.6,-22,3,44,'#13364d','none',1))+rect(-35,-3,70,6,'@steel'))+
 repeat(12,i=>stroke([[-32+i*5.5,27.5,4],[-32+i*5.5,27.5,17]],'#164058',2.5)));
radio+=benchItem(396,279,block(0,0,0,77,65,6,'metal',10)+
 plane(0,0,0,[-1,1].map(i=>[-1,1].map(j=>use('bolt',i*30,j*24)).join('')).join(''),.92)+
 pole(0,0,0,32,14,'@alloy')+pole(0,0,14,29,7,'@whiteBody')+
 pole(0,0,21,25,4,'@steel')+pole(0,0,25,19,4,'@glass')+
 plane(0,0,29,dot(0,0,14,'#173d58',white)+dot(0,0,9,'#0c2139',ice)+dot(-3,-3,3.5,white),1.12));
radio+=leader(263,115,-68,-68,-81)+leader(405,248,43,-43,42);
study('radio',radio);

// V0.2: one inclined, framed panel. All cell artwork lies on the same surface.
symbol('wafer',line('M-16-19H16L20-15V15L16 19H-16L-20 15V-15Z','#a9c8e4',.9,'fill="url(#pvBlue)"')+
 line(repeat(11,i=>'M-18 '+(-15+3*i)+'h36'),'#749fc1',.6)+
 line('M-11-19v38M0-19v38M11-19v38','#c5ddef',1.15));
symbol('solarRow',repeat(8,i=>use('wafer',-147+i*42,0)));
// Inclined aluminum extrusion, with the cell grid in the front plane.
// The two side rails share the same triangular mounting geometry.
gradient('pvRail',['#25506c','#6e9bb1','#2d5874','#163c57','#50829e']);
gradient('pvSide',['#15314a','#396580','#173c55'],true);
const metalFace=(d,fill,edge=ice)=>line(d,edge,1.15,'fill="'+paint(fill)+'"');
function pivot(x,y){
 return dot(x,y,6.8,'#0c2a42',white)+dot(x,y,4.5,'@steel')+dot(x,y,2.2,'#14374e');
}
function strut(x1,y1,x2,y2,w){
 const length=fmt(Math.hypot(x2-x1,y2-y1)),angle=fmt(Math.atan2(y2-y1,x2-x1)*180/Math.PI);
 return '<g transform="translate('+x1+' '+y1+') rotate('+angle+')">'+
 rect(0,-w/2,length,w,'@pvSide',white,1,1.1)+
 line('M1 '+(-w/2+2)+'h'+(length-2),'#aacddd',1.6)+line('M0 1H'+length,'#09263a',1.8)+'</g>';
}
function rack(x,y){
 return '<g transform="translate('+x+' '+y+')">'+
 metalFace('M-10 26l138-69 18 6-138 69Z','@alloy')+
 metalFace('M8 32l138-69v9L8 41Z','@pvSide')+
 metalFace('M-10 26l18 6v9l-18-6Z','@front')+
 strut(12,26,12,-11,12)+strut(125,-29,89,-117,13)+strut(52,8,105,-74,8)+
 pivot(12,26)+pivot(125,-29)+pivot(105,-74)+pivot(52,8)+
 '</g>';
}
let solar=rack(72,209)+strut(102,230,330,300,9)+rack(312,283);
// Front corners (44,200) and (342,292); rear extrusion offset (17,12).
solar+=metalFace('M44 200L342 292L359 304L61 212Z','@pvRail')+
 metalFace('M342 292L463 112L480 124L359 304Z','@pvSide')+
 line('M50 204L348 296M355 301L476 121','#d8f4ff',1.25)+
 line('M55 208L353 300M349 297L470 117','#092d46',1.7)+
 line('M359 304L480 124','#bddcea',1.6);
for(const t of [.13,.49,.86]){
 const x=342+17/2+121*t,y=298-180*t;
 solar+=dot(fmt(x),fmt(y),3.4,'#0a2034','#a3cada')+dot(fmt(x),fmt(y),1.6,'@steel');
}
solar+='<g transform="matrix(.841808 .259887 -.55 .818182 253.5 156)">'+
 rect(-177,-110,354,220,'@steel',white,1.5,2)+rect(-170,-103,340,206,'#0e2335','#4a728c',1,1.7)+
 rect(-168,-100,336,200,'#93afc7',white)+repeat(5,i=>use('solarRow',0,-80+40*i))+
 line(repeat(8,i=>'M'+(-147+42*i)+'-99v198'),'#cfdeef',1.2)+
 rect(-168,-100,336,200,'@glass','#8dbece',0,1.1)+
 line('M-176-109l6 7M176-109l-6 7M-176 109l6-7M176 109l-6-7','#25405a',1.4)+
 line('M-174 107H174M-174 107V-107H174','#efffff',1.2)+'</g>';
study('solar',solar);

// V0.3: March 2026 EasyEDA design, reduced to a unitless display grid.
// Artwork and approximate component envelopes, not fabrication data.
const layout=require('./revision-layout.json');
Y=209;
const traces=(pts,colour,width)=>line(pts.map(([x,y])=>'M'+x+' '+y+'h.1').join(''),colour,width);
const holeCentres=layout.through.filter(([x,y])=>Math.abs(x)<109||Math.abs(y)<109);
const screwHoles=repeat(4,i=>use('via',i%2?112:-112,i>1?112:-112));
let pcb=block(0,0,-24,250,250,6,'base',12)+
 plane(0,0,-24,line(layout.bottom,ice,1.25)+traces(holeCentres,gold,3)+screwHoles)+
 repeat(4,i=>guides(i%2?112:-112,i>1?112:-112,7,-24))+
 block(0,0,7,250,250,6,'pcb',12)+
 plane(0,0,7,rect(-121,-121,242,242,'none','#79b6c9',10,.9)+line(layout.bottom,'#44708a',1.4)+
 line(layout.top,'#8bd2de',1.15)+traces(layout.smd,'#e1a75e',2.35)+traces(layout.via,'#99dbeb',2.6)+
 traces(holeCentres,gold,4.1)+traces(holeCentres,dark,1.8)+screwHoles);
const socketStrip=(x,y,count,dir=1)=>block(x,y,14,dir===1?count*6.65:7,dir===1?7:count*6.65,7,'black')+
 plane(x,y,14,'<g transform="rotate('+(dir===1?0:90)+')">'+repeat(count,i=>'<g transform="translate('+fmt((i-(count-1)/2)*6.65)+' 0) scale(.68)">'+use('contact')+'</g>')+'</g>');
pcb+=terminals(-110,-69,7,2)+terminals(92,-4,7,10)+socketStrip(74,-103,6)+socketStrip(-50,1,4,0);
for(const y of [-102,-58]){
 pcb+=chip(-73,y,7,11)+block(-51,y,15,17,15,8,'black',2)+plane(-51,y,15,dot(0,0,5,'@brass',ice));
 pcb+=plane(-69,y+12,7,use('passives')+use('passives',24,0),.62);
}
pcb+=plane(-87,10,7,rect(-12,-18,24,36,'none',white,2,.95)+repeat(4,i=>line('M-6 '+(i*6-9)+'h12',gold,2)));
pcb+=chip(59,-59,7,13)+chip(49,7,7,18)+socketStrip(58,102,5,0)+socketStrip(98,102,5,0);
pcb+=socketStrip(-36,114,15)+socketStrip(-36,56,15);
pcb+=block(-36,85,22,97,63,6,'base',3)+plane(-36,85,22,
 repeat(15,i=>dot(-46+i*6.62,-28,1.8,gold)+dot(-46+i*6.62,28,1.8,gold))+
 line('M-42-19h15l6 6h25M-42-14h12l7 7H6M-42 16h15l7-7H6',ice));
pcb+=chip(-32,84,22,31)+plane(-68,73,22,use('passives'),.8)+pole(1,85,22,5,9);
pcb+=socketStrip(-28,-40,22,0)+socketStrip(32,-40,22,0);
for(const x of [-28,32])for(const y of [-110,30])pcb+=guides(x,y,61,14);
pcb+=block(2,-40,68,68,147,6,'base',3)+plane(2,-40,68,
 repeat(22,i=>dot(-30,-70+i*6.66,2,gold)+dot(30,-70+i*6.66,2,gold))+
 line('M-19-12v22l7 7v29M-15-12V7l8 8v33M18-11v22l-8 8v28M14-12V9l-8 8v30',teal,1.3)+
 line('M-20-54H20V-59H-14V-64H18V-69H-19',gold,2.5)+use('passives',-17,18)+use('passives',19,18));
pcb+=block(2,-71,76,43,42,8,'metal',3)+plane(2,-71,76,rect(-18,-17,36,34,'none','#496a84',3)+
 line('M-13-7H9M-13-3H14M-13 7H6','#21425c',1.9))+chip(2,-38,68,16)+
 block(2,26,77,23,17,9,'metal',2)+plane(2,26,77,line('M-8 5H8',dark,2));
pcb+=leader(177,118,-62,-62,-60)+leader(372,228,74,-74,40)+leader(158,214,-62,62,-45);
study('pcb',pcb);

// V0.4: exploratory common backplane. Only the middle cartridge is withdrawn.
Y=222;
let power=block(0,0,-5,326,154,12,'metal',8)+board(0,0,0,319,147);
power+=plane(0,0,0,repeat(4,i=>line('M-143 '+(i*5+39)+'h286',i===0?gold:ice,1.3)));
for(const x of [-100,0,100]){
 power+=block(x,0,3,92,117,3,'black',4)+plane(x,0,3,rect(-42,-54,84,108,'@plateau',ice,3)+
 repeat(5,i=>line('M'+(-16+i*8)+'-40v81l8 8',ice,1)));
 for(const y of [-38,38]){
   power+=block(x,y,16,67,10,13,'black',1)+plane(x,y,16,repeat(10,i=>dot(-27+i*6,0,2.1,gold)+dot(-27+i*6,0,1,dark)));
 }
}
function modulePlate(x,z){
 let module=block(x,0,z-3,86,110,9,'metal',5)+board(x,0,z,84,108);
 module+=plane(x,0,z,repeat(2,j=>use('vias',-32,j?44:-44))+
 line('M-34-32h13l7 7v48l-8 8H-35M-33-27h10l5 5V20l-7 7h-9M34-22H22L14-14V18L26 30H34M34-16H23L18-11V15L25 23H35',ice,1.3));
 return module;
}
power+=modulePlate(-100,32)+chip(-100,-2,32,38)+plane(-132,-17,32,use('passives'),.9);
power+=block(-100,31,39,41,11,7,'metal',2);
power+=modulePlate(100,32)+block(100,-6,43,48,48,11,'metal',3)+plane(100,-6,43,use('sink'),.82);
power+=plane(100,29,32,line('M-26 7V-7h9V4h9V-7h9V4h9V-7h9V4h9',gold,2.6));
for(const x of [-33,33])for(const y of [-44,44])power+=guides(x,y,115,5);
for(const y of [-38,38])for(let i=0;i<10;i++)power+=pole(-27+i*6,y,98,1.4,18);
power+=modulePlate(0,128)+chip(0,0,128,33);
power+=terminals(-30,0,128,3)+plane(30,-16,128,use('passives'),.88);
power+=plane(0,34,128,repeat(6,i=>dot(-20+i*8,0,2.4,gold)));
power+=line('M356 127V50M348 59l8-9 8 9',teal,2.4)+line('M377 50V127M369 118l8 9 8-9',gold,2.4);
study('modular',power);
const result=head+keep+defs+'</defs>\n<use xlink:href="#frame"/>\n'+art+'\n</svg>\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==result)throw Error('Prototype diagrams are out of date');
}else fs.writeFileSync(file,result);
