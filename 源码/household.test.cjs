// Household controls and round trips, using the same scripts as the standalone file.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const src=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])
 .filter(f=>f!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
let disk;
const env={assert,console,Image:class{},audio:{cue(){},start(){}},window:{addEventListener(){}},
 document:{getElementById:()=>({getContext:()=>({})})},
 localStorage:{setItem(k,v){disk=v},getItem(){return disk}}};
vm.runInNewContext(src+`
function finish(id){
 assert.equal(dialog?.scene.id,id);
 for(let i=0;dialog&&i<20;i++)nextLine();
 assert(!dialog)
}
function walk(){
 for(let n=0;n<1500&&(path.length||heading||aim);n++){
  if(outdoors())walkStreet(.04);else updateHero(.04);
  assert(outdoors()?streets().legal(hero.x,hero.y):legal(hero.x,hero.y),trip.scene+' '+hero.x+','+hero.y)
 }
 assert(!heading&&!aim&&!path.length)
}
function choose(i){openLife();lifeKey('3');lifeKey(String(i));walk()}
reset();
const older=snapshot();for(const k of Object.keys(familyDates))delete older.biz.life[k];
older.trip.visits.push('school');applyGarden(older);assert.equal(biz.life.dinner,0);
assert.deepEqual(familyList().map(a=>a.family),[0,1,2,3]);
choose(6);finish('table.breakfast');assert(legal(hero.x,hero.y));assert.equal(nextMeal().key,'lunch');
choose(6);assert.equal(lifePage,'waitMeal');lifeKey('2');assert.equal(villageMinute,450);
villageMinute=510;
enterTown();assert.equal(goalAt(1207,329).id,'parents');
assert.equal(goalAt(1142,602).id,'wuHome');assert.equal(goalAt(1142,708).id,'fair');
direct(spot('parents'));walk();assert.equal(trip.scene,'room');
for(const s of ['room','township']){
 enterDistrict(s);
 const net=streets();
 for(const a of places()){
  assert(net.legal(a.x,a.y),a.id);
  for(const b of places()){
   if(a===b)continue;
   let p=a;for(const step of net.find(a,b)){assert(net.connect(p,step));p=step}
   assert.equal(p.x,b.x,b.id);assert.equal(p.y,b.y)
  }
 }
 const [x,y]=districtEntry[s];saveGarden();reset();resumeGarden();
 assert.equal(trip.scene,s);assert.equal(hero.x,x);assert.equal(hero.y,y);
 keys.add('d');for(let i=0;i<10;i++)walkStreet(.04);keys.clear();assert(hero.x>x);
 direct(spot('exit'));walk();assert.equal(trip.scene,'town');assert(streets().legal(hero.x,hero.y))
}
openBook();bookKey('1');bookKey('4');assert.equal(trip.scene,'township');
direct(spot('school'));walk();finish('road.schoolAgain');
assert.equal(goalAt(1014,456).kin,2);
choose(3);finish('house.errand');assert.equal(dailyPlan()[2],'family3');
reset();resumeGarden();assert.equal(biz.life.message,1);
choose(4);finish('house.note');assert.equal(dailyPlan()[2],'family2');
assert.equal(trip.scene,'room');assert.equal(goalAt(644,444).kin,3);
for(const name of ['desk','ledger','phone','tv','photo']){
 direct(spot(name));walk();finish('house.'+name)
}
choose(6);lifeKey('1');finish('table.lunch');assert.equal(villageMinute,690);
assert.equal(familyList().length,4);choose(3);finish('house.received');
assert.equal(biz.life.received,1);assert.equal(calendar(),1);
villageMinute=780;assert.equal(familyScene(2),'township');assert.equal(familyScene(3),'room');
choose(6);lifeKey('1');finish('table.dinner');assert.equal(villageMinute,1050);
assert(!nextMeal());assert.equal(calendar(),1);assert.equal(balance(),0);
villageMinute=1140;assert.deepEqual(familyList().map(o=>o.family),[0,1]);
choose(3);finish('house.evening');assert.equal(places().filter(o=>o.kin!=null).length,2);
villageMinute=1230;assert.equal(places().filter(o=>o.kin!=null).length,0);
assert.equal(familyList().length,0);
console.log('PASS — village homes, town, family visits, 3 meals, delivery message, old saves and round trips');
`,env)
