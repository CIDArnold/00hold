// The tutorial garden hands its first harvest to the trading calendar.
const harvestArt=new Image();
harvestArt.src='harvest.png';
const saveKey='huaiwan.spring.v5';
let day=1,picked=new Set(),loaded=false,dusk=0,storageIssue=false;
function mature(){return day===5}
function countToday(){return mature()?picked.size:watered.size}
function gardenReset(){
 newJourney();villageMinute=morning;day=1;picked.clear();loaded=false;dusk=0
}
function snapshot(){
 return {minute:villageMinute,biz:{...biz,life:copyLife(biz.life),chat:[...biz.chat],beds:[...biz.beds],met:[...biz.met],log:[...biz.log]},day,water:[...watered],picked:[...picked],filled,done,loaded,trip:{...trip,visits:[...trip.visits],position:[hero.x,hero.y]}}
}
let protectSave=false;
function saveGarden(){
 if(preview||protectSave)return;
 try{localStorage.setItem(saveKey,JSON.stringify(snapshot()));storageIssue=false}
 catch(e){storageIssue=true}
}
function applyGarden(s){
 const valid=a=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&plots[i]?.plant)&&a.length===new Set(a).size;
 if(!Number.isInteger(s.day)||s.day<1||s.day>5||!valid(s.water)||!valid(s.picked)||
   (s.day<5&&s.picked.length)||(s.day===5&&(s.water.length||s.filled))||
   (s.water.length&&!s.filled)||(s.loaded&&s.picked.length!==5)||
   ![s.filled,s.done,s.loaded].every(b=>typeof b==='boolean'))throw Error('invalid chapter');
 readTrip(s.trip,s.loaded);readTrade(s.biz,s.loaded,s.day);
 // v0.9 coordinates referred to the old one-screen meadow.
 if(trip.scene==='grove'&&s.biz?.life?.leafBook===undefined)trip.position=westEntry.slice();
 villageMinute=Number.isFinite(s.minute)?clamp(s.minute,morning,night):morning;
 day=s.day;watered=new Set(s.water);picked=new Set(s.picked);
 filled=s.filled;done=s.done;loaded=s.loaded;
 light=trip.fair?(trip.sold?.8:0):countToday()/5;interacted=true;
 if(outdoors())restoreScene()
}
function resumeGarden(){
 try{
  const raw=localStorage.getItem(saveKey)??localStorage.getItem('huaiwan.spring.v4')??localStorage.getItem('huaiwan.spring.v3')??localStorage.getItem('huaiwan.yard.spring.v2');
  if(!raw)return;
  applyGarden(JSON.parse(raw));
  notify('接着上次玩　·　'+seasonName()+'第 '+calendar()+' 天',2.5)
 }catch(e){reset();storageIssue=protectSave=true}
}
function restAtHome(){
 if(mature()){talk(loaded?'home.buyer':picked.size===5?'home.load':'home.ripe');return}
 if(watered.size<5){
  talk(!filled?'home.dry':watered.size===4?'home.last':'home.wait');return
 }
 talk(day===1&&!done?'home.1quiet':'home.'+day,()=>{
  day++;villageMinute=morning;watered.clear();filled=false;light=0;hover=null;
  hero={x:823,y:487,dir:0,moving:false};dusk=1.55;lastMove=time;
  saveGarden();audio.cue('win');
  notify(mature()?'萝卜熟了，去拔吧。':'天亮了，去井边打水。',4)
 },true);
}
function gardenTask(){
 if(trip.ended)return '存菜 '+biz.stock+' 根　·　'+cash(balance());
 if(trip.sold)return '回屋找奶奶';
 if(loaded)return '去桥头找吴伯';
 if(mature())return picked.size<5?'拔萝卜':'把萝卜装上小车';
 if(watered.size===5)return day===1&&!done?'找栓柱或回屋':'回屋睡觉';
 return filled?'浇萝卜苗':'到井边打水'
}
function promptFor(o){
 if(trip.ended&&o===door)return '回屋睡觉　T';
 if(trip.ended&&o===cart)return '打开账本';
 if(trip.ended&&o.id==='plot')return '帮爷爷间苗';
 if(o===gate&&loaded)return trip.fair?'出门':'出门赶集';
 if(o===door&&trip.sold)return '打开铁盒';
 if(o===door&&watered.size===5)return '回屋睡觉';
 if(o===cart&&picked.size===5&&!loaded)return '装车';
 if(o.id==='plot'&&mature())return '拔萝卜';
 return o===pump&&filled?'查看水壶':o.label
}
function harvest(o){
 if(picked.has(o.index)){notify('这根已经拔了。');return}
 hero.dir=1;act('pull',o,1.08);audio.cue('wood')
}
function harvestStep(a){
 if(a.t>=.52&&!a.applied){
  a.applied=true;picked.add(a.o.index);audio.cue('plink');saveGarden();
  for(let j=0;j<12;j++)particles.push({x:a.o.ax,y:a.o.ay,dx:R()*190-95,dy:-R()*100-35,t:.28+R()*.12,earth:true});
  if(picked.size===5)notify('拔齐了，去装车。',4)
 }
}
function packBasket(){
 if(loaded){talk(trip.sold?'yard.money':'yard.packed');return}
 loadBasket();audio.cue('win');saveGarden();
 talk('yard.full')
}
// Render the new day with the original yard underneath. Empty beds use an adjacent soil tile.
function gardenArt(){
 if(!harvestArt.naturalWidth)return;
 const img=harvestArt,w=img.naturalWidth/2,h=img.naturalHeight/2;
 for(const o of plots){
  if(!o.plant&&!(trip.ended&&biz.land))continue;
  const x=o.ax+(o.index===7?13:0),y=o.ay;
  if(trip.ended){
   const side=(biz.next-biz.date===1?83:60)+(biz.bonus?8:0);
   c.drawImage(img,0,h,w,h,x-side/2,y-side*.68,side,side)
  }else if(picked.has(o.index)){
   c.save();c.beginPath();c.moveTo(x-46,y-36);c.lineTo(x+45,y-36);c.lineTo(x+46,y+36);c.lineTo(x-47,y+36);c.closePath();c.clip();
   c.drawImage(yard,1252,501,87,72,x-48,y-37,96,75);
   disk(x-2,y+9,15,'#5a3622',7);disk(x-2,y+6,12,'#3d291a',5);c.restore()
  }else if(day>1){
   const size=[0,0,54,73,89,103][day];
   c.drawImage(img,0,h,w,h,x-size/2,y+size*.32-size,size,size)
  }
 }
 if(loaded&&biz.stock)c.drawImage(img,w,h,w,h,178,378,151,154)
}
function harvestActor(x,y,depth){
 const img=harvestArt,w=img.naturalWidth/2,h=img.naturalHeight/2;
 const lifting=action.t>.5;
 const size=depth*(lifting?214:196);
 c.drawImage(img,lifting?w:0,0,w,h,x-size*.43,y-size*.899+(!lifting&&action.o.index<4?22:0),size,size)
}
function dayFade(dt){
 if(dusk<=0)return;
 dusk=Math.max(0,dusk-dt);
 c.save();c.globalAlpha=clamp(dusk*2.2,0,1);
 rect(0,0,W,H,'#222a24');sun(836,389);
 text('槐湾村  ·  '+seasonName()+'清晨',836,465,32,'#ffebba','center',700);
 text('第 '+calendar()+' 天',836,534,27,'#efe2c1','center');c.restore()
}
