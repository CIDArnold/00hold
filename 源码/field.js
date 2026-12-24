// One permanent patch behind the house. 0 = fallow, 1 = worked soil,
// 2 = dry seed, 5+ = watering date. Only hand picking increases inventory.
const backBeds=[495,575,655].map((x,i)=>({id:'bed',i,x,y:185,ax:x,ay:127,label:['西垄','中垄','东垄'][i]}));
let fieldEffect=null;
function fieldOpen(){return trip.ended&&trip.sold>0&&loaded&&picked.size===5}
function atField(){return trip.scene==='town'&&hero.x>=428&&hero.y>=167&&hero.y<211}
function nearBed(){
 if(!atField())return null;
 return backBeds.find(b=>Math.abs(hero.x-b.x)<=40)||null
}
function bedStage(v){return v<3?v:3+Math.min(2,calendar()-v)}
function bedPrompt(b){
 if(!fieldOpen())return '看看屋后的荒地';
 if(biz.life.manual&&biz.beds[b.i]<2)return b.label+' · '+plantState(b.i);
 return b.label+' · '+['开垦','播种','浇水','刚浇过水','明天能拔','拔萝卜'][bedStage(biz.beds[b.i])]
}
function ripeCount(){return biz.beds.filter(v=>bedStage(v)===5).length+biz.life.plants.filter(ripePlant).length}
function fieldStatus(){
 if(!fieldOpen())return '爷爷还没把地交给我';
 if(biz.life.manual)return farmReport();
 const ripe=ripeCount();
 if(ripe)return '可拔 '+ripe*3+' 根　·　存菜 '+biz.stock+' 根';
 if(biz.beds.every(v=>v>=5))return '第 '+(Math.min(...biz.beds)+2)+' 天可拔第一垄';
 return '已浇水 '+biz.beds.filter(v=>v>=5).length+' / 3 垄　·　存菜 '+biz.stock+' 根'
}
function fieldTab(){
 if(!fieldOpen())return;
 const n=ripeCount(),back=atField()&&!overview;
 panel(1160,181,248,59,n&&!back?'#804323f7':'#233d30f5','#f4d99a');
 text((back?'回到院子':n?'屋后可收 '+n*3+' 根':'屋后菜地')+'　C',1284,211,22,'#fff1cc','center',700)
}
function fieldShortcut(){
 if(atField()&&!overview)changeScene('yard',823,487);
 else goField()
}
function goField(){
 if(!fieldOpen())return;
 if(trip.scene==='town'){direct(spot('north'));return}
 // Coming through the house, start on the west end of the headland.
 changeScene('town',479,185,2);
 notify('点田垄，或靠近按 E。',3)
}
function visitField(o){
 if(!atField())return;
 if(!fieldOpen()){
  talk(trip.sold?'field.sold':'field.lock');return
 }
 if(o.id==='north'){notify('靠近田垄，按 E 干活。',3);return}
 if(o.id!=='bed'||!backBeds.includes(o)||Math.abs(hero.x-o.x)>41)return;
 const i=o.i,v=biz.beds[i],stage=bedStage(v);
 if(biz.life.manual&&stage===1){tend(o);return}
 if(stage===3||stage===4){
  notify(stage===3?'已浇水，两天后再来。':'出苗了，明天能拔。',3);return
 }
 fieldEffect={bed:o,start:time,stage,x:hero.x,y:hero.y};
 if(stage===5){
  biz.beds[i]=1;biz.stock+=3;biz.produced+=3;
  const first=!biz.handPicked;
  biz.handPicked=true;
  note('屋后'+o.label+'手收　+3 根');
  const report=()=>notify('收了 3 根，可以再种。',3);
  if(first)talk(villageMinute>=1080?'field.noon':'field.first',report);
  else report()
 }else{
  biz.beds[i]=[1,2,calendar()][stage];
  saveGarden();
  notify([o.label+(biz.life.manual?'翻好了，按 E 选种。':'翻好了，按 E 播种。'),'种好了，按 E 浇水。','已浇水，第 '+(calendar()+2)+' 天能拔。'][stage],2.6)
 }
}

