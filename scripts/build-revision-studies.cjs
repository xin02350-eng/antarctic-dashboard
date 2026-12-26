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
const screw=(x,y,r)=>place(x,y,group('scale('+r/7+')',use('bolt')));
const group=(tx,content)=>'<g transform="'+tx+'">'+content+'</g>';
const place=(x,y,content)=>group('translate('+x+' '+y+')',content);
const face=(d,c,s=ice,w=1)=>line(d,s,w,'fill="'+paint(c)+'"');

// Axonometric bench assembly. Terminal coordinates live in the same space
// as their modules, so tilting the view can't separate a cable from its jack.
gradient('frost',['#366182','#bbe8f8','#85b3cf','#477394']);
gradient('nickel',['#28516b','#a5d2ea','#e1f6ff','#81b5d4','#25435b']);
gradient('recess',['#001524','#1c465e','#071725'],true);
gradient('sensorRim',['#152c48','#5e91ae','#caf0f7','#6ca2bd','#1d4460','#071e34']);
gradient('inkPlate',['#204c67','#123651','#0a2339'],true);
gradient('tab',['#7ad6e2','#28637c','#103047'],true);
defs+='<radialGradient id="domeOptic" cx=".34" cy=".18" r=".83"><stop stop-color="#c1f6ff"/><stop offset=".18" stop-color="#5289a5"/><stop offset=".5" stop-color="#143957"/><stop offset=".84" stop-color="#061827"/><stop offset="1" stop-color="#3e7a9c"/></radialGradient>\n';
function loom(d,c,w=2.5){
 return group('translate(0 1.6)',line(d,'#03121fb0',w+2.6))+line(d,'#081a2a',w+1.7)+
 line(d,c,w)+group('translate(-.45 -.5)',line(d,'#e3faff87',.65));
}
function pinrow(x,y,z,n,spacing=7){
 return plane(x,y,z,repeat(n,i=>use('contact',i*spacing,0)));
}
function deck(x,y,z,w,h){
 return plane(x+3,y+6,0,rect(-w/2,-h/2,w,h,'#00111fa3','none',4))+
 block(x,y,z,w,h,5,'pcb',4)+plane(x,y,z,rect(-w/2+3,-h/2+3,w-6,h-6,'none','#5594b4',2,.8));
}
function arcCable(start,end,lift,color){
 const [a,b]=P(...start),[x,y]=P(...end);
 const top=fmt(Math.min(b,y)-lift);
 const d='M'+a+' '+b+'C'+[a,top,x,top,x,y].join(' ');
 return loom(d,color,2.65)+[start,end].map(([u,v,h])=>pole(u,v,h,2.1,6)).join('');
}
function mount(x,y,z){
 return pole(x,y,0,3.3,z-5,'@nickel')+pole(x,y,z,3,1,'@brass')+plane(x,y,z+1,dot(0,0,1.7,dark));
}
Y=165;
symbol('socketLine',repeat(33,i=>rect(i*8-130.4,-2.3,4.8,4.6,'#04192a','#6395b2',.6,.6)));
let rig=block(0,0,-15,304,156,8,'base',8)+block(0,0,-4,304,156,11,'base',8)+
 block(0,0,0,300,152,5,'pcb',6)+
 plane(0,0,0,rect(-146,-72,292,144,'none','#729fb7',4)+
 repeat(2,j=>group('translate(0 '+(j?1:-1)*30+')',
 rect(-134,-21,268,42,'#32607b','#74a2ba',2,.75)+repeat(5,i=>use('socketLine',0,i*8-16))))+
 rect(-133,-5,266,9,'@recess','#8fb8ca',3,.7)+
 repeat(2,j=>group('translate(0 '+(j?1:-1)*62+')',
 line('M-132-5h264',gold,1.2)+use('socketLine')+line('M-132 5h264',teal,1.2)))+
 repeat(4,i=>use('bolt',i%2?139:-139,i>1?64:-64)));
