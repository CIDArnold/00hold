// The internal scene "town" is the original village. Keep its saved coordinates.
const roomArt=new Image();
roomArt.src='parents-room.png';lifeArt.push(roomArt);
const districtEntry={room:[835,739],township:[321,711]};
const districtRoads={
 room:roadNetwork(1672,941,[[170,365,654,1360,654],[95,834,782,844,451],[55,1392,692,1540,611],[74,520,801,1370,805],[60,235,785,544,799]]),
 township:roadNetwork(1672,941,[[149,195,705,1470,705],[56,348,654,348,548],[56,1175,670,1175,549]])
};
const districtStops={
 room:prepare([
  ['desk','妈妈的书桌',446,515,463,213,63,60,671,450],
  ['photo','结婚照',797,480,724,148,672,13,787,204],
  ['ledger','账本',1053,510,1065,184,1020,188,1128,395],
  ['phone','电话',1180,514,1193,150,1129,180,1254,395],
  ['tv','电视',1443,609,1523,166,1418,149,1657,501],
  ['exit','回到村里',835,869,836,873,608,814,1071,941]
 ]),
 township:prepare([
  ['school','幼儿园',348,535,358,267,33,104,653,494],
  ['shop','小铺',775,600,774,273,654,195,950,511],
  ['factory','爸爸的小酒厂',1175,548,1201,256,951,94,1660,378],
  ['jars','酒坛',1462,608,1477,360,1328,379,1669,552],
  ['exit','搭车回村',172,690,132,526,48,505,224,727]
 ])
};
function inDistrict(){return trip.scene==='room'||trip.scene==='township'}
function enterDistrict(scene){changeScene(scene,...districtEntry[scene],2)}
function districtPlaces(){
 const room=trip.scene==='room';
 const result=[];
 for(const kin of [2,3]){
  if(familyScene(kin)!==trip.scene)continue;
  const [ax,fy,h,side]=kin===3?[644,551,240,1]:room?[1321,566,255,-1]:[1014,556,167,1];
  result.push({kin,id:'kin'+kin,label:familyNames[kin],ax,fy,h,ay:fy-h-31,x:ax+side*h*.47,y:fy+25,l:ax-h*.26,t:fy-h,r:ax+h*.26,b:fy})
 }
 return result.concat(districtStops[trip.scene])
}
function visitDistrict(o){
 if(o.id==='exit'){
  if(trip.scene==='room')changeScene('town',1186,479);
  else changeScene('town',250,935,2);
  return
 }
 if(o.kin!=null){meetFamily(o.kin);return}
 if(o.id==='school'){
  const seen=trip.visits.includes('school');
  if(!seen){trip.visits.push('school');saveGarden()}
  talk(seen?'road.schoolAgain':'road.school');return
 }
 talk('house.'+o.id)
}
function drawDistrict(){
 const room=trip.scene==='room',all=districtPlaces();
 c.save();
 if(room)c.drawImage(roomArt,0,0,W,H);else drawTownship();
 if(path.length&&!quiet&&!dialog&&!sheet){
  c.save();c.setLineDash([2,16]);c.lineCap='round';
  line([[hero.x,hero.y],...path.map(p=>[p.x,p.y])],'#fff5bc',6);c.restore()
 }
 const actors=all.filter(o=>o.kin!=null);
 actors.push({fy:hero.y});
 for(const p of actors.sort((a,b)=>a.fy-b.fy)){
  if(p.kin==null){traveler();continue}
  const h=p.h+Math.sin(time*2+p.kin)*1.4;
  c.save();c.translate(p.ax,p.fy);disk(6,0,h*.21,'#42271265',h*.04);
  if(p.kin===3)drawMother(c,biz.life.outfit,h);else drawFather(c,h);
  c.restore()
 }
 if(!room)eveningLight();
 c.restore();
 if(quiet||sheet)return;
 if(dialog){hud();return}
 const near=closest(),focus=heading||hover||near;
 for(const o of all){
  if(o.id==='factory'&&focus?.id!==o.id)continue;
  if(room&&['tv','ledger','phone','photo'].includes(o.id)&&focus?.id!==o.id)continue;
  ribbon(o.ax,o.ay,o.label,focus?.id===o.id,o)
 }
 panel(35,34,396,105,'#202a20ee');sun(75,68);text(room?'爸妈家':'镇上',111,68,27,'#fff1cc','left',700);
 text(villageTime()+'  ·  第 '+calendar()+' 天',412,69,21,'#e2d4b8','right');
 const meal=currentMeal();
 text(meal?'爸妈回去吃'+meal.label+'了':room?(familyScene(3)?'窗边有妈妈的书桌':'爸妈已经歇下了'):familyScene(2)==='township'?'爸爸在酒厂门口':'爸爸下班了',58,111,23);
 const tip=heading?'去'+heading.label:toast&&toast.until>time?toast.text:near?'E　'+near.label:'点人或物件看看　·　E 去出口';
 const w=tip.length*24+54,ty=room?782:882;
 panel((W-w)/2,ty-28,w,56,'#211c15df');text(tip,W/2,ty,23,'#fff7da','center')
}

