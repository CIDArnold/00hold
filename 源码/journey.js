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
 if(!['yard','town','market','wheat','stone'].includes(data.scene)||![0,4,5].includes(data.sold)||
   typeof data.fair!=='boolean'||typeof data.ended!=='boolean'||
   data.ended&&!data.sold||data.sold&&!data.fair||data.fair&&!packed||
   !Array.isArray(data.visits)||!data.visits.every(x=>['shop','school','locust','kids','road','neighbor','aunt','truck'].includes(x)))
  throw Error('invalid trip');
 trip={...data}
}
const townPlaces=[
 ['home','浩林家',544,443,548,327,363,196,790,455],
 ['shop','小卖部',231,681,229,571,57,493,346,692],
 ['locust','歪槐树',560,687,588,550,503,458,798,657],
 ['school','幼儿园',1186,472,1189,317,1040,250,1347,481],
 ['kids','河边小路',865,687,881,627,842,617,922,680],
 ['fair','桥头集市',972,778,1030,664,934,640,1338,813],
 ['road','村口',250,935,252,886,154,851,348,1015],
 ['neighbor','西邻',229,456,205,337,54,269,336,458]
];
const stallPlaces=[
 ['back','回到木桥',146,600,120,437,0,376,220,909],
 ['buyer','吴伯菜店',1024,635,1043,311,806,187,1289,579],
 ['aunt','王婶',483,641,482,317,235,199,700,565],
 ['truck','搭车去外村',1417,665,1472,347,1321,331,1655,574]
];
function prepare(rows){return rows.map(([id,label,x,y,ax,ay,l,t,r,b])=>({id,label,x,y,ax,ay,l,t,r,b}))}
const destinations={town:prepare(townPlaces),market:prepare(stallPlaces)};
function outdoors(){return trip.scene!=='yard'}
function places(){return trip.scene==='town'?destinations.town:marketPlaces()}
function streets(){return trip.scene==='town'?townRoads:away()&&!onFair()?squareRoads:marketRoads}
function spot(id){return places().find(o=>o.id===id)}
function tripHome(){
 if(trip.sold){
  if(trip.ended){openBook('sleep');return}
  say('奶奶',['别往里倒，先托住盒底。','听见没有？纸底下还有一颗。'],()=>{sheet='box';audio.cue('plink')});return
 }
 if(loaded){say('奶奶',['你爷爷跟桥头吴伯是老相识了，他天天都收菜。']);return}
 restAtHome()
}
function changeScene(scene,x,y,face=0,restoring=false){
 trip.scene=scene;if(loaded&&scene!=='yard')trip.fair=true;
 hero={x,y,dir:face,moving:false};path=[];aim=action=hover=dialog=marble=sheet=toast=null;
 keys.clear();overview=false;trail=[{x,y}];heading=null;marker=null;walktime=0;stepTime=0;lastMove=time;
 interacted=true;quiet=false;$('panel').hidden=false;fade=.34;arriving=true;
 if(scene==='yard')light=trip.sold?.8:trip.fair?0:countToday()/5;
 if(outdoors())cam=camera();
 if(!restoring){audio.cue('wood');saveGarden()}
}
function restoreScene(){
 const s=trip.scene;
 if(!outdoors())return;
 const pos=trip.position;
 const ok=Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)&&streets().legal(...pos);
 const [x,y]=ok?pos:(s==='town'?[535,455]:[287,732]);
 changeScene(s,x,y,0,true)
}
function enterTown(){
 const first=loaded&&!trip.fair;

 changeScene('town',510,478);
 if(first)say('栓柱　·　去桥头',['爷爷说，桥头的吴伯天天收菜。过了石板桥，往右走！','你领路。按 V 看全村，点菜摊就能过去。']);
 else notify('V 看全村　·　点地面走路，靠近后按 E',3)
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
 if(trip.scene==='town')return spot(trip.sold&&!trip.ended||!loaded||trip.ended&&!biz.stock?'home':'fair');
 if(away()&&!onFair())return spot(farmers.find(f=>f.home===trip.scene).id)||spot('back');
 if(offers().owner.max)return spot('owner');
 return spot(!away()&&(!trip.sold||biz.stock)?'buyer':'back')
}
function closest(){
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
 if(o.id==='buyer')return onDuty(5)?'吴伯收菜':'吴伯的代收筐';
 if(o.id==='owner'&&biz.last===calendar())return '今日已收摊';
 return o.label
}
function visit(o){
 hero.dir=2;hero.moving=false;keys.clear();hover=null;toast=null;
 if(o.person){chatWith(o);return}
 if(o.id==='home'){changeScene('yard',737,775,2);if(trip.sold&&!trip.ended)notify('回屋找奶奶，把钱存进铁盒。',3);return}
 if(o.id==='fair'){changeScene('market',252,693,1);notify(trip.ended?'吴伯天天收菜。点自己的摊位可以零卖。':'找蓝褂子的吴伯，他和爷爷是老相识。',3);return}
 if(o.id==='back'){
  if(away()){changeScene('market',1417,665,3);return}
  changeScene('town',915,766,3);notify('木桥在左边，过槐树再走石板桥。');return
 }
 if(o.id==='truck'||o.id==='road'){openBook('travel');return}
 if(o.id==='lan'||o.id==='he'){talkFarmer(o.id);return}
 if(o.id==='owner'){startOrder('owner');return}
 if(o.id==='aunt'&&!onDuty(6)){say('浩林',['王婶七点半来摆摊，傍晚六点收摊。']);return}
 if(o.id==='shop'&&!onDuty(8)){say('门上的纸条',['早上八点半开门，傍晚六点半打烊。']);return}
 if(o.id==='neighbor'&&visibleLocals.some(p=>p.person.index===7)){say('浩林',['王爷爷提着篮子出门了。']);return}
 if(o.id==='buyer'){
  if(!onDuty(5)&&(!loaded||trip.sold&&!trip.ended)){say('吴伯留的纸条',['浩林，菜往筐里放。你爷爷和我说好了，钱在秤底下。']);return}
  if(!loaded){say('吴伯',['浩林，跟你爷爷说一声，往后拔了萝卜就送来。','我这菜店天天开。三角一根，多少都收，省得你守摊。']);return}
  if(trip.ended){startOrder('buyer');return}
  if(trip.sold){say('吴伯',['收条拿好，回家让奶奶看看。']);return}
  sheet='deal';choice=0;audio.cue('wood');return
 }
 const lines={
  toys:['风筝摊的阿姨','挑只燕子看看？线轴拿低点儿，别把旁边的棚子给掀了。'],
  fruit:['卖梨的大娘','这是去年秋天窖起来的梨。刚拿出来，咬一口还冰牙呢！'],
  neighbor:['王爷爷','踩着影子跑，别撞上你婶子晾的床单！'],
  road:['浩林','以后这儿能并排开两辆车。可现在，鞋底下全是土。'],
  shop:['小卖部阿姨',trip.sold?'想吃冰袋呀？等放暑假再来，给你们留四袋。':'冰柜还没通电呢。你们四个又来算冰袋钱啦？'],
  locust:['栓柱','当心脑袋！去年这根树枝还够不着你呢。'],
  school:['浩林','那三个轮胎还在。排节目的时候，丫美非得让我站中间。'],
  kids:['浩林','丫美和秀秀在这儿画过跳房子的格子，边上的线快叫雨冲没了。'],
  aunt:['王婶','找收菜的？瞅见那杆秤没，穿蓝褂子的就是。'],
  truck:['浩林','听见这车声我就知道，街口该让路了。']
 };
 if(lines[o.id]){
  if(!away()&&trip.visits.indexOf(o.id)<0){trip.visits.push(o.id);saveGarden()}
  say(lines[o.id][0],[lines[o.id][1]])
 }
}
function goalAt(x,y){
 if(trip.scene==='town'){const p=personAt(x,y);if(p)return p}
 return places().find(o=>x>=o.l&&x<=o.r&&y>=(o.id==='owner'?ownerSign():o.t)&&y<=o.b)
}
function direct(o,point=o){
 overview=false;keys.clear();hover=null;heading=o;toast=null;
 path=streets().find(hero,point);marker=path.at(-1);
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
 else direct(tripAim())
}
function camera(){
 if(trip.scene!=='town')return {zoom:1,x:0,y:0};
 if(overview)return {zoom:H/1086,x:(1448-W*1086/H)/2,y:0};
 const zoom=1.96;
 return {zoom,x:clamp(hero.x-W/zoom/2,0,1448-W/zoom),y:clamp(hero.y-H/zoom*.59,0,1086-H/zoom)}
}
function worldPoint(x,y){return {x:x/cam.zoom+cam.x,y:y/cam.zoom+cam.y}}
function walkStreet(dt){
 const town=trip.scene==='town',h=hero,oldX=h.x,oldY=h.y;
 const read=(x,y)=>Number(keys.has(x)||keys.has(y));
 const dx=read('d','arrowright')-read('a','arrowleft'),dy=read('s','arrowdown')-read('w','arrowup');
 let speed=dt*(town?146:308)*(keys.has('shift')?1.52:1);
 if(dx||dy){
  path=[];heading=marker=null;overview=false;
  streets().walk(h,dx,dy,speed)
 }else while(path.length&&speed>0){
  let p=path[0],a=p.x-h.x,b=p.y-h.y,l=dist(a,b);
  if(l<=speed){h.x=p.x;h.y=p.y;path.shift();speed-=l}
  else{h.x+=a*speed/l;h.y+=b*speed/l;speed=0}
 }
 const delta=dist(h.x-oldX,h.y-oldY);
 h.moving=delta>.01;
 if(h.moving){
  h.dir=dir(h.x-oldX,h.y-oldY);walktime+=delta;stepTime-=delta;lastMove=time;
  if(stepTime<=0){
   audio.cue(town&&h.x>719&&h.x<835&&h.y>708&&h.y<760?'wood':'step');
   stepTime=town?29:65
  }
  if(town&&dist(trail[0].x-h.x,trail[0].y-h.y)>3){trail.unshift({x:h.x,y:h.y});if(trail.length>19)trail.pop()}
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
 say(onDuty(5)?'吴伯　·　收好零钱':'浩林　·　从秤下取零钱',['一共 '+cash(balance())+'。数清楚喽。',trip.sold===4?'秀秀把留下的那根萝卜装进了里兜。':'丫美把收条叠好，藏到了筐底下。','栓柱说，咱走吧！过木桥，回家给奶奶看看。'])
}
function sheetAction(){
 if(sheet==='deal'){sheet='confirm';audio.cue('wood')}
 else if(sheet==='confirm')bill();
 else if(sheet==='box'){trip.ended=true;sheet='receipt';saveGarden();audio.cue('win')}
 else if(sheet==='receipt')openBook('sleep')
}
function backSheet(){
 if(bookActive()){bookBack();return}
 if(sheet==='confirm')sheet='deal';
 else if(sheet==='box')sheet=null;
 else sheet=null
}
function sheetClick(x,y){
 if(bookActive()){bookClick(x,y);return}
 if(sheet==='deal'&&y>=358&&y<=558&&x>475&&x<1200){
  choice=y>458?1:0;audio.cue('plink');return
 }
 if((sheet==='deal'||sheet==='confirm')&&x<798&&y>600&&y<763){backSheet();return}
 if(sheet==='box'||sheet==='receipt'||(x>=806&&x<=1220&&y>600&&y<765))sheetAction()
}
function streetClick(x,y){
 if(!quiet&&trip.scene==='town'&&x>=1440&&y>=841){overview=!overview;cam=camera();return}
 const p=worldPoint(x,y);
 if(overview&&(p.x<0||p.x>1448))return;
 const sign=markers.find(m=>Math.abs(m.x-x)<m.w/2&&Math.abs(m.y-y)<23);
 const o=sign?sign.place:goalAt(p.x,p.y);
 direct(o,o||p)
}