// Controller and radio, on twin pin headers.
for(const [x,w,n] of [[-52,154,18],[79,82,9]]){
 for(const sign of [-1,1]){
  const y=-25+sign*29;
  rig+=block(x,y,17,w-14,8,12,'black',1);
  for(let i=0;i<n;i++)rig+=pole(x-(n-1)*4+i*8,y,0,1.3,28);
 }
 rig+=deck(x,-25,33,w,72);
 for(const y of [-54,4])rig+=pinrow(x-(n-1)*4,y,33,n,8);
}
rig+=plane(-52,-25,33,
 line('M-63-15h13l14 14h35M-63-10h12l13 13h33M-64 11h19l10 10H2M-44-19h15l13 13H8','#76c6dc',1.15)+
 line('M53 19v-37h5v31h5v-31h5v31h5v-31',gold,2.1)+use('passives',-18,-15));
rig+=block(-128,-25,45,24,25,12,'metal',1)+
 poly([[-140,-35,42],[-140,-15,42],[-140,-15,35],[-140,-35,35]],dark,white,.9)+
 chip(-92,-25,33,22)+block(-29,-25,43,51,43,10,'metal',3)+
 plane(-29,-25,43,rect(-21,-17,42,34,'none','#21475d',2)+
 line('M-13-7h22M-13-2h27M-13 8h12','#315673',2)+dot(14,10,2.2,'#295573'));
rig+=plane(79,-25,33,repeat(3,i=>line('M-32 '+(i*5-16)+'h18l11 11h31',ice,.9))+
 use('passives',-29,-15))+chip(77,-26,33,32)+
 pole(108,-35,33,7,13)+pole(108,-35,46,4.3,77,'@nickel')+pole(108,-35,123,4.5,5,'@recess');
for(let i=0;i<4;i++)rig+=pole(108,-35,48+i*3,5.4,1,'@brass');
const radioPins=['#e5b576','#70bfcd','#c6e4f3','#6b9ebf','#f2c586'];
for(let i=0;i<5;i++)rig+=arcCable([-16+i*8,-54,33],[87-i*8,-54,33],52-i*7.7,radioPins[i]);
// Power monitor on the left edge, local sensor on the right.
rig+=deck(-106,39,10,49,38)+chip(-109,39,10,13)+terminals(-89,40,10,2);
rig+=deck(113,32,10,43,42)+block(114,32,16,23,22,6,'metal',1)+plane(114,32,16,rect(-6,-6,12,12,'@recess',ice,1));
for(let i=0;i<2;i++){
 rig+=arcCable([-120+i*8,4,33],[-124+i*8,31,10],18+3*i,i?teal:gold);
 rig+=arcCable([95+i*8,4,33],[102+i*8,17,10],14+3*i,i?teal:gold);
}
// Paired transceivers. A/B terminals feed a jacketed cable to each instrument.
for(const [j,x] of [-43,47].entries()){
 rig+=deck(x,40,13,64,45)+pinrow(x-22,25,13,6,8)+
 plane(x,40,13,line('M-26 4h10l8-8h19l8 8h7M-26 9h9l7-7h20l9 8',ice,1.1))+
 chip(x-13,43,13,19)+block(x+14,50,26,26,16,13,'base',1)+
 plane(x+14,50,26,use('socket',-6,0)+use('socket',6,0));
 for(let i=0;i<3;i++)rig+=arcCable([(-64+j*56)+i*8,4,33],[x-22+i*8,25,13],20+i*2,[teal,ice,gold][i]);
}
function instrumentLead(x,u,v){
 const [a,b]=P(x+14,60,20),[p,q]=P(u,v,0);
 const hx=fmt(a-14),hy=fmt(b+12);
 let cable=loom('M'+hx+' '+hy+'C'+[hx-53,hy+31,p+19,q-14,p,q].map(fmt).join(' '),'#50849f',5.6);
 for(const sign of [-1,1]){
  const [s,t]=P(x+14+sign*6,58,20);
  cable+=loom('M'+s+' '+t+'L'+[hx+sign*2,hy+sign*1.4].map(fmt).join(' '),sign>0?gold:teal,2.4);
 }
 return cable+place(hx,hy,group('rotate(-31)',rect(-7,-5,14,10,'@nickel','#bde4ef',2)+line('M-3-4V4M2-4V4','#284953',1.2)))+
 place(p,q,group('rotate(-31)',rect(-9,-5,18,11,'@nickel',white,2)+line('M-4-5V5M1-5V5','#284953',1.2)));
}
// Set the probes on the bench, in front of the board.
const probeA=[-24,137],probeB=[127,124];
rig+=instrumentLead(-43,...probeA)+instrumentLead(47,...probeB);
const [sx,sy]=[probeA[0],probeA[1]+32];
rig+=block(sx,sy,-13,76,62,10,'base',5)+block(sx,sy,9,76,62,22,'metal',4)+
 plane(sx,sy,9,rect(-35,-27,70,54,'#2d5063','#b6dceb',3)+
 repeat(12,i=>rect(i*5.5-31.8,-23,3.2,46,dark,ice,1,.6))+rect(-34,-3,68,6,'@steel')+
 use('bolt',-31,0)+use('bolt',31,0))+
 repeat(12,i=>stroke([[sx-31+i*5.5,sy+31,-10],[sx-31+i*5.5,sy+31,5]],'#183d57',2.8));
