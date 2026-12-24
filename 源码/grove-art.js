// Grove art is cached by species and silhouette. Trees, shadows and feet are
// separate layers so a path never carries the player across a painted trunk.
const westArt=new Map(),landImage=new Image(),treeSheet=new Image();
landImage.src='west-land.webp';treeSheet.src='west-trees.webp';
lifeArt.push(landImage,treeSheet);
function westSprite(x,y,w,h){
 const layer=document.createElement('canvas');layer.width=w;layer.height=h;
 layer.getContext('2d').drawImage(treeSheet,x,y,w,h,0,0,w,h);return layer
}
let clearingMask;
function drawWithGap(art,pal,t){
 // Fade only the handful of leaves between the camera and the child.
 if(!clearingMask)clearingMask=document.createElement('canvas');
 const tmp=clearingMask,w=art.width,h=art.height;
 if(tmp.width<w)tmp.width=w;if(tmp.height<h)tmp.height=h;
 const k=tmp.getContext('2d'),base=h-(t.id==='stoneMark'?42:30);
 k.clearRect(0,0,w,h);k.drawImage(art,0,0);k.globalCompositeOperation='destination-out';
 for(const p of [hero,pal]){
  if(!p||p.y>=t.base)continue;
  const u=w*.5+(p.x-t.ax)*(t.flip||1)/t.size,v=base+(p.y-57-t.base)/t.size;
  const grad=k.createRadialGradient(u,v,32/t.size,u,v,164/t.size);
  grad.addColorStop(0,'#000');grad.addColorStop(.29,'#000e');grad.addColorStop(1,'#0000');
  k.fillStyle=grad;k.fillRect(0,0,w,h)
 }
 k.globalCompositeOperation='source-over';
 c.drawImage(tmp,0,0,w,h,-w/2,-base,w,h)
}
function westAsset(key,make){
 if(!westArt.has(key))westArt.set(key,make());
 return westArt.get(key)
}
function drawWestGround(){
 c.drawImage(landImage,0,0,westWidth,westHeight);
 if(biz.life.lastStick!==calendar()){
  line([[3054,2243],[3111,2227],[3140,2204]],'#4b301c',11);line([[3054,2239],[3111,2223],[3140,2201]],'#dfa15f',5);
  line([[3107,2226],[3101,2203]],'#6f4024',6);disk(3140,2203,4+2*Math.sin(time*4),'#ffeda3')
 }
}
function westObject(t,pal){
 const hollow=t.id==='hollow',stone=t.id==='stoneMark',x=t.ax,y=t.base;
 const art=hollow?westAsset('ancient',()=>westSprite(0,1904,870,772)):stone?westAsset('stone',()=>westSprite(880,1904,332,258)):
  westAsset(t.type+'-'+t.variant,()=>westSprite(t.variant*444,t.type*476,444,476));
 c.save();c.translate(x,y);c.scale(t.size,t.size);
 const d=treeMotion?.tag===t.tag&&t.tag?time-treeMotion.when:3;
 const blocks=p=>p&&p.y<y&&p.y>y-art.height*t.size-20&&
  Math.abs(p.x-x)<art.width*t.size*(stone?.43:.375);
 const gap=!overview&&(blocks(hero)||blocks(pal));
 if(d>=0&&d<.58)c.rotate(Math.sin(23*d)*.019*(1-d/.58));
 c.save();if(t.flip===-1)c.scale(-1,1);
 if(gap)drawWithGap(art,pal,t);else c.drawImage(art,-art.width/2,-art.height+(stone?42:30));c.restore();
 if(t.tag&&t.tag===biz.life.ribbon){
  const r=t.r/t.size*.55;
  line([[-r,-47],[0,-43],[r,-46]],'#76220f',9);line([[-r,-49],[0,-45],[r,-48]],'#ee3920',6);
  line([[6,-44],[17,-34],[25,-35],[37,-24]],'#e63519',7);line([[5,-46],[5,-36],[12,-15]],'#ff4c20',5);
  disk(4,-46,5,'#ffc144')
 }
 if(t.tag&&d<2&&d>=0){
  for(let i=0;i<10;i++){
   const v=(d-i*.045)/1.5;if(v<0||v>1)continue;
   const u=Math.sin(i*8)*61+Math.sin(d*6+i)*16;
   disk(u,-177+v*179,4,i%2?'#f4cf47':'#93bd3a',2)
  }
 }
 if(hollow&&biz.life.hollow){
  c.translate(4,-49+3*Math.sin(time*2));
  disk(15,-2,15,'#8b431e',24);disk(16,-6,10,'#b7662b',19);
  disk(0,9,11,'#b15d25',15);disk(-4,10,6,'#efd299',10);
  for(const dx of [-8,6])disk(dx,-12,4,'#8a411d',8);
  disk(-1,-4,12,'#d88639',11);disk(-9,0,6,'#f7d3a1',4);disk(-13,-2,2,'#25150c');
  disk(-5,-7,3,'#201411');disk(-6,-8,1,'#ffffff')
 }
 c.restore()
}
const westLayers=[...westTrees,{...westSigns[0],base:1320,size:1},{...westSigns[1],base:548,size:1}].sort((a,b)=>a.base-b.base);
function drawWestActors(){
 const friend=woodFriend(),people=[hero];
 if(friend)people.push(friend);
 people.sort((a,b)=>a.y-b.y);
 const x=cam.x,y=cam.y,right=x+W/cam.zoom,bottom=y+H/cam.zoom;
 const paint=p=>p===hero?traveler():drawLocal(p);
 for(const t of westLayers){
  if(t.ax<x-450||t.ax>right+450||t.base<y-40||t.base>bottom+780)continue;
  while(people.length&&people[0].y<=t.base)paint(people.shift());
  westObject(t,friend)
 }
 people.forEach(paint);
 c.save();screenTransform();seasonAir();
 if(seasonIndex()<2&&!overview)for(let i=0;i<48;i++){
  const u=(i*377+37*Math.sin(i+time*.33)-x*.21+W)%W,v=(i*225+time*9-y*.3+H)%H;
  disk(u,v,1.6+Math.sin(i+time*2),'#fff4acbe')
 }
 c.restore()
}
