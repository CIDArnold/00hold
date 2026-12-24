// World coordinates are foot positions, independent of a sprite's dimensions.
// The inspector and the offline build both use this list and the same draw calls.
function villageVisible(o,view){
 return o.l+o.w>=view.x&&o.t+o.h>=view.y&&o.l<=view.x+W/view.zoom&&o.t<=view.y+H/view.zoom
}
function villageSprite(g,o){
 const {sheet,src,l,t,w,h,flip}=o;
 g.save();
 if(flip){g.translate(2*l+w,0);g.scale(-1,1)}
 g.drawImage(sheet,...src,l,t,w,h);
 g.restore()
}
function objectShadow(g,o){
 const {x,y,w,h}=o;
 g.save();
 if(o.kind==='tree'){
  g.translate(x,y-1);g.scale(w,h);
  for(const [dx,dy,rx,ry,colour] of [[.13,-.022,.42,.066,'#1e30167d'],[.018,-.003,.119,.022,'#22170ec9']]){
   g.save();g.translate(dx,dy);g.rotate(-.19);g.scale(rx,ry);
   const shade=g.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,colour);shade.addColorStop(.58,colour);shade.addColorStop(1,'#15261700');
   g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
  }
 }else if(o.id==='truck'){
  g.translate(o.l+w*.5,o.t+h*.816);g.rotate(-.16);g.scale(w*.495,h*.128);
  const shade=g.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#35200cb3');shade.addColorStop(.74,'#40291391');shade.addColorStop(1,'#27181100');
  g.fillStyle=shade;g.fillRect(-1,-1,2,2)
 }else{
  const booth=o.id==='fair'||o.id==='scale';
  g.translate(o.l+w*.516,o.t+h*(booth?.908:.92));g.scale(w*.532,h*(booth?.135:.105));
  const shade=g.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#3e2a1bad');shade.addColorStop(.81,'#33231485');shade.addColorStop(1,'#2b201200');
  g.fillStyle=shade;g.fillRect(-1,-1,2,2)
 }
 g.restore()
}
let branchBuffer;
function paintVillageObject(o,people){
 // A small soft opening follows only people who are behind this particular
 // silhouette. Never erase the terrain or another object's leaves.
 const behind=people.filter(p=>p.y<o.y&&p.y>o.t-12&&p.y<o.t+o.h+83&&p.x>o.l-26&&p.x<o.l+o.w+26);
 if(!behind.length){villageSprite(c,o);return}
 const k=Math.min(3,Math.ceil(cam.zoom)),w=Math.ceil(o.w*k),h=Math.ceil(o.h*k);
 if(!branchBuffer)branchBuffer=document.createElement('canvas');
 if(branchBuffer.width<w)branchBuffer.width=w;
 if(branchBuffer.height<h)branchBuffer.height=h;
 const g=branchBuffer.getContext('2d');
 g.clearRect(0,0,w,h);g.save();g.scale(k,k);g.translate(-o.l,-o.t);
 g.imageSmoothingQuality='medium';villageSprite(g,o);
 g.globalCompositeOperation='destination-out';
 for(const p of behind){
  const size=p.person?.height||52;
  g.save();g.translate(p.x,p.y-size*.44);g.scale(size*(p.cart?1.48:.68),size);
  const gap=g.createRadialGradient(0,0,0,0,0,1);
  gap.addColorStop(0,'#000');gap.addColorStop(.52,'#000');gap.addColorStop(.72,'#000a');gap.addColorStop(1,'#0000');
  g.fillStyle=gap;g.fillRect(-1,-1,2,2);g.restore()
 }
 g.restore();c.drawImage(branchBuffer,0,0,w,h,o.l,o.t,w/k,h/k)
}
function queueVillageObjects(layers){
 const people=[hero,...visibleLocals];
 if(loaded&&biz.stock&&trail.length)people.push({...trail.at(-1),cart:true});
 for(const o of villageObjects){
  if(!villageVisible(o,cam))continue;
  objectShadow(c,o);
  layers.push({y:o.y,draw:()=>paintVillageObject(o,people)})
 }
}

