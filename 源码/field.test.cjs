// Offline story, movement, save and inventory integration. No browser needed.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const src=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])
 .filter(f=>f!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
let disk=null;
const env={assert,console,Image:class{},audio:{cue(){}},window:{addEventListener(){}},
 document:{getElementById:()=>({getContext:()=>({})})},
 localStorage:{setItem(k,v){disk=v},getItem(){return disk}}};
vm.runInNewContext(src+`
function finishPath(){
 for(let i=0;path.length&&i<1800;i++){walkStreet(1/60);assert(outdoors()?streets().legal(hero.x,hero.y):legal(hero.x,hero.y),JSON.stringify([trip.scene,hero.x,hero.y,path[0]]))}
 assert.equal(path.length,0)
}
function clickBed(i){
 const b=backBeds[i];cam=camera();markers=[];
 streetClick((b.ax-cam.x)*cam.zoom,(b.ay-cam.y)*cam.zoom);
 finishPath()
}
function finishTalk(){
 for(let i=0;dialog&&i<8;i++)nextLine();
 assert(!dialog)
}
for(const q of [4,5]){
 reset();assert(!fieldOpen());goField();assert(!outdoors());
 enterTown();direct(spot('north'));finishPath();assert(atField()&&dialog);finishTalk();
 streetAction();assert(dialog);finishTalk();assert.deepEqual(biz.beds,[0,0,0]);
 day=5;picked=new Set([0,2,4,5,7]);loadBasket();ride(villages[0]);
 assert(firstSale(q));assert(!fieldOpen());goField();assert.equal(trip.scene,'market');
 changeScene('yard',823,487);tripHome();finishTalk();
 assert.equal(sheet,'box');assert(!fieldOpen());sheetAction();assert(fieldOpen());
 sheetAction();assert.equal(dialog.name,'爷爷');finishTalk();assert(atField());
 const legacy=snapshot();delete legacy.biz.beds;reset();applyGarden(legacy);
 assert.deepEqual(biz.beds,[0,0,0]);assert(atField()&&fieldOpen());
 for(const bad of [[-1,0,0],[3,0,0],[6,0,0],[1,2],null]){
  assert.throws(()=>readTrade({...biz,beds:bad},true))
 }
 streetAction();assert.deepEqual(biz.beds,[1,0,0]);
 streetAction();streetAction();assert.deepEqual(biz.beds,[5,0,0]);
 const earlier=snapshot();clickBed(1);clickBed(1);clickBed(1);clickBed(2);
 assert.deepEqual(earlier.biz.beds,[5,0,0]);
 assert.deepEqual(biz.beds,[5,5,1]);assert.equal(biz.stock,0);
 reset();resumeGarden();assert(atField()&&fieldOpen());assert.deepEqual(biz.beds,[5,5,1]);
 assert.equal(advanceTo(6),0);goField();assert.equal(bedStage(biz.beds[0]),4);
 streetAction();assert.equal(biz.stock,0);
 clickBed(2);clickBed(2);assert.deepEqual(biz.beds,[5,5,6]);
 assert.equal(advanceTo(7),5);goField();assert.equal(ripeCount(),2);
 streetAction();assert.equal(biz.stock,8);assert.equal(biz.produced,13);finishTalk();
 streetAction();assert.equal(biz.stock,8);assert.equal(biz.beds[0],2);
 clickBed(1);assert.equal(biz.stock,11);assert.equal(ripeCount(),0);
 fieldShortcut();assert.equal(trip.scene,'yard');
 assert.equal(advanceTo(14),15);goField();assert.equal(ripeCount(),1);
 clickBed(2);assert.equal(biz.stock,29);assert.equal(biz.produced,34);
 const before=JSON.stringify(snapshot());
 skipToFair(true);assert(preview&&fieldOpen());fieldShortcut();streetAction();
 assert.deepEqual(biz.beds,[1,0,0]);skipToFair();assert.equal(JSON.stringify(snapshot()),before);
 reset();resumeGarden();assert.equal(JSON.stringify(snapshot()),before);
 ride(villages[0]);assert(tradeSale('buyer',29));assert.equal(balance(),q*3+87);
 enterTown();overview=true;cam=camera();markers=[];
 const n=spot('north');streetClick((n.ax-cam.x)*cam.zoom,(n.ay-cam.y)*cam.zoom);
 finishPath();assert(atField()&&!overview);direct(spot('home'));finishPath();
 assert.equal(trip.scene,'yard')
}
console.log('PASS — tutorial gates, both sale amounts, three beds, sleep, hand harvest, resale, legacy saves, preview isolation and V map');
`,env)
