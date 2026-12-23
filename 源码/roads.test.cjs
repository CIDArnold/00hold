// Verify all paths, both bridge crossings and the keyboard collision boundary.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const engine={Image:class{},Math};
vm.runInNewContext(fs.readFileSync('roads.js','utf8')+fs.readFileSync('journey.js','utf8')+
  ';globalThis.routes={town:townRoads,market:marketRoads};globalThis.spots=destinations;',engine);
let tests=0;
for(const [scene,net] of Object.entries(engine.routes)){
 const places=engine.spots[scene];
 for(const a of places)for(const b of places){
  if(a===b)continue;
  assert(net.legal(a.x,a.y),a.id);
  const path=net.find(a,b);
  let prev=a;
  for(const next of path){
   assert(net.connect(prev,next)&&net.legal(next.x,next.y));
   prev=next
  }
  assert.equal(prev.x,b.x);assert.equal(prev.y,b.y);tests++
 }
}
const town=engine.routes.town;
for(const fps of [20,30,60,144])for(const direction of [-1,1])for(const speed of [146,222]){
 const p={x:direction>0?703:852,y:733};
 for(let i=0;i<Math.ceil(fps*147/speed);i++){
  town.walk(p,direction,0,speed/fps);assert(town.legal(p.x,p.y))
 }
 assert(direction>0?p.x>=846:p.x<710);tests++;
 const q={x:direction>0?426:480,y:direction>0?614:649};
 for(let i=0;i<Math.ceil(fps*65/speed);i++){
  town.walk(q,direction,direction,speed/fps);assert(town.legal(q.x,q.y))
 }
 assert(direction>0?q.x>464:q.x<444);tests++;
}
for(const y of [669,674,679,683,685,691,701]){
 const p={x:503,y};
 for(let i=0;i<235;i++)town.walk(p,1,0,1.46);
 assert(p.x>=823&&Math.abs(p.y-732)<8);tests++
}
assert(!town.legal(761,681)&&!town.legal(751,790));
console.log(tests+' routes and manual crossing checks passed');
