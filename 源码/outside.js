// Map art, market, and the first-sale keepsake. Draw in world units before drawing the HUD.
const exitGate={id:'exit',x:733,y:853,ax:738,ay:872,label:'走出院门'};
function traveler(){
 const h=hero,s=heroScale(trip.scene,h.y);
 const row=h.dir===3?1:h.dir;
 c.save();c.translate(h.x,h.y);
 if(trip.scene==='town')groundShadow(256*s);
 else{
  c.rotate(-.19);disk(45*s,-9*s,107*s,'#4a2a2960',24*s);c.rotate(.19);
 disk(0,0,53*s,'#311e2280',10*s)
 }
 if(atField()&&fieldPose()){c.restore();return}
 if(h.dir===3)c.scale(-1,1);
 if(h.moving)drawMovingHero(h,s);
 else if(row===1)drawChild(0,256*s,null,0);
 else{
  c.scale(s,s);
  c.drawImage(boy,0,313*row,313,313,-bx[0],row*313-by[row],313,313)
 }
 c.restore()
}
const carrier=new Image();carrier.src='friend.png';
function pullCart(town){
 if(!loaded||!biz.stock||away()||!town&&unlocked()||town&&atField())return;
 const a=town?trail.at(-1):{x:525,y:775};
 if(!a)return;
 const start=town&&trail.length<10;
 let side=town&&a.x>hero.x?-1:1;
 let x=a.x,y=a.y;
 if(start){side=-1;x+=46*(1-trail.length/10);y-=13}
 const size=town?.061:.197;
 c.save();c.translate(x,y);c.scale(side*size,size);
 disk(0,2,658,'#44231c46',88);
 disk(-333,-5,161,'#41261b50',22);disk(366,-11,221,'#41261b50',38);
 c.drawImage(carrier,-822,-852);
 // Separate wheel rotation follows the distance travelled along the road.
 if(town){
  c.translate(-331,-185);c.rotate(walktime/11);
  c.beginPath();c.arc(0,0,150,0,Math.PI*2);c.clip();
  c.drawImage(carrier,-491,-667)
 }
 c.restore()
}
function outdoorsAir(){
 drawVillageWater();

 for(let i=0;i<23;i++){
  const a=time*.7+i*33.45;
  c.globalAlpha=.42+.38*Math.cos(a);
  rect(532+(i*19+time*6)%158,508+(i*39+time*21)%198,2.5,2,'#fffbe0')
 }
 for(const [x,y] of [[430,661],[499,614],[782,668],[774,777],[836,848],[920,353],[1285,198],[920,884],[111,750]]){
  for(let i=0;i<5;i++){
   const a=i*3.52+x+time*2;c.globalAlpha=.74*Math.max(0,Math.sin(a));
   rect(x+12*Math.sin(i*2)+Math.sin(a)*3,y+i*4,6,1.5,'#fffbe8')
  }
 }
 c.globalAlpha=1
}
let markers=[];
function ribbon(x,y,s,accent=false,place){
 const w=s.length*22+33;markers.push({x,y,w,place});
 panel(x-w/2,y-20,w,39,accent?'#824025f7':'#19342afa','#f9e1a68a');
 text(s,x,y,21,'#fff4d2','center',600)
}
function roadHints(){
 if(quiet||dialog||sheet)return;
 if(inWoods()){woodHints();return}
 const t=heading||(hover?.person?visibleLocals.find(p=>p.id===hover.id):hover)||tripAim();
 if(path.length){
  c.save();c.setLineDash([2/cam.zoom,16/cam.zoom]);c.lineCap='round';
  line([[hero.x,hero.y],...path.map(p=>[p.x,p.y])],'#fff5bac7',6/cam.zoom);c.restore()
 }
 if(marker&&!heading)disk(marker.x,marker.y,7/cam.zoom,'#fff9bb');
 if(overview){
  for(const o of places()){
   const xx=(o.ax-cam.x)*cam.zoom,yy=(o.ay-cam.y)*cam.zoom;
   c.save();screenTransform();ribbon(xx,yy,localLabel(o),t===o,o);c.restore()
  }
  if(trip.sold===4&&!biz.sketch){
   const girl=visibleLocals.find(p=>p.person.index===1&&p.status!=='回家');
   if(girl){
    const x=(girl.x-cam.x)*cam.zoom,y=(girl.y-cam.y)*cam.zoom;
    const signY=markers.some(m=>Math.abs(x-m.x)<145&&Math.abs(y-48-m.y)<43)?y+40:y-48;
    c.save();screenTransform();ribbon(x,signY,'找乐乐',true,girl);c.restore()
   }
  }
  disk(hero.x,hero.y,9,'#fff5cc');disk(hero.x,hero.y,6,'#c1391b')
 }else if(t&&(!atField()||heading||hover)&&t.id!=='bed'){
  const px=clamp((t.ax-cam.x)*cam.zoom,78,W-84),py=clamp((t.ay-cam.y)*cam.zoom,157,H-116);
  const outside=Math.abs(px-(t.ax-cam.x)*cam.zoom)>30||Math.abs(py-(t.ay-cam.y)*cam.zoom)>60;
  c.save();screenTransform();
  let label=localLabel(t);
  if(outside){
   let d=Math.atan2(t.y-hero.y,t.x-hero.x);
   label+=[' →',' ↘',' ↓',' ↙',' ←',' ↖',' ↑',' ↗'][(Math.round(d*4/Math.PI)+8)%8];
   ribbon(clamp(px,131,W-131),Math.min(py,783),label,true,t)
  }else{
   const ry=(t.id==='owner'?ownerSign():py-27)+Math.sin(time*3)*4;
   if(!labelCoversHero(px,ry)||t.id==='back')ribbon(px,ry,label,true,t)
  }
  c.restore()
 }
}
function drawStreet(){
 const town=trip.scene==='town';
 cam=camera();markers=[];
 if(inDistrict()){drawDistrict();return}
 c.save();rect(0,0,W,H,'#152c25');
 c.scale(cam.zoom,cam.zoom);c.translate(-cam.x,-cam.y);
 if(town){drawVillageGround();outdoorsAir();drawBackGarden()}
 else if(inWoods())woodBackground();
 else marketBackground();
 if(town){villageActors();c.save();screenTransform();seasonAir();c.restore()}
 else if(inWoods())woodActors();
 else{pullCart(false);traveler();foregroundMarket()}
 c.save();screenTransform();eveningLight();c.restore();
 roadHints();c.restore();if(!town&&!inWoods())marketLabels();
 if(quiet||sheet)return;
 if(dialog){hud();return}
 if(inWoods()){woodHud();return}
 const target=closest();
 let task=trip.sold?'回屋找奶奶':loaded?(town?'过桥去集市':onDuty(5)?'找吴伯卖菜':'把菜放进代收筐'):'在村里走走';
 if(trip.ended)task='存菜 '+biz.stock+' 根　·　'+cash(balance());
 if(atField()&&!overview)task=fieldStatus();
 panel(35,34,396,105,'#202a20ee');sun(75,68);text(atField()&&!overview?'屋后菜地':town?'槐湾村':away()?venue().name:'桥头集市',111,68,27,'#fff1cc','left',700);
 text(villageTime()+'  ·  第 '+calendar()+' 天',412,69,21,'#e2d4b8','right');text(task,58,111,24);
 if(town){panel(1442,844,193,64);text(overview?'返回  V':'全村图  V',1539,876,25,'#fff1cc','center',600)}
 const follow=localLabel(tripAim());
 let tip=overview?'点一个地方出发':heading?'去'+localLabel(heading)+'　·　方向键接手':
  toast&&toast.until>time?toast.text:target&&!(target.id==='buyer'&&trip.sold&&!trip.ended)?
  'E　'+localLabel(target):(town?'V 全村图　·　':'')+'E 去'+follow;
 if(!overview&&atField()&&!heading&&!(toast&&toast.until>time)&&!target)tip='点田垄，或靠近按 E。';
 if(tip){
  const w=tip.length*24+64;
  const ty=!town&&(onFair()||unlocked())?69:882;
  panel((W-w)/2,ty-31,w,61,'#211c15df');text(tip,W/2,ty,24,'#fff7da','center')
 }
}
function glass(x,y,r,col){
 const grad=c.createRadialGradient(x-r*.31,y-r*.46,r*.1,x,y,r);
 grad.addColorStop(0,'#fffdee');grad.addColorStop(.2,col);grad.addColorStop(.85,'#173e48');grad.addColorStop(1,'#11282b');
 disk(x+5,y+r*.77,r,'#38250d40',r*.33);disk(x,y,r,grad);disk(x-r*.28,y-r*.36,r*.17,'#fffef8')
}
function paper(){
 if(lifeActive()){drawLife();return}
 if(bookActive()){drawBook();return}
 rect(0,0,W,H,'#14201682');
 panel(424,175,824,608,'#523621','#583619');
 panel(431,180,810,594,'#fff1ce','#fff6db');
 for(const x of [457,1215])for(let y=209;y<760;y+=28)disk(x,y,3,'#b295694f');
 rect(486,325,700,2,'#ac8961');rect(486,332,700,1,'#c39d75');
 const ink='#352c21',green='#214e3e',rust='#9a4025';
 function print(s,y,size=28,color=ink,x=836,align='center'){text(s,x,y,size,color,align,600)}
 function button(s,x,w,solid){panel(x,664,w,68,solid?green:'#ead5aa','#8a7046');text(s,x+w/2,698,26,solid?'#fff8e2':ink,'center',600)}
 if(sheet==='box'){
  print('奶奶的针线盒',253,42,green);
  print('旧衬纸翘起来了，底下藏着什么？',383,28);
  panel(617,449,438,128,'#637c6d','#293731');
  for(let i=0;i<3;i++)glass(681+i*103,513,39,['#c5e896','#ffc978','#fc8b6e'][i]);
  disk(990,513,42,'#264432');glass(990,514,35+Math.sin(time*4)*2,'#63d5ff');
  button('捡起第四颗弹珠　 E',585,502,true);return
 }
 if(sheet==='receipt'){
  print('第一筐萝卜',247,43,green);
  print('槐湾村　／　第 '+biz.firstDay+' 天　／　浩林的第一笔账',300,21,rust);
  print('卖出 '+trip.sold+' 根萝卜　 ×　每根 '+(biz.first/trip.sold)+' 角',382);
  print('当日收了 '+cash(biz.first),466,44,rust);
  print(trip.sold===4?(biz.sketch?'乐乐画的萝卜，一条腿长，一条腿短。':'给乐乐留了一根。白天按 V 去村里找她。'):'五根都卖了。收条和零钱一起放进铁盒。',557,25);
  print('爷爷把小锄头搁在门边，说有块地要交给你。',602,25,green);
  button('听爷爷说　 E',610,452,true);return
 }
 print(onDuty(5)?'吴伯的菜店':'吴伯的代收筐',245,42,green);
 print(onDuty(5)?'每根三角，筐里有五根。':'每根三角。菜放筐里，钱在秤下。',298,22,rust);
 if(sheet==='deal'){
  for(let i=0;i<2;i++){
   const y=368+99*i,active=choice===i;
   panel(489,y,694,83,active?green:'#f1dfb9',active?'#82652e':'#c4a977');
   print(i?'2　卖四根，留一根给乐乐':'1　五根全卖',y+40,27,active?'#fff4d9':ink,513,'left');
   print(cash((5-i)*price),y+40,28,active?'#ffdc86':rust,1153,'right')
  }
  print('按 1 或 2 选数量',605,23);
  button('先不卖　Esc',490,264,false);button('核对金额　E',802,380,true)
 }else{
  print('交给吴伯 '+(5-choice)+' 根萝卜',396,31);
  print('收款 '+cash((5-choice)*price),478,46,rust);
  print(choice?'留一根给乐乐画招牌。':'五根都卖，收好零钱。',567,26);
  button('改数量　Esc',490,264,false);button('确认成交　E',802,380,true)
 }
}
function drawOverlay(dt){
 if(!quiet&&!sheet&&!dialog&&!marble){
  if(dusk<=0){drawBookTab();drawVillageClock();fieldTab();lifeTab()}
  if(preview){panel(35,154,264,48,'#824025ed');text('独立试玩　G 返回',167,179,21,'#fff3d0','center')}
  if(!preview&&!outdoors()&&!loaded&&day===1&&!interacted&&!storageIssue){
   panel(35,153,250,52);text('试卖第一筐　G',160,179,23,'#ffe3a5','center');
   panel(35,213,250,52,'#823b21f7');text('直接去大集　J',160,239,23,'#ffe3a5','center')
  }
  if(storageIssue&&outdoors()){panel(35,216,300,46);text('此浏览器暂时无法存档',55,239,23)}
 }
 if(sheet)paper();
 if(fade>0){c.save();c.globalAlpha=fade/.34;rect(0,0,W,H,'#272a1d');c.restore();fade=Math.max(0,fade-dt)}
}
