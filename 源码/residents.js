// Only sleep advances the date. Reconstruct a day's routes from the date and clock,
// so leaving the map, previewing a fair or loading a save never rerolls a villager.
const morning=450,night=1260,minutesPerSecond=3;
let villageMinute=morning,rosterDate=0,roster=[],visibleLocals=[];
const residentArt=['locals.png','kids.png','adults.png','market-empty.png'].map(src=>{
 const img=new Image();img.src=src;return img
});
function tickVillage(dt){
 if(villageMinute>=night||heading?.person||heading?.kin!=null||aim?.family!=null)return;
 const before=Math.floor(villageMinute/15);
 villageMinute=Math.min(night,villageMinute+dt*minutesPerSecond);
 if(inWoods()&&biz.life.pal>=0&&villageMinute>=1110){
  notify(residents[biz.life.pal][0]+'回家吃饭了。');biz.life.pal=-1;saveGarden()
 }
 if(Math.floor(villageMinute/15)!==before)saveGarden()
}
function villageTime(){
 return [Math.floor(villageMinute/60),Math.floor(villageMinute%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
function drawVillageClock(){
 if(trip.ended){
  panel(1160,115,248,53,'#7b3d23f5','#f4d99a');
  text('回屋睡觉　T',1284,142,23,'#fff5ce','center',700)
 }
}
function eveningLight(){
 const a=clamp((villageMinute-1020)/185,0,1);
 if(!a)return;
 c.save();c.globalAlpha=a*.44;rect(0,0,W,H,'#172149');
 if(trip.scene==='town'){
  c.globalAlpha=a*.86;
  for(const [x,y] of villageLights){
   const u=(x-cam.x)*cam.zoom,v=(y-cam.y)*cam.zoom,r=45*cam.zoom;
   const glow=c.createRadialGradient(u,v,1,u,v,r);
   glow.addColorStop(0,'#ffdc75');glow.addColorStop(1,'#ffa53500');disk(u,v,r,glow)
  }
 }
 c.restore()
}
const anchors={
 west:[213,458],south:[99,1061],east:[1371,787],wuDoor:[1110,799],lane:[320,473],willow:[550,690],
 shade:[607,697],stone:[423,606],bank:[847,700],river:[882,662],eastGate:[1152,490],
 gate:[1186,474],slope:[943,562],snacks:[309,677],shop:[219,681],corner:[391,645],
 road:[250,935],wood:[677,724],aunt:[1008,790],buyer:[1163,811],truck:[1273,815]
};
const residents=[
 ['丫美','west','bank','ya'],
 ['乐乐','east','river','lele'],
 ['小满','south','road','man'],
 ['虎子','west','eastGate','hu'],
 ['小桃','east','gate','tao'],
 ['吴伯','wuDoor','buyer','wu',450,1140],
 ['王婶','south','aunt','wang',450,1080],
 ['王爷爷','west','lane','chess'],
 ['小卖部阿姨','west','shop','store',510,1110]
];
const routeCache=new Map();
function villagePath(a,b){
 const key=a+'|'+b;
 if(routeCache.has(key))return routeCache.get(key);
 const [x,y]=anchors[a],[tx,ty]=anchors[b];
 const line=[{x,y,d:0}];
 let length=0;
 for(const pt of footpaths.find({x,y},{x:tx,y:ty})){
  const last=line.at(-1),len=Math.hypot(last.x-pt.x,last.y-pt.y);
  if(len>0)line.push({...pt,d:length+=len})
 }
 if(line.at(-1).x!==tx||line.at(-1).y!==ty)throw Error('Unreachable village anchor '+key);
 const route={line,length};routeCache.set(key,route);return route
}
// Keep animation type tied to the resident even when the scene changes scale.
function residentBody(index,height){
 const kid=index<5;
 return {index,kid,height:height??(kid?52:70)}
}
function dayPlan(index,date){
 const [name,home,first,voice,start,end]=residents[index],body=residentBody(index),kid=body.kid;
 let seed=(date*7919+index*271+47)>>>0;
 function roll(max){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*max)}
 const plan=[],pace=kid?33+roll(9):index===7?12:index===6?18:21;
 let at=home,clock=morning;
 function leg(to,depart,status){
  const route=villagePath(at,to);
  const arrive=depart+route.length/pace;
  plan.push({from:at,to,depart,arrive,status,route});
  clock=arrive;at=to
 }
 if(start){
  leg(first,start-villagePath(home,first).length/pace,'上工');
  leg(home,end,'回家')
 }else{
  const pool=kid?['willow','shade','stone','bank','river','eastGate','gate','slope','snacks','corner','wood','road']:['willow','shade','snacks','aunt','corner'];
  const curfew=kid?1110:1050;
  leg(first,morning+index*2,'出门');
  while(true){
   const depart=clock+(kid?20+roll(49):80+roll(52));
   const other=pool.filter(p=>p!==at),to=other[roll(other.length)];
   if(depart+(villagePath(at,to).length+villagePath(to,home).length)/pace>curfew-6)break;
   leg(to,depart,kid?'去玩':'散步')
  }
  leg(home,curfew-villagePath(at,home).length/pace,'回家')
 }
 return {...body,name,voice,home,plan,pace}
}
function positionAt(person,minute){
 const {plan,pace,index,height,name}=person;
 const leg=plan.findLast(l=>l.depart<=minute);
 if(!leg||leg.status==='回家'&&minute>=leg.arrive)return null;
 const moving=minute<leg.arrive,{line,length}=leg.route;
 const d=Math.min(length,(minute-leg.depart)*pace);
 const j=line.findIndex(p=>p.d>d),b=line[j<0?line.length-1:j],a=line[j<=0?line.length-2:j-1];
 const t=clamp((d-a.d)/(b.d-a.d),0,1);
 const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
 const mode=person.kid&&pace>=38?2:1;
 const stride=person.kid?childStride(height,mode):strideLength(index);
 const phase=moving?d/stride%1:null;
 return {id:'local'+index,label:name,person,x,y,ax:x,ay:y-height-5,phase,mode,left:b.x<a.x,
  status:moving?leg.status:residents[index][4]?'上班':person.kid?'玩耍':'歇脚'}
}
function updateLocals(){
 if(rosterDate!==calendar()){
  rosterDate=calendar();roster=residents.map((_,i)=>dayPlan(i,rosterDate))
 }
 visibleLocals=roster.map(p=>positionAt(p,villageMinute)).filter(Boolean).sort((a,b)=>a.y-b.y)
}
function personAt(x,y){
 return visibleLocals.findLast(p=>Math.abs(x-p.x)<16&&y<=p.y+4&&y>=p.y-p.person.height)
}
function onDuty(i){const row=residents[i];return villageMinute>=row[4]&&villageMinute<row[5]}
function drawLocal(o){
 const {index:i,height:h}=o.person;
 c.save();c.translate(o.x,o.y);
 if(trip.scene==='town')groundShadow(h);
 else{disk(7,0,h*.36,'#59311a52',h*.07);disk(0,0,h*.2,'#46281675',h*.051)}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 if(o.phase===null){
  const row=Math.floor(i/3),col=i%3,center=[242,623,1001][col];
  const top=[0,411,829][row],bottom=[403,807,1231][row];
  const scale=h/(bottom-top-39),sx=col*418,sh=bottom-top+4;
  c.scale(scale,scale);c.drawImage(residentArt[0],sx,top,418,sh,sx-center,top-bottom,418,sh)
 }else{
  if(o.left)c.scale(-1,1);
  if(o.person.kid)drawChild(i+1,h,o.mode,Math.floor(o.phase*8));
  else drawStride(i,h,o.phase)
 }
 c.restore()
}
function villageActors(){
 updateLocals();
 const layers=visibleLocals.map(p=>({y:p.y,draw:()=>drawLocal(p)}));
 if(trail.length&&loaded&&biz.stock)layers.push({y:trail.at(-1).y,draw:()=>pullCart(true)});
 queueVillageObjects(layers);
 layers.push({y:hero.y,draw:()=>traveler()});
 layers.sort((a,b)=>a.y-b.y).forEach(item=>item.draw())
}
