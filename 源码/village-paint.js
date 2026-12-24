// The village meadows are assembled out of little patches of the grass
// alongside the brook. Keep the banks and bridge decks in their old positions.
function paintMeadow(g){
 const rnd=villageRandom(1857);
 g.drawImage(landscape,0,0);
 const patches=[[597,939],[664,980],[636,903],[1077,1031],[967,1025],[1239,1040],[1366,1030],[934,1024],[944,1034],[630,1038],[1122,1058],[1038,1042]];
 const stamps=patches.map(([x,y])=>{
  const stamp=document.createElement('canvas');stamp.width=100;stamp.height=54;
  const t=stamp.getContext('2d');t.drawImage(landscape,x-50,y-27,100,54,0,0,100,54);
  t.globalCompositeOperation='destination-in';t.scale(50,27);
  const edge=t.createRadialGradient(1,1,0,1,1,1);
  edge.addColorStop(0,'#000');edge.addColorStop(.54,'#000');edge.addColorStop(1,'#0000');
  t.fillStyle=edge;t.fillRect(0,0,2,2);return stamp
 });
 const mask=document.createElement('canvas');mask.width=1448;mask.height=1086;
 const m=mask.getContext('2d');m.fillStyle='#000';
 function pasture(outline){m.fill(new Path2D(outline))}
 pasture('M-40 -40H1391L1321 77 1236 124 1167 176 1083 203 997 244 953 305 922 356 887 400 801 459 662 465 543 461 529 453 438 475 333 459 320 472 150 479 0 492H-40Z');
 pasture('M-40 450L205 470 355 488 432 520 396 607 356 656 293 677 120 689 0 704H-40Z');
 pasture('M-40 776L116 778 198 728 264 740 291 822 250 873 142 979 73 1075H-40Z');
 pasture('M371 913L437 796 539 818 596 910 582 953 522 1028 396 1036Z');
 pasture('M1500 8L1403 56 1325 117 1277 155 1231 180 1171 230 1110 264 1067 262 978 353 968 428 955 463 1013 511 1129 493 1190 504 943 562 910 623 944 759 1035 779 1180 809 1348 798 1500 849Z');
 pasture('M1055 808L1120 817 1152 884 1070 902Z M1406 805L1390 836 1410 878 1377 960 1465 962 1468 799Z');
 pasture('M420 568L495 432 627 406 769 401 808 462 865 587 825 644 707 643 610 663 519 670 498 647 538 627 547 588 515 583 463 609Z');
 // A broad feather on meadow boundaries avoids geometric seams. Random
 // stamp spacing keeps sunlit grass from forming repeating horizontal bands.
 const turf=document.createElement('canvas');turf.width=1448;turf.height=1086;
 const p=turf.getContext('2d');p.fillStyle='#7b9130';p.fillRect(0,0,1448,1086);
 for(let y=-25;y<1130;y+=12)for(let x=-35;x<1500;x+=25){
  const tex=stamps[Math.floor(rnd()*stamps.length)];
  p.save();p.translate(x+rnd()*25,y+rnd()*19);if(rnd()<.5)p.scale(-1,1);
  p.drawImage(tex,-54,-30,95+rnd()*27,51+rnd()*16);p.restore()
 }
 p.globalCompositeOperation='destination-in';p.filter='blur(5px)';p.drawImage(mask,0,0);
 // Avoid bleed from the old border.
 p.filter='none';p.globalCompositeOperation='source-over';
 g.drawImage(turf,0,0);g.drawImage(turf,0,0);g.drawImage(turf,0,0);
 // Hand-painted banks meet the original channel where it emerges from shade.
 const stream=document.createElement('canvas');stream.width=1448;stream.height=1086;
 const s=stream.getContext('2d');
 const water=document.createElement('canvas');water.width=356;water.height=355;
 const surface=water.getContext('2d'),waves=villageRandom(12641);
 surface.fillStyle='#286475';surface.fillRect(0,0,water.width,water.height);
 // Vary the ripple lengths, direction and spacing across the whole reach.
 for(let j=0;j<17000;j++){
  const x=waves()*360-3,y=waves()*355,w=.5+waves()**2*12;
  surface.fillStyle=['#1136473d','#1f4f604b','#33939247','#7eb5af40','#2d7a8148'][j%5];
  surface.fillRect(x,y,w,1+waves()*2);
  if(waves()<.036){
   surface.fillStyle='#b6e1d7ad';surface.fillRect(x,y,w*.51,1.03);
   surface.fillStyle='#fffbe0';surface.fillRect(x+1,y-.3,1.4,1.2)
  }
 }
 const fill=s.createPattern(water,'repeat');
 const arms=[
  [40,93,758,149,766,220,766,264,761,303,749,337,729],
  [51,1333,902,1383,884,1411,873,1485,850],
  [41,938,378,959,330,990,300,1022,278,1075,250,1124,230,1180,207,1228,173,1272,139,1314,114],
  [42,463,631,501,599,552,576,608,545,671,534,728,520,760,523],
  [58,871,446,817,479,786,492,749,532,749,561,766,611,766,703]
 ];
 function oval(x,y,a,b,colour){
  s.beginPath();s.ellipse(x,y,a,b,0,0,Math.PI*2);s.fillStyle=colour;s.fill()
 }
 s.lineCap='butt';s.lineJoin='round';
 for(const [w,col] of [[13,'#516829'],[6,'#453e2b'],[1,fill]])for(const [width,...pts] of arms){
  s.beginPath();for(let j=0;j<pts.length;j+=2)s.lineTo(pts[j],pts[j+1]);
  s.lineWidth=width+w;s.strokeStyle=col;s.stroke()
 }
 for(const [width,...pts] of arms){
  for(let j=2;j<pts.length;j+=2){
   const x=pts[j-2],y=pts[j-1],dx=pts[j]-x,dy=pts[j+1]-y,L=Math.hypot(dx,dy);
   for(let i=0;i<L*2.1;i++){
    const z=rnd(),r=(rnd()-.5)*width,u=x+dx*z+dy*r/L,v=y+dy*z-dx*r/L;
    oval(u,v,rnd()*3+.3,rnd()*.65+.1,rnd()<.5?'#95e7e958':'#17384440')
   }
   for(const k of [-1,1])for(let i=0;i<L;i+=1+rnd()*4){
    const off=k*(width/2+1+rnd()*5);
    const u=x+(dx*i+dy*off)/L,v=y+(dy*i-dx*off)/L;
    if(width===58&&k===-1&&v>488&&v<546||width===42&&u>716)continue;
    const r=1+rnd()*4;
    oval(u,v,r*1.75,r,'#384525');oval(u-.5,v-1,r*1.36,r*.72,'#6c6249');
    if(rnd()<.3){
     const a=rnd()*6+2;oval(u,v,a*1.3,a,'#373636');
     oval(u-.5,v-1,a*1.15,a*.8,'#806658');oval(u-1,v-2,a*.91,a*.61,'#b99d80');oval(u-2,v-4,a*.59,a*.2,'#f3dda6')
    }
    const x1=u+k*dy*6/L,y1=v-k*dx*6/L;
    for(let n=0;n<9;n++){
     const a=x1+rnd()*10-5,b=y1+rnd()*6;
     const tx=a+rnd()*4-2,ty=b-rnd()*12-2;
     s.beginPath();s.moveTo(a,b);s.lineTo(tx,ty);s.lineWidth=1.8;
     s.strokeStyle=['#435822','#708526','#96a233','#cac545'][n%4];s.stroke();
     if(rnd()<.24)oval(tx,ty,1,.66,'#f4e588')
    }
   }
  }
 }
 // Feather all joins into the existing channels, including the old bridge.
 s.globalCompositeOperation='destination-out';
 for(const [x,y,r] of [[93,758,44],[337,729,36],[938,378,32],[1333,902,52],[463,630,54],[870,446,62],[766,703,48],[1314,114,57]]){
  const grad=s.createRadialGradient(x,y,r*.55,x,y,r);
  grad.addColorStop(0,'#000');grad.addColorStop(1,'#0000');s.fillStyle=grad;s.fillRect(x-r,y-r,r*2,r*2)
 }
 g.drawImage(stream,0,0);
 // Irregular clumps on the verges soften the transition to the path.
 for(const [x,y,count] of [[329,513,52],[183,456,26],[430,452,35],[797,459,17],[987,481,42],[1264,486,40],[1317,707,16],[714,670,12],[847,659,11],[581,663,19],[338,660,21],[366,355,28],[1310,824,25],[442,962,44],[110,784,41],[39,688,52],[684,155,6],[820,570,31],[1385,701,36],[103,246,48],[342,139,43],[870,363,26]]){
  for(let n=0;n<count;n++){
   const a=x+rnd()*60-30,b=y+rnd()*20-10;
   for(let i=-1;i<=1;i++){
    const u=a+i*rnd()*4,v=b-3-rnd()*9;
    g.lineWidth=1.6;g.strokeStyle=i<0?'#abb639':i>0?'#587129':'#849323';
    g.beginPath();g.moveTo(a,b);g.lineTo(u,v);g.stroke();
    if(rnd()<.36){g.fillStyle=rnd()<.5?'#ffe985':'#fff5c4';g.fillRect(u-1,v-1,2.4,1.8)}
   }
  }
 }

}

