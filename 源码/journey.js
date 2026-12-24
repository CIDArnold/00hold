// Village navigation and first-sale story.
const landscape=new Image(),stalls=new Image();
landscape.src='village-base.png';stalls.src='market.png';
let trip,preview=null,sheet=null,choice=0,overview=false,cam,trail,heading,arriving,marker,fade=0;

function newJourney(){
 trip={scene:'yard',fair:false,sold:0,ended:false,visits:[]};
 biz=initialTrade();sheet=null;overview=false;trail=[];heading=null;marker=null;fade=0
}
function readTrip(data,packed){
 if(!data)return;
 if(!['yard','town','market','wheat','stone','birch','grove','room','township'].includes(data.scene)||![0,4,5].includes(data.sold)||
   typeof data.fair!=='boolean'||typeof data.ended!=='boolean'||
   data.ended&&!data.sold||data.sold&&!data.fair||data.fair&&!packed||
   !Array.isArray(data.visits)||!data.visits.every(x=>['shop','school','locust','kids','road','neighbor','aunt','truck','wu.again','wu.afterFair'].includes(x)))
  throw Error('invalid trip');
 trip={...data}
}
const townPlaces=[
 ['woods','白桦林',400,72,400,51,337,0,443,142],
 ['home','爷爷奶奶家',544,443,548,327,363,196,790,455],
 ['north','屋后菜地',479,185,574,101,445,95,704,193],
 ['shop','小卖部',231,681,229,571,57,493,346,692],
 ['locust','歪槐树',560,687,588,550,503,458,798,657],
 ['parents','爸妈家',1186,472,1189,317,990,250,1392,481],
 ['kids','河边小路',865,687,881,627,842,617,922,680],
 ['wuHome','吴伯伯家',1110,799,1197,590,1025,520,1354,650],
 ['fair','桥头集市',972,778,1030,685,934,651,1338,813],
 ['road','村口搭车',250,935,252,886,154,851,348,1015],
 ['neighbor','王爷爷王奶奶家',229,456,205,337,54,269,336,458]
];
const stallPlaces=[
 ['back','回到木桥',146,600,120,437,0,376,220,909],
 ['buyer','吴伯菜店',1024,635,1043,311,806,187,1289,579],
 ['aunt','王婶',483,641,482,317,235,199,700,565],
 ['truck','搭车出门',1417,665,1472,347,1321,331,1655,574]
];
function prepare(rows){return rows.map(([id,label,x,y,ax,ay,l,t,r,b])=>({id,label,x,y,ax,ay,l,t,r,b}))}
const destinations={town:prepare(townPlaces),market:prepare(stallPlaces)};
function outdoors(){return trip.scene!=='yard'}
function places(){if(inDistrict())return districtPlaces();return inWoods()?woodStops[trip.scene]:trip.scene==='town'?destinations.town:marketPlaces()}
function streets(){if(inDistrict())return districtRoads[trip.scene];return inWoods()?woodRoads[trip.scene]:trip.scene==='town'?townRoads:away()&&!onFair()?squareRoads:marketRoads}
function spot(id){return places().find(o=>o.id===id)}
function tripHome(){
 if(trip.sold){
  if(trip.ended){openBook('sleep');return}
  const scene=trip.sold===4?(biz.sketch===1?'home.painted':'home.proud4'):biz.firstInPerson?'home.proud5':'home.box';
  talk(scene,()=>{sheet='box';audio.cue('plink')});return
 }
 if(loaded){talk('home.buyer');return}
 restAtHome()
}
function changeScene(scene,x,y,face=0,restoring=false){
 fieldEffect=null;if(!['birch','grove'].includes(scene))biz.life.pal=-1;trip.scene=scene;if(loaded&&scene!=='yard')trip.fair=true;
 hero={x,y,dir:face,moving:false};path=[];aim=action=hover=dialog=marble=sheet=toast=null;
 keys.clear();overview=false;trail=[{x,y}];heading=null;marker=null;walktime=0;lastMove=time;
 interacted=true;quiet=false;$('panel').hidden=false;fade=.34;arriving=true;
 if(scene==='yard')light=trip.sold?.8:trip.fair?0:countToday()/5;
 if(outdoors())cam=camera();
 placeFriend();
 if(!restoring){audio.cue('wood');saveGarden()}
}
function restoreScene(){
 const s=trip.scene;
 if(!outdoors())return;
 const pos=trip.position;
 const ok=Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)&&streets().legal(...pos);
 // Keep a v0.13 save beside the same bridge, cart or courtyard gate.
 if(s==='town'&&!ok&&Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)){
  const near=townRoads.rejoin(...pos);
  if(near){changeScene(s,...near,0,true);return}
 }
 const [x,y]=ok?pos:inDistrict()?districtEntry[s]:(s==='town'?[535,455]:s==='birch'?[820,796]:s==='grove'?westEntry:[287,732]);
 changeScene(s,x,y,0,true)
}
function enterTown(){
 const first=loaded&&!trip.fair;

 changeScene('town',510,478);
 if(first)talk('road.depart',()=>notify('按 V 看全村，点桥头集市。',3));
 else notify('按 V 看全村。',3)
}
function skipToFair(big=false){
 if(preview){const s=preview;preview=null;reset();applyGarden(s);hero=s.at;light=s.lamp;notify('已回到原来的进度');return}
 if(action||marble||dialog||dusk||sheet)return;
 preview={...snapshot(),at:{...hero,moving:false},lamp:light};reset();
 day=5;loadBasket();picked=new Set(plots.filter(o=>o.plant).map(o=>o.index));
 if(!big){enterTown();return}
 // Use the same transactions as ordinary play. Preview never writes to local storage.
 changeScene('market',252,693);firstSale(5);trip.ended=true;
 advanceTo(7);changeScene('market',252,693);tradeSale('owner',5);
 improve('level');improve('land');advanceTo(14);ride(villages[1])
}
function tripAim(){
 if(inDistrict())return spot('exit');
 if(inWoods())return spot('return');
 if(trip.scene==='town')return spot(trip.sold&&!trip.ended||!loaded||trip.ended&&!biz.stock?'home':'fair');
 if(away()&&!onFair())return spot(farmers.find(f=>f.home===trip.scene).id)||spot('back');
 if(offers().owner.max)return spot('owner');
 return spot(!away()&&(!trip.sold||biz.stock)?'buyer':'back')
}
function closest(){
 if(trip.scene==='grove')return nearbyWest();
 const bed=nearBed();
 if(bed)return bed;
 let found=null,d=trip.scene==='town'?41:118;
 for(const o of places()){
  const a=dist(hero.x-o.x,hero.y-o.y);
  if(a<d){d=a;found=o}
 }
 if(trip.scene==='town'&&!found){
  for(const p of visibleLocals)if(dist(hero.x-p.x,hero.y-p.y)<35)return p
 }
 return found
}
function localLabel(o){
 if(o.id==='bed')return bedPrompt(o);
 if(o.id==='north'&&!fieldOpen())return '屋后荒地';
 if(o.id==='buyer')return onDuty(5)?'吴伯收菜':'吴伯的代收筐';
 if(o.id==='owner'&&biz.last===calendar())return '今日已收摊';
 return o.label
}
function visit(o){
 hero.dir=2;hero.moving=false;keys.clear();hover=null;toast=null;
 if(inDistrict()){visitDistrict(o);return}
 if(o.id==='parents'){enterDistrict('room');return}
 if(o.id==='wuHome'){talk(onDuty(5)?'house.wuOut':'house.wuIn');return}
 if(inWoods()){woodVisit(o);return}
 if(o.id==='woods'){openLife('invite');return}
 if(dailyVisit(o))return;
 if(o.id==='north'||o.id==='bed'){visitField(o);return}
 if(o.person){chatWith(o);return}
 if(o.id==='home'){changeScene('yard',737,775,2);if(trip.sold&&!trip.ended)notify('回屋找奶奶。',3);return}
 if(o.id==='fair'){changeScene('market',252,693,1);notify(trip.ended&&unlocked()?'可以摆摊，也能交给吴伯。':onDuty(5)?'找穿蓝褂子的吴伯。':'吴伯回家了，菜放代收筐。',3);return}
 if(o.id==='back'){
  if(away()){changeScene('market',1417,665,3);return}
  changeScene('town',915,766,3);notify('木桥在左边，过槐树再走石板桥。');return
 }
 if(o.id==='truck'||o.id==='road'){openBook('travel');return}
 if(o.id==='lan'||o.id==='he'){talkFarmer(o.id);return}
 if(o.id==='owner'){startOrder('owner');return}
 if(o.id==='aunt'&&!onDuty(6)){talk('market.quiet');return}
 if(o.id==='aunt'&&biz.greens===1){talk('wang.greens',()=>{biz.greens=2;saveGarden()});return}
 if(o.id==='shop'&&!onDuty(8)){talk('shop.shut');return}
 if(o.id==='neighbor'&&visibleLocals.some(p=>p.person.index===7)){talk('road.basket');return}
 if(o.id==='buyer'){
  if(trip.ended&&produceValue()){openLife('produce');return}
  visitBuyer();return
 }
 const again=trip.visits.includes(o.id);
 const topics={
  toys:'market.toys',fruit:'market.fruit',neighbor:'road.neighbor',
  shop:villageMinute>=1080?'store.late':villageMinute<555&&!again?'store.greet':trip.ended?'shop.after':trip.sold?'shop.two':again?'shop.again':'shop.one',
  locust:again||!loaded||trip.sold?'road.treeAgain':'road.tree',
  kids:again?'road.kidsAgain':'road.kids',
  aunt:again?'market.auntAgain':!loaded||trip.sold?'market.auntEmpty':'market.aunt'
 };
 if(topics[o.id]){
  if(!away()&&!again){trip.visits.push(o.id);saveGarden()}
  talk(topics[o.id])
 }
}
function goalAt(x,y){
 if(trip.scene==='grove')return westTarget(x,y);
 if(trip.scene==='town'){
  if(!overview&&x>=455&&x<695&&y>=105&&y<=177)return backBeds[Math.floor((x-455)/80)];
  const p=personAt(x,y);if(p)return p
  if(!overview&&townRoads.legal(x,y)&&((x>896&&x<1068&&y>510&&y<687)||(x>340&&x<444&&y>86&&y<200)))return null
 }
 return places().find(o=>x>=o.l&&x<=o.r&&y>=(o.id==='owner'?ownerSign():o.t)&&y<=o.b)
}
function direct(o,point=o){
 overview=false;keys.clear();hover=null;heading=o;toast=null;
 path=streets().find(hero,point);marker=path.at(-1);
 if(o&&inDistrict()&&dist(hero.x-o.x,hero.y-o.y)<2){heading=marker=null;path=[];visit(o);return}
 if(o?.person&&path.length){
  // Stop beside a villager instead of walking right through them.
  while(path.length>1&&dist(path.at(-2).x-o.x,path.at(-2).y-o.y)<30)path.pop();
  const prev=path.length>1?path.at(-2):hero;
  const distance=dist(o.x-prev.x,o.y-prev.y);
  if(distance<=32){if(path.length===1){path=[];marker=heading=null;visit(o);return}}
  else path[path.length-1]={x:o.x+(prev.x-o.x)*30/distance,y:o.y+(prev.y-o.y)*30/distance};
  marker=path.at(-1);return
 }
 if(!path.length||o&&dist(marker.x-o.x,marker.y-o.y)>5){path=[];heading=null;marker=null;notify('往路中间走两步再试试。')}
}
function streetAction(){
 if(path.length){path=[];heading=marker=null;return}
 const near=closest();
 if(near&&!(near.id==='buyer'&&trip.sold&&!trip.ended))visit(near);
 else if(trip.scene==='grove')notify('再靠近树干一点，或按 V 看西林。');
 else direct(tripAim())
}
function camera(){
 if(trip.scene==='grove')return westCamera();
 if(trip.scene!=='town')return {zoom:1,x:0,y:0};
 if(overview)return {zoom:H/1086,x:(1448-W*1086/H)/2,y:0};
 const zoom=1.96+1.15*clamp((296-hero.y)/96,0,1)*clamp((hero.x-332)/115,0,1);
 return {zoom,x:clamp(hero.x-W/zoom/2,0,1448-W/zoom),y:clamp(hero.y-H/zoom*.59,0,1086-H/zoom)}
}
function worldPoint(x,y){return {x:x/cam.zoom+cam.x,y:y/cam.zoom+cam.y}}
function walkStreet(dt){
 const town=trip.scene==='town',h=hero,oldX=h.x,oldY=h.y;
 const read=(x,y)=>Number(keys.has(x)||keys.has(y));
 const dx=read('d','arrowright')-read('a','arrowleft'),dy=read('s','arrowdown')-read('w','arrowup');
 const mode=moveMode();let speed=dt*moveSpeed(trip.scene,mode);
 if(dx||dy){
  path=[];heading=marker=null;overview=false;
  streets().walk(h,dx,dy,speed)
 }else while(path.length&&speed>0){
  let p=path[0],a=p.x-h.x,b=p.y-h.y,l=dist(a,b);
  if(l<=speed){h.x=p.x;h.y=p.y;path.shift();speed-=l}
  else{h.x+=a*speed/l;h.y+=b*speed/l;speed=0}
 }
 const delta=dist(h.x-oldX,h.y-oldY);
 if(inWoods())followFriend(dt,h.x-oldX,h.y-oldY);
 h.moving=delta>.01;
 if(h.moving){
  h.dir=dir(h.x-oldX,h.y-oldY);advanceSteps(h,delta,mode,trip.scene);
  if((town||inWoods())&&dist(trail[0].x-h.x,trail[0].y-h.y)>3){trail.unshift({x:h.x,y:h.y});if(trail.length>(town?19:100))trail.pop()}
  arriving=false
 }else if(!arriving){saveGarden();arriving=true}
 if(!path.length){
  marker=null;
  if(heading){const o=heading;heading=null;visit(o);return}
 }
}
function bill(){
 if(sheet!=='confirm'||trip.sold||!loaded||!trip.fair||trip.scene!=='market')return;
 if(!firstSale(choice?4:5))return;sheet=null;audio.cue('win');
 talk(onDuty(5)?(trip.sold===4?'wu.four':'wu.five'):'wu.gone'+trip.sold,()=>notify('收好 '+cash(biz.first)+'，回家找奶奶。',3))
}
function sheetAction(){
 if(sheet==='deal'){sheet='confirm';audio.cue('wood')}
 else if(sheet==='confirm')bill();
 else if(sheet==='box'){trip.ended=true;sheet='receipt';saveGarden();audio.cue('win')}
 else if(sheet==='receipt'){
  sheet=null;
  talk('home.grant',goField)
 }
}
function backSheet(){
 if(bookActive()){bookBack();return}
 if(sheet==='confirm')sheet='deal';
 else if(sheet==='box')sheet=null;
 else sheet=null
}
function sheetClick(x,y){
 if(lifeActive()){lifeClick(x,y);return}
 if(bookActive()){bookClick(x,y);return}
 if(sheet==='deal'&&y>=358&&y<=558&&x>475&&x<1200){
  choice=y>458?1:0;audio.cue('plink');return
 }
 if((sheet==='deal'||sheet==='confirm')&&x<798&&y>600&&y<763){backSheet();return}
 if(sheet==='box'||sheet==='receipt'||(x>=806&&x<=1220&&y>600&&y<765))sheetAction()
}
function streetClick(x,y){
 if(!quiet&&trip.scene==='grove'&&!overview&&x>=1190&&x<=1423&&y>=844&&y<=908&&nearbyWest()?.tag){markWestTree();return}
 if(!quiet&&['town','grove'].includes(trip.scene)&&x>=1440&&y>=841){overview=!overview;cam=camera();return}
 const p=worldPoint(x,y);
 if(overview&&trip.scene==='town'&&(p.x<0||p.x>1448))return;
 const sign=markers.find(m=>Math.abs(m.x-x)<m.w/2&&Math.abs(m.y-y)<23);
 const o=sign?sign.place:goalAt(p.x,p.y);
 direct(o,o||p)
}

function visitBuyer(){
  const here=onDuty(5);
  if(!loaded){talk(here?'wu.early':'wu.note');return}
  if(trip.ended){
   if(!here||!biz.stock){startOrder('buyer');return}
   if(villageMinute>=1100){talk('wu.near',()=>startOrder('buyer'));return}
   const topic=biz.last?'wu.afterFair':'wu.again';
   if(!trip.visits.includes(topic)){
    talk(topic,()=>{trip.visits.push(topic);saveGarden();startOrder('buyer')})
   }else startOrder('buyer');
   return
  }
  if(trip.sold){talk(here?'wu.back':'wu.closed');return}
  talk(here?(villageMinute>=1100?'wu.eve':'wu.first'):'wu.note',()=>{sheet='deal';choice=0});return
 }