// Seeded once per visible stage so speckles, grass and furrows stay still.
let fieldLayer=null,fieldKey='';
function fieldLandscape(stages){
 const art=document.createElement('canvas'),density=3;
 art.width=476*density;art.height=427*density;
 const g=art.getContext('2d');g.scale(density,density);g.translate(-274,-68);
 let seed=423;
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(r()*a.length)];
 function dot(x,y,w,h,col){
  g.fillStyle=col;g.fillRect(Math.round(x*density)/density,Math.round(y*density)/density,w,h)
 }
 function stroke(pts,col,w){
  g.beginPath();for(const p of pts)g.lineTo(...p);
  g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()
 }
 function blob(x,y,w,h,col){
  g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
 }
 function sprig(x,y,n){
  blob(x+.5,y,2.8,.97,'#3327158f');
  for(let j=-1;j<=1;j++){
   const v=n*(.55+r()*.53),u=x+j*v*.47,tip=y-v;
   const tone=pick(['#62732b','#778827','#98a533']),lit=pick(['#e0c861','#ced84d','#f5de87']);
   stroke([[x,y],[x+j*.71,y-v*.53],[u,tip]],'#41451a',1.31);
   stroke([[x-.1,y-.4],[x+j*.72,y-v*.54],[u,tip]],tone,.96);
   stroke([[x+j*.72-.2,y-v*.55],[u-.15,tip]],lit,.38)
  }
 }
 const road=[];
 for(let i=1;i<gardenTrack.length;i+=2)road.push(gardenTrack.slice(i,i+2));
 stroke(road,'#63452599',28);stroke(road,'#b88846',25);stroke(road,'#d9a760',22);stroke(road,'#e8b872',16);
 for(let j=1;j<road.length;j++){
  const [a,b]=road[j-1],[u,v]=road[j],d=Math.hypot(u-a,v-b),nx=(v-b)/d,ny=(a-u)/d;
  for(let i=0;i<d*9;i++){
   const t=r(),s=(r()-.5)*28,x=a+t*(u-a)+s*nx,y=b+t*(v-b)+s*ny;
   const edge=Math.abs(s)>10;
   dot(x,y,1+Math.floor(r()*4),1+Math.floor(r()*2),pick(edge?['#c59355','#715624','#a6813d','#84822b']:['#ffdf9770','#bf7c4544','#e1a65d91','#ffe49a66']));
   if(edge&&r()<.075)sprig(x,y,3+r()*4);
   if(!edge&&r()<.016){blob(x,y,2.4,1.4,'#855a37');dot(x-1,y-1,3,1,'#f9d592')}
  }
 }
 // Blend the path ends into the main lane and the grass beside the barrel.
 const laneSeed=seed;
 for(const [px,py] of [road[0],road.at(-1)]){
  for(let i=0;i<420;i++){
   const u=r()*Math.PI*2,d=17*Math.sqrt(r()),x=px+Math.cos(u)*d,y=py+Math.sin(u)*d;
   if(d>13&&px>500&&r()>.8)sprig(x,y,3+r()*3);
   else blob(x,y,.72+r()*1.65,.58+r()*.6,pick(['#ffcf9087','#bc834661','#f7bd76a6','#fbd2986a']))
  }
 }
 seed=laneSeed;
 // Broken shade from the poplars along the west wall.
 for(let i=0;i<64;i++){
  const x=322+r()*14,y=256+r()*169;
  if(y>358&&y<391)continue;
  for(let j=0;j<7;j++)blob(x+r()*14-7,y+r()*10,1+r()*4,.6+r()*2,'#583e2542')
 }
 // Filter the sun on the path underneath the crown. Keep the shade
 // behind the actor and off the rest of the field.
 g.save();g.globalCompositeOperation='source-atop';
 g.translate(354,203);g.rotate(-.71);g.scale(122,82);
 const shade=g.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'#29271769');shade.addColorStop(.56,'#352f2261');shade.addColorStop(1,'#342e1c00');
 g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
 // Weathered fence rails, a tied post at either end and a barrel by the path.
 function timber(a,b,w){
  stroke([a,b],'#382619',w+1.5);stroke([a,b],'#91582d',w);
  stroke([[a[0]-w*.18,a[1]-1],[b[0]-w*.18,b[1]-1]],'#dea154',w*.36)
 }
 for(const y of [101,109])timber([450,y],[703,y],4);
 for(let i=0;i<=12;i++){
  const x=450+i*21,y=91+r()*4;
  timber([x,y],[x,117],4.4);dot(x-2,y-2,4,2,'#f8c178');dot(x,y+9,1,2,'#462312');
  for(let j=0;j<3;j++){
   const a=x-1.3+j*1.3;
   stroke([[a,y+1],[a+.38,y+8],[a-.1,y+12],[a+.19,116]],j===0?'#f7bb75a8':'#5c331dab',.38)
  }
  for(const z of [101,109]){blob(x,z,.75,.72,'#3c2619');dot(x-.47,z-.56,.55,.44,'#e3c18a')}
  sprig(x-3,118,6);sprig(x+3,117,4)
 }
 for(let i=0;i<35;i++)sprig(448+r()*260,116+r()*5,4+r()*6);
 blob(714,176,17,5,'#463119b3');
 dot(700,153,23,21,'#4a2b19');
 for(let j=0;j<5;j++)dot(701+j*4,154,3,19,['#ab713c','#d79450','#976437','#845029','#603a21'][j]);
 for(let y of [159,169]){dot(700,y,23,2,'#483629');dot(702,y,10,1,'#e7cb8c')}
 blob(711,153,12,5,'#462812');blob(711,152,11,4,'#e6b477');blob(711,152,9.5,3.4,'#325450');
 dot(705,153,7,1,'#83c0ac');dot(714,151,4,1,'#e9f7da');
 timber([728,142],[720,174],2);stroke([[716,174],[723,174],[726,172]],'#3b3024',3.6);
 for(let i=0;i<8;i++)sprig(699+r()*31,177+r()*3,5+r()*4);
 // Each ridge has its own seed, so working one never repaints its neighbours.
 for(const bed of backBeds){
  seed=817+bed.i*987;
  const stage=stages[bed.i],cx=bed.x,wet=stage>=3;
  blob(cx+2,151,41,29,'#52381894');
  for(let y=119;y<=175;y++){
   const half=32+Math.round((y-119)*.1+r()*2);
   dot(cx-half,y,half*2,1,stage?wet?'#5b321e':'#825029':'#806127')
  }
  for(let i=0;i<400;i++)dot(cx+r()*66-33,119+r()*56,2,1,pick(['#3a281755','#b593475e','#6d421f66']));
  if(!stage){
   for(let i=0;i<170;i++){
    const x=cx-32+r()*64,y=122+r()*52;
    if(i%4)sprig(x,y,3+r()*6);
    else{blob(x,y,2.5,1.3,'#50331b');blob(x-.17,y-.64,2.1,1.14,pick(['#ceb076','#a47c50','#9a743c']));dot(x-1.52,y-1.51,1.6,.43,'#eed59290')}
   }
   continue
  }
  for(let j=0;j<3;j++){
   const y=127+j*17,w=30+j*2;
   for(let i=-w;i<=w;i++){
    const u=cx+i,z=y+Math.round(Math.sin(i*.2+j)*.65+r()*1.4);
    dot(u,z-4,2,12,wet?'#452419':'#693c20');
    dot(u,z-6,2,10,wet?'#744125':'#aa6936');
    dot(u,z-5,2,3,wet?'#94532b':'#d08a45');
    dot(u,z-5+r()*9,2,1,pick(wet?['#462618','#b67743','#5d3826']:['#814321','#eab367','#72471f']))
   }
   // One plant per furrow, matching the three roots put in the basket.
   const x=cx+[13,-15,12][j];
   if(stage===2||stage===3){
     blob(x,y,4,2,stage===2?'#58331d':'#34211a');
     if(stage===2)dot(x-1,y-1,2,1,'#f4cf83');else dot(x-2,y,3,1,'#ba8d68')
    }
    if(stage>=4){
     const n=stage===4?22:41;
     blob(x+2,y+2,n*.36,n*.15,'#3d2919ba');
     g.drawImage(harvestArt,0,harvestArt.height/2,harvestArt.width/2,harvestArt.height/2,x-n/2,y-n*.68,n,n);
     if(stage===5){
      blob(x,y+3,6,4,'#753326');blob(x,y+2,5,3.6,'#cb4a36');
      blob(x-1.5,y+1,3,2,'#f47a54');dot(x-3,y,3,1,'#ffe2ad');
      dot(x-6,y+4,12,2,'#713a1b');dot(x-3,y+4,5,1,'#ae6531')
     }
    }
  }
 }
 return art
}
function drawBackGarden(){
 if(!overview&&(cam.y>498||cam.x>750||cam.x+W/cam.zoom<274))return;
 const stages=biz.beds.map(bedStage),key=stages.join('/');
 if(!fieldLayer||key!==fieldKey){fieldLayer=fieldLandscape(stages);fieldKey=key}
 c.drawImage(fieldLayer,274,68,476,427);drawPlants();
 if(overview||!atField())return;
 const bed=hover?.id==='bed'?hover:nearBed();
 if(bed&&!quiet&&!sheet&&!dialog){
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=bed.x+dx*36,y=146+dy*28;
   const bracket=[[x-7*dx,y],[x,y],[x,y-6*dy]];
   line(bracket,'#553519',2.4);line(bracket,'#ffe8a4',1.3)
  }
 }
 if(!fieldEffect||time-fieldEffect.start>=.7)return;
 const {bed:b,start,stage}=fieldEffect,t=(time-start)/.7;
 for(let i=0;i<18;i++){
  if(stage===2)break;
  const x=b.x+Math.sin(i*7.1)*(12+20*t),y=159+(i%3)*4-15*Math.sin(t*Math.PI)*(1+i%4*.22);
  rect(x,y,2,2,stage===1?'#ffd592':'#995324')
 }
}

