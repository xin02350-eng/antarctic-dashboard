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
symbol('vias',repeat(12,i=>dot(i*6,0,1.5,'#07192a','#95bcca',.65)));
symbol('passives',repeat(4,i=>use('smd',0,i*9)));
function board(x,y,z,w,h){
 return block(x,y,z,w,h,6,'pcb',5)+plane(x,y,z,rect(-w/2+4,-h/2+4,w-8,h-8,'none','#83bacb',3,.7)+
 [-1,1].map(sign=>[-1,1].map(s=>dot(sign*(w/2-10),s*(h/2-10),4.1,dark,gold,1.9)).join('')).join(''));
}
function pole(x,y,z,r,h,metal='@brass'){
 const cap=cy=>'<ellipse cy="'+cy+'" rx="'+r+'" ry="'+fmt(r*.48)+'" fill="'+paint(metal)+'" stroke="#b8dded" stroke-width=".75"/>';
 return at(x,y,z,cap(0)+rect(-r,-h,2*r,h,metal)+cap(-h));
}
function study(id,content){art+='<g id="'+id+'" class="diagram">\n'+content+'\n</g>\n'}

// V0.1. A bench wiring illustration, with the two sensor transceivers
// between the controller and the probes. Anchors are in plan coordinates;
// cavities, cable ends and connector housings share the same anchors.
symbol('socket',rect(-6,-6,12,12,'#265e6a','#b2eff5',1)+dot(0,0,4.5,'@steel')+line('M-2 2L2-2',dark,1.3));
function terminals(x,y,z,n){
 return block(x,y,z+13,15,n*13,13,'base',1)+plane(x,y,z+13,repeat(n,i=>use('socket',0,(i-(n-1)/2)*13)));
}
const group=(tx,content)=>'<g transform="'+tx+'">'+content+'</g>';
const place=(x,y,content)=>group('translate('+x+' '+y+')',content);
const face=(d,c,s=ice,w=1)=>line(d,s,w,'fill="'+paint(c)+'"');
const mark=(x,y,text,size=8,color=white)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" text-anchor="middle" font-weight="600" font-size="'+size+'" letter-spacing=".55" fill="'+color+'">'+text+'</text>';
gradient('ceramic',['#688ca5','#a3c8d8','#e2f1f6','#b1cddd','#88aebf']);
gradient('contacts',['#51728a','#29475d','#081c2c'],true);
gradient('shellMetal',['#30546b','#7da9bf','#deeff4','#aac9d7','#3e6478','#133447']);
gradient('blackCable',['#0b1d2c','#668197','#142734','#0a1c2d']);
gradient('terminalBlue',['#287180','#124251','#0e3246'],true);
gradient('pcbSea',['#205568','#104057','#0c2b40'],true);
const screw=(x,y,r)=>place(x,y,group('scale('+r/7+')',use('bolt')));
function part(x,y,w,h,depth,fill,edge=ice,r=3){
 return rect(x+1,y+depth+2,w,h,'#00101f66','none',r)+rect(x,y+depth,w,h,'@contacts','#5f849e',r,.85)+rect(x,y,w,h,fill,edge,r,1.1)+line('M'+(x+r)+' '+(y+1)+'h'+(w-2*r),'#f1fcff85',.85);
}
symbol('well',rect(-3,-3,6,6,'#c5dce4','none',.8)+rect(-2.8,-2.9,5.6,5.5,'#537185','none',.7)+rect(-1.9,-2,3.8,4.1,'#102c40','none',.5));
symbol('jack',rect(-3.7,-3,7.4,8,'@blackCable','#0c283a',1,.6)+rect(-2.4,-2,4.8,3,'@brass','#7e551d',.5,.5));
symbol('terminalPair',part(-12,-8,24,16,4,'@terminalBlue','#81d2db',1)+line('M0-8V8','#26455d',1.1)+screw(-6,0,4.5)+screw(6,0,4.5));
symbol('logic',repeat(4,i=>rect(-9,-7+i*4,18,2.1,'@steel'))+part(-6,-9,12,17,1,'@black','#92b6c5',1)+dot(-3,-6,1,gold));
symbol('tinyParts',repeat(4,i=>place(i*5,0,group('rotate(90) scale(.56)',use('smd')))));
function rail(y){
 return rect(84,y-12,352,24,'#7897ad','#d8f0fb',2,.65)+
 repeat(2,j=>repeat(7,k=>repeat(5,i=>use('well',94+48*k+8*i,y-4+8*j))))+
 line('M88 '+(y-10)+'H432','#923b22',1.6)+line('M88 '+(y+10)+'H432','#1a557c',1.6);
}
function headers(x,y,n,step=8){
 return repeat(n,i=>dot(x+i*step,y,2.6,'#091d30',gold,1.15));
}
function moduleShell(x,y,w,h){
 return part(x,y,w,h,4,'@pcbSea','#c8eff6',3)+rect(x+3,y+3,w-6,h-6,'none','#80b1c3',2,.7);
}
function wire(d,color,w=2.2){
 return '<g transform="translate(.8 2)">'+line(d,'#03122155',w+2)+'</g>'+line(d,'#061525',w+1.25)+line(d,color,w)+group('translate(-.4 -.4)',line(d,'#ffffff65',.5));
}
const copper='#e9a85c',aqua='#74dbe0',slate='#66849d',ivory='#d9ebfa',blue='#8eade5';
const pins=new Map();
function port(key,x,y){if(pins.has(key))throw Error(key);pins.set(key,[x,y]);}
const used=new Set();
function join(a,b,route,col,w=2.15){
 const start=pins.get(a),end=pins.get(b);
 if(!start||!end||used.has(a)||used.has(b))throw Error('Invalid connection '+a+' / '+b);
 used.add(a);used.add(b);
 const [x,y]=start,[u,v]=end;
 return use('jack',x,y)+use('jack',u,v)+wire('M'+x+' '+y+route(x,y,u,v)+u+' '+v,col,w);
}
function topLoop(height){
 return (x,y,u,v)=>'C'+x+' '+height+' '+u+' '+height+' ';
}
let bench=part(74,67,372,194,10,'@ceramic','#def9ff',7)+rect(79,72,362,184,'none','#638699',4,1.4);
bench+=rail(88)+rail(240);
symbol('row42',repeat(43,i=>use('well',92+8*i,0)));
for(const y of [132,200]){
 bench+=rect(84,y-25,352,50,'#91afc1','#4e738e',3,.8)+
  repeat(5,i=>use('row42',0,y-16+8*i));
}
bench+=rect(83,159,354,14,'@contacts','#b1d7e7',2)+line('M84 170H436','#58788e',.9)+
 repeat(4,i=>screw(i%2?438:82,i>1?255:73,3));
