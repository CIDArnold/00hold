const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const src=readFileSync(__dirname+'/stride.js','utf8');
runInNewContext(src+`
let samples=0;
for(const [i,p] of people.entries())for(const [m,opt] of motions.entries()){
 for(let k=0;k<8;k++){
  const a=poseAt(i,m,k),b=poseAt(i,m,k+1);
  assert.deepEqual(a,poseAt(i,m,k+8));
  const near=a.near,far=a.far;
  if(k<(m?2:4))assert.ok(Math.abs(near.shoe[0]-b.near.shoe[0]-opt.dx)<1e-5);
  if(k===0||k===4){
   if(i!==5)assert.ok((a.frontArm.hand[0]-a.backArm.hand[0])*(near.shoe[0]-far.shoe[0])<0);
  }
  if(m&&k%4===3)assert.ok(near.space>0&&far.space>0);
  // Keep a small gap at the collar and let the shoulders drop even on the backswing.
  assert.ok(a.lean<=[2,4.5,8][m]);
  assert.ok(a.neck[1]-a.head[1]>0 && a.neck[1]-a.head[1]<5);
  assert.ok(Math.abs(a.neck[0]-a.head[0])<2);
  for(const arm of [a.frontArm,a.backArm])assert.ok(arm.shoulder[1]-a.neck[1]>6);
  for(const limb of [near,far]){
   for(const xy of [limb.shoe,limb.base,limb.knee])assert.ok(xy.every(Number.isFinite));
   // Heels can rise past the knee on recovery. Check the planted leg separately.
   const {base:h,knee:j,shoe:t}=limb;
   if(limb.space===0)assert.ok(j[1]<t[1]);
   assert.ok(Math.abs(Math.hypot(j[0]-h[0],j[1]-h[1])-22.5)<.25);
   assert.ok(Math.abs(Math.hypot(j[0]-t[0],j[1]-t[1])-22.6)<.25);
   assert.ok((j[0]-h[0])*(t[1]-h[1])-(j[1]-h[1])*(t[0]-h[0])>=-1e-6);
  }
  samples++
 }
}
console.log('Checked '+samples+' poses');
`,{assert,console});
