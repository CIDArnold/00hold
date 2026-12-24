// node residents.test.cjs
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const env={assert,Image:class{},console};
const read=f=>fs.readFileSync(f,'utf8');
vm.runInNewContext(read('stride.js')+'\n'+read('motion.js')+'\n'+read('gait.js')+'\n'+read('roads.js')+'\n'+read('residents.js')+`
const clamp=(v,l,h)=>Math.min(Math.max(v,l),h);
let count=0;
for(let i=5;i<9;i++)for(let n=0;n<80;n++){
 const pose=gaitPose(i,i<5?52:70,n/80);
 assert.ok(pose.near.ankleX*pose.armX<=1e-7);
 assert.ok(pose.near.ankleX*pose.far.ankleX<=1e-7);
 if(n<=40)assert.ok(Math.abs(pose.near.ankleX-strideLength(i)*(.25-n/80))<1e-7);
}
for(let d=1;d<=28;d++){
 for(const [id,role] of residents.entries()){
  const p=dayPlan(id,d);
  const again=dayPlan(id,d);
  assert.deepEqual(again,p);
  assert.equal(positionAt(p,night),null);
  assert.equal(p.plan.at(-1).to,p.home);
  if(p.kid)assert.equal(positionAt(p,1110),null);
  if(role[4]){
   assert.equal(positionAt(p,role[4]).status,'上班');
   assert.equal(positionAt(p,role[5]-1).status,'上班');
   assert.equal(positionAt(p,role[5]).status,'回家')
  }
  let last=-Infinity;
  for(const leg of p.plan){
   assert.ok(leg.depart>=last);
   last=leg.arrive;
   for(let t=leg.depart;t<leg.arrive;t+=.25){
    const pt=positionAt(p,t);
    assert.ok(townRoads.legal(pt.x,pt.y),p.name+' left road '+JSON.stringify([pt.x,pt.y,leg.from,leg.to,leg.route.line]));
    count++
   }
  }
 }
}
assert.notDeepEqual(dayPlan(0,1).plan.map(x=>x.to),dayPlan(0,2).plan.map(x=>x.to));
assert.ok(dayPlan(7,1).pace<dayPlan(5,1).pace&&dayPlan(5,1).pace<dayPlan(2,1).pace);
console.log('PASS — 28 days, 9 villagers,',count,'samples on village paths');
`,env)