const esp=moduleShell(157,118,166,94)+headers(168,126,19)+headers(168,204,19)+
 line('M166 150H212L222 140H260M166 177H203L217 191H265M238 148V181L243 186H265M242 152V179L246 183H265','#75bcd0',.85)+
 part(151,151,25,27,3,'@alloy',white,2)+rect(151,154,5,21,'#031528',ice,1)+
 [138,185].map(y=>part(163,y,13,9,1,'#142f44')+dot(169.5,y+4.5,3,'@steel')).join('')+
 use('tinyParts',185,138)+use('tinyParts',185,191)+use('logic',197,164)+use('logic',221,164)+
 part(246,139,49,49,3,'@alloy','#e0f8ff',4)+rect(250,143,41,41,'none','#36596c',2,.9)+
 mark(270,166,'ESP32',8,'#143850')+line('M255 174H282M255 177H270','#345773',1)+
 line('M301 188v-44h5v37h5v-37h5v37',gold,2)+dot(183,181,2.1,teal);
bench+=esp;
// The LoRa module has a dedicated antenna socket. No GPS is implied.
bench+=moduleShell(339,115,84,67)+headers(351,124,7,10)+headers(351,174,7,10)+
 part(350,132,55,33,2,'@black',ice,2)+mark(377,152,'RA-08',9)+
 repeat(6,i=>rect(353+8*i,130,3,4,gold)+rect(353+8*i,164,3,4,gold))+
 part(412,138,24,21,3,'@brass','#f7d69a',2);
bench+=wire('M435 149C493 149 465 113 465 94',slate,5)+
 part(458,82,14,22,1,'@brass',gold,2)+part(459,11,12,79,2,'@blackCable',white,5)+
 repeat(4,i=>line('M459 '+(76+i*4)+'h12','#b3d2df',.75));