// Draw individual pieces of the existing scenery atlas, clipped at roof and wall edges.
function sceneryTile(img,x,y,w,h,dx,dy,dw,dh,outline,ctx=c){
 ctx.save();ctx.translate(dx,dy);ctx.scale(dw/w,dh/h);ctx.translate(-x,-y);
 ctx.beginPath();outline.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.clip();
 ctx.drawImage(img,0,0);ctx.restore()
}
function drawVillageHome(ctx=c){
 const tile=(...args)=>sceneryTile(...args,ctx);
 ctx.save();ctx.imageSmoothingEnabled=true;
 tile(landscape,13,10,362,128,1030,210,329,123,[
 [13,128],[19,105],[12,94],[20,90],[15,85],[26,72],[24,58],[42,59],[68,70],[99,52],[118,60],[142,40],[151,45],[166,29],[215,30],[257,23],[287,36],[313,43],[346,33],[373,66],[369,111],[340,120],[279,132],[218,133],[149,125],[68,130]
 ]);
 tile(stoneView,840,0,740,380,982,235,425,244,[
 [841,242],[851,221],[864,212],[875,175],[891,137],[985,134],[1015,144],[1048,135],[1062,90],[1115,103],[1288,101],[1296,63],[1342,72],[1356,34],[1466,42],[1559,32],[1564,85],[1578,98],[1547,113],[1574,145],[1555,160],[1577,172],[1546,192],[1542,220],[1524,231],[1515,258],[1557,258],[1577,315],[1559,354],[1497,369],[1420,370],[1354,380],[1262,374],[1236,389],[1148,381],[1115,372],[1039,371],[954,360],[898,361],[852,346]
 ]);
 ctx.restore()
}
function drawTownship(){
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(stoneView,0,360,1672,581,0,389,1672,552);
 c.drawImage(landscape,20,0,951,174,0,0,W,318);
 c.drawImage(landscape,18,29,320,148,0,120,559,326);
 // Kindergarten gate opens directly into the lane.
 sceneryTile(landscape,988,201,406,288,-14,11,742,505,[
 [987,343],[1013,331],[1019,304],[1042,301],[1050,303],[1063,258],[1074,263],[1324,261],[1334,257],[1344,279],[1367,268],[1376,246],[1396,247],[1396,458],[1376,477],[1331,470],[1304,486],[1247,476],[1221,480],[1196,485],[1157,481],[1123,471],[1090,481],[1044,475],[1027,484],[985,477]
 ]);
 // A red brick workshop, loading doors, and the little shop between buildings.
 sceneryTile(yard,312,40,1234,447,897,85,792,420,[
 [300,211],[341,189],[359,144],[429,156],[441,63],[602,70],[708,65],[721,41],[774,42],[791,70],[1215,67],[1253,54],[1269,124],[1564,116],[1563,445],[1433,446],[1300,460],[1211,455],[1123,466],[981,465],[896,480],[726,480],[595,455],[294,458]
 ]);
 sceneryTile(landscape,55,480,282,213,567,175,430,345,[
 [50,552],[70,531],[94,525],[123,483],[164,503],[285,503],[303,500],[322,493],[341,527],[334,617],[346,661],[313,681],[250,687],[215,681],[169,689],[123,686],[92,679],[62,689],[46,661]
 ]);
 c.save();c.translate(1230,277);
 rect(-121,-19,246,45,'#281e18');rect(-119,-18,241,40,'#8a3523');rect(-116,-16,235,36,'#593425');
 text('槐  湾  酒  厂',2,2,25,'#ffdb87','center',700);c.restore();
 for(const [x,y,s] of [[1390,466,1],[1467,469,1],[1541,468,1],[1615,466,1],[1440,526,1.12],[1528,528,1.12],[1614,528,1.12]]){
  disk(x+14,y-3,48*s,'#38201a66',11*s);
  sceneryTile(roomArt,1279,161,63,86,x-35*s,y-92*s,70*s,94*s,[
   [1290,165],[1308,161],[1328,165],[1330,176],[1340,182],[1336,191],[1340,202],[1332,240],[1325,245],[1308,247],[1291,243],[1284,234],[1280,198],[1286,190],[1278,186],[1291,175]
  ])
 }
 for(const [x,y] of [[1066,466],[1122,467],[1093,508]]){
  disk(x+4,y,41,'#56281462',9);
  sceneryTile(roomArt,1341,132,69,62,x-31,y-58,63,58,[[1341,132],[1402,132],[1409,149],[1409,194],[1343,194]])
 }
 // Tree bases remain outside the central walking lane.
 for(const [x,y,size,kind,variant] of [[-23,511,302,2,1],[499,493,205,1,0],[966,502,177,2,0],[-40,1035,338,3,1],[1709,1064,416,2,2]]){
  disk(x+15,y-6,size*.27,'#633b255e',size*.048);
  c.drawImage(treeSheet,444*variant,476*kind,444,476,x-size*.47,y-size*.934,size*.934,size)
 }
 line([[1350,547],[1666,547]],'#efdf9b',6);
 disk(147,681,63,'#56362366',9);
 rect(124,551,14,133,'#403b2a');rect(126,551,6,130,'#a39772');
 panel(74,566,115,78,'#e0d098','#614228');
 rect(78,570,107,29,'#275049');text('汽车站',131,585,20,'#f9edb9','center',700);
 text('槐湾村',132,620,22,'#624125','center',700);
 c.restore()
}
