// Check the same dialogue catalogue, callbacks and save state as the offline build.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const files=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1]).filter(n=>n!=='audio.js');
const source=files.map(read).join('\n').split('Promise.all([yard.decode()')[0];
let saved;
const env={console,assert,Image:class{},document:{getElementById:()=>({getContext:()=>({})})},window:{addEventListener(){}},
 audio:{cue(){},start(){}},localStorage:{setItem(k,v){saved=v},getItem(){return saved}}};
vm.runInNewContext(source+`
function finish(){
 for(let i=0;dialog&&i<10;i++)nextLine();
 assert.equal(dialog,null)
}
assert.equal(conversations.size,villageLines.length);
let turns=0;
for(const e of villageLines){
 assert(e.scene&&e.mood&&e.turns.length>0);
 let count=0;talk(e.id,()=>count++);
 for(const [name,line] of e.turns){
  assert.equal(dialog.name,name);
  assert(name&&line&&line.length<=36,e.id+' '+line.length);
  assert(!/WASD|按[ A-Z]|Shift|解锁|今儿|明儿|俺|咋|啥/.test(line),line);
  nextLine();turns++
 }
 nextLine();assert.equal(count,1)
}
for(const role of residents.keys()){
 const person=dayPlan(role,1);
 for(const status of ['出门','上工','散步','玩耍','去玩','回家','上班','歇脚']){
  for(let i=0;i<6;i++){
   biz.chat[role]=i;
   const id=residentLine({person,status});
   assert(conversations.has(id),id)
  }
 }
}
for(const q of [4,5])for(const when of [520,1115,1170]){
 reset();day=5;picked=new Set([0,2,4,5,7]);loadBasket();ride(villages[0]);villageMinute=when;
 visit(spot('buyer'));
 assert.equal(dialog.scene.id,when<1100?'wu.first':when<1140?'wu.eve':'wu.note');
 if(when===520){
  assert.equal(dialog.name,'浩林');
  assert.equal(dialog.scene.turns[0][1],'吴伯伯，今天爷爷让我来卖菜。');
  nextLine();assert.equal(dialog.name,'吴伯');assert.equal(dialog.scene.turns[1][1],'浩林这么厉害，长大了哦！')
 }
 finish();assert.equal(sheet,'deal');choice=5-q;sheetAction();sheetAction();
 assert.equal(balance(),3*q);assert.equal(biz.stock,0);assert.equal(trip.sold,q);
 if(when===1170)assert(!dialog.scene.turns.some(t=>t[0]==='吴伯'));
 finish();changeScene('yard',823,487);tripHome();
 assert.equal(dialog.scene.id,q===4?'home.proud4':when<1140?'home.proud5':'home.box');
 finish();sheetAction();sheetAction();finish();assert(atField());
 const girl={person:dayPlan(1,5),status:'回家'};
 chatWith(girl);assert.equal(dialog.scene.id,'lele.home');finish();assert.equal(biz.sketch,0);
 girl.status='玩耍';chatWith(girl);assert.equal(dialog.scene.id,q===4?'lele.gift':'lele.five');finish();
 assert.equal(biz.sketch,q===4?1:2);
 chatWith(girl);assert(!['lele.gift','lele.five'].includes(dialog.scene.id));finish();
 reset();resumeGarden();assert.equal(biz.sketch,q===4?1:2);
 const snap=snapshot();skipToFair(true);chatWith(girl);finish();skipToFair();
 assert.equal(JSON.stringify(snapshot()),JSON.stringify(snap));
 fieldShortcut();arrive(plots[0]);assert.equal(dialog.scene.id,'field.ask');finish();
 villageMinute=550;ride(villages[0]);visit(spot('aunt'));assert.equal(dialog.scene.id,'wang.greens');finish();
 assert.equal(biz.greens,2);assert.equal(biz.bonus,2);
 const legacy=snapshot();
 for(const k of ['chat','sketch','handPicked','thinTalk','firstInPerson','greens'])delete legacy.biz[k];
 reset();applyGarden(legacy);assert.equal(balance(),3*q);assert.equal(biz.sketch,0);
 assert.equal(biz.chat.length,9)
}
reset();filled=true;watered=new Set([0,2,4,5,7]);restAtHome();assert(!sleepChoice());
 nextLine();assert(sleepChoice());nextLine();assert.equal(day,2);
console.log('PASS —',villageLines.length,'scenes,',turns,'turns, sales by time, speaker changes, memory, preview and sleep');
`,env);