const villageArt={},villageObjects=[],villageTrees=[],villageLights=[];
function loadVillageArt(root){
 const files={homes:'hw-homes.webp',shops:'hw-shops.webp',tree:'hw-tree.webp',land:'hw-land.webp',forest:'west-trees.webp'};
 for(const [id,file] of Object.entries(files)){
  if(id==='forest'&&typeof treeSheet!=='undefined'){villageArt[id]=treeSheet;continue}
  const im=new Image();im.src=root+file;villageArt[id]=im
 }
 placeVillageObjects();
 return Object.values(villageArt)
}
function placeVillageObjects(){
 villageObjects.length=villageTrees.length=villageLights.length=0;
 const {homes,shops,tree}=villageArt;
 function house(id,name,sheet,src,l,t,w,h,door,lights){
  villageLights.push(...lights);
  villageObjects.push({id,name,kind:'building',sheet,src,l,t,w,h,x:door,y:t+h-(id==='parents'?32:id==='home'?33:id==='fair'?48:24),lights})
 }
 function plant(id,name,sprite,x,y,w,h,flip=false){
  const [a,b,u,v,origin]=sprite;
  const item={id,name,kind:'tree',sheet:tree,src:[a,b,u,v],x,y,w,h,l:x-w*(flip?1-origin:origin),t:y-h+4,flip,garden:id==='garden'};
  if(id==='locust')item.t+=10;
  villageTrees.push(item);villageObjects.push(item)
 }
 const unit=(x,y,w,h)=>[x*3,y*3,w*3,h*3];
 house('home','爷爷奶奶家',homes,unit(0,0,455,251),359,197,455,251,544,[[490,300],[638,300]]);
 house('parents','爸妈家',homes,unit(0,260,452,265),977,230,452,265,1186,[[1110,332],[1253,332]]);
 house('neighbor','王爷爷王奶奶家',shops,unit(0,0,278,199),53,266,278,199,229,[[171,344],[256,352]]);
 house('shop','小卖部',shops,unit(0,203,285,206),49,478,285,206,231,[[119,612],[244,614]]);
 house('wuHome','吴伯伯家',shops,unit(0,411,356,200),1018,521,356,200,1110,[[1070,643],[1184,641]]);
 house('fair','桥头菜摊 · 花布棚',shops,unit(5,615,165,125),931,644,165,125,972,[]);
 house('scale','桥头菜摊 · 条纹棚',shops,unit(171,633,132,130),1097,662,132,130,1163,[]);
 house('truck','蓝色三轮车',shops,unit(305,688,116,86),1231,717,116,86,1273,[]);
 const locust=[...unit(0,0,405,258),.245],fork=[...unit(0,261,235,234),.472],
  pear=[...unit(237,261,172,221),.552],elm=[...unit(0,498,215,218),.459];
 plant('locust','桥边歪槐树',locust,553,655,405,258);
 plant('garden','屋后岔路老树',fork,357,326,222,222);
 plant('east','吴家西侧树',elm,990,652,122,137);
 plant('bank','北岸梨树',pear,904,370,172,221);
 plant('gate','爸妈家门前',pear,1042,505,114,139,true);
 plant('south','村口榆树',elm,461,1018,215,218);
 plant('store','小卖部东侧',pear,349,628,124,162,true);
 plant('hill','东墙外',elm,1407,540,175,204,true);
 plant('front','院墙花树',pear,405,444,85,103);
 const edges=[[225,861,111,141],[1093,890,75,93],[1422,931,97,145],[1354,620,94,135],[1380,318,165,219],[1432,765,112,143],[780,217,110,135],[100,219,102,149],[958,212,135,141],[20,503,130,151],[1419,237,112,154],[1135,289,125,146],[1234,291,148,172],[797,158,102,143]];
 edges.forEach(([x,y,w,h],i)=>plant('meadow'+i,'田边树 '+(i+1),[pear,elm,fork][i%3],x,y,w,h,i%2===1));
 function birch(id,x,y,w,h,i){
  plant(id,'白桦 '+(i+1),[(i%5)*444,0,444,476,.5],x,y,w,h,i%2===0);
  const item=villageTrees.at(-1);item.sheet=villageArt.forest;item.t=y-h*446/476
 }
 const fringe=[[46,690,177,229],[53,433,142,220],[42,1026,182,235],[121,942,126,183],[35,322,148,208]];
 fringe.forEach(([x,y,w,h],i)=>birch('birch'+i,x,y,w,h,i));
 let n=fringe.length;
 for(let row=0;row<2;row++){
  for(let x=13;x<1260;x+=row?68:50){
   if((x>342&&x<449)||(x>1160&&row))continue;
   const a=x+Math.sin(x)*15,y=(row?(x>428&&x<743?79:143):59)+Math.cos(x*.29)*16-(x>1090?32:0);
   birch('north'+n,a,y,144+Math.sin(x*.7)*16,165+Math.sin(x)*26,n++)
  }
 }

 villageObjects.sort((a,b)=>a.y-b.y)
}
