// Work and rest times are in village minutes. Grown-ups do not block yard paths.
const familyNames=['爷爷','奶奶','爸爸','妈妈'];
const meals=[
 {key:'breakfast',label:'早饭',start:450,end:510,time:'07:30'},
 {key:'lunch',label:'午饭',start:690,end:780,time:'11:30'},
 {key:'dinner',label:'晚饭',start:1050,end:1140,time:'17:30'}
];
function currentMeal(){return meals.find(m=>villageMinute>=m.start&&villageMinute<m.end)}
function nextMeal(){return meals.find(m=>villageMinute<m.end&&biz.life[m.key]!==calendar())}
function familyScene(i){
 if(i<2)return villageMinute<1200?'yard':null;
 if(currentMeal())return 'yard';
 if(villageMinute>=1230)return null;
 return i===2&&villageMinute<1050?'township':'room'
}
function relativePlace(i){
 const where=familyScene(i);
 if(!where)return '已经歇下了';
 if(where==='township')return '在镇上的小酒厂';
 if(where==='room')return '在村东北的新家';
 return ['在菜地边','在槐树下','在柴棚旁','在屋门口'][i]
}
function familyHere(i){return familyScene(i)==='yard'}
function familyView(){
 const meal=nextMeal(),now=currentMeal();
 if(lifePage==='waitMeal'&&meal)return ['回去吃饭','等到 '+meal.time+'，回爷爷奶奶家吃'+meal.label+'？','还是今天，地里的菜不会多长一天。',[
  ['好，回去帮奶奶摆碗',()=>shareMeal(meal)],['再玩一会儿',()=>openLife('family')]]];
 return ['一家人','爸妈都回爷爷奶奶家吃饭。','早饭 07:30　　午饭 11:30　　晚饭 17:30',[
  ...familyNames.map((n,i)=>[n+'　'+relativePlace(i),()=>goRelative(i),!!familyScene(i)]),
  ['妈妈的衣柜　Y',openCloset],
  [!meal?(now?'这顿吃过了':'今天的饭点过了'):meal===now?'回去一起吃'+meal.label:'等到 '+meal.time+' 吃'+meal.label,()=>meal===now?shareMeal(meal):openLife('waitMeal'),!!meal]
 ]]
}
function shareMeal(meal){
 if(!meal||meal!==nextMeal())return;
 villageMinute=Math.max(villageMinute,meal.start);
 changeScene('yard',738,630,2);
 talk('table.'+meal.key,()=>{biz.life[meal.key]=calendar();saveGarden()})
}
function familyList(){
 return [[1095,542,1054,548,220],[440,520,484,532,209],[1500,501,1452,486,240],[586,475,664,481,225]].flatMap(([ax,fy,x,y,h],i)=>
  familyHere(i)?[{id:'relative'+i,family:i,label:familyNames[i],ax,ay:fy-h,fy,x,y,h}]:[])
}
function familyAt(x,y){return familyList().find(o=>Math.abs(x-o.ax)<o.h*.246&&y>o.ay&&y<o.fy)}
function familyNear(){return familyList().find(o=>dist(hero.x-o.ax,hero.y-o.fy)<(o.family===3?81:54))}
function goRelative(i){
 const where=familyScene(i);
 if(!where){notify(familyNames[i]+relativePlace(i)+'。');return}
 if(where!=='yard'){
  if(trip.scene!==where)enterDistrict(where);
  const target=spot('kin'+i);
  if(dist(hero.x-target.x,hero.y-target.y)<10)meetFamily(i);else direct(target);
  return
 }
 if(outdoors())changeScene('yard',738,765);
 const p=familyList().find(o=>o.family===i);
 if(p)approach(p);else notify(familyNames[i]+relativePlace(i)+'。')
}
function meetFamily(i){
 if(!familyScene(i)||familyScene(i)!==trip.scene){notify(familyNames[i]+relativePlace(i)+'。');return}
 const m=biz.life;
 if(i===0&&!m.help&&m.sticks>=3){
  talk('kin.sticks',()=>{m.sticks-=3;m.help=calendar();saveGarden();notify('和爷爷扎好了小篱笆。')});return
 }
 if(i===3&&m.help&&!m.homework&&calendar()>m.help){
  talk('kin.bag',()=>{m.homework=calendar();saveGarden()});return
 }
 if(i===2&&m.message&&!m.reply){talk('house.remind');return}
 if(i===3&&m.message&&!m.reply){talk('house.note',()=>{m.reply=calendar();saveGarden()});return}
 if(i===2&&m.reply&&!m.received){talk('house.received',()=>{m.received=calendar();saveGarden()});return}
 if(trip.scene==='township'){
  if(m.message)talk('house.work');else talk('house.errand',()=>{m.message=calendar();saveGarden()});
  return
 }
 if(trip.scene==='room'){talk(i===2?'house.evening':villageMinute>=1140?'house.night':'house.read');return}
 const id=[m.meadow?'plot':m.help?'fence':trip.ended?'work':'seeds',m.thanks?'egg':m.cakes&&!m.given?'hurry':'baking',
  m.homework?'cost':trip.sold?'money':'paper',m.homework?'crease':villageMinute>=1050?'back':'clock'][i];
 talk('kin.'+id)
}
function drawFamily(front){
 for(const o of familyList()){
  if((o.fy>hero.y)!==front)continue;
  const i=o.family,h=o.h+Math.sin(time*2+i)*1.4;
  c.save();c.translate(o.ax,o.fy);disk(8,0,44,'#3b260f66',8);
  c.save();
  if(i===3)drawMother(c,biz.life.outfit,h);
  else if(i===2)drawFather(c,h);
  else if(i===0){
   c.filter='saturate(.75)';
   c.drawImage(merchantArt,750,42,366,608,-h*.30,-h,h*.60,h)
  }else{
   c.filter='saturate(.72)';
   c.drawImage(residentArt[0],129,841,240,398,-h*.302,-h,h*.604,h)
  }
  c.restore();
  if(i===0){
   for(let j=0;j<5;j++)for(const dx of [-1,1])
    line([[dx*(25+j),-h+37],[dx*(25+j*.6),-h+45]],j%2?'#8b8070':'#d1c9b0',1.4);
   line([[42,-91],[46,-5]],'#4a2d1d',6);line([[42,-92],[46,-7]],'#c69152',3);
   line([[33,-5],[49,-7]],'#474338',7);line([[32,-3],[41,-4]],'#958571',2)
  }
  if(i===1){
   for(let j=0;j<9;j++)line([[-22+j*2,-h+18],[-33+j,-h+28],[-36+j*.5,-h+40]],j%2?'#958678':'#ded5bd',1.5)
  }
  if(!quiet&&!sheet&&!dialog&&(!interacted||hover?.family===i||aim?.family===i)){
   panel(-38,-h-48,76,34,'#332b1adc');text(o.label,0,-h-31,20,'#ffedbb','center')
  }
  c.restore()
 }
 if(!front&&biz.life.help){
  for(let j=0;j<3;j++){
   const x=1444+j*37;line([[x,684],[x+3,627+j*4]],'#422719',10);line([[x,681],[x+3,625+j*4]],'#ae7340',6)
  }
  line([[1437,653],[1528,656]],'#5a321e',8);line([[1437,651],[1528,654]],'#cd9655',4)
 }
}

