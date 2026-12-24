// Scenery is permanent. People, props and interaction points follow the same schedule.
const wheatView=new Image(),stoneView=new Image(),merchantArt=new Image(),stallArt=new Image(),crowdArt=new Image();
wheatView.src='wheat.png';stoneView.src='stone.png';merchantArt.src='farmers.png';stallArt.src='stand.png';crowdArt.src='crowd.png';
const vendorArt=new Image();vendorArt.src='vendors.png';
const tradeArt=[vendorArt,wheatView,stoneView,merchantArt,stallArt,crowdArt];
const squareRoads=roadNetwork(1672,941,[
 [111,175,675,1495,675],[53,235,804,1465,804],
 [80,188,644,1470,644],[72,166,552,166,640],[64,1496,478,1496,645],
 [74,606,468,1030,468],[84,612,552,1042,552]
]);
const farmStops=prepare([
 ['lan','兰婶',404,633,404,286,235,306,570,580],
 ['he','何大爷',1264,640,1264,282,1100,291,1424,585],
 ['owner','我的摊位',836,660,836,454,660,446,1012,579],
 ['back','返回桥头',146,600,112,614,0,562,208,652]
]);
const localExtras=prepare([
 ['lan','兰婶',311,748,310,670,196,695,422,941],
 ['he','何大爷',1345,750,1345,665,1240,695,1451,941],
 ['owner','我的摊位',836,740,836,811,675,797,997,941]
]);
const countyStops=prepare([
 ['toys','风筝摊',275,654,146,355,12,278,276,542],
 ['fruit','鲜果摊',1487,675,1510,328,1384,245,1655,546]
]);
function marketPlaces(){
 const fair=onFair(),own=unlocked();
 const visible=p=>p.id==='owner'?own&&(fair||!away()):p.id==='back'||fair||(!today()&&farmers.some(f=>f.home===trip.scene&&p.id===f.id));
 return away()?farmStops.filter(visible).concat(fair?countyStops:[]):destinations.market.concat(localExtras.filter(visible))
}
function farmerSprite(idx,x,y,size,selling){
 const s=size/600;
 disk(x,y,86*s*2,'#64370f45',25*s);
 c.drawImage(merchantArt,idx*627,0,627,658,x-307*s,y-640*s+Math.round(Math.sin(time*2+idx)*1.5),627*s,658*s);
 if(!selling)return;
 const scale=size/770;
 disk(x+4,y+35,282*scale,'#62381555',31*scale);
 c.drawImage(merchantArt,idx*627,665,627,589,x-309*scale,y+36-535*scale,627*scale,589*scale)
}
function ownSprite(x,y,width,level=biz.level){
 const s=width/724;
 disk(x+6,y-1,width*.42,'#64370f55',width*.061);
 c.drawImage(stallArt,level*724,0,724,724,x-width/2,y-670*s,width,width);
 if(biz.sketch===1)drawSketch(x-width*.29,y-width*.2,width/310)
}
function crowdSprite(i,x,y,size,flip=false){
 c.save();
 if(y>900)c.globalAlpha=.38+.62*clamp(Math.max(Math.abs(hero.x-x)-size*.44,y-size*.91-hero.y)/39,0,1);
 c.translate(x,y+(i===4||i===5?0:Math.round(Math.sin(time*1.6+i*5)*1.4)));if(flip)c.scale(-1,1);
 disk(0,i===4||i===5?-27:i===6?-5:-14,size*.46,'#492a1444',size*.07);
 c.drawImage(i>=4?vendorArt:crowdArt,(i%2)*627,Math.floor(i%4/2)*627,627,627,-size/2,-size,size,size);c.restore()
}
function marketBackground(){
 c.drawImage(away()?(trip.scene==='wheat'?wheatView:stoneView):stalls,0,0,W,H);
 if(!away()){
  const off=residentArt[3];
  if(!onDuty(5))c.drawImage(off,836,312,435,153,836,312,435,153);
  if(!onDuty(6))c.drawImage(off,289,315,377,149,289,315,377,149)
 }
 if(!away())return;
 const fair=onFair();
 if(fair){
  const wheat=trip.scene==='wheat';
  crowdSprite(4,145,555,285);crowdSprite(5,1515,551,289,true);
  crowdSprite(wheat?6:3,585,511,192);crowdSprite(wheat?7:2,1080,493,198,true);
  if(unlocked())ownSprite(836,567,310)
 }
 for(const [i,f] of farmers.entries()){
  const p=spot(f.id);if(!p)continue;
  farmerSprite(i,p.ax,fair?528:534,fair?236:214,fair)
 }
}
// Keep the middle lane legible even when walking right against the lower edge.
function inFront(x,radius,top,draw){
 c.save();
 const d=Math.max(Math.abs(x-hero.x)-radius,top-hero.y);
 if(d<23)c.globalAlpha=.44+.56*clamp(d/23,0,1);
 draw();c.restore()
}
function foregroundMarket(){
 if(!away()&&unlocked())inFront(836,144,ownerSign()+31,()=>ownSprite(836,927,biz.level===2?262:335));
 if(!onFair())return;
 if(!away()){
  inFront(311,53,726,()=>farmerSprite(0,311,909,239,true));inFront(1345,53,720,()=>farmerSprite(1,1345,909,237,true));
  crowdSprite(1,79,1003,256);crowdSprite(7,532,977,258);
  crowdSprite(0,1117,1004,257,true);crowdSprite(2,1563,988,250)
 }else{
  if(trip.scene==='stone'){
   crowdSprite(6,132,1009,308);crowdSprite(1,467,1010,299);
   crowdSprite(7,1118,976,273);crowdSprite(0,1503,1023,321);
   crowdSprite(3,746,1085,279,true);return
  }
  crowdSprite(0,125,1010,300);
  crowdSprite(2,449,971,271);
  crowdSprite(1,1196,1005,290,true);
  crowdSprite(3,1528,995,295);
  crowdSprite(0,822,1073,275,true)
 }
}
function labelCoversHero(x,y){
 return trip.scene!=='town'&&Math.abs(x-hero.x)<111&&y>hero.y-190&&y<hero.y+24
}
function marketLabels(){
 if(sheet||dialog||quiet||overview)return;
 const aim=heading||hover||tripAim();
 for(const p of places()){
  if(p===aim||!['back','owner','lan','he'].includes(p.id))continue;
  if(p.id==='back'&&!away())continue;
  const y=p.id==='owner'?ownerSign():p.ay-26;
  if(!labelCoversHero(p.ax,y)||p.id==='back')ribbon(p.ax,y,localLabel(p),false,p)
 }
}
function ownerSign(){return (away()?567:927)-[113,183,260][biz.level]}
