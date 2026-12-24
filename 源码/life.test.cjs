// Exercise actual controls, routes and persistence without launching the HTML.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const src=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])
 .filter(f=>f!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
let disk;
const env={assert,console,Image:class{},audio:{cue(){},start(){}},window:{addEventListener(){}},
 document:{getElementById:()=>({getContext:()=>({})})},
 localStorage:{setItem(k,v){disk=v},getItem(){return disk}}};
vm.runInNewContext(src+`
function finish(){for(let i=0;dialog&&i<20;i++)nextLine();assert(!dialog)}
function walk(){
 for(let n=0;n<1500&&(path.length||heading||aim);n++){
  if(outdoors())walkStreet(.04);else updateHero(.04);
  assert(outdoors()?streets().legal(hero.x,hero.y):legal(hero.x,hero.y),trip.scene+' at '+hero.x+','+hero.y)
 }
 assert(!heading&&!aim&&!path.length)
}
function option(k){assert(lifeActive());lifeKey(String(k))}
function see(id){direct(spot(id));walk();assert(dialog,id);finish()}
function task(){openLife();option(1);walk();finish()}
function sell(){
 reset();day=5;picked=new Set([0,2,4,5,7]);loadBasket();ride(villages[0]);
 assert(firstSale(4));trip.ended=true;changeScene('yard',823,487)
}
for(const [scene,stops] of Object.entries(woodStops)){
 const net=woodRoads[scene];
 for(const a of stops)for(const b of stops){
  assert(net.legal(a.x,a.y),a.id);
  if(a===b)continue;
  let prev=a;
  for(const p of net.find(a,b)){assert(net.connect(prev,p));prev=p}
  assert.equal(prev.x,b.x);assert.equal(prev.y,b.y)
 }
}
// The closet is reachable by notebook, keyboard and pointer. Only confirmation writes.
reset();assert.equal(biz.life.outfit,1);
const vintage=snapshot();delete vintage.biz.life.outfit;
openLife();option(3);option(5);assert.equal(lifePage,'closet');
lifeKey('4');backSheet();assert.equal(biz.life.outfit,1);
for(let i=0;i<4;i++){
 openCloset();lifeKey(String(i+1));assert.equal(lifeFocus,i);lifeKey('e');
 assert.equal(sheet,null);reset();resumeGarden();assert.equal(biz.life.outfit,i);
 openCloset();sheetClick(300+314*((i+1)%4),414);sheetClick(1142,802);
 assert.equal(biz.life.outfit,(i+1)%4)
}
openCloset();lifeKey('arrowleft');assert.equal(lifeFocus,3);lifeKey('enter');
const keep=snapshot();
skipToFair(true);openCloset();lifeKey('1');lifeKey('e');skipToFair();
assert.deepEqual(snapshot(),keep);reset();resumeGarden();assert.equal(biz.life.outfit,3);
applyGarden(vintage);assert.equal(biz.life.outfit,1);
for(const bad of [-1,4,'1',null])assert.throws(()=>readLife({...newLife(),outfit:bad},1));
assert.equal(dayPlan(1,2).name,'乐乐');
assert(conversations.get('wood.sign').turns.at(-1)[1].includes('柳'));
for(let i=0;i<4;i++){
 reset();goRelative(i);walk();assert(dialog);finish()
}
villageMinute=620;assert.deepEqual(familyList().map(o=>o.family),[0,1]);
villageMinute=1050;assert.equal(familyList().length,4);
reset();task();assert.equal(biz.life.flowers,1);
day=2;task();assert.equal(biz.life.cakes,2);task();assert.equal(biz.life.given,2);
day=3;task();assert.equal(biz.life.thanks,3);
openLife();option(2);walk();assert.equal(lifePage,'invite');option(2);finish();
assert.equal(trip.scene,'birch');assert.equal(biz.life.pal,1);
see('hut');see('pool');assert(biz.life.pond&&biz.life.sign);
direct(spot('west'));walk();assert.equal(trip.scene,'grove');see('stoneMark');see('branch');see('branch');
assert.equal(biz.life.sticks,1);const snap=snapshot();reset();resumeGarden();
assert.equal(trip.scene,'grove');assert.equal(biz.life.pal,1);assert.equal(biz.life.sticks,1);
skipToFair(true);biz.life.basket[1]=77;skipToFair();assert.deepEqual(snapshot(),snap);
villageMinute=1109;tickVillage(1);assert.equal(biz.life.pal,-1);
direct(spot('return'));walk();assert.equal(trip.scene,'birch');
direct(spot('return'));walk();assert.equal(trip.scene,'town');
startWoods(3);assert.equal(trip.scene,'town');
day=4;villageMinute=morning;startWoods(3);finish();direct(spot('west'));walk();
see('hollow');see('branch');assert.equal(biz.life.hollow,4);
day=5;see('branch');goRelative(0);walk();finish();assert.equal(biz.life.help,5);assert.equal(biz.life.sticks,0);
sell();biz.life.pond=1;advanceTo(12);startWoods(-1);see('pool');assert.equal(biz.life.legs,0);
advanceTo(13);startWoods(-1);see('pool');assert.equal(biz.life.legs,13);
const legacy=snapshot();delete legacy.biz.life;reset();applyGarden(legacy);assert.deepEqual(biz.life,newLife());
for(let kind=0;kind<8;kind++){
 sell();const start=28*(1+Math.floor(kind/2));
 while(calendar()<start)advanceTo(Math.min(start,calendar()+7));
 openLife();option(4);option(2);assert(biz.life.manual);option(1);walk();
 assert.equal(biz.beds[0],1);streetAction();assert.equal(lifePage,'seed');
 option(1+kind%2);streetAction();streetAction();
 const first=snapshot();assert.equal(first.biz.life.plants[0].sips,1);
 advanceTo(start+7);assert.equal(ripeCount(),0);assert.notEqual(seasonIndex(),Math.floor(kind/2));
 goField();streetAction();assert(biz.life.plants[0].weed);
 while(!ripeCount()){
  streetAction();assert.equal(biz.life.plants[0].water,calendar());
  advanceTo(calendar()+1);goField();assert(calendar()<start+15)
 }
 assert.equal(first.biz.life.plants[0].weed,false);
 reset();resumeGarden();const crop=crops[kind];assert.equal(ripeCount(),1);streetAction();
 assert.equal(biz.life.basket[kind],crop.amount);assert.equal(ripeCount(),0);
 const money=balance();openLife();option(4);option(4);walk();assert.equal(lifePage,'produce');
 option(1);finish();sellProduce();assert.equal(balance(),money+crop.price*crop.amount);assert.equal(produceValue(),0)
}
// Run at different frame times. A new target must never relocate a companion.
for(const scene of ['birch','grove']){
 for(const pal of [1,3]){
  reset();biz.life.pal=pal;
  const birch=scene==='birch',net=woodRoads[scene];
  changeScene(scene,...(birch?[820,795]:westEntry),2);
  function step(dt){
   const p=woodFriend(),prev={x:p.x,y:p.y};
   walkStreet(dt);
   const q=woodFriend(),d=dist(q.x-prev.x,q.y-prev.y);
   assert(net.legal(q.x,q.y)&&net.connect(prev,q),scene+' crossed obstacle '+JSON.stringify([prev,q]));
   assert(d<=dt*530+.00001,scene+' jump '+d);
   const stable={x:q.x,y:q.y};assert.deepEqual({x:woodFriend().x,y:woodFriend().y},stable);
   return dist(q.x-hero.x,q.y-hero.y)
  }
  for(const key of birch?['w','s','w']:['a','d','a']){
   keys.clear();keys.add(key);
   for(let i=0;i<42;i++)assert(step(1/60)>30,'crossing '+scene);
   const p=woodFriend();
   assert((p.x-hero.x)*p.dx+(p.y-hero.y)*p.dy<-p.gap*.6,'not following')
  }
  keys.clear();
  for(let i=0;i<90;i++)step(1/60);
  assert.equal(woodFriend().phase,null);
  const settled={...woodFriend()};
  for(let i=0;i<8;i++)step(.04);
  assert.equal(woodFriend().x,settled.x);assert.equal(woodFriend().y,settled.y);
  // Abrupt changes of click destination, including a route around trunks.
  for(const goal of birch?[[455,534],[1200,492],[835,371],[820,801]]:[[4110,870],[4320,1090],[3760,1492],[4250,1760]]){
   direct(null,{x:goal[0],y:goal[1]});
   for(let i=0;i<28;i++)step(.033);
  }
  for(let i=0;i<450;i++)step(.032);
  assert(!path.length);assert.equal(woodFriend().phase,null);
  assert(dist(woodFriend().x-hero.x,woodFriend().y-hero.y)<140);
  changeScene('town',400,87);assert.equal(woodFriend(),null)
 }
}
console.log('PASS — reversals, passing, rerouting and idle in both woodlands');
// The first moving frame used to pass the companion to the adult gait renderer.
Object.assign(c,{save(){},restore(){},translate(){},scale(){}});
disk=()=>{};
let drawnChild;
drawChild=(id,height,mode,frame)=>{drawnChild=[id,height];assert(Number.isInteger(frame)&&frame>=0&&frame<8)};
for(const pal of [1,3]){
 reset();startWoods(pal);finish();
 for(const scene of ['birch','grove']){
  if(scene==='grove')changeScene(scene,...westEntry,3);
  const birch=scene==='birch';
  streetClick(...(birch?[821,538]:[650,466]));
  for(const keyboard of [false,true]){
   if(keyboard)keys.add('a');
   walkStreet(.04);keys.clear();assert(hero.moving);
   const friend=woodFriend();assert(friend.person.kid);assert.notEqual(friend.phase,null);
   drawnChild=null;drawLocal(friend);assert.deepEqual(drawnChild,[pal+1,birch?151:101])
  }
 }
}
console.log('PASS — first companion frames on click and keyboard in both forests');
console.log('PASS — family, wardrobe switching, cancellation, legacy migration, gifts, forest paths, invitation, overnight saves, companion curfew, 8 crops, 4 seasons, watering, weeding, harvest and sale');
`,env,{timeout:30000})