function villageJoinery(g){
 // The house is the same facade the player sees inside the yard. Leave
 // the roof line, gate, sign and yard perimeter in their original positions.
 sceneryTile(yard,442,223,816,224,450,277,240,68.6,[
  [442,234],[708,234],[712,243],[920,243],[928,234],[1258,234],[1258,439],
  [1084,443],[1021,439],[995,463],[923,462],[909,447],[897,481],[744,481],
  [741,451],[713,446],[651,453],[548,448],[522,443],[442,445]
 ],g);
 // Roof courses, stacked logs and pump are separate so the chimney and
 // water handle still meet the exact silhouettes in the overview.
 sceneryTile(yard,953,70,293,153,448,215,102,62,[
  [953,72],[1200,69],[1246,69],[1246,225],[953,224]
 ],g);
 sceneryTile(yard,746,70,518,153,550,215,142,62,[
  [745,69],[1212,71],[1250,58],[1280,214],[1264,225],[745,225]
 ],g);
 sceneryTile(yard,723,48,47,84,540.4,200.4,17,43,[
  [724,48],[770,48],[770,131],[724,131]
 ],g);
 sceneryTile(yard,1265,123,293,313,691,236,82,93,[
  [1265,127],[1504,123],[1552,116],[1570,241],[1554,246],[1552,424],[1266,438]
 ],g);
 sceneryTile(yard,845,491,149,161,604,351,51,48,[
  [839,571],[874,566],[869,525],[897,503],[922,484],[951,486],[970,507],
  [1002,573],[1005,616],[987,619],[978,649],[947,652],[902,649],[864,657],[838,644]
 ],g);
 for(const x of [509,573]){
  sceneryTile(yard,508,683,57,192,x,382,15,52,[
   [510,686],[554,684],[563,699],[562,872],[512,874],[508,744]
  ],g)
 }
 villageDetails(g)
}
function villageDetails(g){
 function stroke(points,color,width){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 for(const [l,t,r,b] of [[106,400,134,425],[241,345,272,374],[1055,628,1087,652],[102,597,139,630]]){
  stroke([[l,t],[r,t],[r,b]],'#351f1b86',.68);
  stroke([[l,t],[l,b],[r,b]],'#ffde9e96',.64)
 }
 // Bike outside the shop: wire spokes catch the same warm light as the rim.
 for(const [x,y] of [[96,660],[136,660]]){
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8;
   stroke([[x,y],[x+Math.cos(a)*10.2,y+Math.sin(a)*10.7]],j%2?'#ffedb891':'#442a22a8',.4)
  }
  g.beginPath();g.arc(x,y,1.16,0,Math.PI*2);g.fillStyle='#ebcc99';g.fill()
 }
 // Awning hems and seams follow the original canvas folds.
 stroke([[961,685],[1004,694],[1043,701],[1092,672]],'#7141288c',.66);
 stroke([[1114,701],[1157,714],[1192,715],[1229,690]],'#fff0cfab',.76)
}