// Draw a brief action at the foot position. It never delays input or owns
// inventory changes, which are committed once by visitField.
function fieldPose(){
 const a=fieldEffect;
 if(!a||hero.moving||a.x!==hero.x||a.y!==hero.y||time-a.start>=.7)return false;
 const t=(time-a.start)/.7,lift=Math.sin(Math.PI*t);
 if(a.bed.x<hero.x)c.scale(-1,1);
 c.imageSmoothingEnabled=true;
 if(a.stage===5&&!a.seasonal){
  const w=harvestArt.width/2,h=harvestArt.height/2;
  c.drawImage(harvestArt,t<.46?0:w,0,w,h,-23,-49,54,54)
 }else if(a.stage===2){
  const col=Math.round(lift*3),s=.204;
  c.drawImage(boy,313*col,939,313,313,(313*col-[133,438,746,1045][col])*s,-284*s,313*s,313*s);
  if(col===3)for(let j=0;j<9;j++){
   const v=(t*3+j/9)%1;
   disk(28+v*7,-20+v*v*9,.78,'#9ce2f0',1.3)
  }
 }else{
  c.scale(.42,.42);
  const p=sideRest(),hoe=a.stage===0;
  const angle=hoe?-1.08+lift*1.62:-.26;
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const grip=[18+lift*6,-62+lift*13];
  const shaft=d=>[grip[0]+ux*d,grip[1]+uy*d];
  for(const [arm,side] of [[p.frontArm,-1],[p.backArm,1]]){
   arm.hand=hoe?shaft(side*6):[16+lift*11,-48-lift*15+side*3];
   arm.elbow=[arm.hand[0]*.36,arm.hand[1]*.48+arm.shoulder[1]*.52+8]
  }
  paintPose(c,{boy,kids:residentArt[1]},p);
  if(hoe){
   line([shaft(-15),shaft(46)],'#442919',5);
   line([shaft(-15),shaft(46)],'#df9b57',2.5);
   c.translate(...shaft(44));c.rotate(angle);
   rect(-4,-3,9,17,'#2b2827');rect(-2,-2,6,13,'#818789');rect(-5,13,11,2,'#c7c6ab')
  }
 }
 return true
}
