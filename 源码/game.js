'use strict';
const $=id=>document.getElementById(id), canvas=$('world'), c=canvas.getContext('2d',{alpha:false}), W=1672,H=941;
const yard=new Image(),boy=new Image();yard.src='yard.png';boy.src='boy.png';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),dist=(x,y)=>Math.hypot(x,y), R=Math.random;
const obj=[
 ['pump',800,610,890,510,790,492,1008,678,'打水'],
 ['gate',729,816,623,664,553,663,665,896,'找栓柱'],
 ['home',823,471,824,251,750,242,901,471,'进屋看看'],
 ['cart',371,581,282,447,161,421,418,565,'看看小木车'],
 ['bowl',966,480,954,415,905,404,1009,470,'搪瓷盆'],
 ['tree',203,606,188,275,36,191,198,574,'闻闻槐花'],
 ['wood',1380,475,1405,339,1260,248,1540,447,'柴棚']
].map(([id,x,y,ax,ay,l,t,r,b,label])=>({id,x,y,ax,ay,l,t,r,b,label}));
const plots=[];
for(let i=0;i<8;i++){
 const bottom=i>=4, ax=(bottom?1187:1196)+(i%4)*104,ay=bottom?626:537;
 const plant=[0,2,4,5,7].includes(i);
 const o={id:'plot',index:i,plant,x:ax-(bottom?154:140),y:bottom?685:486,ax,ay,l:ax-51,r:ax+51,t:ay-44,b:ay+44,label:plant?'浇水':'空菜地'};
 obj.push(o);plots.push(o)
}
const [pump,gate,door,cart,bowl,tree,wood]=obj;
let hero,watered,filled,keys=new Set(),path,aim,action,hover,dialog,toast,quiet=false,done,marble,walktime,particles,light,time=0,paused=false,lastMove,interacted;
function reset(){
 gardenReset();
 hero={x:701,y:566,dir:0,moving:false};watered=new Set();filled=false;
 path=[];aim=action=hover=dialog=toast=marble=null;walktime=0;done=false;quiet=false;keys.clear();particles=[];light=0;lastMove=time;interacted=false;$('panel').hidden=false
}
reset();
function notify(text,duration=2.35){toast={text,until:time+duration}}
function actionable(o){if(trip.ended&&o?.id==='plot')return o.plant||biz.land>0;return o&&!(o.id==='plot'&&(!o.plant||picked.has(o.index)||watered.has(o.index)))}
function pointerObj(x,y){
 if(x>656&&x<836&&y>=748)return exitGate;
 return familyAt(x,y)||obj.find(o=>x>=o.l&&x<=o.r&&y>=o.t&&y<=o.b)
}
// Collision follows the pump's stone base, not the tall handle or the click target.
const baseRect={left:807,right:990,top:594,bottom:667};
function insideWell(x,y){
 const b=baseRect;
 return x>b.left&&x<b.right&&y>b.top&&y<b.bottom
}
function legal(x,y){
 if(y>707)return x>=679&&x<=791&&y<=869;
 if(x<170||x>1553||y<465)return false;
 if(x<419&&y<570-(x>326?8:0))return false;
 if(x<355&&y>677||x<264&&y>650)return false;
 if(y>697&&x<675)return false;
 if(insideWell(x,y))return false;
 if(x>1125&&y>495&&y<674)return false;
 return true
}
// 8-pixel grid, breadth-first paths with corner checks for pointer input.
const stride=210,nav=new Uint8Array(stride*118),queue=new Int32Array(nav.length),prev=new Int32Array(nav.length);
for(let k=0;k<nav.length;k++)nav[k]=legal((k%stride)*8,Math.floor(k/stride)*8)?1:0;
function route(x,y){
 prev.fill(-1);let from=Math.round(hero.y/8)*stride+Math.round(hero.x/8);
 let best=from,d=Infinity,start=0,end=1;queue[0]=from;prev[from]=from;
 while(start<end){
  const k=queue[start++],a=k%stride*8,b=Math.floor(k/stride)*8,dd=(x-a)**2+(y-b)**2;
  if(dd<d){best=k;d=dd;if(dd<=32)break}
  for(let j of [1,-1,stride,-stride,stride+1,stride-1,1-stride,-1-stride]){
   let n=k+j;if(!nav[n]||prev[n]!==-1)continue;
   if(Math.abs(j)>1&&Math.abs(j)!==stride){const dy=Math.sign(j)*stride;if(!nav[k+dy]||!nav[k+j-dy])continue}
   prev[n]=k;queue[end++]=n
  }
 }
 path=[];
 for(let k=best;k!==from;k=prev[k])path.push({x:(k%stride)*8,y:Math.floor(k/stride)*8});
 path.reverse();if(legal(x,y)&&d<=100)path.push({x,y});
 const smooth=[];let base=hero;
 // Skip intermediate grid points only when the entire segment is walkable.
 for(let i=0;i<path.length;){
  let j=path.length-1;
  for(;j>i;j--){
   const vx=path[j].x-base.x,vy=path[j].y-base.y,n=Math.ceil(dist(vx,vy)/3);
   let k=1;for(;k<n;k++)if(!legal(base.x+vx*k/n,base.y+vy*k/n))break;
   if(k>=n)break
  }
  base=path[j];smooth.push(base);i=j+1
 }
 path=smooth
}
function approach(o){
 if(o===pump&&!filled)hover=null;
 aim=o;interacted=true;
 if(o.id==='plot'&&o.plant&&mature()){
  route(o.ax-58,o.index<4?493:677);return
 }
 if(o===pump&&hero.x>948&&filled){route(1042,600);return}
 route(o.x,o.y)
}
function nearby(){
 if(path.length||action||dialog||marble)return null;
 if(hero.y>=846)return exitGate;
 if(loaded&&!trip.ended)return trip.sold?door:gate;
 const relative=familyNear();if(relative)return relative;
 let best=null,min=Infinity;
 for(const o of obj){
  if(!actionable(o))continue;
  if((o===wood||o===bowl)&&(filled||mature())&&hero.x>1020&&hero.x<1450)continue;
  if(o===door&&!trip.ended&&hero.y===487&&hero.x===823)continue;
  if(o===gate&&watered.size===5&&hero.y===816&&(done||day>1))continue;
  let d=dist(hero.x-o.x,hero.y-o.y);
  if(o===pump)d=Math.min(d,dist(hero.x-1030,hero.y-604),dist(hero.x-921,hero.y-514));
  if(o.id==='plot'){
   const top=o.index<4;
   if(top&&hero.y>580||!top&&hero.y<580)continue;
   d=Math.min(d,dist(hero.x-o.ax,hero.y-o.ay));if(filled)d*=.71;
  }
  if(o===pump&&(filled||mature()))continue;
  if(o===gate)d*=.75;
  if(d<(o.id==='plot'?140:100)&&d<min){best=o;min=d}
 }
 return best
}
function focus(){
 if(loaded)return trip.ended?door:trip.sold?door:gate;
 if(mature())return plots.find(actionable)||cart;
 if(!filled)return pump;
 if(watered.size===5)return day===1&&!done?gate:door;
 return plots.find(actionable)
}
function interact(){
 if(paused)return;
 if(dialog){nextLine();return}
 if(marble){fire();return}
 if(outdoors()){streetAction();return}
 if(action||aim)return;
 keys.clear();const target=nearby()||focus();if(target)approach(target)
}
function arrive(o){
 hero.dir=o.ax<hero.x?3:1;toast=null;
 if(o.family!==undefined){meetFamily(o.family);return}
 if(dailyVisit(o))return;
 if(o===exitGate||o===gate&&loaded){enterTown();return}
 if(trip.ended){
  if(o===door){openBook('sleep');return}
  if(o===cart){openBook();return}
  if(o.id==='plot'){
   if(!o.plant&&!biz.land){notify('按 B 扩种。');return}
   if(biz.bonus){notify('已间苗，下茬多收两根。');return}
   const first=!biz.greens;
   const ask=!first&&biz.handPicked&&!biz.thinTalk;
   if(first)biz.greens=1;
   if(ask)biz.thinTalk=true;
   biz.bonus=2;saveGarden();audio.cue('plink');
   const result=()=>notify('苗间好了，下茬多收两根。');
   if(first||ask)talk(first?'field.ask':'field.return',result);else result();
   return
  }
  if(o===pump){notify('地浇过了，去间苗吧。');return}
 }
 if(o===pump){
  if(mature()){notify('萝卜熟了，可以拔了。');return}
  if(filled){notify(watered.size===5?'浇完了。按 T 回屋。':'壶里还够浇 '+(5-watered.size)+' 块地。');return}
  act('pump',o,1.72);audio.cue('pump')
 }else if(o.id==='plot'){
  if(!o.plant){notify('这块地还空着。');return}
  if(mature()){harvest(o);return}
  if(watered.has(o.index)){notify('土还湿着，明天再浇。');return}
  if(!filled){notify('先去井边打水。');return}
  act('pour',o,1.26);audio.cue('pour')
 }else if(o===gate){
  hero.dir=3;
  if(!mature()&&villageMinute>=1110){
   if(watered.size===5)talk('gate.twilight',startMarble);else talk('gate.bed');
   return
  }
  if(mature())talk(picked.size===5?'gate.pick':'gate.early');
  else if(watered.size<5)talk(watered.size===4?'gate.last':'gate.wait');
  else talk(done?'gate.again':'gate.play',startMarble)
 }else{
  hero.dir=o===cart||o===tree?3:2;
  if(o===door)tripHome();
  if(o===bowl)talk('yard.bowl');
  if(o===wood)talk('yard.wood');
  if(o===cart&&picked.size===5){packBasket();return}
  if(o===cart)talk('yard.cart');
  if(o===tree){for(let i=0;i<28;i++)petal(165+R()*250,180+R()*120);talk(calendar()>3?'yard.late':'yard.tree')}
 }
}
function act(type,o,dur){action={type,o,dur,t:0,applied:false}}
function updateAction(dt){
 const a=action;a.t+=dt;
 if(a.type==='pull')harvestStep(a);
 else if(a.type==='pump'){
  if(a.t>.74&&a.t<1.54)spray(888,579,2);
  if(a.t>=a.dur){filled=true;saveGarden();notify('水满了，去浇地。');audio.cue('plink')}
 }else{
  if(a.t>.52&&!a.applied){a.applied=true;watered.add(a.o.index);saveGarden()}
  if(a.t>.5&&a.t<1.07)spray(a.o.ax,a.o.ay+22,1);
  if(a.t>=a.dur){
   audio.cue(watered.size===5?'win':'plink');
   if(watered.size===5)notify(day===1&&!done?'找栓柱玩，或按 T 回屋。':'浇好了，按 T 回屋。',3)
  }
 }
 if(a.t>=a.dur){action=null;lastMove=time}
}
function dir(dx,dy){return Math.abs(dx)>.85*Math.abs(dy)?(dx>0?1:3):(dy<0?2:0)}
// Slide along corners while the key is held. No queued steps after release.
function keyboardMove(h,dx,dy,speed){
 const steps=Math.ceil(speed/3),step=speed/steps;
 for(let i=0;i<steps;i++){
  const v=step/dist(dx,dy);
  const nx=h.x+dx*v;
  if(dx&&legal(nx,h.y))h.x=nx;
  else if(dx&&!dy){
   let edge=h.y;
   if(insideWell(nx,h.y)){
    const b=baseRect;
    edge=h.y<(b.top+b.bottom)/2?b.top:b.bottom;
   }else if(h.y>707&&h.y<=798)edge=707;
   else if(h.y>697&&nx<675&&h.x>=675)edge=697;
   else if(nx>1125&&h.y>=674-32&&h.y<674)edge=674;
   else if(nx>1125&&h.y<=495+32&&h.y>495)edge=495;
   const slide=h.y+clamp(edge-h.y,-step,step);
   if(legal(h.x,slide))h.y=slide
  }
  if(dy&&legal(h.x,h.y+dy*v))h.y+=dy*v
 }
}
function updateHero(dt){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let dx=held('d','arrowright')-held('a','arrowleft'),dy=held('s','arrowdown')-held('w','arrowup');
 const h=hero,x=h.x,y=h.y,mode=moveMode();let speed=dt*moveSpeed('yard',mode);
 h.moving=false;
 if(action){updateAction(dt);return}
 if(dx||dy){
  aim=null;path=[];interacted=true;h.dir=dir(dx,dy);
  keyboardMove(h,dx,dy,speed);
  if(h.x!==x||h.y!==y)h.dir=dir(h.x-x,h.y-y)
 }else{
  while(path.length&&speed>0){
   let p=path[0],u=p.x-h.x,v=p.y-h.y,d=dist(u,v);
   if(d<=speed){h.x=p.x;h.y=p.y;path.shift();speed-=d}
   else{h.x+=speed*u/d;h.y+=speed*v/d;speed=0}
  }
  if(dist(h.x-x,h.y-y)>1)h.dir=dir(h.x-x,h.y-y);
  if(!path.length&&aim){let o=aim;aim=null;arrive(o);return}
 }
 const span=dist(h.x-x,h.y-y);
 if(span>.02){
  h.moving=true;advanceSteps(h,span,mode,'yard')
 }
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
function disk(x,y,r,col,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function line(pts,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
function cut(pts){
 c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.drawImage(yard,0,0);c.restore()
}
function spray(x,y,n){for(let i=0;i<n;i++)particles.push({x:x+R()*21-11,y,dx:R()*128-64,dy:-R()*88-40,t:.17+R()*.16})}
function petal(x,y){particles.push({x,y,dx:R()*74+20,dy:R()*32+45,t:6+R()*4,leaf:true})}
function updateAir(dt){
 if(R()<dt*2.4)petal(70+R()*330,60+R()*208);
 for(let p of particles){
  p.t-=dt;p.x+=dt*(p.dx+(p.leaf?36*Math.sin(p.t*3):0));p.y+=dt*p.dy;
  if(!p.leaf)p.dy+=dt*570
 }
 particles=particles.filter(p=>p.t>0&&p.y<810)
}
function breeze(){
 // Chimney puffs with soft terraced edges
 for(let i=0;i<19;i++){
  let u=(time*.36+i/19)%1,x=750+u*85+13*Math.sin(u*8+time*.9)*u,y=51-u*104;
  const r=4+u*20;c.globalAlpha=.18*(1-u);
  rect(x-r,y-r*.6,r*2,1.2*r,'#fff4db');rect(x-r*.65,y-r*.94,r*1.3,r*1.88,'#fff6ea')
 }
 c.globalAlpha=1;
 for(let i=0;i<3;i++){
  let x=[346,1146,1521][i]+Math.sin(time*.62+i*8)*85+Math.sin(time*1.7)*13,y=[601,739,501][i]+34*Math.cos(time*1.22+i)+Math.sin(time*5)*6;
  let w=2+Math.abs(Math.cos(time*12+i))*6;
  rect(x-w,y-5,w,7,'#fff3b7');rect(x+2,y-4,w,7,'#fffded');rect(x,y,3,5,'#7c5430')
 }
 for(let i=0;i<28;i++){
  c.globalAlpha=.7*Math.pow(Math.sin(time*.9+i*75),6);rect((70*i+time*10)%1660,350+(i*129%461)+27*Math.sin(time*.56+i),3,3,'#fffbab')
 }
 c.globalAlpha=1
}
function earth(){
 for(let o of plots){
  if(!watered.has(o.index))continue;
  let x=o.ax,y=o.ay;
  c.save();c.globalCompositeOperation='multiply';
  c.beginPath();c.moveTo(x-43,y-33);c.lineTo(x+41,y-34);c.lineTo(x+46,y+35);c.lineTo(x-46,y+34);c.closePath();c.fillStyle='#998ea4';c.fill();c.restore();
  for(let j=0;j<12;j++){
   let u=x-38+((20*j+o.index*11)%75),v=y+33-(j*19%63);
   if(j%3===0)rect(u,v,12,4,'#9abfdb60');
   c.globalAlpha=.4+.38*Math.sin(time*2+j);rect(u,v,6,2,'#e0fcff')
  }
  c.globalAlpha=1
 }
}
function stream(x,y,endX,endY,start,duration){
 const t=action.t-start;
 if(t<0||t>duration+.23)return;
 for(let j=0;j<20;j++){
  let k=(t/.23-j/20+1)%1;
  if(k*.23>t||t-k*.23>duration)continue;
  const dx=(endX-x)*k,dy=(endY-y)*k*k;
  let xx=x+dx+Math.sin(j*72)*k*11,yy=y+dy;
  rect(xx-2,yy-1,6,7,'#529acbc9');rect(xx,yy,3,5,'#e8fcff')
 }
}
const bx=[157,470,784,1096],by=[286,596,912,1225];
function actor(){
 const h=hero,sc=heroScale('yard',h.y),depth=sc/.676;
 let row=h.dir===3?1:h.dir,col=0;
 let mirror=h.dir===3;
 if(action){
  row=3;const t=action.t;
  if(action.type==='pour'){mirror=false;col=t<.15?0:t<.29?1:t<.44?2:t<.94?3:t<1.07?2:t<1.18?1:0}
  else col=t<.73?Math.floor(t/.18)%2:0
 }else if(!h.moving&&filled&&watered.size<5&&(h.dir===1||h.dir===3)){row=3;col=0}
 const idle=!h.moving&&!action?Math.sin(time*3.3)*1.12:0;
 let off=row===3?[133,438,746,1045][col]:bx[col];
 let foot=row===3?[1224,1223,1223,1223][col]:by[row];
 let x=Math.round(h.x),y=Math.round(h.y);
 c.save();c.translate(x,y);c.rotate(-.26);disk(34,-3,74*depth,'#42252c53',17*depth);c.restore();
 disk(x,y-1,28,'#4125237a',6);
 if(action?.type==='pull'){harvestActor(x,y,depth);return}
 c.save();c.translate(x,y);c.scale(mirror?-1:1,1);
 if(h.moving&&!action)drawMovingHero(h,sc);
 else if(row===1)drawChild(0,256*sc,null,0,idle);
 else{
  const left=col*313,top=row*313;
  c.drawImage(boy,left,top,313,313,Math.round((left-off)*sc),Math.round((top-foot)*sc-idle),313*sc,313*sc+idle)
 }
 c.restore();
 if(y<626&&x>740&&x<1082){
  cut([[848,579],[857,574],[885,574],[897,582],[892,623],[884,628],[855,627]]);
  cut([[908,624],[908,614],[916,610],[918,543],[899,543],[898,553],[885,553],[889,536],[897,532],[918,530],[920,514],[945,513],[945,540],[938,548],[938,609],[947,614],[947,627]]);
  cut([[922,516],[923,499],[930,492],[942,493],[956,506],[974,550],[990,576],[991,590],[985,591],[977,576],[959,559],[946,515],[936,505],[931,506],[931,516]])
 }
 if(y<572&&x<450)cut([[159,475],[201,429],[333,464],[329,494],[413,517],[399,564],[258,542],[237,570],[188,564]]);
 if(action){
  if(action.type==='pump')stream(891,549,876,581,.56,.78);
  else{const o=action.o;stream(x+143*sc,y-96*sc,o.ax,o.ay+22,.4,.53)}
 }
}
function air(){
 for(const p of particles){
  c.globalAlpha=clamp(p.t*(p.leaf?1:5),0,1);
  if(p.leaf){
   rect(p.x,p.y,6,4,'#fffacb');rect(p.x+3,p.y+2,4,4,'#ede2a6')
  }else rect(p.x,p.y,3,5,p.earth?'#774728':'#dffaff')
 }
 c.globalAlpha=1;
 if(light>0){
  let gr=c.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#ffa72a');gr.addColorStop(.48,'#e05617');gr.addColorStop(1,'#482950');
  c.globalAlpha=light*.19;rect(0,0,W,H,gr);c.globalAlpha=1;
  c.globalAlpha=(hero.y<541&&Math.abs(hero.x-823)<45?0:light);rect(819,348,8,13,'#ffe5aa');
  const glow=c.createRadialGradient(823,353,3,823,353,86);glow.addColorStop(0,'#ffcd4ebd');glow.addColorStop(1,'#ec710000');
  c.globalAlpha=light;rect(734,265,180,175,glow);c.globalAlpha=1
 }
}
function text(s,x,y,size=26,color='#fff6dd',align='left',weight=500){
 c.font=weight+' '+size+'px "Microsoft YaHei","Noto Sans SC",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y)
}
function panel(x,y,w,h,bg='#22291ff0',edge='#f9dda77a'){
 c.beginPath();c.roundRect(x,y,w,h,11);c.fillStyle=bg;c.fill();c.lineWidth=2;c.strokeStyle=edge;c.stroke()
}
function pin(o){
 const t=time*3.4;
 let x=o.ax,y=o.ay-27+Math.sin(t)*5;
 if(o.id==='plot'){
  let a=o.ax,b=o.ay;
  for(let i of [-1,1])for(let j of [-1,1]){
   const p=[[a+i*31,b+j*39],[a+i*48,b+j*39],[a+i*48,b+j*22]];
   line(p,'#633919',7);line(p,'#fff1a1',4)
  }
  y-=29;
 }
 let p=[[x-14,y-6],[x,y+6],[x+14,y-6]];
 line(p,'#6d3c1b',10);line(p,'#ffe286',6)
}
function sun(x,y){
 for(let k=0;k<8;k++){let a=k*.7854;rect(x+Math.cos(a)*19-2,y+Math.sin(a)*19-2,5,5,'#ffda79')}
 rect(x-11,y-7,23,15,'#ffce63');rect(x-7,y-11,15,23,'#ffda79')
}
function hud(){
 if(quiet)return;
 if(dialog){drawTalk();return}
 if(marble||sheet)return;
 let n=countToday(),o=aim||nearby(),target=aim||(hover&&actionable(hover)&&!(hover===pump&&filled)?hover:null)||focus();
 if(!action){
  if(target&&(hover||actionable(target))&&(!trip.ended||hover))pin(target);
  if(path.length&&!aim){let z=path[path.length-1];disk(z.x,z.y,14,'#fff0b570',6);disk(z.x,z.y,6,'#fff0b5',3)}
 }
 panel(35,34,365,105,'#202a20ee');
 sun(75,68);text('槐湾村',111,68,28,'#fff1cc','left',700);
 text(villageTime()+'  ·  第 '+calendar()+' 天',378,69,21,'#e2d4b8','right');
 const task=gardenTask();
 text(task,58,111,24,'#fff8ea');
 if((filled||mature())&&n<5){for(let i=0;i<5;i++){rect(270+21*i,104,15,15,i<n?'#9fce82':'#837861');if(i<n)rect(272+21*i,105,8,4,'#dcf7a1')}}
 let msg='';
 if(storageIssue){panel(35,148,365,49);text('浏览器暂时无法保存进度',56,172,23,'#ffd080')}
 if(action)msg=action.type==='pull'?'拔萝卜…':action.type==='pour'?'正在浇水…':'吱呀，吱呀…';
 else if(toast&&toast.until>time)msg=toast.text;
 else if(!interacted&&time<8)msg='点水井打水　·　WASD 走动，E 互动';
 else if(o)msg='E   '+promptFor(o);
 else if(!path.length&&time-lastMove>3&&!loaded)msg='按 E 前往下一处';
 if(msg){
  c.font='500 24px "Microsoft YaHei",sans-serif';let width=c.measureText(msg).width+56;
  panel((W-width)/2,857,width,57,'#201e16dc','#ffe2ab75');text(msg,836,886,24,'#fff6df','center')
 }
}
// The marble game takes place in the patch of packed soil beside the cart.
function startMarble(){
 marble={x:423,y:673,tx:1212,ty:297,vx:0,vy:0,angle:-.35,power:.68,shots:0,rolling:false,drag:false,win:false};quiet=false;keys.clear();hover=null
}
function exitMarble(){
 const {win,shots}=marble;
 marble=null;keys.clear();hero.dir=2;
 if(win)talk(shots===1?'gate.done':'gate.slow',()=>notify('按 T 回屋。'));
 else notify('想再玩，去门口找栓柱。')
}
function fire(){
 const m=marble;if(!m||m.rolling)return;
 if(m.win){exitMarble();return}
 const v=m.power*1570;
 m.vx=Math.cos(m.angle)*v;m.vy=Math.sin(m.angle)*v;m.rolling=true;m.drag=false;m.shots++;audio.cue('plink')
}
function marbleStep(dt){
 let m=marble;if(m.win)return;
 if(!m.rolling){
  let axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  if(!m.drag){m.angle+=dt*(axis('arrowright','arrowleft')+axis('d','a'))*1.23;m.power=clamp(m.power+dt*(axis('arrowup','arrowdown')+axis('w','s'))*.57,.12,1)}
  return
 }
 const count=Math.ceil(dt*160),h=dt/count;
 for(let j=0;j<count;j++){
  m.x+=m.vx*h;m.y+=m.vy*h;let speed=dist(m.vx,m.vy);
  if(dist(m.x-m.tx,m.y-m.ty)<42&&speed<1100){
   m.x=m.tx;m.y=m.ty;m.win=done=true;saveGarden();m.rolling=false;audio.cue('win');return
  }
  if(m.x<128||m.x>1544){m.x=clamp(m.x,128,1544);m.vx*=-.52;audio.cue('wood')}
  if(m.y<190||m.y>774){m.y=clamp(m.y,190,774);m.vy*=-.52;audio.cue('wood')}
  let f=Math.max(0,1-810*h/speed);m.vx*=f;m.vy*=f;
  if(speed<9){m.rolling=false;m.angle=Math.atan2(m.ty-m.y,m.tx-m.x)+.12;m.power=clamp(Math.sqrt(1350*dist(m.tx-m.x,m.ty-m.y))/1570,.19,.85);break}
 }
}
function drawMarble(){
 let m=marble,x=m.x,y=m.y;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(yard,435,480,355,200,0,0,W,H);c.restore();
 rect(0,0,W,H,'#8552262b');
 c.setLineDash([24,12]);c.strokeStyle='#fff1baac';c.lineWidth=6;c.strokeRect(100,162,1472,640);c.setLineDash([]);
 const tx=m.tx,ty=m.ty;
 // Scuffed earth at the edge of the playing area.
 for(let i=0;i<84;i++){
  const a=Math.sin(i*374)*3400,b=Math.cos(i*105)*2572,x=95+Math.abs(a)%1480,y=151+Math.abs(b)%660;
  if(x<276||x>1310||y<236||y>722){
   rect(x+4,y+4,10,5,'#68422280');rect(x,y,10,6,i%3?'#fae6a1':'#957058');
   if(i%4===0){rect(x-6,y-3,10,7,'#dad271');rect(x-3,y+3,7,2,'#a6a546')}
  }
 }

 disk(tx,ty,55,'#e4a462',49);disk(tx,ty-4,52,'#96572b',48);disk(tx,ty-10,47,'#472516',39);
 for(let i=0;i<53;i++){
  let t=i*2.4,r=51+13*Math.sin(i*783);
  rect(tx+r*Math.sin(t)-5,ty+r*.89*Math.cos(t)-7,10,9,i%4?'#ab673b':'#f2b26d')
 }
 disk(tx,ty-15,40,'#29170f',31);
 if(!m.rolling&&!m.win){
  const dx=Math.cos(m.angle),dy=Math.sin(m.angle),n=140+m.power*290;
  for(let i=46;i<n;i+=24)disk(x+i*dx,y+i*dy,5,'#fff7cd');
  line([[x,y],[x-dx*m.power*172,y-dy*m.power*172]],'#824425',9)
 }
 disk(x+7,y+14,31,'#4f301884',15);
 const gr=c.createRadialGradient(x-10,y-12,3,x,y,29);
 gr.addColorStop(0,'#d7ffff');gr.addColorStop(.35,'#58c6ef');gr.addColorStop(.76,'#1966a1');gr.addColorStop(1,'#172d48');
 disk(x,y,29,gr);line([[x-18,y+11],[x-5,y+7],[x+12,y-8],[x+19,y-7]],'#87f2dd',6);disk(x-10,y-12,6,'white');
 panel(72,43,420,81);text('弹玻璃球',109,83,32,'#fce3a4','left',700);text('已弹 '+m.shots+' 下',451,84,25,'#fff6dd','right');
 panel(711,50,268,60);text('力道',730,81,22);rect(802,74,154,14,'#706553');rect(802,74,154*m.power,14,'#ffda78');
 panel(1268,46,136,60);text('回院子',1336,77,24,'white','center');
 const guide=m.win?'进窝了！　点一下继续':'向后拖蓝珠，松手弹出　·　方向键调整，空格弹出';
 panel(342,841,988,66);text(guide,836,874,25,'#fff5dc','center')
}
function setHelp(value){
 $('demo').textContent=preview?'回到原进度　G':'试卖菜 G';
 $('demo').disabled=!!(action||marble||dialog||sheet||dusk);
 $('again').hidden=$('big').hidden=!!preview;$('big').disabled=$('demo').disabled;
 paused=value;$('info').hidden=!value;keys.clear();if(marble)marble.drag=false}
function toggleQuiet(){if(marble||dialog)return;quiet=!quiet;$('panel').hidden=quiet}
function sound(){let on=audio.toggle();$('waves').setAttribute('d',on?'M16 8q4 4 0 8 M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6');$('sound').ariaLabel=on?'关闭声音':'开启声音'}
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen()}catch{notify('此浏览器可以用 F11 切换全屏。')}}
$('big').onclick=()=>{setHelp(false);skipToFair(true)};
$('demo').onclick=()=>{setHelp(false);skipToFair()};
$('full').onclick=full;$('sound').onclick=sound;$('help').onclick=()=>setHelp(true);$('back').onclick=()=>setHelp(false);$('again').onclick=()=>{if(preview){skipToFair();setHelp(false)}else if(confirm('从第一天重新开始？本次种植和赶集进度会被替换。')){protectSave=false;reset();saveGarden();setHelp(false)}};
function toScene(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
canvas.onpointerdown=e=>{
 if(paused||dusk>0||e.button!==0)return;
 audio.start();const {x,y}=toScene(e);
 if(quiet&&!dialog)toggleQuiet();
 if(sheet){sheetClick(x,y);return}
 if(dialog){
  if(sleepChoice()&&x>1090&&x<1240&&y>(hero.y>713?190:725)&&y<(hero.y>713?275:810))dialog=null;
  else nextLine();
  return
 }
 if(marble){
  let m=marble;
  if(m.win||x>1240&&x<1430&&y<133){exitMarble();return}
  if(!m.rolling){
   if(dist(x-m.x,y-m.y)<85){m.drag=true;canvas.setPointerCapture(e.pointerId)}
   else{m.angle=Math.atan2(y-m.y,x-m.x);m.power=clamp(Math.sqrt(1760*dist(x-m.x,y-m.y))/1570,.13,1);fire()}
  }
  return
 }
 if(action)return;
 if(lifeTarget(x,y)){openLife();return}
 const showTrial=!interacted&&!storageIssue;keys.clear();toast=null;interacted=true;
 if(preview&&x>=35&&x<=299&&y>=154&&y<=202){skipToFair();return}
 if(fieldOpen()&&x>=1160&&x<=1408&&y>=181&&y<=240){fieldShortcut();return}
 if(trip.ended&&sleepTarget(x,y)){goToBed();return}
 if((outdoors()||loaded)&&bookTarget(x,y)){openBook();return}
 if(outdoors()){streetClick(x,y);return}
 if(!preview&&!loaded&&day===1&&showTrial&&x>=35&&x<=285&&y>=153&&y<=265){skipToFair(y>207);return}
 const hit=pointerObj(x,y);
 if(hit){approach(hit);return}
 aim=null;route(x,y)
};
canvas.onpointermove=e=>{
 const {x,y}=toScene(e);
 if(marble&&marble.drag){let m=marble;m.angle=Math.atan2(m.y-y,m.x-x);m.power=clamp(dist(m.x-x,m.y-y)/267,.12,1);return}
 if(outdoors()){
  const p=worldPoint(x,y);hover=e.pointerType==='mouse'?goalAt(p.x,p.y):null
 }else hover=e.pointerType==='mouse'?pointerObj(x,y):null;canvas.style.cursor=hover||dialog||marble?'pointer':'default'
};
canvas.onpointerleave=()=>hover=null;
canvas.onpointerup=()=>{if(marble?.drag)fire()};
canvas.onpointercancel=()=>{if(marble)marble.drag=false};
window.addEventListener('keydown',e=>{
 const k=/^Key[WASDZCNRY]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if(e.repeat)return;
 if(k==='escape'||k==='?'||k==='/'){
  if(k==='escape'&&!paused&&sheet){backSheet();return}
  if(k==='escape'&&!paused&&overview){overview=false;cam=camera();return}
  if(k==='escape'&&marble&&!paused)exitMarble();
  else if(k==='escape'&&dialog&&!paused){if(dialog.sleep)dialog=null;else nextLine()}
  else setHelp(!paused);return
 }
 if(paused||dusk>0)return;
 if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
 if(k==='m'){sound();return}
 if(k==='h'){toggleQuiet();return}
 if(k==='f'){full();return}
 audio.start();
 if(sheet){
  if(lifeActive()){lifeKey(k);return}
  if(bookActive()){bookKey(k);return}
  if(sheet==='deal'&&['1','2','w','s','a','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
   choice=['2','s','d','arrowright','arrowdown'].includes(k)?1:0;audio.cue('plink')
  }
  if(['e',' ','enter'].includes(k))sheetAction();
  return
 }
 if(k==='y'&&!dialog&&!marble&&!action){openCloset();return}
 if(k==='n'&&!dialog&&!marble&&!action){openLife();return}
 if(k==='c'&&!dialog&&!marble&&!action&&fieldOpen()){fieldShortcut();return}
 if(k==='b'&&!dialog&&!marble&&!action){openBook();return}
 if((k==='g'||k==='j')&&(!dialog||preview)){skipToFair(k==='j');return}
 if(k==='r'&&!dialog&&trip.scene==='grove'&&!overview){markWestTree();return}
 if(k==='v'&&['town','grove'].includes(trip.scene)&&!dialog){overview=!overview;cam=camera();return}
 if(k==='t'&&!action&&!marble&&!dialog){
  if(trip.ended){goToBed();return}
  if(!outdoors()){keys.clear();approach(door);return}
 }
 if(['e',' ','enter'].includes(k)){if(quiet)toggleQuiet();interact();return}
 if(!dialog){keys.add(k);if(['a','w','s','d'].includes(k)||k.startsWith('arrow'))hover=null}
});
window.onkeyup=e=>keys.delete(/^Key[WASDZC]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase());
window.onblur=()=>{keys.clear();if(marble)marble.drag=false};
let last=0;
function frame(ms){
 let dt=Math.min((ms-last)/1000,.05);last=ms;
 if(!paused){
  if(displayChanged)fitDisplay();
  time+=dt;audio.tick(time);
  if(marble)marbleStep(dt);
  else if(!dialog&&!sheet&&dusk<=0){
   if(!action)tickVillage(dt);
   if(outdoors())walkStreet(dt);
   else{
    updateHero(dt);
    if(!dialog&&!outdoors()&&hero.y>=866&&(keys.has('s')||keys.has('arrowdown')))enterTown()
   }
  }
  updateAir(dt);if(!trip.fair)light=Math.min(countToday()/5,light+dt*.17);
  if(outdoors())drawStreet();
  else if(marble)drawMarble();
  else{c.drawImage(yard,0,0,W,H);breeze();earth();gardenArt();seasonAir();drawFamily(false);actor();drawFamily(true);air();eveningLight();hud();dayFade(dt)}
  drawOverlay(dt)
 }
 requestAnimationFrame(frame)
}
Promise.all([yard.decode(),...lifeArt.map(i=>i.decode()),boy.decode(),harvestArt.decode(),landscape.decode(),stalls.decode(),carrier.decode(),...residentArt.map(i=>i.decode()),...tradeArt.map(i=>i.decode())]).then(()=>{
 fitDisplay();resumeGarden();requestAnimationFrame(frame);
 prepareVillage().catch(err=>console.warn('沿用原版村景',err))
});