function villageRoofs(g){
 // Each row is projected between the two ends of the ridge and the eaves.
 // Leave the gable, caps and shop awning in their original silhouettes.
 for(const [a,b,top,l,r,base] of [[158,286,285,172,298,334],[154,293,509,166,307,563],[1049,1207,561,1035,1188,614]]){
  const k=g.getTransform().a;
  for(let i=0;i<(base-top)*k;i++){
   const v=i/((base-top)*k),x=a+(l-a)*v,right=b+(r-b)*v;
   g.drawImage(yard,786,88+v*121,445,121/((base-top)*k),x,top+i/k,right-x,1/k+.08)
  }
 }
}


// Master dimensions here and in village-objects are world units at 3 texels/pixel.
function preparedSprites(){
 const a=document.createElement('canvas');a.width=1448*3;a.height=1086*3;
 const g=a.getContext('2d');g.scale(3,3);g.imageSmoothingQuality='high';
 const b=document.createElement('canvas');b.width=1448;b.height=1086;
 const p=b.getContext('2d');p.drawImage(landscape,0,0);
 const data=p.getImageData(0,0,1448,1086).data;
 terrainLighting(data,1448,1086);
 villageSampler(g,data,1448,1086,3)(0,1086);
 villageJoinery(g);villageRoofs(g);
 // Individually stepped brick courses, lintels, window panes and mortar.
 function windowAt(x,y,w,h){
  g.drawImage(yard,507,247,139,109,x,y,w,h)
 }
 for(const [x,y,w,h] of [[241,344,31,31],[105,399,30,29],[101,597,39,34],[1055,629,32,26]]){
  windowAt(x,y,w,h)
 }
 const rnd=villageRandom(1830);
 for(const [x,y,w,h] of [[79,393,24,42],[135,392,25,44],[229,379,61,9],[80,577,72,17],[1297,627,32,29],[1035,621,86,6],[1196,647,83,27]]){
  for(let j=0;j<h;j+=3.3)for(let i=(j%6.6<3?1:4);i<w-5;i+=8){
   g.fillStyle=rnd()>.5?'#ffca8266':'#66260e48';g.fillRect(x+i,y+j,6.8,2.3);
   g.fillStyle='#ffdeaa60';g.fillRect(x+i,y+j,7,.43)
  }
 }
 return a
}
function drawBuildings(source,homes){
 const out=document.createElement('canvas');out.width=460*3;out.height=(homes?526:775)*3;
 const g=out.getContext('2d');g.scale(3,3);g.imageSmoothingQuality='high';
 function piece(x,y,dest,shape,finish){
  g.save();g.translate(-x,dest-y);g.clip(new Path2D(shape));
  g.drawImage(source,0,0,1448,1086);
  if(finish)finish(g);
  g.restore()
 }
 if(homes){
  piece(359,197,0,'M371 296L438 212 537 214 539 199 558 199 558 214 680 214 688 209 696 235 774 234 807 435 794 439 777 436 742 441 682 437 635 441 597 436 570 439 553 446 527 440 509 445 475 439 437 445 399 440 368 434 365 411 370 381 382 348 392 310 371 306Z');
  g.save();g.translate(-977,260-230);g.clip(new Path2D("M981 446L988 365 1008 328 1081 330 1108 294 1120 300 1238 301 1245 281 1274 284 1285 264 1388 263 1394 258 1407 293 1394 403 1415 460 1326 472 1213 473 1208 479 1166 479 1158 473 1001 466Z"));
  drawVillageHome(g);g.restore()
 }else{
  piece(53,266,0,'M57 378L112 302 149 273 288 274 294 268 304 335 296 338 296 378 323 366 325 447 315 446 313 389 287 414 251 423 226 411 225 445 211 445 204 454 179 449 175 455 141 452 120 461 81 454 72 451 70 392Z');
  piece(49,478,203,'M57 568L120 485 130 481 154 494 285 501 298 497 311 562 328 597 319 601 319 660 310 661 312 673 281 670 260 665 231 669 215 677 170 675 145 671 131 674 101 674 89 670 72 665 67 655 64 584Z');
  piece(1018,521,411,'M1026 617L1042 550 1051 555 1195 555 1248 525 1343 600 1339 617 1366 638 1356 657 1356 709 1348 715 1312 711 1296 705 1242 714 1212 709 1150 706 1112 710 1030 701Z',g=>{
   // Rebuild the whole facade behind the canopies using the market's own
   // doorway and lintel plus brick courses from the family house.
   for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    g.drawImage(yard,930,265,80,62,1027+i*27,619+j*20,27,20)
   }
   g.drawImage(yard,947,399,59,26,1027,697,267,11);
   const side=new Path2D('M1194 629L1244 592 1295 627V700H1194Z');
   g.save();g.clip(side);
   for(let i=0;i<4;i++)for(let j=0;j<5;j++)g.drawImage(yard,934,261,76,60,1194+26*i,589+j*22,26,22);
   g.restore();
   g.fillStyle='#23141170';g.fillRect(1028,619,164,6);
   g.fillStyle='#4419163d';g.fillRect(1187,620,8,79);
   sceneryTile(yard,1198,689,281,204,1194,648,95,69,[[1198,798],[1224,741],[1271,726],[1293,700],[1338,686],[1401,691],[1457,740],[1479,805],[1404,832],[1375,885],[1342,893],[1335,832],[1234,820]],g);
   g.drawImage(marketArt,730,176,92,241,1115,619,48,90);
   g.drawImage(yard,507,247,139,109,1054,627,34,31);
   g.drawImage(yard,507,247,139,109,1168,629,27,27);
   g.drawImage(marketArt,1345,235,102,131,1302,656,39,50)
  });
  // The canopies, poles and vegetable tables have true openings between
  // them. The shop wall remains visible through the market, even at dusk.
  function booth(x,y,w,h,sx,sy,sw,sh,path){
   g.save();g.translate(x,614+y);g.scale(w/sw,h/sh);g.translate(-sx,-sy);
   g.clip(new Path2D(path));g.drawImage(marketArt,0,0);g.restore()
  }
  booth(6,2,164,123,188,196,526,375,'M242 289L253 278 287 209 307 202 318 214Q495 240 687 210L698 199 712 208 700 285 682 289 688 541 670 551 630 553 623 539 617 539 617 551 354 551 354 539 324 539 314 559 259 563 238 550 239 505 199 509 193 490 194 423 213 412 254 411 253 301Z M272 298L274 449 294 447 297 425 315 419 333 396 374 389 406 409 435 416 461 425 486 411 515 416 535 426 557 402 584 390 615 404 629 395 662 404 659 303 588 298 544 313 469 309 410 308 351 311Z');
  booth(169,20,139,126,794,196,505,374,'M804 287L827 214 842 202Q1050 236 1230 206L1247 199 1289 282 1282 299 1281 510 1287 551 1265 561 1233 558 1221 552 1218 535 1206 550 881 552 878 543 816 544 810 521 813 295Z M831 301L831 448 848 447 862 423 882 398 906 390 942 396 975 428 987 442 994 421 1045 422 1054 408 1048 387 1057 379 1097 379 1105 390 1091 413 1103 426 1126 410 1157 406 1180 396 1209 379 1234 386 1257 426 1255 302 1191 310 1072 314 981 318 941 307 857 307Z');
  booth(305,76,116,80,1328,356,323,217,'M1335 515L1347 477 1369 471 1356 444 1374 422 1355 388 1363 368 1377 371 1381 391 1374 397 1395 411 1414 411 1418 372 1434 360 1491 374 1508 388 1573 377 1638 398 1641 467 1601 480 1607 498 1591 523 1571 536 1550 531 1541 508 1426 530 1399 515 1392 541 1375 565 1354 567 1336 549Z M1423 418L1430 374 1487 386 1495 397 1440 406Z');
 }
 return out
}