const [rx,ry]=[probeB[0],probeB[1]+32];
rig+=block(rx,ry,-14,77,67,8,'metal',10)+plane(rx,ry,-14,
 [-1,1].map(i=>[-1,1].map(j=>screw(i*30,j*25,4.8)).join('')).join(''))+
 pole(rx,ry,-14,32,15,'@sensorRim')+pole(rx,ry,1,29,4,'@nickel')+
 at(rx,ry,5,face('M-23 0A23 22 0 0 1 23 0Q22 11 0 11T-23 0Z','@domeOptic',white,1)+
 line('M-16-6Q-10-18 3-17','#c9f7ff',1.7)+line('M-18 0Q0 13 18 0','#5ca6bc',1));
rig+=leader(246,96,-54,-54,-103)+leader(295,294,42,24,108);
rig+=line('M397 47q12 12 0 24M385 47q-12 12 0 24',ice,1.15)+
 line('M402 41q18 18 0 36M379 41q-18 18 0 36',ice,1.15,'opacity=".7"')+
 line('M408 35q24 24 0 48M373 35q-24 24 0 48',ice,1,'opacity=".4"');
study('radio',rig);


// V0.2 — continuous dark laminate with inset bus ribbons and visible extrusion.
gradient('pvExtrusion',['#294966','#83b3c9','#e6fbff','#91bed5','#35617d']);
gradient('pvLip',['#80b6ce','#476983','#193f5d','#102a42'],true);
gradient('pvGlass',['#103555','#0a2542','#0e3155'],true);
gradient('pvBlack',['#0b263e','#0b2439','#103a50','#1d4f67'],true);
defs+='<linearGradient id="pvSheen" x1="0" y1="0" x2=".91" y2=".45">'+
 '<stop stop-color="#d6f7fc" stop-opacity=".26"/><stop offset=".30" stop-color="#d3eaf9" stop-opacity=".1"/>'+
 '<stop offset=".302" stop-color="#142c45" stop-opacity="0"/><stop offset=".62" stop-color="#809ccf" stop-opacity=".08"/>'+
 '<stop offset=".622" stop-color="#a9f3ff" stop-opacity=".2"/><stop offset=".74" stop-color="#a9f3ff" stop-opacity=".08"/>'+
 '<stop offset=".742" stop-color="#4f719c" stop-opacity="0"/><stop offset="1" stop-color="#255987" stop-opacity=".08"/></linearGradient>\n';
