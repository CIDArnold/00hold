// Both woodland maps share village navigation, manual walking and saves.
function inWoods(){return trip.scene==='birch'||trip.scene==='grove'}
const woodStops={
 birch:prepare([
  ['west','往西林走',94,354,150,309,0,190,239,398],
  ['log','倒木',422,517,305,424,50,397,412,576],
  ['hut','树屋',840,329,844,204,669,8,1025,311],
  ['pool','浅水潭',1245,483,1386,406,1210,280,1644,560],
  ['return','回槐湾村',820,866,823,843,654,801,956,941]]),
 grove:westSigns
};
const woodRoads={
 birch:roadNetwork(1672,941,[
  [89,820,881,821,538,836,384],[54,837,415,840,321],
  [75,450,540,621,589,860,550,1028,546,1185,490],[45,1170,495,1250,486],
  [62,423,521,506,424,412,340,289,325,92,354],
  [88,487,355,632,392,812,458,1006,347,1092,330],
  [84,531,466,939,467,1094,504],[65,544,609,699,685,833,748,1076,636]]),
 grove:westRoads
};
function startWoods(i){
 if(i!==-1&&villageMinute>=1080){notify('伙伴们快回家了，明早再约。');return}
 const leave=()=>{biz.life.pal=i;changeScene('birch',820,797,2)};
 if(i===-1)leave();else talk(i===1?'wood.lele':'wood.hu',leave)
}
function leaveWoods(){changeScene('town',400,87,0);notify('往南走，沿着小路回家。')}
function woodVisit(o){
 if(o.tag){examineTree(o);return}
 const m=biz.life,d=calendar();
 if(o.id==='return'){
  if(trip.scene==='birch')leaveWoods();else changeScene('birch',147,343,1);return
 }
 if(o.id==='west'){changeScene('grove',...westEntry,3);return}
 let id,key;
 if(o.id==='log')id=m.pal===3?'wood.jump':'wood.log';
 if(o.id==='pool'){
  if(seasonIndex()>=2)id='wood.cold';
  else if(!m.pond){id='wood.tails';key='pond'}
  else if(d>=m.pond+12){id=m.legs?'wood.again':'wood.legs';if(!m.legs)key='legs'}
  else id='wood.wait'
 }
 if(o.id==='hut'){
  if(m.pal===1&&!m.sign){id='wood.sign';key='sign'}
  else id=m.sign?'wood.signed':m.pal===3?'wood.huHut':'wood.hut'
 }
 if(o.id==='stoneMark'){id=m.meadow?'wood.boundary':'wood.meadow';key='meadow'}
 if(o.id==='branch'){
  if(m.lastStick===d){talk('wood.empty');return}
  id='wood.take';key='lastStick'
 }
 if(o.id==='hollow'){
  if(m.pal===3&&!m.hollow){id='wood.secret';key='hollow'}
  else id=m.hollow?'wood.found':'wood.hollow'
 }
 talk(id,()=>{
  if(key&&!m[key])m[key]=d;
  if(key==='lastStick'){m.lastStick=d;m.sticks++;notify('落枝收好了，共 '+m.sticks+' 根。')}
  if(key==='sign')notify('乐乐的画夹进了小本子。');
  saveGarden()
 })
}
function woodHints(){
 if(trip.scene==='grove'){westHints();return}
 for(const o of places()){
  let y=o.ay;
  if(labelCoversHero(o.ax,y))y=hero.y>800?hero.y-213:hero.y+44;
  ribbon(o.ax,y,o.id==='branch'&&biz.life.lastStick===calendar()?'草坡':o.label,o===heading||o===hover,o)
 }
 if(path.length){c.save();c.setLineDash([2,14]);c.lineCap='round';line([[hero.x,hero.y],...path.map(p=>[p.x,p.y])],'#fff6bbbd',5);c.restore()}
}
function woodHud(){
 const m=biz.life;
 panel(35,34,366,105,'#202a20ee');
 text(trip.scene==='birch'?'白桦林':'西林',57,68,29,'#ffe6ab','left',700);
 text(villageTime()+'　'+seasonDate(),377,68,21,'#f6e5c5','right');
 text((m.pal<0?'自己探路':'和'+residents[m.pal][0]+'一起')+'　·　落枝 '+m.sticks+' 根',57,110,23);
 if(trip.scene==='grove'){westHud();return}
 const s=toast&&toast.until>time?toast.text:closest()?'E　'+closest().label:'点路牌走过去　·　N 看小本子';
 const w=s.length*24+50;panel(836-w/2,870,w,51);text(s,836,896,22,'#fff3c9','center')
}
function woodActors(){
 if(trip.scene==='grove'){drawWestActors();return}
 const p=woodFriend();
 if(!p){traveler();return}
 const friend=()=>drawLocal(p);
 if(p.y<hero.y){friend();traveler()}else{traveler();friend()}
}
// A companion owns a position for the duration of a scene. Rendering may read it
// several times per frame (actors, tree masks, overview) but never moves it.
let companion=null;
function woodFriend(){
 return companion&&biz.life.pal===companion.person.index&&inWoods()?companion:null
}
function placeFriend(){
 companion=null;
 if(!inWoods()||biz.life.pal<0)return;
 const west=trip.scene==='grove',gap=west?79:107;
 const [dx,dy]=[[0,1],[1,0],[0,-1],[-1,0]][hero.dir];
 const p={x:hero.x,y:hero.y,dx,dy,gap,side:1,speed:0,cycle:0,phase:null,mode:1,
  person:residentBody(biz.life.pal,west?101:151),route:[],cooldown:0};
 const start=friendGoal(p,true);
 p.x=start.x;p.y=start.y;p.left=p.x>hero.x;
 companion=p
}
// Pick a reachable goal, never a replacement position. If a trunk or a bank
// occupies the spot behind Haolin, favour his actual footsteps around the bend.
function friendGoal(p,spawn=false){
 const net=streets();
 const point=(back,side)=>({x:hero.x-p.dx*back-p.dy*side,y:hero.y-p.dy*back+p.dx*side});
 const rear=point(p.gap,0);
 if(!spawn&&net.connect(hero,rear))return rear;
 if(!spawn){
  for(const q of trail){
   const x=q.x-hero.x,y=q.y-hero.y,d=dist(x,y);
   if(d>p.gap*1.14)break;
   if(d>=p.gap*.88&&x*p.dx+y*p.dy<0&&net.legal(q.x,q.y))return q
  }
 }
 for(const scale of [1,.72,.45])for(const angle of [1.05,-1.05,.52,-.52,1.57,-1.57,0,2.1,-2.1,Math.PI]){
  const q=point(Math.cos(angle)*scale*p.gap,Math.sin(angle)*scale*p.gap*p.side);
  if(net.connect(hero,q))return q
 }
 return spawn?hero:p
}
function followFriend(dt,dx,dy){
 const p=woodFriend();if(!p||dt<=0)return;
 const net=streets(),moved=dist(dx,dy),gap=p.gap;
 if(moved>.01){
  const x=dx/moved,y=dy/moved;
  // Reverse promptly, but filter tiny steering corrections on curved paths.
  const blend=x*p.dx+y*p.dy<-.4?1:1-Math.exp(-dt*16);
  const u=p.dx+(x-p.dx)*blend,v=p.dy+(y-p.dy)*blend,len=dist(u,v);
  p.dx=u/len;p.dy=v/len;
  p.goal=null
 }
 const goal=p.goal||(p.goal=friendGoal(p));
 const rx=p.x-hero.x,ry=p.y-hero.y;
 const front=rx*p.dx+ry*p.dy,side=ry*p.dx-rx*p.dy;
 let dest=goal;
 // On a U-turn, make room for the player first, then fall back in behind.
 // Keep the same passing side until clear, even when their paths line up.
 if((moved>.01||dist(rx,ry)<.65*gap)&&front>-.19*gap&&front<gap*1.65&&Math.abs(side)<.69*gap){
  if(Math.abs(side)>.18*gap)p.side=Math.sign(side);
  for(const sign of [p.side,-p.side]){
   if(sign!==p.side&&Math.abs(side)>.23*gap)break;
   const b=front-gap*(Math.abs(side)<.48*gap?.16:.62),s=sign*gap*.74;
   const q={x:hero.x+p.dx*b-p.dy*s,y:hero.y+p.dy*b+p.dx*s};
   if(net.connect(p,q)){dest=q;p.side=sign;break}
   // In a narrow gap, slide along the clear side or wait for Haolin to pass.
   if(moved>.01&&Math.abs(side)>.23*gap)dest=p;
  }
 }
 p.cooldown-=dt;
 if(net.connect(p,dest))p.route=[];
 else{
  // Both maps provide their own collision-aware planner. Limit searches in
  // dense trees and keep walking the existing route between replans.
  if(p.cooldown<=0){
   p.route=net.find(p,goal);p.cooldown=.16
  }
  dest=p.route[0];
 }
 const len=dest?dist(dest.x-p.x,dest.y-p.y):0;
 if(!len||!p.route.length&&len<.6){
  if(p.route.length)p.route.shift();
  p.speed=0;p.phase=null;return
 }
 // Do not brake at every waypoint around a trunk. Slow only at the final stop.
 const remaining=p.route.length>1?Math.max(len,dist(p.x-goal.x,p.y-goal.y)):len;
 const pace=Math.min(530,Math.max(100,moved/dt+remaining*5),Math.sqrt(2*2200*remaining));
 p.speed=clamp(pace,p.speed-2300*dt,p.speed+1850*dt);
 const step=Math.min(len,p.speed*dt),sx=(dest.x-p.x)*step/len,sy=(dest.y-p.y)*step/len;
 p.x+=sx;p.y+=sy;
 if(step===len&&p.route.length)p.route.shift();
 if(Math.abs(sx)>.1*step)p.left=sx<0;
 p.mode=p.speed<190?0:p.speed<380?1:2;
 p.cycle=(p.cycle+step/childStride(p.person.height,p.mode))%1;
 p.phase=p.cycle
}
function woodBackground(){
 if(trip.scene==='birch'){
  c.drawImage(birchArt,0,0,W,H);
  if(seasonIndex()<2){
   for(let i=0;i<6;i++){
    const t=time*.64+i*1.68,x=1395+84*Math.cos(t)+i*6,y=377+32*Math.sin(2*t)+i*5;
    c.save();c.translate(x,y);c.rotate(Math.atan2(Math.cos(2*t),-Math.sin(t)));
    line([[-3,0],[-9,1],[-16,3*Math.sin(t*11)]],'#162e2b',2);disk(0,0,4,'#162e2b',3);
    if(biz.life.legs)for(const side of [-1,1])line([[-3,0],[-6,side*6],[-10,side*4]],'#203320',1.6);
    c.restore()
   }
  }
 }else{
  drawWestGround();return
 }
 rect(0,0,W,H,['#fffbe000','#fcdd5110','#d8801742','#c1dff277'][seasonIndex()]);
 for(let i=0;i<36;i++){
  const x=(i*529+Math.sin(time*.6+i)*26)%W,y=(i*397+time*(7+i%9))%H;
  disk(x,y,1+i%3,['#faf0afe6','#e5e652a0','#ffbb48','#f6ffff'][seasonIndex()],1+i%2)
 }
}