const motherSheet=new Image(),parentSheet=new Image();
motherSheet.src='mother.png';parentSheet.src='parents.png';
const outfits=[
 {name:'碎花红衫',detail:'白领口 · 牛皮纸袋',ink:'#a84d35',x:270},
 {name:'蓝格围裙',detail:'米色衬衣 · 格子布',ink:'#536d85',x:655},
 {name:'青绿小衫',detail:'卷袖口 · 竹菜篮',ink:'#587057',x:1050},
 {name:'丁香背心',detail:'白衬衣 · 牛仔裤',ink:'#885f81',x:1470}
];
// Shared facial frame, collar line, scale and heel anchor for all four costumes.
// Only the last frame has a raised hand above the collar line.
function drawMother(g,index,height){
 const ox=outfits[index].x,s=height/853;
 g.save();g.scale(s,s);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(motherSheet,ox-173,148,410,731,-173,-719,410,731);
 g.drawImage(motherSheet,546,2,205,147,-109,-865,205,147);
 if(index===3)g.drawImage(motherSheet,1554,96,117,53,84,-771,117,53);
 g.restore()
}
function drawFather(g,height){
 // The complete newspaper pose includes both forearms and the fingers on the paper.
 const scale=height/430;
 g.save();g.scale(-scale,scale);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(parentSheet,106,444,238,443,-115,-437,238,443);
 g.restore()
}
function openCloset(){openLife('closet');lifeFocus=biz.life.outfit}
function applyOutfit(){
 if(!lifeActive()||lifePage!=='closet'||!outfits[lifeFocus])return;
 biz.life.outfit=lifeFocus;sheet=null;saveGarden();
 notify(familyScene(3)===trip.scene?'妈妈换上了'+outfits[lifeFocus].name+'。':'下次见面就能看到妈妈穿上'+outfits[lifeFocus].name+'了。',3)
}
function closetKey(k){
 if(['n','y'].includes(k)){sheet=null;return}
 if(/^[1-4]$/.test(k))lifeFocus=+k-1;
 if(['a','arrowleft','arrowup'].includes(k))lifeFocus=(lifeFocus+3)%4;
 if(['d','arrowright','arrowdown'].includes(k))lifeFocus=(lifeFocus+1)%4;
 if(['e','enter',' '].includes(k))applyOutfit()
}
function closetClick(x,y){
 if(x>=1290&&x<=1485&&y>=85&&y<=170){sheet=null;return}
 if(y>=766&&y<=836&&x>=1040&&x<=1460){applyOutfit();return}
 const i=Math.floor((x-218)/314);
 if(i>=0&&i<4&&x<218+i*314+294&&y>202&&y<735)lifeFocus=i
}
function drawCloset(){
 const ink='#423120',green='#304f3d';
 rect(0,0,W,H,'#182318b8');panel(163,68,1346,805,'#56391f','#362511');
 panel(173,78,1326,785,'#fff2d4','#d8aa69');
 text('妈妈的衣柜',221,136,40,green,'left',700);
 text('槐湾村　/　浩林家',476,141,22,'#906340');
 text('收起　Esc',1453,136,23,'#73442d','right',600);
 rect(219,178,1234,2,'#b89260');
 outfits.forEach((o,i)=>{
  const x=218+i*314,u=x+147,active=i===lifeFocus;
  panel(x,205,294,529,active?'#fffcf0':'#f6e7c7',active?green:'#d7b984');
  if(active){c.save();c.lineWidth=4;c.strokeStyle=green;c.stroke();c.restore()}
  disk(x+34,242,18,o.ink);text(String(i+1),x+34,242,21,'#fff4df','center',700);
  if(i===biz.life.outfit)text('身上穿的',x+272,242,19,green,'right',600);
  c.save();c.translate(u,619);disk(5,0,71,'#966c3a30',10);drawMother(c,i,359);c.restore();
  text(o.name,u,660,27,active?green:ink,'center',700);
  text(o.detail,u,701,20,'#836043','center')
 });
 text('点一套衣服，或按 1 至 4 选择。',226,801,24,'#664e36');
 panel(1040,766,420,70,green,'#49391f');
 text((lifeFocus===biz.life.outfit?'穿这套':'换上'+outfits[lifeFocus].name)+'　E',1250,801,25,'#fff5d8','center',700)
}
