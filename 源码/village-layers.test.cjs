// Validate the walkable surface against the village survey and earlier saves.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const src=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])
 .filter(f=>f!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
let disk;
const env={assert,console,Image:class{},audio:{cue(){},start(){}},window:{addEventListener(){}},
 document:{getElementById:()=>({getContext:()=>({})})},
 localStorage:{setItem(k,v){disk=v},getItem(){return disk}}};
vm.runInNewContext(src+`
reset();changeScene('town',935,600);
assert.equal(goalAt(935,600),null);
assert.equal(goalAt(398,148),null);
assert.equal(goalAt(1142,602).id,'wuHome');
assert.equal(goalAt(1207,329).id,'parents');
for(const [x,y] of [[990,650],[1044,502],[357,316],[1269,795],[1186,441],[410,660],[766,695]]){
 assert(!townRoads.legal(x,y),'obstacle '+x+','+y)
}
for(const [,x,y,...tail] of villageRoutes){
 let a={x,y};
 for(let i=0;i<tail.length;i+=2){
  const b={x:tail[i],y:tail[i+1]};
  assert(townRoads.connect(a,b));a=b
 }
 // An isolated stretch can pass legal() yet be inaccessible from home.
 for(const [from,to] of [[hero,a],[a,hero]]){
  const route=townRoads.find(from,to);
  let p=from;
  for(const q of route){assert(townRoads.connect(p,q));p=q}
  assert(Math.hypot(to.x-p.x,to.y-p.y)<.01,'unreachable '+to.x+','+to.y)
 }
}
// Include the lower fork in the foreground all the way to the end of the
// overhang. The player goes behind it from the fork to the garden junction.
const crown=villageTrees.find(t=>t.garden);
assert(crown&&!townRoads.legal(crown.x,crown.y));
for(const [x,y] of [[322,263],[348,222],[372,208],[395,194],[435,187]]){
 assert(townRoads.legal(x,y));
 assert(x>crown.l&&x<crown.l+crown.w&&y>crown.t&&y<crown.t+crown.h&&y<crown.y);
}
assert(331>crown.y);
assert.equal(new Set(villageObjects.map(o=>o.id)).size,villageObjects.length);
assert.equal(villageObjects.length-villageTrees.length,8);
for(const o of villageTrees){
 assert(!townRoads.legal(o.x,o.y),'tree on a lane '+o.name);
 assert(!(o.x>445&&o.x<704&&o.y>111&&o.y<181),'tree in beds '+o.id)
}
for(const id of ['parents','home','shop','neighbor','wuHome','fair']){
 const o=villageObjects.find(a=>a.id===id),p=spot(id);
 assert(o&&o.kind==='building'&&p.y>=o.y&&p.x>=o.l&&p.x<o.l+o.w,id)
}
console.log('checked',villageTrees.length,'trees and',villageObjects.length-villageTrees.length,'structures');
const east={x:931,y:624},north={x:395,y:185};
townRoads.walk(east,0,-1,60);
townRoads.walk(east,1,0,132);
assert(east.x>1045&&east.y<563,JSON.stringify(east));
townRoads.walk(north,0,-1,110);assert(north.y<92);
for(const position of [[1186,441],[1269,795],[400,47],[935,600]]){
 const s=snapshot();s.trip.position=position;applyGarden(s);
 assert.equal(trip.scene,'town');assert(townRoads.legal(hero.x,hero.y));
 assert(Math.hypot(hero.x-position[0],hero.y-position[1])<42);
 if(position[0]===935)assert.deepEqual([hero.x,hero.y],position)
}
console.log('PASS — village lane access, tree roots, click targets, keyboard bends, v0.13 positions');
`,env)