// Current sense breakout and the onboard temperature/humidity sensor.
bench+=moduleShell(94,111,49,63)+use('terminalPair',118,121)+use('logic',118,145)+
 headers(103,166,4,10)+mark(118,158,'INA219',7.2)+
 moduleShell(95,185,48,37)+rect(108,197,20,11,'@steel','#a1c1d3',1)+
 rect(114,199,8,7,dark)+headers(104,190,4,10)+mark(118,215,'SHT35',7.5);
let harness='';
for(let i=0;i<2;i++){
 port('rail'+i,222+i*8,84+i*8);port('supply'+i,224+i*8,126);
 harness+=join('rail'+i,'supply'+i,(x,y,u,v)=>'C'+(x+20+i*8)+' '+(y-18)+' '+u+' 106 ',i?slate:copper);
}
for(let i=0;i<5;i++){
 port('espRadio'+i,272+i*8,126);port('radio'+i,391-i*10,124);
 harness+=join('espRadio'+i,'radio'+i,topLoop(33+i*11),[slate,copper,aqua,blue,ivory][i]);
}
for(let i=0;i<4;i++){
 // Shared I2C pair and supply, carried by a planar loom at the left.
 port('espI2C'+i,168+i*8,126);port('ina'+i,133-i*10,166);
 const elbow=(x,y,u,v)=>{
   const h=78-i*7,left=64-i*7,bottom=162+i*4;
   return 'V'+(h+18)+'q0-18-18-18H'+(left+18)+'q-18 0-18 18V'+(bottom-18)+'q0 18 18 18H'+(u-4)+'Q'+u+' '+bottom+' ';
 };
 harness+=join('espI2C'+i,'ina'+i,elbow,[copper,slate,aqua,blue][i]);
 port('sht'+i,134-i*10,190);port('bus'+i,133-i*10,179);
 harness+=wire('M'+(133-i*10)+' 166v13',[copper,slate,aqua,blue][i],1.65);
 harness+=join('bus'+i,'sht'+i,(x,y,u,v)=>'L',[copper,slate,aqua,blue][i],1.65);
}
// Two independent RS-485 breakouts, each with its own enable and A/B pair.
symbol('bridge',moduleShell(-39,-16,78,32)+use('logic',2,0)+headers(-30,-9,4,8)+
 use('tinyParts',-24,5)+use('terminalPair',24,-2)+mark(-15,-1,'485',6.6));
for(let j=0;j<2;j++){
 const x=187+j*141;
 bench+=use('bridge',x,249);
 // Separate enable connections; the two transceivers share the serial pair.
 const offset=j?3:0;
 port('enable'+j,208+j*80,204);port('enableIn'+j,x-30+offset*8,240);
 harness+=join('enable'+j,'enableIn'+j,(a,b,u)=>'C'+a+' 222 '+u+' 211 ',gold);
}
for(let i=0;i<2;i++){
 const x=240+i*8,y=219+i*6,left=165+i*8,right=306-i*8;
 port('uart'+i,x,204);port('branch'+i,x,y);
 const color=i?aqua:blue;
 harness+=join('uart'+i,'branch'+i,()=> 'L',color);
 harness+=wire('M'+left+' 240V'+(y+7)+'q0-7 7-7H'+(right-7)+'q7 0 7 7V240',color,2.25)+
   use('jack',left,240)+use('jack',right,240)+dot(x,y,2.5,color,dark,1);
}
// Shunt sense terminals and common power rails. The external supply
// enters as a keyed pair at the left of the breadboard.
bench+=wire('M112 114V108Q112 100 104 100H39Q21 100 21 116V176',copper,2.6)+
 wire('M124 114V100Q124 84 140 84H150',copper,2.6)+use('jack',150,84)+
 wire('M29 176V122Q29 108 45 108H74Q94 108 94 92',slate,2.6)+use('jack',94,92)+
 part(14,175,22,29,2,'@blackCable',ice,3)+rect(14,189,22,6,'@steel','#365166',1)+
 rect(17,204,16,11,'@brass','#895426',1)+line('M20 208H30',dark,1.4);
