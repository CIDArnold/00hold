// Adult side-view gait. One cycle advances the actor two footsteps. During contact the
// foot travels backwards at the character's world speed, then lifts for recovery.
// Arms use the opposite leg's phase. A carried object stays against the torso.
const clothes=[
 ['#484351','#302e3b'],
 ['#55454a','#3b3038'],['#504655','#35323b'],['#454353','#2c2a39']
];
function strideLength(i){return i===7?27:i===6?37:43}
function gaitPose(i,h,phase){
 const old=i===7,span=strideLength(i)/4;
 const swing=Math.cos(phase*Math.PI*2);
 const lift=1-Math.abs(swing);
 const hip=-(old?.276:.324)*h-lift*(old?.35:.82);
 function leg(p){
  const rising=p>.5?Math.sin((p-.5)*2*Math.PI):0;
  const ankleX=span*(p<=.5?1-4*p:-Math.cos((p-.5)*2*Math.PI));
  const back=Math.max(0,-ankleX/span);
  const ankleY=-h*.071-rising*h*(old?.038:.079)-back*h*(old?.014:.033);
  const kneeX=ankleX*.45+1+back*h*.036+rising*h*(old?.025:.051);
  const kneeY=(hip+ankleY)*.5-rising*h*.033;
  return {ankleX,ankleY,kneeX,kneeY}
 }
 return {swing,hip,near:leg(phase),far:leg((phase+.5)%1),armX:-swing*(old?1.1:4)}
}
function drawStride(i,h,p){
 const old=i===7;
 const {hip,near,far,armX}=gaitPose(i,h,p);
 const border='#251b1b',width=h*.127;
 c.lineJoin='round';c.lineCap='round';
 function stroke(points,color,w){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function limb(points,color,w){stroke(points,border,w+1.44);stroke(points,color,w)}
 function leg(pos,front){
  const {ankleX:x,ankleY:y,kneeX:kx,kneeY:ky}=pos;
  const color=clothes[i-5][front?0:1];
  const pts=[[0,hip-2],[kx,ky],[x,y]];
  limb(pts,color,width);
  if(front)stroke([[kx+width*.32,ky],[x+width*.32,y]],'#ffe4c026',1.21);
  const angle=Math.max(0,-4*x/strideLength(i))*1.2;
  const sole=[[x-1,y+2-angle*.4],[x+h*.084,y+2+angle*.64]];
  limb(sole,'#ebd8bc',h*.046);
  stroke([[x-1,y+.5-angle*.4],[x+h*.075,y+.7+angle*.64]],front?'#372923':'#231e20',h*.055)
 }
 leg(far,false);leg(near,true);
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
