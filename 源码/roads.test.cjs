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
// The top four pixels of the bridge used to send rightward movement onto
// the northeast path. Check the full deck, the dry landing and both exits.
function follow(x,y,dx,dy,step,distance){
 const p={x,y};
 assert(town.legal(x,y),'missing landing '+[x,y]);
 for(let i=0;i<distance/step;i++){
  town.walk(p,dx,dy,step);
  assert(town.legal(p.x,p.y),'left road '+[p.x,p.y])
 }
 tests++;
 return p
}
const landing=[[820,695],[812,694],[809,704],[807,714],[826,683],[832,710],[837,721],[841,736],[854,709]];
for(const [x,y] of landing){
 for(const target of ['fair','locust','parents']){
  const end=engine.spots.town.find(o=>o.id===target);
  const route=town.find({x,y},end);
  assert.equal(route.at(-1)?.x,end.x);assert.equal(route.at(-1)?.y,end.y);tests++
 }
}
for(const step of [56/144,146/60,146/30,222/20]){
 for(let y=718;y<=748;y++){
  const end=follow(785,y,1,0,step,194);
  assert(Math.hypot(end.x-972,end.y-778)<41,'missed fair from deck '+y)
 }
 for(const [x,y] of landing){
  for(const dy of [0,1]){
   const end=follow(x,y,1,dy,step,212);
   assert(end.x>960&&end.y>=750,'wrong branch '+[x,y,dy,step])
  }
  const back=follow(x,y,-1,0,step,96);
  assert(back.x<790&&back.y>=718&&back.y<=748);
  for(const dx of [0,1])assert(follow(x,y,dx,-1,step,125).y<673)
 }
 assert(follow(915,766,-1,0,step,170).x<780)
}
for(const [x,y] of [[800,699],[801,711],[790,715],[799,755],[780,751],[771,704]]){
 assert(!town.legal(x,y),'opened river '+[x,y])
}
console.log(tests+' routes and manual crossing checks passed');