for(let i=0;i<2;i++){
 const x=406+8*i;
 port('railTop'+i,x,84+i*8);port('railBottom'+i,x,236+i*8);
 bench+=join('railTop'+i,'railBottom'+i,(a,b,u,v)=>'H'+(433+i*6)+'q14 0 14 14V'+(v-14)+'q0 14-14 14L',i?slate:copper,2);
}
bench+=harness;
// Supply, ground and direction control for both line transceivers.
for(const [j,x] of [187,328].entries()){
 bench+=headers(x-31,258,2,8);
 for(let pin=0;pin<2;pin++){
   const px=x-31+pin*8,rx=j?390-pin*8:118+pin*8;
   port('supply485'+j+pin,px,258);port('bus485'+j+pin,rx,236+pin*8);
   bench+=join('supply485'+j+pin,'bus485'+j+pin,(a,b,u,v)=>'C'+a+' '+(273+pin*4)+' '+u+' '+(273+pin*4)+' ',pin?slate:copper,1.9);
 }
}
bench+=place(52,115,rect(-13,-3,28,6,'@steel','#6d96a6',1,.55)+rect(-4,-3,8,6,'@contacts'))+
 place(140,67,rect(-3,-13,6,27,'@steel','#6d96a6',1,.55));
// Jacketed sensor cables, paired terminations and strain relief at both ends.
function probeLead(x,endX,endY,path){
 return wire(path,'#456a83',6)+
 [0,1].map(i=>wire('M'+(x+(i?6:-6))+' 254Q'+(x+(i?6:-6))+' 270 '+x+' 274',i?gold:teal,2.5)).join('')+
 place(x,276,rect(-5,-5,10,10,'@blackCable',ice,1)+line('M-4-2h8M-4 2h8',ice,.7))+
 place(endX,endY,rect(-8,-5,16,10,'@steel',white,1)+line('M-5-5V5M-2-5V5M1-5V5',dark,.75));
}
bench+=probeLead(211,144,312,'M211 276C211 314 184 312 144 312')+
 probeLead(352,386,311,'M352 276C352 296 340 311 386 311');
bench+=part(47,286,91,49,6,'@ceramic',white,6)+
 repeat(13,i=>rect(54+i*6,291,3.3,39,'#153449','#608ba0',1,.55))+
 rect(48,308,89,5,'@steel','#41637b',1)+screw(51,311,3)+screw(134,311,3);
bench+=part(393,286,85,48,6,'@shellMetal',white,8)+
 [0,1,2,3].map(i=>screw(i%2?469:402,i>1?325:295,3.6)).join('')+
 place(435,308,dot(0,2,32,'@contacts',white)+dot(0,0,31,'@steel',white)+dot(0,0,26,'#0a2133',ice)+dot(0,0,21,'@pvBlue',white)+dot(0,0,13,'#163f59','#5fabc5')+dot(-5,-7,7,'#b1efffa1')+dot(-8,-10,2,white));
if(used.size!==pins.size)throw Error('Unterminated harness');
study('radio',group('matrix(.99 .13 -.18 .84 34 -5)',bench));

// V0.2. One laminated panel, inclined on two parallel folding trestles.
// Front and rear corners are projected from a common frame.
gradient('pvExtrusion',['#55748b','#adc9d4','#e7fafc','#7696ac','#a8c8d4','#4a758f']);
gradient('pvLip',['#a8c2ce','#586d89','#c5d9e2','#496678','#153348'],true);
gradient('pvGlass',['#112f53','#0e284d','#071d3a','#183962'],true);
gradient('pvBlack',['#102737','#0d2031','#426178','#183546'],true);
defs+='<linearGradient id="pvReflection" x1="0" y1="0" x2="1" y2=".38">'+
 '<stop stop-color="#adcfe8" stop-opacity=".26"/><stop offset=".33" stop-color="#92d9f5" stop-opacity=".05"/>'+
 '<stop offset=".332" stop-color="#c6f6ff" stop-opacity=".18"/><stop offset=".47" stop-color="#619eca" stop-opacity=".14"/>'+
 '<stop offset=".472" stop-color="#274976" stop-opacity="0"/><stop offset=".84" stop-color="#c7ebff" stop-opacity=".08"/>'+
 '<stop offset=".845" stop-color="#a0ccd8" stop-opacity=".24"/><stop offset="1" stop-color="#609ec4" stop-opacity=".02"/></linearGradient>\n';
