// Side-view gait. One cycle advances the actor two footsteps. During contact the
// foot travels backwards at the character's world speed, then lifts for recovery.
// Arms use the opposite leg's phase. A carried object stays against the torso.
const clothes=[
 ['#474558','#31303e'],['#fff3d9','#b9aba0'],['#4c4e61','#323446'],
 ['#4164a3','#263e69'],['#59475b','#3c303e'],['#484351','#302e3b'],
 ['#55454a','#3b3038'],['#504655','#35323b'],['#454353','#2c2a39']
];
function strideLength(i){return i<5?66:i===7?27:i===6?37:43}
function gaitPose(i,h,phase){
 const child=i<5,old=i===7,span=strideLength(i)/4;
 const swing=Math.cos(phase*Math.PI*2);
 const lift=1-Math.abs(swing);
 const hip=-(child?.342:old?.276:.324)*h-lift*(child?2:old?.35:.82);
 function leg(p){
  const rising=p>.5?Math.sin((p-.5)*2*Math.PI):0;
  const ankleX=span*(p<=.5?1-4*p:-Math.cos((p-.5)*2*Math.PI));
  const back=Math.max(0,-ankleX/span);
  const ankleY=-h*.071-rising*h*(child?.151:old?.038:.079)-back*h*(child?.123:old?.014:.033);
  const kneeX=ankleX*.45+1+back*h*(child?.126:.036)+rising*h*(child?.104:old?.025:.051);
  const kneeY=(hip+ankleY)*.5-rising*h*.033;
  return {ankleX,ankleY,kneeX,kneeY}
 }
 return {swing,hip,near:leg(phase),far:leg((phase+.5)%1),armX:-swing*(old?1.1:child?7:4)}
}
function drawStride(i,h,p){
 const child=i<5,old=i===7;
 const {hip,swing,near,far,armX}=gaitPose(i,h,p);
 const border='#251b1b',width=h*(i===1?.088:child?.131:.127);
 c.lineJoin='round';c.lineCap='round';
 function stroke(points,color,w){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function limb(points,color,w){stroke(points,border,w+1.44);stroke(points,color,w)}
 function leg(pos,front){
  const {ankleX:x,ankleY:y,kneeX:kx,kneeY:ky}=pos;
  const color=clothes[i][front?0:1];
  const pts=[[0,hip-2],[kx,ky],[x,y]];
  limb(pts,color,width);
  if(i===3&&front)stroke(pts,'#e9e1cc',1.34);
  if(front&&i!==1)stroke([[kx+width*.32,ky],[x+width*.32,y]],'#ffe4c026',1.21);

  if(child&&i!==1)stroke([[x,y-1],[x,y+.8]],front?'#e9d5ac':'#948272',width*.74);
  const angle=Math.max(0,-4*x/strideLength(i))*(child?3:1.2);
  const sole=[[x-1,y+2-angle*.4],[x+h*.084,y+2+angle*.64]];
  limb(sole,'#ebd8bc',h*.046);
  stroke([[x-1,y+.5-angle*.4],[x+h*.075,y+.7+angle*.64]],front?'#372923':'#231e20',h*.055)
 }
 leg(far,false);leg(near,true);
 if(child){
  if(i===1){
   c.beginPath();c.moveTo(-5.4,hip-2);c.lineTo(5.5,hip-2);c.lineTo(7,hip+6);c.lineTo(-9,hip+5);
   c.closePath();c.fillStyle='#3a354b';c.strokeStyle=border;c.lineWidth=1.6;c.stroke();c.fill();
   stroke([[-5,hip+1],[-6,hip+4]],'#69657b',1.2)
  }
  // Use only the upper-body poses, selected by the near arm. Both arms of the
  // ball carrier stay occupied. Normalize collars to the same height at mid-step.
  const frame=i===4?0:armX<-2?0:armX>2?2:3;
  const center=[160,425,686,956][frame];
  const sy=[0,281,557,834,1111][i],cut=[179,452,730,1002,1288][i];
  const scale=h*.663/(cut-sy-16);
  c.save();c.translate(0,hip+2);c.scale(scale,scale);
  c.drawImage(residentArt[1],frame*280,sy,280,cut-sy,frame*280-center,sy-cut,280,cut-sy);
  c.restore();
  if(i===2)limb([[-6,hip-.3],[-4,hip+.2]],'#6d653c',4.1)
 }else{
  const row=i-5,sy=[0,315,627,945][row],cut=[208,552,834,1150][row];
  const center=[482,484,477,483][row],scale=h*(old?.738:i===6?.735:.698)/(cut-sy-15);
  const art=residentArt[2];
  c.save();c.translate(0,hip+1);c.scale(scale,scale);
  if(i===5||i===8){
   c.beginPath();c.moveTo(-150,-250);c.lineTo(150,-250);c.lineTo(150,0);
   c.lineTo(-21,0);c.lineTo(-22,-69);c.lineTo(-150,-124);c.closePath();c.clip()
  }
  c.drawImage(art,315,sy,309,cut-sy,315-center,sy-cut,309,cut-sy);
  if(old)c.drawImage(art,505,834,60,61,505-center,0,60,61);
  c.restore();
  if(i===5||i===8){
   const color=i===5?'#454861':'#386468';
   const x=armX-2.4,elbowX=armX*.53-4.1;
   limb([[-2,hip-19],[elbowX,hip-11],[x,hip-2]],color,5.9);
   limb([[x,hip-1],[x+.6,hip+1]],'#eeb081',4.1)
  }
 }
}
