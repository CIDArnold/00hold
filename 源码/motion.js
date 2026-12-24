// Keep animation time in cycles, separate from distance used by the cart.
// World scale changes with perspective. A speed change must not swap feet.
const childHeight=124;
const childFrames=new Map();
function heroScale(scene,y){
 if(scene==='yard')return .565*(.97+.00034*(y-465));
 return scene==='town'?.204:scene==='township'?.42:scene==='grove'?.425:.65
}
function moveMode(){return keys.has('shift')?2:keys.has('z')?0:1}
function moveSpeed(scene,mode){
 const speeds=scene==='yard'?[134,323,465]:scene==='town'?[56,146,146*1.52]:[130,308,308*1.52];
 return speeds[mode]
}
function childStride(height,mode){return 8*motions[mode].dx*height/childHeight}
function advanceSteps(h,delta,mode,scene){
 const size=256*heroScale(scene,h.y);
 // At village scale the camera covers a larger distance per second. Keep
 // the cadence readable on the overview as well as the close camera.
 const length=Math.max(childStride(size,mode),scene==='town'?[38,56,74][mode]:0);
 const before=h.cycle??0,after=before+delta/length;
 h.cycle=after%1;h.mode=mode;
 walktime+=delta;lastMove=time;
 if(Math.floor(after*2)!==Math.floor(before*2)){
  audio.cue(scene==='town'&&h.x>719&&h.x<835&&h.y>708&&h.y<760?'wood':'step')
 }
}
// The atlas idle has narrower shoulders than the moving sprite. Settle
// onto both soles with the same head, clothes and ground level as the jog.
function sideRest(){
 const pose=poseAt(0,0,2);
 for(const [leg,side] of [[pose.near,-1],[pose.far,1]]){
  leg.shoe=[side*4,-5.7];leg.space=0;leg.a=0;
  leg.knee=[side*2+2,-27];
  leg.base=[side*1.5,pose.hip[1]]
 }
 return pose
}
function drawChild(id,height,mode,frame,idle=0){
 const key=mode===null?'rest':(id*3+mode)*8+frame;
 let art=childFrames.get(key);
 if(!art){
  // Cache at twice design resolution. All scenes share the same foot origin.
  art=document.createElement('canvas');art.width=288;art.height=288;
  const g=art.getContext('2d');g.scale(2,2);g.translate(72,139);
  paintPose(g,{boy,kids:residentArt[1]},mode===null?sideRest():poseAt(id,mode,frame));
  childFrames.set(key,art)
 }
 const s=height/childHeight;
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 const sy=s+idle/childHeight;
 c.drawImage(art,-72*s,-139*sy,144*s,144*sy)
}
// Caller has already translated to the feet and applied horizontal mirroring.
function drawMovingHero(h,sc){
 const k=Math.floor(h.cycle*8);
 if(h.dir===1||h.dir===3){drawChild(0,256*sc,h.mode,k);return}
 // Front/back frames use the same contact and flight beats as the side view.
 // The atlas has one passing pose. Mirror it for the opposite arm and leg.
 const col=[1,1,2,2,3,3,2,2][k],row=h.dir;
 const air=k%4===3?[0,2.4,4][h.mode]:0;
 const sway=[0,1.2,1.7,.8,0,-1.2,-1.7,-.8][k];
 c.translate(sway*sc,-air*sc*256/childHeight);
 c.scale(k>=6?-sc:sc,sc);
 c.drawImage(boy,313*col,313*row,313,313,313*col-bx[col],313*row-by[row],313,313)
}
