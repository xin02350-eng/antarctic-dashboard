// Oblique technical illustrations, in the native 520 x 360 study coordinate system.
// Screen right is the long board edge. Positive height lifts parts off the plane.
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../assets/hardware/revision-studies.svg');
const original=fs.readFileSync(path.join(__dirname,'revision-pcb.svg'),'utf8').replace(/\r\n/g,'\n');
const pcb=original.match(/<g id="pcb" class="diagram">[\s\S]*?\n<\/g>/)[0];
const head=original.slice(0,original.indexOf('  <g id="via">'));
const keep=original.slice(original.indexOf('  <g id="via"'),original.indexOf('</defs>'));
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
radio+=leader(249,164,-99,-99,-89)+leader(385,222,48,48,48);
study('radio',radio);

// V0.2: a single module, exploded along the normal of the photovoltaic laminate.
Y=246;
let solar=block(0,0,0,300,176,16,'metal',4)+plane(0,0,0,
 rect(-145,-83,290,166,'@board','#173b53',3,2)+rect(-138,-76,276,152,'@plateau',ice,2)+
 repeat(6,i=>line('M-130 '+(-60+i*23)+'h260','#7099b6',1.5))+
 line('M-90-67V60H87V-67M-84-67V54H81V-67',gold,2.2));
for(let x of [-140,140])for(let y of [-78,78])solar+=plane(x,y,0,use('bolt'),.7)+guides(x,y,116,0);
solar+=block(0,0,58,290,166,5,'base',3);
symbol('wafer',line('M-17-18H17L21-14V14L17 18H-17L-21 14V-14Z',ice,.9,'fill="url(#pvBlue)"')+
 line(repeat(10,i=>'M-19 '+(-13.5+3*i)+'h38'),'#769ebf',.65)+line('M-11-18v36M0-18v36M11-18v36','#add7f1',1.15));
symbol('solarRow',repeat(6,i=>use('wafer',-115+i*46,0)));
solar+=plane(0,0,58,repeat(4,i=>use('solarRow',0,-58.5+i*39))+
 line(repeat(6,i=>'M'+(-115+46*i)+'-76v152'),gold,1.35)+line('M-115-78h46m46 0h46m46 0h46M-69 78h46m46 0h46',gold,2));
solar+=poly([[-150,88,115],[150,88,115],[150,88,111],[-150,88,111]],'#84cbdd','#c5f3ff',.9);
solar+=poly([[150,88,115],[150,-88,115],[150,-88,111],[150,88,111]],'#497c93',ice,.9);
solar+=plane(0,0,115,rect(-150,-88,300,176,'@glass','#e0faff',3,2)+rect(-145,-83,290,166,'none',ice,2,.8)+
 line('M-86-82l-50 110M-77-82l-62 134M88 82l53-117','#defaff',1.4,'opacity=".5"'));
solar+=leader(136,97,-39,-39,-60)+leader(420,189,48,-48,28)+leader(175,283,-27,27,-81);
study('solar','<g transform="translate(8 -4) scale(.97 .95)">'+solar+'</g>');

// V0.4: a sectional battery cassette. One power-control board shares four standoffs.
Y=241;
let power=block(0,0,0,294,166,12,'metal',9)+block(0,0,3,282,154,3,'base',7);
power+=block(0,-72,42,274,10,39,'base',2)+block(-134,0,42,10,145,39,'base',2);
const cellAngle=Math.atan2(.39,.94),angle=fmt(cellAngle*180/Math.PI);
// Cross-section normal to the long axis, projected end caps and rolled seams.
function tubeEnd(x,cap){
 const ellipse=(a,b,f,s)=>'<ellipse rx="'+a+'" ry="'+b+'" fill="'+paint(f)+'" stroke="'+s+'" stroke-width="1"/>';
 return '<g transform="translate('+x+' 0)">'+ellipse(11,21,'@alloy',white)+ellipse(9.2,19,'#10293b','#315771')+ellipse(8,16,'@steel',ice)+
 (cap?ellipse(6,11,'#1c3548','#0a2234')+ellipse(3.8,7.5,'@brass',gold):ellipse(5,10,'@steel','#47657e'))+'</g>';
}
symbol('can',tubeEnd(0,false)+rect(0,-21,216,42,'@cellWall',white,0,.9)+
 line('M5-16H212M5 18H212','#5ca2c0',.9)+
 repeat(2,i=>'<g transform="translate('+(i?190:12)+' 0)">'+line('M0-21C14-20 14 20 0 21M4-21C18-20 18 20 4 21',ice,1.5)+'</g>')+
 line('M55-7h76m-76 4h50M55 6h32','#c8e8ed',1.1,'opacity=".75"')+line('M163-6v12m-6-6h12',white,2.2)+tubeEnd(216,true));
for(let i=-1;i<=1;i++){
 power+=at(-108,i*49,28,'<g transform="rotate('+angle+') scale(.90 1)">'+use('can')+'</g>');
}
power+=block(0,72,17,272,8,14,'base',1);
power+=plane(0,72,17,rect(-109,-1,218,2,'@brass'));
for(let x of [-60,48]){
 power+=poly([[x-6,-68,47],[x+6,-68,47],[x+6,64,47],[x+6,69,41],[x+6,69,17],[x-6,69,17],[x-6,69,41],[x-6,64,47]],'@alloy',white,.9);
 power+=stroke([[x,-65,47],[x,65,47],[x,69,41],[x,69,17]],'#3e6a81',2);
}
for(let x of [-130,130])for(let y of [-70,70]){
 power+=pole(x,y,6,6,42,'@alloy')+pole(x,y,48,3.2,9)+guides(x,y,111,58);
}
power+=board(0,0,119,280,160);
power+=plane(0,0,119,
 line('M-119-47h79l32 32h120M-117-41h74l33 32h122M-118-35h71l33 32h126M-118 49h57l34-34h136M-118 55h60l34-34h133M-118 61h64l34-34h129','#7ebed3',1.5)+
 use('vias',-107,-65)+use('vias',31,66)+repeat(9,i=>use('contact',18+i*10,-65))+
 use('passives',-70,2)+use('passives',57,30)+use('passives',-45,-51));
power+=chip(-5,-1,119,60)+chip(-99,18,119,32)+chip(87,-27,119,31);
for(let x of [-105,-79]){
 power+=pole(x,-32,119,10,24,'@alloy')+plane(x,-32,143,line('M-6 0H6M0-6V6','#2c4a61',1.6));
}
power+=block(92,26,135,52,43,16,'metal',3)+plane(92,26,135,use('sink'),.84);
for(let x of [-93,-72,-51]){
 power+=block(x,58,134,20,22,15,'base',1)+plane(x,58,134,use('bolt'));
}
power+=leader(204,95,-50,-50,-91)+leader(348,159,57,-57,77)+leader(318,260,40,40,112);
study('power',power);

const result=head+keep+defs+'</defs>\n<use xlink:href="#frame"/>\n'+art+pcb+'\n</svg>\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==result)throw Error('Prototype diagrams are out of date');
}else fs.writeFileSync(file,result);
