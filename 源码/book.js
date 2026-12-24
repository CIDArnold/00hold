// Buttons share actions and enabled states between the pointer and keyboard.
let pageIndex=0,orderType='owner',units=1,request=null,bookMessage='';
function bookActive(){return ['book','travel','order','ask','sleep','wake'].includes(sheet)}
function bookTarget(x,y){return x>=1160&&x<=1408&&y>=35&&y<=103}
function drawBookTab(){
 if(!loaded&&!outdoors())return;
 const next=Math.ceil(calendar()/7)*7;
 panel(1160,35,248,68,'#233d30f5','#f4d99a');
 text('赶集账本　B',1284,56,22,'#ffedbc','center',700);
 text((today()?'今日':'第 '+next+' 天')+' · '+fairAt(next).name+'大集',1284,83,19,'#efd5a1','center')
}
function openBook(page='book',msg=''){
 if(quiet)toggleQuiet();
 keys.clear();path=[];marker=aim=heading=toast=hover=null;hero.moving=false;overview=false;
 sheet=page;pageIndex=0;bookMessage=msg;audio.cue('wood')
}
function startOrder(id){
 const q=offers()[id];
 if(!q.max){
  if(id==='owner')talk(biz.last===calendar()?'stall.closed':'stall.empty');
  else talk(onDuty(5)?'wu.empty':'wu.closed');
  return
 }
 orderType=id;units=q.max;openBook('order')
}
function ask(title,detail,button,apply){
 request={title,detail,button,apply,from:sheet};openBook('ask')
}
function bookBack(){
 if(sheet==='ask')openBook(request.from);
 else if(sheet==='travel')openBook();
 else sheet=null
}
function confirmOrder(){
 const id=orderType,q=offers()[id],net=units*q.rate-q.fee;
 ask(id==='buyer'?'交给吴伯':'吆喝开卖',units+' 根萝卜　·　实收 '+cash(net)+'　·　还剩 '+(biz.stock-units)+' 根','确认成交',()=>{
  if(!tradeSale(id,units)){sheet=null;return}
  sheet=null;audio.cue('win');
  const scene=id==='buyer'?(!onDuty(5)?'wu.after':biz.stock?'wu.more':'wu.all'):
   onFair()?'stall.fair':biz.stock?'stall.left':'stall.sold';
  talk(scene,()=>notify('卖了 '+units+' 根，实收 '+cash(net)+'。',3))
 })
}
function sleepTarget(x,y){return x>=1160&&x<=1408&&y>=115&&y<=168}
function goToBed(){
 if(!trip.ended)return;
 if(outdoors()){openBook('sleep');return}
 overview=false;keys.clear();approach(door)
}
function waitForDay(d){
 const atBed=sheet==='sleep';
 const batches=Math.max(0,Math.floor((d-biz.next)/2)+1),count=batches?batches*yields[biz.land]+biz.bonus:0;
 const fair=fairAt(d);
 ask('睡到第 '+d+' 天早上','爷爷会收 '+count+' 根。'+(fair?'那天在'+fair.name+'开大集。':'到时筐里有 '+(biz.stock+count)+' 根。')+(today()&&biz.last!==calendar()?' 今天的大集将结束。':''),'回家休息',()=>{
  const total=advanceTo(d);
  if(atBed){
   openBook('wake',total?'爷爷帮忙收了 '+total+' 根萝卜。':'天亮了。');
   audio.cue('win');return
  }
  openBook('book',(total?'新收了 '+total+' 根萝卜。':'早啊，浩林。')+(fair?'今天去'+fair.name+'赶大集吧！':'今天去哪儿？'))
 })
}
function invest(k){
 const land=k==='land',n=biz[k]+1,cost=(land?landCosts:costs)[n-1];
 ask(land?'再开几垄菜地':'换一张'+tiers[n],'花 '+cash(cost)+'，'+(land?'以后每茬收 '+yields[n]+' 根。':'平时每天能卖 '+capacity[n]+' 根，赶大集再多卖 3 根。'),'付钱',()=>{
  if(improve(k)){openBook('book',land?'爷爷说，下一茬就能多收了。':'摊子换好了，去集上看看吧。');audio.cue('win')}
 })
}
function ride(v){
 changeScene(v.id,today()===v?618:252,693,1);
 notify(onFair()?(unlocked()?'大集开了，去摆摊吧。':'今天赶集，去找吴伯。'):away()?(today()?'今天别处赶集。':'今天没集，随处走走。'):'桥头天天收菜。',3)
}
function controls(){
 const rows=[];
 const add=(x,y,w,label,go,ok=true,h=64)=>rows.push({x,y,w,h,label,go,ok});
 if(sheet==='sleep'||sheet==='wake'){
  const d=calendar(),next=d+7-d%7;
  if(sheet==='wake'){
   add(529,520,614,today()?'出发去'+today().name+'赶大集':'去桥头卖菜',()=>ride(today()||villages[0]));
   add(529,606,614,'留在院子里',()=>{sheet=null})
  }else{
   add(512,425,648,'1　睡到明天　·　第 '+(d+1)+' 天',()=>waitForDay(d+1));
   add(512,513,648,'2　睡到下次大集　·　第 '+next+' 天 '+fairAt(next).name,()=>waitForDay(next));
   add(512,601,648,today()?'3　今天就去'+today().name+'赶集':'3　先不睡，翻翻账本',()=>today()?ride(today()):openBook())
  }
 }else if(sheet==='book'){
  const can=trip.ended,d=calendar(),next=d+7-d%7;
  add(346,427,452,'去镇上、桥头或外村　›',()=>openBook('travel'));
  add(346,507,452,can?'等到收菜　·　第 '+biz.next+' 天':'先卖菜，回屋打开铁盒',()=>waitForDay(biz.next),can);
  add(346,587,452,'等到大集　·　第 '+next+' 天',()=>waitForDay(next),can);
  add(346,667,452,'回家睡一晚',()=>waitForDay(d+1),can);
  const s=costs[biz.level],l=landCosts[biz.land];
  add(873,427,451,!unlocked()?'累计收 10 根解锁摆摊':s?'换'+tiers[biz.level+1]+'　·　'+cash(s):'遮阳棚已升满',()=>invest('level'),unlocked()&&!!s&&s<=balance());
  add(873,507,451,l?'扩种到每茬 '+yields[biz.land+1]+' 根　·　'+cash(l):'菜地已开满',()=>invest('land'),can&&!!l&&l<=balance())
 }else if(sheet==='travel'){
  villages.forEach((v,i)=>add(337+342*i,622,312,trip.scene===v.id?'已在这里':today()===v?'去赶大集':'去'+(i?v.name:'桥头'),()=>ride(v),trip.scene!==v.id));
  add(337,692,996,trip.scene==='township'?'已在镇上':'去镇上　·　幼儿园和爸爸的小酒厂',()=>enterDistrict('township'),trip.scene!=='township')
 }else if(sheet==='order'){
  const max=offers()[orderType].max;
  add(566,491,106,'−',()=>{units=Math.max(1,units-1)},units>1);
  add(1000,491,106,'＋',()=>{units=Math.min(max,units+1)},units<max);
  add(631,645,410,'核对金额　›',confirmOrder)
 }else{
  add(631,628,410,request.button,request.apply)
 }
 return rows
}
function runControl(a){if(a?.ok){audio.cue('plink');a.go()}}
function pickIndex(items){
 if(!items[pageIndex]?.ok)pageIndex=items.findIndex(it=>it.ok)
}
function bookKey(k){
 if(k==='b'){sheet=null;return}
 const list=controls();pickIndex(list);
 if(/^[1-6]$/.test(k)){runControl(list[Number(k)-1]);return}
 const back=['a','arrowleft','w','arrowup'].includes(k),forward=['d','arrowright','s','arrowdown'].includes(k);
 if(sheet==='order'){
  if(back||forward)units=clamp(units+(back?-1:1),1,offers()[orderType].max);
  if(['e','enter',' '].includes(k))confirmOrder();
  return
 }
 if(back||forward){
  do{pageIndex=(pageIndex+(back?-1:1)+list.length)%list.length}while(!list[pageIndex].ok);
  audio.cue('plink')
 }
 if(['e','enter',' '].includes(k))runControl(list[pageIndex])
}
function bookClick(x,y){
 if(x>=1198&&x<=1376&&y>=104&&y<=208){bookBack();return}
 runControl(controls().find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h))
}
function drawBook(){
 const ink='#332c20',green='#224c3b',brick='#9b4327',muted='#79654d';
 const print=(s,x,y,n=24,col=ink,align='left')=>text(s,x,y,n,col,align,600);
 const center=(s,y,n=26,col=ink)=>print(s,836,y,n,col,'center');
 rect(0,0,W,H,'#13231ac2');panel(287,92,1098,756,'#583c27','#362919');panel(294,99,1084,742,'#fcf0ce','#fdebaf');
 panel(294,99,1084,111,green,'#34583e');
 const title=sheet==='sleep'?'回屋睡觉':sheet==='wake'?'槐湾村的早晨':sheet==='book'?'浩林的小账本':sheet==='travel'?'搭车出门':sheet==='order'?(orderType==='owner'?tiers[biz.level]:'吴伯的菜店'):request.title;
 print(title,345,155,39,'#fff1c7');print('第 '+calendar()+' 天　／　萝卜 '+biz.stock+' 根　／　'+cash(balance()),1138,156,24,'#ffdf9c','right');
 print('返回  Esc',1280,156,23,'#fff8e0','center');
 if(sheet==='sleep'||sheet==='wake'){
  const next=calendar()+7-calendar()%7;
  center(today()?'今天是'+today().name+'的大集':'再过 '+(next-calendar())+' 天，'+fairAt(next).name+'开大集',294,36,green);
  if(sheet==='sleep'){
   center(today()?'睡醒就散集了。要赶今天的集，可以现在出发。':'夜里爷爷照看菜地，睡醒收好的菜都在筐里。',364,24,brick)
  }else{
   center(bookMessage+'　'+(biz.life.manual?farmReport():dailyPlan()[0]),363,23,brick);
   center('筐里有 '+biz.stock+' 根萝卜　·　'+(today()?'大集每根卖 '+today().rate+' 角':'下次收菜在第 '+biz.next+' 天'),434,25,green)
  }
 }else if(sheet==='book'){
  rect(835,244,2,494,'#af8b514d');
  const d=calendar(),next=Math.ceil(d/7)*7;
  print(today()?'今天 · '+today().name+'大集':'下次大集 · '+fairAt(next).name,346,267,32,green);
  print('第 '+next+' 天　'+fairAt(next).rate+' 角一根　每七天轮一次',346,319,23,brick);
  print(trip.sold===4&&!biz.sketch?'白天在村里按 V，找乐乐画招牌。':'麦场村、石桥村平时也能去逛。',346,375,22,muted);
  print(unlocked()?tiers[biz.level]+'　·　日售 '+capacity[biz.level]+' 根':'小菜地　·　已收 '+biz.produced+' 根',873,267,31,green);
  print('每两天收 '+yields[biz.land]+' 根'+(biz.bonus?'　间苗另加 2 根':'　帮忙间苗可多收 2 根'),873,319,22,muted);
  print('吴伯收 3 角　自己卖 5 角　大集多卖 3 根',873,374,21,brick);
  print('最近的账',873,613,22,green);
  if(!biz.log.length)print('桥头吴伯天天收菜，不限量。',873,667,22,muted);
  biz.log.slice(0,3).forEach((s,i)=>print(s,873,651+i*34,20,ink))
 }else if(sheet==='travel'){
  [stalls,wheatView,stoneView].forEach((img,i)=>{
   const v=villages[i],x=337+i*342,n=x+156,d=calendar(),due=d+((i+1)*7-d%21+21)%21;
   c.drawImage(img,x,250,312,176);
   print(i?v.name:'槐湾村 · 桥头',n,467,29,green,'center');
   print(due===d?'今天开大集':'第 '+due+' 天开大集',n,518,24,brick,'center');
   print(v.rate+' 角 / 根　'+(v.fee?'运费 '+v.fee+' 角':'免运费'),n,567,22,muted,'center')
  });
 }else if(sheet==='order'){
  const q=offers()[orderType],own=orderType==='owner';
  center(own?(onFair()?venue().name+'大集':'桥头零卖')+'　·　每天出摊一次':'爷爷的老朋友　·　天天收，不限量',281,30,green);
  center('单价 '+q.rate+' 角　×　'+units+' 根'+(q.fee?'　−　运费 '+q.fee+' 角':''),350);
  center('实收 '+cash(q.rate*units-q.fee),423,45,brick);
  center(units+' 根',523,33,green);center('这次最多卖 '+q.max+' 根，筐里还会剩 '+(biz.stock-units)+' 根。',603,22,muted)
 }else{
  center(request.title,360,43,green);center(request.detail,460,27,ink);center('核对好了再确认。',540,22,muted)
 }
 const list=controls();pickIndex(list);
 list.forEach((a,i)=>{
  const active=sheet==='order'?i===2:i===pageIndex;
  panel(a.x,a.y,a.w,a.h,!a.ok?'#e9ddc2':active?green:'#f1d9a6',a.ok?'#ab8d56':'#d8c8a9');
  print((sheet==='book'||sheet==='travel'?(i+1)+'　':'')+a.label,a.x+a.w/2,a.y+a.h/2,24,!a.ok?'#827660':active?'#fff8e3':ink,'center')
 });
 rect(344,759,980,1,'#c1a478');
 center(sheet==='travel'?'搭车免费，赶集卖出再扣运费。　·　数字选择　·　Esc 返回':(sheet!=='wake'&&bookMessage)||(sheet==='order'?'左右调整数量　·　E 核对　·　Esc 返回':'方向键选择　·　E 确认　·　Esc 返回'),798,22,bookMessage?brick:muted)
}