function extrusion(a,b,width){
 const l=fmt(Math.hypot(b[0]-a[0],b[1]-a[1])),r=width/2;
 return place(...a,group('rotate('+fmt(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)+')',
 rect(-r,-r,l+width,width,'@pvLip',white,1,1)+
 rect(0,-r+3,l,width-5,'@pvBlack','#75aaca',1,.8)+
 line('M0 '+(-r+1.8)+'h'+l,white,.8)+line('M0 '+(r-2)+'h'+l,'#457696',1)));
}
function joint(x,y){
 return place(x,y,dot(0,0,8,'#0a2b43','#b4d2e0',1)+dot(0,0,6,'@brass','#fff0bf',.7)+
 face('M-3.6 0l1.8-3h3.6L3.6 0l-1.8 3h-3.6Z',dark,'#c98c4f',.8));
}
function stand(x,y){
 return place(x,y,face('M-16-2L126-76 148-68 6 6Z','@front',white)+
 face('M6 6L148-68V-55L6 19Z','@pvBlack',ice)+face('M-16-2L6 6V19L-16 11Z','@edge')+
 line('M9 11L145-60M9 15L145-56','#427898',1)+line('M-4-1l131-68',ice,.9)+
 extrusion([8,-4],[8,-42],14)+extrusion([122,-62],[77,-153],15)+
 extrusion([38,-18],[84,-138],8)+joint(122,-62)+joint(84,-138)+joint(8,-4)+joint(38,-18)+
 face('M-12 13L7 20 29 9v6L7 27-12 20Z','#061729','#8cb8d2',.7)+
 line('M7 20v7',ice));
}
let solar=stand(86,217)+extrusion([100,212],[334,296],10)+stand(310,297);
// Panel axes in the drawing plane. Project both edge channels from the
// same corner coordinates as the glass so that mitres stay closed.
const ax=42,ay=174,ux=282,uy=100,vx=120,vy=-146,dx=17,dy=13;
const Q=(u,v,d)=>[fmt(ax+u*ux+v*vx+d*dx),fmt(ay+u*uy+v*vy+d*dy)];
for(const side of [0,1]){
 const p=(t,d)=>side?Q(1,t,d):Q(t,0,d);
 function edge(a,b,fill,c,w=.75){
  return face('M'+[p(0,a),p(1,a),p(1,b),p(0,b)].map(p=>p.join(' ')).join('L')+'Z',fill,c,w);
 }
 solar+=edge(0,1,side?'@edge':'@front',white,1.55)+edge(.13,.22,'@frost',ice,.55)+edge(.39,.67,dark,'#6793a9',.6)+edge(.81,.94,'#26506a',ice,.65);
 for(const t of side?[.09,.23,.77,.91]:[.08,.92]){
  solar+=place(...p(t,.54),group('rotate('+(side?39:19)+') scale(.78 '+(side?.95:.38)+')',dot(0,0,4,'@brass',gold)+dot(0,0,2.4,dark)));
 }
}
symbol('wafer',face('M-17-23H17L23-17V17L17 23H-17L-23 17V-17Z','@pvGlass','#9ad1ea',1.05)+
 line(repeat(11,i=>'M-20 '+(-16.5+3.3*i)+'h40'),'#5488af',.46,'opacity=".68"')+
 line('M-11-23V23M11-23V23','#9ac3da',1.05)+line('M-9.5-22V22M12.5-22V22','#3c6f8b',.5));
symbol('waferRow',repeat(6,i=>use('wafer',34+i*50,0)));
solar+=group('matrix('+[ux/318,uy/318,-vx/218,-vy/218,ax+vx,ay+vy].join(' ')+')',
 rect(0,0,318,218,'@pvLip',white,2,2)+rect(4,4,310,210,'#071d32','#87b7cc',.5,1.4)+
 rect(7,7,304,204,'#133551','#6aacc2',0,1)+repeat(4,i=>use('waferRow',0,34+50*i))+
 line(repeat(3,i=>'M'+(34+100*i)+' 10h50')+repeat(2,i=>'M'+(84+100*i)+' 208h50'),gold,1.9)+
 line(repeat(6,i=>'M'+(34+50*i)+' 12V206'),'#8fc7d8',.7)+
 rect(6,6,306,206,'@pvSheen','#b9e4f4',1,.65)+line('M2 216V2H316','#f1fcff',1.25)+
 line('M0 0l6 6M318 0l-6 6M0 218l6-6M318 218l-6-6','#334f64',1.25)+
 line('M4 214H313M313 5V214',ice,1.4)+line('M10 205V11H307','#a5e5fb',.75,'opacity=".65"'));
solar+=leader(148,106,-44,-44,-79)+leader(393,207,40,-40,56)+leader(213,240,-60,60,-73);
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