function beam(ax,ay,bx,by,width){
 const L=fmt(Math.hypot(bx-ax,by-ay)),r=width/2;
 return group('translate('+ax+' '+ay+') rotate('+fmt(Math.atan2(by-ay,bx-ax)*180/Math.PI)+')',
 rect(-r,-r,L+width,width,'@pvLip','#b0d1df',2,1)+rect(-r+2,-r+2,L+width-4,width-4,'@pvBlack','#4c6880',2,.6)+
 line('M0 '+(-r+3)+'h'+L,'#a1bbca',1)+line('M0 '+(r-3)+'h'+L,'#476783',1.2));
}
function hub(x,y){
 return place(x,y,dot(0,0,8,'#0d293c','#c5dfed',.9)+dot(0,0,6.2,'@pvExtrusion',white,.5)+
 face('M-3 0l1.5-2.6h3L3 0l-1.5 2.6h-3Z',dark,'#405e79',.8));
}
function bracket(x,y){
 return place(x,y,face('M-16 2L143-79 166-71 7 10Z','@pvExtrusion')+
 face('M7 10L166-71V-62L7 19Z','@front')+
 face('M-16 2L7 10V19L-16 11Z','@edge')+
 line('M10 14L163-65M-6 3L145-74','#17354a',2)+
 beam(16,1,16,-34,15)+beam(148,-64,87,-150,14)+
 beam(42,-12,103,-127,9)+hub(148,-64)+hub(103,-127)+hub(42,-12)+hub(16,1)+
 face('M-9 14l14 5v7l-14-5Z','#06192b','#6b95ab')+
 face('M5 19l19-10v7L5 26Z','#13293c','#80aec3'));
}
let solar=bracket(65,214)+beam(89,211,338,293,10)+bracket(313,296);
solar+=line('M355 281l78-113 10 4-76 114Z',ice,.7,'fill="url(#pvLip)"')+
 line('M364 277L435 172','#0e273a',2)+hub(406,216);
// A few broad, legible edge highlights with recessed channels and real mitres.
const ax=43,ay=181,ux=290,uy=96,vx=104,vy=-155,dx=20,dy=12;
const Q=(u,v,d)=>[fmt(ax+u*ux+v*vx+d*dx),fmt(ay+u*uy+v*vy+d*dy)];
function edge(side,a,b,fill,c,w=.75){
 const p=(t,d)=>(side?Q(1,t,d):Q(t,0,d)).join(' ');
 return face('M'+p(0,a)+'L'+p(1,a)+'L'+p(1,b)+'L'+p(0,b)+'Z',fill,c,w);
}
for(const side of [false,true]){
 solar+=edge(side,0,1,side?'@whiteSide':'@pvExtrusion',white,1.25)+
 edge(side,.12,.31,'#193c56','#92afbf')+edge(side,.41,.73,side?'#0f2b43':'#315e75','#0c293f')+
 edge(side,.8,.94,'@pvExtrusion','#c2deef',.55);
 for(const t of side?[.08,.23,.78,.93]:[.038,.107,.89,.96]){
  const [x,y]=side?Q(1,t,.56):Q(t,0,.56);
  solar+=place(x,y,group('rotate('+(side?36:18)+') scale(.88 '+(side?.97:.42)+')',screw(0,0,4.5)));
 }
}
symbol('monoSi',face('M-16-19H16L19-16V16L16 19H-16L-19 16V-16Z','@pvGlass','#a1becf',.75)+
 line(repeat(11,i=>'M-18 '+(-15+3*i)+'H18'),'#97b4cf',.55,'opacity=".56"')+
 line('M-12-19V19M0-19V19M12-19V19','#c7d4e0',.9)+
 line('M-11-19V19M1-19V19M13-19V19','#477cac',.65));
symbol('cellStrip',repeat(8,i=>use('monoSi',28+i*40,0)));
solar+=group('matrix('+[ux/336,uy/336,-vx/216,-vy/216,ax+vx,ay+vy].join(' ')+')',
 rect(0,0,336,216,'@pvExtrusion','#e2f9ff',1.5,1.7)+
 rect(4,4,328,208,'#071d2a','#18374c',1,.85)+
 rect(7,7,322,202,'#819db4','#f1fcff',0,.9)+
 repeat(5,i=>use('cellStrip',0,28+40*i))+
 line(repeat(4,i=>'M'+(28+80*i)+' 8h40')+repeat(3,i=>'M'+(68+80*i)+' 208h40'),'#e2ba80',1.2)+
 face('M7 7H161L60 209H7Z','#cfeaff21','none')+face('M168 7H181L80 209H67Z','#cfeaff17','none')+rect(6,6,324,204,'@pvReflection','#274260',.8,1.4)+
 line('M2 214V2H334','#fff',1.1)+line('M0 0l6 6M336 0l-6 6M0 216l6-6M336 216l-6-6','#234256',1.2)+
 line('M6 211H331M331 6v205','#dff4ff',1.4));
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
