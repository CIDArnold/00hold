// Keep the two bridges registered to the original walkable banks.
lifeArt.push(...loadVillageArt(''));
const villageShapes={
 river:[
  'M1326 0 L1448 0 L1391 42 1355 92 1292 148 1240 181 1183 218 1120 268 1050 299 988 354 961 414 926 473 844 500 780 554 783 612 815 659 798 719 815 770 849 810 920 851 1024 906 1146 916 1264 886 1370 849 1448 820 V916 L1346 933 1240 979 1143 997 1013 982 929 944 862 909 766 867 717 809 722 746 736 671 701 624 705 539 772 464 844 423 898 380 923 334 965 273 1062 217 1143 184 1263 108 Z',
  'M0 724 L109 725 207 742 313 699 373 650 413 611 504 565 544 606 483 638 412 694 368 749 282 782 191 801 65 785 0 793Z',
  'M813 851 Q873 919 780 963 L684 997 653 1086 H798 L827 1035 911 980 952 918 Z'
 ],
 road:[
  'M34 1086 L134 1005 218 908 309 855 377 787 457 720 496 695 445 657 398 641 386 663 308 697 133 704 114 674 289 652 367 628 403 608 412 555 446 510 390 495 304 484 240 461 180 472 185 425 236 426 336 454 462 476 514 439 515 392 574 394 578 449 507 501 464 550 436 603 505 642 592 666 652 663 726 710 836 708 877 743 992 761 1182 787 1327 746 1400 735 1410 817 1268 847 1143 849 1050 839 980 806 828 759 707 759 607 726 542 718 468 777 399 854 309 941 215 1020 168 1086Z',
  'M806 735 L812 677 872 628 903 604 921 550 1010 529 1092 495 1153 454 1213 463 1195 493 1052 569 966 585 952 652 896 692 860 751Z'
 ],
};
function villageRandom(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const villagePasses=['ground','river','road'];
function drawVillagePass(g,atlas,k,name){
 g.save();g.scale(k,k);g.imageSmoothingQuality='high';
 for(const above of villagePasses.slice(villagePasses.indexOf(name)+1)){
  for(const shape of villageShapes[above]){
   const inverse=new Path2D(shape);inverse.rect(-1,-1,villageWidth+2,villageHeight+2);g.clip(inverse,'evenodd')
  }
 }
 if(name==='ground')g.drawImage(atlas,0,0,villageWidth,villageHeight);
 else for(const shape of villageShapes[name]){
  g.save();g.clip(new Path2D(shape));g.drawImage(atlas,0,0,villageWidth,villageHeight);g.restore()
 }
 g.restore();g.save();g.scale(k,k);
 if(name==='river')villageCurrent(g);
 if(name==='road'){villageDeck(g);paintVillagePaths(g)}
 g.restore()
}
// The static cache owns no buildings or trees. All actors, houses and trees
// are positioned afresh from the same world coordinates in both camera modes.
async function stageVillage(atlas,k){
 const g=atlas.getContext('2d');g.save();g.setTransform(k,0,0,k,0,0);
 villageCurrent(g);villageDeck(g);paintVillagePaths(g);
 g.restore();return atlas
}
function villageCurrent(g){
 const rnd=villageRandom(7311);
 for(const [a,b,x,y] of waterRuns){
  const len=Math.hypot(x-a,y-b);
  for(let i=0;i<len*.67;i++){
   const t=rnd(),u=a+t*(x-a)+rnd()*18-9,v=b+t*(y-b)+rnd()*11-5;
   const d=.57+rnd()*3;
   g.lineWidth=.28+rnd()*.45;g.strokeStyle=rnd()<.6?'#cffbf146':'#18444843';
   g.beginPath();g.moveTo(u-d,v);g.quadraticCurveTo(u,v-.6,u+d,v+.25);g.stroke()
  }
 }
}
// The same dirt texture and edge treatment follow the centre line around
// a bend. Dappled shade is fixed to the world and does not slide with the view.
function paintVillagePaths(g){
 const texture=document.createElement('canvas');texture.width=640;texture.height=274;
 const t=texture.getContext('2d');t.drawImage(stoneView,420,483,640,274,0,0,640,274);
 const soil=g.createPattern(texture,'repeat');soil.setTransform(new DOMMatrix().scale(.62));
 const rnd=villageRandom(4731);
 function lane(points,r,shade,open=false){
  // A single signed-distance mask for the entire bend. Gravel feathers into
  // existing dirt at either end with no visible round brush caps.
  const xs=points.filter((_,i)=>!(i%2)),ys=points.filter((_,i)=>i%2);
  const left=Math.floor(Math.min(...xs)-r-5),top=Math.floor(Math.min(...ys)-r-5);
  const w=Math.ceil(Math.max(...xs)+r+6-left),h=Math.ceil(Math.max(...ys)+r+6-top);
  const path=document.createElement('canvas'),k=3;
  path.width=w*k;path.height=h*k;
  const p=path.getContext('2d'),mask=p.createImageData(path.width,path.height);
  const seg=[];
  let length=0;
  for(let j=1;j<xs.length;j++){
   const dx=xs[j]-xs[j-1],dy=ys[j]-ys[j-1],d=Math.hypot(dx,dy);
   seg.push({x:xs[j-1],y:ys[j-1],a:dx/d,b:dy/d,d,start:length});length+=d
  }
  for(let row=0;row<h*k;row++)for(let col=0;col<w*k;col++){
   const x=left+col/k,y=top+row/k;
   let min=Infinity,u=0;
   for(const s of seg){
    const m=x-s.x,n=y-s.y,z=clamp(m*s.a+n*s.b,0,s.d);
    const dist=(m-s.a*z)**2+(n-s.b*z)**2;
    if(dist<min){min=dist;u=s.start+z}
   }
   const grit=Math.sin(x*.47+y*.52)+Math.cos(y*.72-x*.37)+Math.sin(x*1.3+y*.91)+(rnd()-.5)*1.4;
   const edge=r+Math.sin(u*.104)*1.14+grit*.82-Math.sqrt(min);
   const mix=clamp((edge+3.7)/7,0,1);
   const blend=clamp(u/(shade?9:31),0,1)*(open?1:clamp((length-u)/30,0,1));
   mask.data[(row*w*k+col)*4+3]=255*mix*blend
  }
  p.putImageData(mask,0,0);
  p.scale(k,k);p.globalCompositeOperation='source-in';p.fillStyle=soil;p.fillRect(0,0,w,h);
  p.globalCompositeOperation='source-atop';
  if(shade){
   const dark=p.createLinearGradient(0,-top,0,196-top);
   dark.addColorStop(0,'#182519bb');dark.addColorStop(.42,'#50311946');dark.addColorStop(1,'#b67f3125');
   p.fillStyle=dark
  }else p.fillStyle='#ffc1a036';
  p.fillRect(0,0,w,h);
  for(const s of seg)for(let i=0;i<s.d*10;i++){
   const z=rnd()*s.d,d=(rnd()*2-1)*r,x=s.x-left+s.a*z+s.b*d,y=s.y-top+s.b*z-s.a*d;
   p.fillStyle=rnd()<.45?'#fff5cb42':'#9b513426';
   p.fillRect(x,y,.6+rnd()*1.6,.35+rnd()*.45);
   if(rnd()<.008){
    p.fillStyle='#965737a4';p.fillRect(x,y,2,.96);p.fillStyle='#ffdf9b';p.fillRect(x-.12,y-.5,1.6,.61)
   }
   if(Math.abs(d)>r-1&&rnd()<.22&&s.start+z>25&&s.start+z<length-30){
    p.strokeStyle='#818434b3';p.lineWidth=.81;p.beginPath();
    p.moveTo(x-1,y-1);p.lineTo(x,y);p.lineTo(x+rnd()*1.3,y-1-rnd()*1.8);p.stroke()
   }
  }
  g.drawImage(path,left,top,w,h)
 }
 lane([838,714,856,676,881,657,903,650,...eastBend,1023,549,1055,540,1082,526],21,false);
 lane([395,197,...birchTrail.slice(3),397,21,389,-14],15,true,true);
 lane([342,666,371,658,390,643,399,624,415,610],10,false);
 lane([192,454,217,457,244,453,280,462,317,473,389,479,458,491,481,498],12,false);
 lane([1191,812,1221,816,1273,815,1338,802,1371,787,1393,779],15,false);
 // Carry the lane under each doorway and beneath the whole market frontage.
 lane([425,585,432,541,476,502,518,474,541,445,544,411],16,true,true);
 lane([110,684,188,680,278,679,337,672,380,655,395,637],14,false);
 lane([972,560,1035,549,1088,519,1145,493,1185,477,1186,457],17,false,true);
 lane([817,725,909,755,1009,765,1126,768,1255,775,1357,765,1391,763],42,false,true);
 lane([864,738,959,724,1041,716,1197,722,1321,741],34,false,true);
 lane([839,744,939,765,1072,789,1187,802,1267,801,1346,794],23,false,true);
 const rnd2=villageRandom(3492);
 for(const [x,y,w,h,n] of [[952,575,43,17,49],[938,601,21,31,23],[398,77,26,74,104],[398,154,31,23,45],[878,653,21,16,12],[240,452,30,8,14]]){
  for(let i=0;i<n;i++){
   const a=x+(rnd2()*2-1)*w,b=y+(rnd2()*2-1)*h;
   for(let j=0;j<6;j++){
    g.fillStyle=j===0?'#fff3b227':'#4733282b';
    g.beginPath();g.ellipse(a+rnd2()*8,b+rnd2()*6,1+rnd2()*3,.5+rnd2()*1.54,rnd2()-.5,0,Math.PI*2);g.fill()
   }
  }
 }
}

// Short runs stay inside the banks, leaving both bridge decks dry.
const waterRuns=[
 [1303,122,1240,164],[1131,211,1074,232],[1001,290,966,328],
 [939,363,917,398],[886,432,810,473],[765,608,769,694],
 [768,779,834,849],[895,869,1002,925],[1053,940,1167,951],
 [1239,930,1332,898],[1353,891,1438,866],[848,940,791,990],
 [762,1018,717,1084],[12,755,143,756],[237,763,317,734],[347,710,379,674]
];
function drawVillageWater(){
 c.save();c.lineCap='round';
 for(let i=0;i<waterRuns.length;i++){
  const [a,b,x,y]=waterRuns[i];
  for(let j=0;j<12;j++){
   const u=(j*.618+i*.31+time*.052)%1,k=1-Math.abs(u*2-1);
   const px=a+u*(x-a)+Math.cos(j*12.1+i)*8,py=b+u*(y-b)+Math.sin(j*7.4)*9;
   const len=1.8+Math.sin(time*2+j)*1.2;
   c.globalAlpha=k*(.32+.24*Math.cos(time*2+i+j*2.5));
   line([[px-len,py],[px,py+.36],[px+len,py-.17]],j%3?'#bbf6e9':'#fffbd1',.72)
  }
 }
 c.restore()
}