function drawOrchard(source){
 const out=document.createElement('canvas');out.width=1230;out.height=2160;
 const g=out.getContext('2d');g.scale(3,3);
 function crown(x,y,dx,dy,outline,leafY){
  const rnd=villageRandom(x*732+y);
  const path=new Path2D(outline);
  g.save();g.translate(dx-x,dy-y);
  g.save();g.clip(path);g.drawImage(source,0,0,1448,1086);g.restore();
  // Finely serrate the light-facing edge, picking up the local colour of
  // each branch. Forks and root flares retain the original silhouette.
  g.save();g.resetTransform();g.lineWidth=6;
  const points=[];for(let v=y;v<leafY;v+=2)for(let u=x;u<x+(x===456?390:x===245?230:199);u+=2){
   if(g.isPointInStroke(path,u,v)&&g.isPointInPath(path,u,v)&&!(x===456&&v>571&&u>538&&u<634))points.push([u,v])
  }
  g.restore();
  for(const [u,v] of points){
   const w=1+rnd()*2.7;g.save();g.beginPath();g.ellipse(u,v,w,1+rnd()*1.4,rnd()*3,0,Math.PI*2);g.clip();
   g.drawImage(source,(u-1)*3,(v-1)*3,6,6,u-4,v-4,8,8);g.restore()
  }
  for(const [u,v] of points){
   if(rnd()<.28||u>x+230&&x===245||x===809&&u>971)continue;
   const col=v<y+75?['#b5bc34','#f9e768','#638129']:['#1e3b1b','#768b21','#abb637'];
   for(let j=0;j<3;j++){
    const a=u+rnd()*8-4,b=v+rnd()*8-4;
    g.beginPath();g.ellipse(a,b,.5+rnd()*1.42,.48+rnd()*.75,rnd()*3,0,Math.PI*2);
    g.fillStyle=col[j];g.fill()
   }
  }
  g.save();g.clip(path);
  for(let i=0;i<4600;i++){
   const u=x+rnd()*(x===456?397:197),v=y+rnd()*(leafY-y);
   g.fillStyle=rnd()<.5?'#ffe88137':'#071e172a';g.fillRect(u,v,.56+rnd()*1.26,.58+rnd()*.55)
  }
  g.restore();
  if(x===456){
   // White racemes drape below the edge of the crown, in front of the brook.
   for(const [u,v,len] of [[492,533,39],[519,554,37],[541,534,35],[567,536,24],[644,553,45],[665,578,51],[681,569,43],[697,565,45],[721,550,42],[747,556,51],[763,546,44],[779,551,39],[797,552,42],[821,552,36]]){
    for(let n=0;n<3;n++){
     const top=v-5+rnd()*11,px=u+rnd()*13-7,L=len*(.56+rnd()*.49);
     for(let j=0;j<L;j+=2.4){
      const center=px+Math.sin(j*.18+n)*2+(rnd()-.5)*3,rad=2.6-1.6*j/L;
      g.beginPath();g.ellipse(center,top+j,rad,2.35,.4,0,Math.PI*2);g.fillStyle='#777333';g.fill();
      g.beginPath();g.ellipse(center-.6,top+j-1,rad*.8,1.84,-.4,0,Math.PI*2);g.fillStyle=rnd()<.6?'#fff9ce':'#ffe69a';g.fill()
     }
    }
   }
  }
  g.restore()
 }
 crown(456,412,0,0,'M466 561L480 536 492 536 494 512 513 505 521 479 551 471 568 450 599 439 626 431 655 440 674 423 723 432 750 453 778 455 782 483 815 494 818 524 831 539 842 572 831 588 842 607 831 621 809 606 792 573 778 590 766 568 750 605 742 578 730 590 722 550 711 563 704 582 699 620 688 597 680 612 669 629 665 593 651 571 663 554 643 566 617 591 594 599 573 617 564 639 573 657 556 652 544 661 535 655 516 652 531 642 543 617 559 599 598 581 624 564 609 543 591 538 583 553 566 567 557 549 536 561 525 589 514 569 500 578 488 560 473 577Z',615);
 crown(245,100,0,261,'M254 239L269 223 291 225 305 210 263 212 257 196 276 190 279 177 290 180 301 156 323 162 332 148 320 138 331 129 354 134 366 116 382 123 394 111 398 132 422 132 440 142 422 158 444 156 469 168 477 192 452 198 461 212 443 219 427 228 398 239 377 255 371 273 368 293 375 320 367 328 348 325 334 327 346 307 348 273 333 265 316 275 299 263 272 269 277 251Z',269);
 crown(809,157,237,261,'M817 256L841 244 836 230 849 221 848 207 871 194 878 176 895 170 914 181 932 179 941 197 936 221 959 225 971 244 962 264 978 281 957 297 958 312 929 312 922 325 910 329 908 354 913 369 895 370 899 349 896 325 879 310 842 309 838 290 823 277Z',309);
 crown(362,806,0,498,'M380 920L394 873 421 864 421 840 455 820 485 814 503 823 538 830 527 851 558 861 557 901 569 913 551 935 562 951 526 953 513 944 479 966 467 1015 454 1018 456 974 445 959 430 949 411 966 401 943 380 949Z',945);
 return out
}
