// Test geometry against the actual input and save modules, without starting the game.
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
 for(let i=0;path.length&&i<2000;i++){
  walkStreet(.04);
  assert(streets().legal(hero.x,hero.y),'invalid ground at '+hero.x+','+hero.y)
 }
 assert(!path.length&&!heading)
}
const mother=familyList().find(o=>o.family===3);
assert(mother.h>heroScale('yard',mother.fy)*256*1.45);
assert.equal(familyAt(mother.ax,mother.fy-180).family,3);
assert(familyList().every(o=>o.h*.90>heroScale('yard',o.fy)*256*1.28));
assert(westWidth*westHeight>8*W*H);assert(westTrees.length>=240);
assert.equal(new Set(westTrees.map(o=>o.id)).size,westTrees.length);
assert.deepEqual([...new Set(westTrees.map(o=>o.type))].sort(),[0,1,2,3]);
changeScene('grove',...westEntry,3);
const start={...hero};
let n=0;
for(const t of westTrees){
 assert(!westRoads.legal(t.ax,t.base));
 assert.equal(westTarget(t.ax,t.base-14),t,t.id+' click');
 assert(westRoads.legal(t.x,t.y),t.id+' target');
 let prev=start;
 const steps=westRoads.find(start,t);
 for(const p of steps){assert(westRoads.connect(prev,p));prev=p}
 assert.equal(prev.x,t.x,t.id);assert.equal(prev.y,t.y,t.id);
 Object.assign(hero,{x:t.x,y:t.y});assert.equal(nearbyWest(),t,t.id+' E');
 const p={x:t.x,y:t.y};
 for(let j=0;j<15;j++){westRoads.walk(p,0,-1,5);assert(westRoads.legal(p.x,p.y))}
 n++
}
for(const i of [0,1,2,3]){
 const t=westTrees.find(o=>o.type===i&&o.ax>600&&o.ax<3840&&o.base>870);
 overview=true;cam=camera();markers=[];
 streetClick(t.ax*cam.zoom,(t.base-14)*cam.zoom);walk();
 assert(!overview);assert.equal(dialog.scene.id,'tree.'+i);finish();
 streetAction();assert.equal(dialog.scene.id,'tree.'+i+'.again');finish();
 markWestTree();assert.equal(biz.life.ribbon,t.tag);
 const snap=snapshot();reset();resumeGarden();assert.equal(trip.scene,'grove');
 assert.equal(biz.life.ribbon,t.tag);assert.equal(nearbyWest().tag,t.tag);
 skipToFair(true);skipToFair();assert.deepEqual(snapshot(),snap)
}
assert.equal(biz.life.leafBook,15);
const t=nearbyWest();streetAction();assert.equal(dialog.scene.id,'tree.own');finish();
streetClick(1298,866);assert.equal(biz.life.ribbon,0);
for(const pal of [1,3]){
 biz.life.leafBook=0;biz.life.pal=pal;streetAction();
 assert.equal(dialog.scene.id,pal===1?'tree.lele':'tree.hu');finish()
}
const old=snapshot();delete old.biz.life.ribbon;delete old.biz.life.leafBook;
applyGarden(old);assert.deepEqual([hero.x,hero.y],westEntry);assert.equal(biz.life.ribbon,0);assert.equal(biz.life.leafBook,0);
for(const p of westSigns){
 overview=true;cam=camera();markers=[];streetClick(p.ax*cam.zoom,(p.base??p.y-70)*cam.zoom);walk();
 if(p.id!=='return'){assert(dialog,p.id);finish()}
}
assert.equal(trip.scene,'birch');
console.log('PASS — '+n+' individual trees reachable, click, collision, E, red ribbon, overview, persistence, companions and family scale');
`,env,{timeout:60000})

