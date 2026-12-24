// Local coordinates are measured from the ground below the pelvis. Each key
// describes an entire pose. The back leg samples the same cycle half a turn later.
const people=[
 ['浩林',[103,335,107,90,49],['#702122','#a32925','#d5412b','#f46242','#ff9c62'],['#282337','#393549','#535268','#74748a']],
 ['丫美',[82,12,157,105,47],['#834824','#c4812f','#edb342','#ffd568','#ffe79c'],['#292436','#3d384b','#535268','#78738a']],
 ['乐乐',[89,289,141,104,46],['#6a2227','#983443','#c54a52','#ec7472','#ffaba0'],['#252137','#38314d','#514668','#776580']],
 ['小满',[90,554,142,114,46],['#795342','#b28862','#e6c592','#ffebc1','#fff5e4'],['#272638','#33394f','#525770','#747799']],
 ['虎子',[91,830,144,107,46],['#192e57','#2e497c','#46679d','#678ac1','#9dbadc'],['#23355a','#344e83','#476aa3','#6289c4']],
 ['小桃',[78,1106,159,112,46],['#80303c','#b74a5f','#e36e82','#ff98a3','#ffbcb8'],['#372737','#493448','#685066','#876881']]
];
// ankle x, sole height above ground, pitch in degrees (positive lowers the toe).
// During flat stance, shoe travel exactly cancels world movement.
const motions=[
 {name:'散步',fps:10,dx:9,hip:[47,46,48,49],lean:[.3,1,.5,0],push:[0,.6,0,-.4],
  foot:[[18,0,-9],[9,0,0],[0,0,0],[-9,0,0],[-18,0,17],[-14,5,26],[-1,7,10],[12,4,-6]],
  arm:[-.96,-.75,-.08,.66,1,.73,.08,-.64],range:27,bend:21,turn:1.6,bob:.6},
 {name:'小跑',fps:14,dx:13,hip:[46,43.6,46.4,49.3],lean:[2.6,3.8,2.9,2],push:[.2,1.1,.5,-.7],
  foot:[[17,0,-6],[4,0,0],[-9,0,9],[-22,2.4,30],[-30,13,49],[-22,17,44],[-2,10,17],[13,6.5,-4]],
  arm:[-.86,-.36,.42,1,.86,.36,-.42,-1],range:44,bend:62,turn:3.2,bob:1.4},
 {name:'奔跑',fps:16,dx:17,hip:[45.8,42.3,46.3,50.5],lean:[5.4,7,5.8,4.5],push:[.6,1.7,.9,-1.1],
  foot:[[20,0,-6],[3,0,0],[-14,0,15],[-31,4,37],[-36,17,54],[-24,22,52],[0,14,25],[19,9,-5]],
  arm:[-.89,-.32,.5,1,.89,.32,-.5,-1],range:56,bend:74,turn:4,bob:2.3}
];
const tau=Math.PI*2,rad=Math.PI/180;
function poseAt(id,mode,k){
 k=(k+8)%8;
 const m=motions[mode],beat=k%4,s=m.arm[k],hop=m.hip[beat];
 const hip=[m.push[beat],-hop];
 const lean=m.lean[beat]+[0,.3,-.3,.5,.7,-.5][id];
 const length=30;
 const neck=[hip[0]+Math.sin(rad*lean)*length,hip[1]-Math.cos(rad*lean)*length];
 const cast=s*m.turn;
 // Head lags a fraction of a beat. Shoulders rotate against the pelvis.
 const head=[neck[0]-1.4+lean*.12+cast*.1,neck[1]-[3.6,3,2,1.6,3,1.8][id]+[.16,-.56,-.1,.42][beat]*m.bob];
 function leg(side){
  const [x,space,angle]=m.foot[(k+(side?0:4))%8],a=angle*rad;
  const shoe=[x,-space-5.7*Math.cos(a)-Math.max(10*Math.sin(a),-4*Math.sin(a))];
  const base=[hip[0]+(side?-1:1)*cast*.48,hip[1]];
  const dx=shoe[0]-base[0],dy=shoe[1]-base[1],d=Math.hypot(dx,dy);
  // Solve the knee on the forward side of the hip-to-ankle vector.
  const thigh=22.5,shin=22.6;
  const along=Math.min(d,(d*d+thigh*thigh-shin*shin)/(2*d));
  const bend=Math.sqrt(Math.max(0,thigh*thigh-along*along));
  const knee=[base[0]+(dx*along+dy*bend)/d,base[1]+(dy*along-dx*bend)/d];
  return {base,knee,shoe,a,space}
 }
 function arm(side){
  const f=side?s:-s;
  const shoulder=[neck[0]+(side?cast*.76-1:1-cast*.76),neck[1]+7.3+f*.55];
  const carry=id===5;
  const rot=(f*m.range-m.bend*.32-(f<0?-f*3:0))*rad;
  const rot2=rot+(m.bend+f*(mode===0?8:10))*rad;
  const elbow=carry?[shoulder[0]+1,shoulder[1]+15]:[shoulder[0]+Math.sin(rot)*16,shoulder[1]+Math.cos(rot)*16];
  const hand=carry?[neck[0]+(side?13:24),neck[1]+17]:[elbow[0]+Math.sin(rot2)*14,elbow[1]+Math.cos(rot2)*14];
  return {shoulder,elbow,hand}
 }
 return {id,mode,k,hip,neck,head,lean,s,cast,near:leg(true),far:leg(false),frontArm:arm(true),backArm:arm(false)}
}
function paintPose(ctx,images,pose){
 const {id,hip,neck,head,lean,s,cast,mode,k,near,far,frontArm,backArm}=pose;
 const [name,portrait,top,pants]=people[id];
 ctx.lineJoin='round';ctx.lineCap='round';
 const ink='#301f20',edge='#412620',skin=['#894230','#d57849','#f1a263','#ffca88','#ffe0a0'];
 const plus=([x,y],dx,dy)=>[x+dx,y+dy];
 const mix=([a,b],[c,d],f)=>[a+(c-a)*f,b+(d-b)*f];
 const off=(a,b,delta)=>{const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y)||1;return [y*delta/len,-x*delta/len]};
 function shape(coords,col,stroke=null,w=1){
  ctx.beginPath();for(const pt of coords)ctx.lineTo(...pt);ctx.closePath();
  if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
  ctx.fillStyle=col;ctx.fill()
 }
 function oval(x,y,w,h,col){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fillStyle=col;ctx.fill()
 }
 function path(points,col,w=1){
  ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()
 }
 // A single curved stroke wraps both sides of the joint. Layer colour
 // within the silhouette so no two segment outlines meet across the bend.
 function cloth(a,b,c,r,pal,back,stripe){
  const lead=mix(b,a,.32),trail=mix(b,c,.36);
  function sweep(col,width,x=0,y=0){
   ctx.save();ctx.translate(x,y);
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...lead);
   ctx.quadraticCurveTo(...b,...trail);ctx.lineTo(...c);
   ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke();ctx.restore()
  }
  sweep(ink,r*2+1.95);
  sweep(pal[0],r*2);
  sweep(pal[back?1:2],r*1.79,.45,-.4);
  sweep(pal[back?0:1],r*1.22,-r*.26,r*.28);
  sweep(pal[back?1:2],r*1.33,.75,-.55);
  sweep(pal[back?2:3],r*.29,r*.44,-r*.48);
  if(stripe)sweep(back?'#b3a692':'#fff0c3',1.6);
  // Short folds follow the bisector instead of cutting across the elbow.
  const fold=mix(mix(lead,trail,.5),b,.5);
  const normal=off(lead,trail,1);
  ctx.beginPath();ctx.moveTo(...plus(fold,-normal[0]*2,-normal[1]*2));
  ctx.quadraticCurveTo(...mix(fold,lead,.22),...plus(fold,normal[0]*1.6,normal[1]*1.6));
  ctx.strokeStyle=pal[back?0:1];ctx.lineWidth=1;ctx.stroke()
 }
 // Rounded ribbing, perpendicular to the lower arm or shin.
 function rib(a,b,r,depth,pal,back){
  ctx.save();ctx.translate(...b);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2);
  ctx.beginPath();ctx.roundRect(-r,-depth,r*2,depth+1,Math.min(2.2,depth/2));
  ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle=pal[back?1:2];ctx.fill();
  ctx.beginPath();ctx.moveTo(-r+1,-depth+1.3);ctx.quadraticCurveTo(0,-depth+2.6,r-1,-depth+1.3);
  ctx.strokeStyle=pal[back?2:3];ctx.lineWidth=1.1;ctx.stroke();ctx.restore()
 }
 function leg(l,front){
  const {base,knee,shoe,a}=l,back=!front,skirt=id===2;
  const ankle=mix(knee,shoe,.87);
  const fabric=skirt?['#765c54','#b49c84','#e8d6b5','#fff3d6']:pants;
  const thick=skirt?4.6:6.5;
  path([ankle,shoe],ink,skirt?7.8:9.2);
  path([ankle,shoe],skin[back?1:2],skirt?6.2:7.5);
  cloth(base,knee,mix(knee,ankle,.78),thick,fabric,back,id===4);
  if(!skirt)rib(knee,ankle,thick+.1,5,[pants[0],pants[1],pants[3],pants[2]],back);
  ctx.save();ctx.translate(...shoe);ctx.rotate(a);
  const sole=[[-5,0],[-3,-1],[3,-1],[6,1],[10,1.5],[11,3.5],[10,5.1],[6,5.7],[-4,5.7],[-5,4]];
  shape(sole,back?'#a88967':'#edcf94',ink,2.3);
  shape([[-5,-2],[-1,-1],[2,-1],[4,-2],[7,0],[10,1],[10,3.3],[4,3.8],[-4.8,3]],back?'#282028':'#392e30',ink,1.1);
  path([[2,0],[5,1],[8,1.5]],back?'#58413b':'#91674a',1.4);
  ctx.restore()
 }
 function arm(obj,front){
  const {shoulder:a,elbow:b,hand:d}=obj,r=5.6;
  const cuff=mix(b,d,.62);
  cloth(a,b,cuff,r,top,!front,id===4);
  const wrist=mix(b,d,.86);
  oval(...d,4.7,4.7,ink);oval(...d,3.85,3.7,skin[front?2:1]);
  oval(...plus(d,.6,-1),3.15,2.3,skin[front?3:2]);
  path([plus(d,-1,1),plus(d,1.8,1.6)],skin[1],.8);
  rib(b,wrist,4.95,4.1,[top[0],top[0],top[1],top[2]],!front)
 }
 function torso(){
  ctx.save();ctx.translate(...hip);ctx.rotate(lean*rad/1.0);
  // Positive rotation tips the shoulders in the direction of travel.
  const twist=cast*.48;
  if(id===2){
   shape([[-10,-3],[10,-3],[13,9],[-4,10],[-16,8]],pants[2],ink,2.5);
   for(let x=-10;x<11;x+=5)path([[x,0],[x-2,8]],pants[0],1.3)
  }else oval(0,-2,10.4,7,pants[1]);
  // The neck remains visible above a relaxed, rounded shoulder line.
  path([[-1,-36],[0,-29]],ink,10.5);path([[-1,-36],[0,-29]],skin[1],8.6);
  path([[-2,-32],[2,-30]],skin[2],4.5);
  ctx.beginPath();ctx.moveTo(-11,1);
  ctx.bezierCurveTo(-14,-1,-11.8,-7,-11.8,-11);
  ctx.bezierCurveTo(-11.8+twist*.45,-23,-10+twist*.45,-30,-4,-30);
  ctx.bezierCurveTo(5,-32,12,-27,12,-18);
  ctx.bezierCurveTo(12,-9,14,-2,11,1);
  ctx.quadraticCurveTo(0,3,-11,1);ctx.closePath();
  ctx.strokeStyle=ink;ctx.lineWidth=2.5;ctx.stroke();ctx.fillStyle=top[2];ctx.fill();
  ctx.save();ctx.clip();
  shape([[-12,-.3],[-12,-10],[-10+twist,-21],[-6+twist,-19],[-3,-10],[-7,-7],[4,-5],[-6,-3],[9,-1],[9,1],[-9,1]],top[1]);
  shape([[4,-28],[8,-25],[11,-18],[10,-9],[8,-8],[7,-17],[4,-19]],top[3]);
  path([[-11,.1],[-3,1],[11,.3]],top[0],1.7);
  path([[-11,-2],[-3,-1],[5,-1.9],[11,-1.7]],top[3],1);
  path([[-9,-6],[-3,-7],[3,-11]],top[1],1.4);
  path([[7,-6],[10,-5]],top[1],1.4);
  if(id===4||id===3)path([[9,-24],[9+twist,-15],[10,-2]],id===4?'#f5dfab':'#906c50',1.3);
  if(id===1||id===2){
   for(const [x,y] of [[7,-14],[9,-18],[4,-16]]){
    oval(x,y,1.7,1.6,id===1?'#c5422c':'#fff0c7');oval(x,y,.68,.7,'#ffda67')
   }
   path([[7,-13],[6,-10],[3,-9]],'#677035',1.1)
  }
  ctx.restore();
  const collar=id===2||id===3?'#fff0cf':top[1];
  ctx.beginPath();ctx.moveTo(-6,-31);ctx.quadraticCurveTo(0,-29,6,-31);
  ctx.quadraticCurveTo(10,-27,6,-25);ctx.quadraticCurveTo(-6,-26,-6,-31);
  ctx.lineWidth=1.6;ctx.strokeStyle=edge;ctx.stroke();ctx.fillStyle=collar;ctx.fill();
  path([[-4,-29],[3,-27.5],[6,-28]],top[3],1.2);
  if(id===3){
   path([[4,-29],[-8,-5]],'#49301c',3.9);path([[4,-29],[-8,-5]],'#867749',2);
   const bounce=[0,1,0,-2][k%4];ctx.translate(-9,bounce-3);ctx.rotate(-.18-s*.13);
   shape([[-7,-5],[6,-5],[7,5],[4,6],[-7,5]],'#756034',ink,2);
   shape([[-7,-5],[6,-5],[6,0],[-6,1]],'#9a8a50','#453421',1.3);oval(1,1,1,1,'#fce0a5')
  }
  ctx.restore()
 }
 leg(far,false);arm(backArm,false);leg(near,true);torso();
 if(id===5){
  const [x,y]=plus(neck,17,12);
  oval(x,y,11,11,ink);oval(x,y,10,10,'#e7bd4e');
  shape([[x-10,y],[x-8,y-5],[x-2,y-6],[x+7,y],[x+6,y+5],[x,y+4]],'#fff4d3');
  shape([[x-4,y+9],[x-2,y+3],[x+8,y-3],[x+10,y+2],[x+4,y+9]],'#477ca0')
 }
 arm(frontArm,true);
 // Keep faces level, with a small secondary pitch on compression and lift.
 ctx.save();ctx.translate(...head);ctx.rotate((lean*.06+[-.35,.65,-.6,-1][k%4]+cast*.08)*rad);
 let [sx,sy,sw,sh,hh]=portrait,wide=hh*sw/sh;
 const pivot=[.49,.56,.55,.52,.52,.57][id];
 // Follow each child's jaw and hairline, omitting the old shirt, hands
 // and props. Xiaotao's braid extends below the neckline.
 const lower=[
  [[28,4],[6,4],[-5,1],[-30,1]],
  [[28,2],[11,2],[7,1],[0,-1.4],[-10,-1.4],[-36,-1.4]],
  [[25,.3],[8,.3],[3,-1.8],[-8,-.9],[-16,.5],[-32,.5]],
  [[26,-.6],[10,-.6],[5,-1.3],[-2,-3],[-11,-2.7],[-28,-1]],
  [[24,1.1],[9,1.1],[5,.1],[-3,-1.1],[-12,-.3],[-29,0]],
  [[25,-3],[13,-2],[7,-1.85],[4,-2],[-5,-4],[-10,-1],[-14,2],[-18,16],[-40,16]]
 ][id];
 ctx.beginPath();ctx.moveTo(-60,-60);ctx.lineTo(55,-60);
 for(const xy of lower)ctx.lineTo(...xy);
 ctx.closePath();ctx.clip();
 const extra=id===5?32:id===0?4:0;
 ctx.drawImage(id?images.kids:images.boy,sx,sy,sw,sh+extra,-wide*pivot,-hh+2.5,wide,hh+extra*hh/sh);
 ctx.restore()
}

