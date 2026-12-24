// The notebook is a view of the same calendar, inventory and village as the map.
const birchArt=new Image();birchArt.src='birch.png';
const lifeArt=[birchArt,motherSheet,parentSheet];
const familyDates={breakfast:0,lunch:0,dinner:0,message:0,reply:0,received:0};
function newLife(){
 return {...familyDates,outfit:1,ribbon:0,leafBook:0,pal:-1,flowers:0,cakes:0,given:0,pond:0,legs:0,sign:0,hollow:0,
  meadow:0,sticks:0,lastStick:0,help:0,thanks:0,homework:0,
  manual:false,plants:[null,null,null],basket:[0,0,0,0,0,0,0,0]}
}
function copyLife(s){return {...s,plants:s.plants.map(p=>p&&{...p}),basket:s.basket.slice()}}
function readLife(raw,d){
 const a=newLife();
 if(raw===undefined)return a;
 raw={...familyDates,...raw};
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 if(!raw||![-1,1,3].includes(raw.pal)||typeof raw.manual!=='boolean'||
  !Array.isArray(raw.basket)||raw.basket.length!==8||!raw.basket.every(count)||
  !Array.isArray(raw.plants)||raw.plants.length!==3||
  !raw.plants.every(p=>p===null||raw.manual&&p&&count(p.kind)&&p.kind<8&&
    count(p.water)&&p.water<=d&&count(p.sips)&&p.sips<=crops[p.kind].days&&typeof p.weed==='boolean'))
   throw Error('invalid notebook');
 for(const k of Object.keys(a))if(!['pal','leafBook','ribbon','outfit'].includes(k)&&typeof a[k]==='number'&&(!count(raw[k])||raw[k]>d))throw Error('invalid date');
 const {ribbon=0,leafBook=0,outfit=1}=raw;
 if(!count(outfit)||outfit>=outfits.length)throw Error('invalid outfit');
 if(!count(ribbon)||ribbon>westTrees.length||!count(leafBook)||leafBook>15)throw Error('invalid trees');
 return copyLife({...raw,ribbon,leafBook,outfit})
}
let lifePage='',lifeFocus=0;
function lifeActive(){return sheet==='life'}
function openLife(page='notes'){openBook('life');lifeFocus=0;lifePage=page}
function seasonIndex(d=calendar()){return Math.floor((d-1)/28)%4}
function seasonName(){return ['春天','夏天','秋天','冬天'][seasonIndex()]}
function seasonDate(){return seasonName()[0]+' · '+((calendar()-1)%28+1)+' 日'}
function seasonAir(){
 const s=seasonIndex();if(!s)return;
 rect(0,0,W,H,['','#edc8490b','#d4791a2e','#b3cde74f'][s]);
 if(s===1)return;
 for(let i=0;i<(s===3?107:27);i++){
  const x=(i*971+time*19+Math.sin(time+i)*23)%W,y=(i*499+time*(21+i%16))%H;
  disk(x,y,1.2+i%3,s===3?'#f8ffffbc':i%2?'#ce6015':'#ffbe46',s===3?2:1.8)
 }
}
function dailyPlan(){
 const m=biz.life,d=calendar();
 if(!inWoods()&&m.message&&!m.reply&&familyScene(3))return ['给妈妈捎句话','送纸箱的车改到星期三再来。','family3'];
 if(!inWoods()&&m.reply&&!m.received&&familyScene(2))return ['告诉爸爸一声','妈妈把日子写在挂历上了。','family2'];
 if(!inWoods()&&fieldOpen()&&m.manual&&m.plants.some(p=>p&&p.water!==d))return ['看看屋后三垄地',fieldStatus(),'farm'];
 if(!inWoods()&&m.cakes&&!m.given)return ['给西邻送两张饼','奶奶特意挑了两张边儿最脆的。','neighbor'];
 if(!m.flowers&&seasonIndex()===0&&!inWoods())return ['陪奶奶摘槐花','院里那串最低的，我踮脚就够得着。','tree'];
 if(!inWoods()&&m.flowers&&!m.cakes&&m.flowers<d)return ['看看奶奶的搪瓷盆','厨房里好香，奶奶又烙饼了！','bowl'];
 if(!inWoods()&&m.given&&!m.thanks&&m.given<d)return ['西邻送回了搪瓷盆','盆里好像还有东西。','bowl'];
 if(m.sticks>=3&&!m.help&&familyHere(0))return ['拿三根落枝给爷爷','爷爷说，先挑直的。','family0'];
 if(!inWoods()&&m.help&&!m.homework&&d>m.help&&familyScene(3))return ['看看妈妈在糊什么','昨晚睡前，桌上还只有几张牛皮纸。','family3'];
 if(inWoods()){
  if(trip.scene==='grove'){
   if(m.pal===3&&!m.hollow)return ['和虎子看看树洞','他一来，树洞里又有动静了。','hollow'];
   if(m.lastStick!==d)return ['草坡上有落枝','挑根直的，带回去给爷爷。','branch'];
   return ['去界石那儿看看','再往前就是一块长满草的荒地。','stoneMark']
  }
  if(m.pal===1&&!m.sign)return ['和乐乐去树屋','她的红铅笔已经削好了。','hut'];
  if(m.pal===3&&!m.hollow)return ['跟虎子往西走','穿过倒木旁边的林子。','west'];
  if(seasonIndex()<2&&(!m.pond||!m.legs&&d>=m.pond+12))return ['看看浅水潭','站在岸上，先别出声。','pool'];
  return ['往西林走','倒木旁边还有一条小路。','west']
 }
 if(!m.pond&&seasonIndex()===0)return ['林子里有个水潭','蹲在岸上看看，水草底下有什么？','woods'];
 if(m.pond&&!m.legs&&d>=m.pond+12&&seasonIndex()<2)return ['水潭里的小尾巴','都过去这么多天了，再去瞧瞧吧。','woods'];
 if(!m.sign)return ['约乐乐去树屋','她的书包里总装着一支红铅笔。','woods'];
 if(!m.hollow)return ['约虎子找树洞','倒木往西还有条小路，虎子敢走吗？','woods'];
 if(!m.meadow)return ['去西林看一看','林子深处的草坡上，有块旧界石。','woods'];
 if(!m.help&&m.lastStick!==d)return ['捡根落枝带回家','西林草坡上有干树枝，还差 '+(3-m.sticks)+' 根。','woods'];
 if(fieldOpen()&&farmTodo())return ['看看屋后三垄地',fieldStatus(),'farm'];
 if(today()&&trip.ended&&!inWoods())return ['今天去'+today().name+'赶集','出门前记得看看筐里有多少菜。','book'];
 const places=[['去看看歪槐树','locust'],['去小卖部逛逛','shop'],['去河边找伙伴','kids'],['去看看小猫','wood']];
 const [title,id]=places[d%4];return [title,'忙完手里的活，还有时间出去玩。',id]
}
function dailyVisit(o){
 const m=biz.life,d=calendar();
 let key='',scene='';
 if(o===tree&&!m.flowers&&!seasonIndex()){
  key='flowers';scene='day.flowers';for(let i=0;i<23;i++)petal(165+R()*235,184+R()*94)
 }else if(o===bowl&&m.flowers&&m.flowers<d&&!m.cakes){key='cakes';scene='day.cakes'}
 else if(o.id==='neighbor'&&m.cakes&&!m.given){key='given';scene='day.given'}
 else if(o===bowl&&m.given&&m.given<d&&!m.thanks){key='thanks';scene='day.thanks'}
 if(!key)return false;
 talk(scene,()=>{m[key]=d;saveGarden();notify(key==='flowers'?'明早看看搪瓷盆。':key==='given'?'饼送到了。':dailyPlan()[0],3)});
 return true
}
function followNote(id){
 sheet=null;
 if(id==='book'){openBook();return}
 if(id==='farm'){goField();return}
 if(['family0','family2','family3'].includes(id)){goRelative(Number(id.at(-1)));return}
 if(['tree','bowl','wood'].includes(id)){
  if(outdoors())changeScene('yard',738,765);
  approach(obj.find(o=>o.id===id));
  return
 }
 if(inWoods()&&spot(id)){direct(spot(id));return}
 if(trip.scene!=='town'){
  if(loaded&&!trip.fair){enterTown();dialog.after=()=>direct(spot(id));return}
  changeScene('town',510,478)
 }
 const place=spot(id);
 if(dist(hero.x-place.x,hero.y-place.y)<12)visit(place);else direct(place)
}
function lifeY(){return storageIssue||(!preview&&!outdoors()&&!loaded&&day===1&&!interacted)?277:preview?214:151}
function lifeTarget(x,y){return !overview&&x>=35&&x<=370&&y>=lifeY()&&y<=lifeY()+53}
function lifeTab(){
 if(overview)return;
 const y=lifeY();
 panel(35,y,335,53,'#40311bea','#eec88d');
 text('N',65,y+27,22,'#ffdc87','center',700);rect(87,y+13,1,27,'#dfb569');
 text(seasonName()[0]+' · '+dailyPlan()[0],103,y+27,21,'#fff0cc')
}
function lifeView(){
 const m=biz.life,plan=dailyPlan();
 if(lifePage==='invite')return ['白桦林口','倒木往西，还有一片林子。','入夜伙伴就要回家，白天再约。',[
  ['自己去走走',()=>startWoods(-1)],... [1,3].map(i=>['约'+residents[i][0]+'一起去',()=>startWoods(i),villageMinute<1080]),['先留在村里',()=>sheet=null]]];
 if(lifePage==='family'||lifePage==='waitMeal')return familyView();
 if(lifePage==='farm'||lifePage==='seed'||lifePage==='produce')return farmView();
 return ['浩林的小本子',plan[1],nextThought(),[
  [plan[0]+'　›',()=>followNote(plan[2])],
  [inWoods()?(m.pal<0?'回村':'和伙伴回村'):'去村北白桦林',()=>inWoods()?leaveWoods():followNote('woods')],
  ['找家人　·　一起吃饭',()=>openLife('family')],
  [fieldOpen()?'屋后菜地 · '+(m.manual?'自己打理':'跟爷爷学'):'卖完第一筐再找爷爷',()=>openLife('farm'),fieldOpen()]
 ]]
}
function nextThought(){
 const m=biz.life;
 if(trip.scene==='grove'&&m.leafBook)return '认得的树　'+species.filter((_,i)=>m.leafBook&(1<<i)).join('、');
 if(m.flowers===calendar())return '奶奶答应我，明早烙槐花饼。';
 if(m.given===calendar())return '明早别忘了去拿搪瓷盆。';
 if(m.help===calendar())return '妈妈说，明天让我帮她糊纸袋。';
 if(m.sign)return '树屋的画上签着三个字　柳双乐';
 if(m.pond&&!m.legs)return '不知道蝌蚪先长前腿，还是先长后腿？';
 return '林子里捡的落枝　'+m.sticks+' 根'
}
function lifeBoxes(){
 const rows=lifeView()[3],step=rows.length>5?62:78;
 return rows.map(([label,go,ok=true],i)=>({label,go,ok,x:500,y:362+i*step,w:672,h:step-12}))
}
function chooseLife(i){
 const b=lifeBoxes()[i];if(!b?.ok)return;
 sheet=null;b.go()
}
function lifeClick(x,y){
 if(lifePage==='closet'){closetClick(x,y);return}
 if(x>=1110&&x<1215&&y>=175&&y<=263){sheet=null;return}
 const i=lifeBoxes().findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 if(i>=0)chooseLife(i)
}
function lifeKey(k){
 if(lifePage==='closet'){closetKey(k);return}
 if(k==='y'&&lifePage==='family'){openCloset();return}
 if(k==='n'){sheet=null;return}
 if(/^[1-6]$/.test(k)){chooseLife(+k-1);return}
 const n=lifeBoxes().length;
 if(['w','s','arrowup','arrowdown'].includes(k))lifeFocus=(lifeFocus+(['w','arrowup'].includes(k)?n-1:1))%n;
 if(['enter','e',' '].includes(k))chooseLife(lifeFocus)
}
function drawTreeNote(x,y){
 c.save();c.translate(x,y);c.rotate(-.09);
 rect(-49,-34,100,70,'#b7955f');rect(-51,-36,100,70,'#fffdf1');
 for(let i=0;i<5;i++)rect(-49,-24+i*12,95,1,'#becea9');
 line([[-42,-7],[-20,-26],[4,-7],[-42,-7],[-39,13],[-3,12],[-4,-9]],'#b24b37',2.5);
 for(let u of [-28,-14])line([[u,9],[u-2,30]],'#5e4332',2);
 for(let v of [14,20,26])line([[-30,v],[-15,v]],'#5e4332',1.5);
 disk(23,-17,7,'#eb833c');text('柳双乐',20,19,15,'#922d24','center',600);c.restore()
}
function drawLife(){
 if(lifePage==='closet'){drawCloset();return}
 const [title,line1,line2]=lifeView();
 rect(0,0,W,H,'#13271eb0');panel(432,154,808,644,'#593820','#392515');
 panel(443,162,786,625,'#fff2cf','#eec98d');
 for(let i=0;i<17;i++){disk(468,202+i*34,5,'#936743');rect(445,200+i*34,24,4,'#b7a980')}
 text(seasonDate(),510,219,22,'#984529','left',700);
 text(title,836,218,35,'#294c36','center',700);text('收起 Esc',1186,219,21,'#72452a','right');
 rect(500,257,671,2,'#c49d69');
 text(line1,836,295,25,'#403022','center',600);
 text(line2,836,332,21,'#86552e','center');
 lifeBoxes().forEach(({label,x,y,w,h,ok},i)=>{
  const sel=i===lifeFocus&&ok;
  panel(x,y,w,h,sel?'#31583e':ok?'#edd8a9':'#e4deca','#b18c54');
  text(String(i+1),x+35,y+h/2,22,sel?'#ffda8f':'#926942','center',700);
  text(label,836,y+h/2,24,sel?'#fffae0':ok?'#3f3823':'#7c7667','center',600)
 });
 if(lifePage==='notes'){
  const m=biz.life;
  if(m.sign)drawTreeNote(556,706);
  text('落枝 '+m.sticks+' 根　·　'+(m.legs?'长腿的蝌蚪':m.pond?'水潭的小尾巴':'林间小路')+(m.meadow?'　·　西林界石':''),836,711,22,'#80502c','center')
 }
 text('数字选择　·　上下移动　·　E 确认',836,757,19,'#886943','center')
}
