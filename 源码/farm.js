// Grandpa's regular crop still goes to the usual stall. The back rows can be
// taken over independently. Count watered nights, never elapsed calendar days.
const crops=[
 ['小白菜',2,3,3,'#83bd42'],['樱桃萝卜',3,4,4,'#df4936'],
 ['黄瓜',3,4,4,'#397941'],['西红柿',4,5,5,'#ed5632'],
 ['大白菜',4,4,5,'#a0bf4b'],['胡萝卜',3,3,5,'#ef8127'],
 ['棚里菠菜',3,3,5,'#4c9b55'],['棚里蒜苗',2,3,4,'#76af31']
].map(([name,days,amount,price,color])=>({name,days,amount,price,color}));
let sowIndex=0;
function produceValue(){return biz.life.basket.reduce((n,v,i)=>n+v*crops[i].price,0)}
function wateredNights(p){return p.sips-(p.water===calendar()?1:0)}
function ripePlant(p){return !!p&&wateredNights(p)>=crops[p.kind].days}
function needsWeeding(p){return !p.weed&&wateredNights(p)>=1&&!ripePlant(p)}
function careName(kind){return ['除草','搭架除草','间苗除草','盖棚除草'][Math.floor(kind/2)]}
function plantState(i){
 const p=biz.life.plants[i];
 if(!p)return biz.beds[i]?'选种':'开垦';
 return crops[p.kind].name+' · '+(ripePlant(p)?'收获':needsWeeding(p)?careName(p.kind):p.water===calendar()?'浇过了':seasonIndex()===3?'温水浇地':'浇水')
}
function farmTodo(){return biz.life.manual?biz.life.plants.some(p=>!p||p.water!==calendar()):!!ripeCount()}
function farmReport(){
 const n=ripeCount(),ps=biz.life.plants;
 if(n)return '能收 '+n+' 垄，摘好带到吴伯那里。';
 const weeds=ps.filter(p=>p&&needsWeeding(p)).length,water=ps.filter(p=>p&&p.water!==calendar()).length;
 return weeds||water?'除草 '+weeds+' 垄　·　浇水 '+water+' 垄':ps.every(Boolean)?'今天浇好了，明早再来。':'空着的地可以播种。'
}
function farmView(){
 const m=biz.life,value=produceValue();
 if(lifePage==='produce')return [onDuty(5)?'吴伯的菜店':'桥头代收筐','这一篮时令菜，合计 '+cash(value)+'。',basketText(),[
  ['卖掉这篮时令菜',sellProduce,value>0],['先卖院里的萝卜',visitBuyer,!!biz.stock],['再想想',()=>sheet=null]]];
 const options=crops.slice(2*seasonIndex(),2*seasonIndex()+2);
 if(lifePage==='seed')return [backBeds[sowIndex].label+' · '+seasonName()+'播种','每天浇一回，出苗后拔一次草。','种子是爷爷留的。换季后，这一茬还能接着种。',options.map((crop,j)=>[
  crop.name+'　'+crop.days+' 天　收 '+crop.amount+' 份　每份 '+crop.price+' 角',()=>sow(sowIndex,2*seasonIndex()+j)])];
 if(!m.manual)return ['屋后的三垄地','自己打理后，每天浇水，出苗后除草。','每季 28 天。原来种下的萝卜照常成熟，收完再换种。',[
  ['继续跟爷爷种萝卜',goField],['接手三垄地，自己选种',()=>{m.manual=true;saveGarden();openLife('farm')}]]];
 return [seasonName()+'的菜地',farmReport(),value?basketText():['春天种小白菜和樱桃萝卜。','夏天种黄瓜和西红柿。','秋天种大白菜和胡萝卜。','入冬了，菠菜和蒜苗都盖小棚。'][seasonIndex()],[
  ...backBeds.map((b,i)=>[b.label+'　'+(biz.beds[i]>=2?bedPrompt(b).split(' · ').at(-1):plantState(i)),()=>{if(trip.scene!=='town')goField();direct(b)}]),
  ['送时令菜去桥头　'+cash(value),()=>{ride(villages[0]);direct(spot('buyer'))},value>0],
  ['收完后交还给爷爷',()=>{m.manual=false;saveGarden();openLife('farm')},!m.plants.some(Boolean)]
 ]]
}
function basketText(){
 const goods=biz.life.basket.map((n,i)=>n?crops[i].name+' × '+n:'').filter(Boolean);
 return goods.length<=3?goods.join('　'):goods.slice(0,2).join('　')+' 等 '+goods.length+' 种'
}
function sellProduce(){
 const value=produceValue();
 if(!value||trip.scene!=='market'||!trip.ended)return;
 biz.life.basket.fill(0);biz.money+=value;note('时令菜　+'+cash(value));
 talk(onDuty(5)?'farm.sell':'farm.crate',()=>notify('时令菜卖了 '+cash(value)+'。'))
}
function sow(i,kind){
 if(!biz.life.manual||biz.beds[i]!==1||biz.life.plants[i]||Math.floor(kind/2)!==seasonIndex())return;
 biz.life.plants[i]={kind,sips:0,water:0,weed:false};
 saveGarden();notify(crops[kind].name+'种好了，按 E 浇水。')
}
function tend(b){
 const i=b.i,m=biz.life,p=m.plants[i];
 if(!p){sowIndex=i;openLife('seed');return}
 const crop=crops[p.kind];
 let stage=2;
 if(ripePlant(p)){
  m.basket[p.kind]+=crop.amount;m.plants[i]=null;stage=5;
  notify('收了 '+crop.amount+' 份'+crop.name+'，吴伯那里能卖。',3)
 }else if(needsWeeding(p)){
  p.weed=true;stage=0;notify(['草拔干净了，按 E 浇水。','架子搭好了，按 E 浇水。','苗间好了，按 E 浇水。','小棚盖好了，按 E 浇水。'][Math.floor(p.kind/2)])
 }else if(p.water===calendar()){
  notify('今天浇过了。还要长 '+(crop.days-wateredNights(p))+' 天。');return
 }else{
  p.water=calendar();p.sips++;
  notify(p.sips===crop.days?'明早就能收了。':'今天浇好了，明早再来。')
 }
 fieldEffect={seasonal:true,bed:b,start:time,stage,x:hero.x,y:hero.y};saveGarden()
}
function drawPlants(){
 if(!biz.life.manual)return;
 for(const [i,p] of biz.life.plants.entries()){
  if(!p)continue;
  const crop=crops[p.kind],b=backBeds[i],ready=ripePlant(p),age=wateredNights(p);
  for(let j=0;j<3;j++){
   const x=b.x+[13,-15,12][j],y=128+j*17;
   if(p.water===calendar())disk(x,y,15,'#482516af',5);
   if(!age){disk(x,y,2,'#f2bc75',1.2);continue}
   const r=ready?10:4+age*1.2;
   if(p.weed&&[2,3].includes(p.kind)){
    line([[x-6,y],[x,y-22],[x+5,y]],'#6d4623',2);line([[x-6,y-12],[x+7,y-12]],'#d09d5b',1.6)
   }
   disk(x+1,y+2,r*1.4,'#38251399',r*.52);
   for(let k=-2;k<=2;k++){
    const h=r*(1.05-.25*Math.abs(k));
    line([[x,y],[x+k*r*.58,y-h]],'#183921',r*.55);
    disk(x+k*r*.54,y-h,r*.32,k%2?'#528733':'#93b541',r*.5);
    disk(x+k*r*.54-1,y-h-2,r*.16,'#cedb65',r*.18)
   }
   if(ready&&[0,4,6,7].includes(p.kind)){
    for(let k=-1;k<=1;k++){
     const v=p.kind===7?18:11,u=p.kind===7?1.7:4;
     disk(x+k*3,y-v*.41,u,crop.color,v*.56);
     line([[x,y-1],[x+k*4,y-v*.8]],'#d7e796',1.5)
    }
   }else if(ready&&[2,5].includes(p.kind)){
    line([[x-3,y-5],[x+4,y+4]],p.kind===2?'#164e28':'#ad4c18',7);
    line([[x-3,y-7],[x+3,y+2]],crop.color,5);rect(x-2,y-7,2,5,'#ffeea2')
   }else if(ready){disk(x,y-2,6,'#573622',5);disk(x,y-3,5,crop.color,4.7);disk(x-1.5,y-5,2,'#ffe4a9',1)}
   if(needsWeeding(p))for(const k of [-1,0,1])line([[x-15,y],[x-15+k*5,y-11+3*k*k]],'#ccd73e',2)
  }
  if(p.weed&&p.kind>=6){disk(b.x,146,36,'#e6f6ff42',28);line([[b.x-34,157],[b.x-29,122],[b.x,113],[b.x+29,122],[b.x+34,157]],'#f2edcd',1.6)}
 }
}
