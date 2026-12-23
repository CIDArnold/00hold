// All amounts are integer jiao. The first five roots belong to the story until packed.
const villages=[
 {id:'market',name:'槐湾村',rate:7,fee:0},
 {id:'wheat',name:'麦场村',rate:8,fee:3},
 {id:'stone',name:'石桥村',rate:9,fee:5}
];
const tiers=['花布地摊','木板摊','遮阳棚'],capacity=[4,8,14],costs=[20,55],yields=[5,8,12],landCosts=[15,45];
const price=3;
let biz;
function initialTrade(packed=false){
 const date=trip.fair?7:5;
 return {date,stock:packed&&!trip.sold?5:0,money:trip.sold*5,first:trip.sold*5,firstDay:date,
  next:date+2,level:0,land:0,last:0,produced:packed?5:0,met:[],log:[],bonus:0}
}
function readTrade(state,packed){
 const s=state??initialTrade(packed);
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 if(!['date','stock','money','first','firstDay','next','level','land','last','produced','bonus'].every(k=>count(s[k]))||
  s.date<5||s.next<=s.date||s.next>s.date+2||s.level>2||s.land>2||s.bonus>2||s.last>s.date||
  s.stock>s.produced||!!s.first!==!!trip.sold||s.firstDay>s.date||
  !Array.isArray(s.met)||!s.met.every(id=>farmers.some(f=>f.id===id))||
  !Array.isArray(s.log)||!s.log.every(v=>typeof v==='string')||s.log.length>4||
  (!trip.ended&&(s.produced!==(packed?5:0)||s.stock!==(packed&&!trip.sold?5:0))))throw Error('invalid market record');
 biz=s
}
function loadBasket(){loaded=true;biz.produced=biz.stock=5}
function balance(){return biz.money}
function cash(n){return n<10?(n?n+' 角':'0 元'):Math.floor(n/10)+' 元'+(n%10?' '+n%10+' 角':'')}
function calendar(){return loaded?biz.date:day}
function fairAt(d){return d%7===0?villages[(d/7-1)%villages.length]:null}
function today(){return fairAt(calendar())}
function venue(){return villages.find(v=>v.id===trip.scene)}
function onFair(){return !!today()&&today()===venue()}
function away(){return trip.scene==='wheat'||trip.scene==='stone'}
function unlocked(){return trip.ended&&biz.produced>=10}
function note(s){biz.log.unshift('第 '+calendar()+' 天　'+s);biz.log.length=Math.min(4,biz.log.length);saveGarden()}
function firstSale(q){
 if(!loaded||trip.scene!=='market'||trip.sold||biz.stock!==5||![4,5].includes(q))return false;
 trip.sold=q;biz.stock=0;biz.firstDay=calendar();biz.money=biz.first=price*q;
 note('吴伯收菜　'+q+' 根　+'+cash(biz.first));return true
}
function advanceTo(d){
 if(!trip.ended||!Number.isSafeInteger(d)||d<=biz.date||d>biz.date+7)return;
 let got=0;
 for(;biz.next<=d;biz.next+=2){
  got+=yields[biz.land]+biz.bonus;biz.bonus=0
 }
 villageMinute=morning;biz.date=d;biz.stock+=got;biz.produced+=got;
 changeScene('yard',823,487);light=0;
 if(got)note('爷爷帮忙收菜　+'+got+' 根');
 return got
}
function offers(){
 const fair=onFair()?venue():null;
 const own=unlocked()&&biz.last!==calendar()&&(fair||trip.scene==='market');
 return {buyer:{max:trip.scene==='market'&&trip.ended?biz.stock:0,rate:price,fee:0},
  owner:{max:own?Math.min(biz.stock,capacity[biz.level]+(fair?3:0)):0,rate:fair?fair.rate:5,fee:fair?fair.fee:0}}
}
function tradeSale(id,n){
 const q=offers()[id];
 if(!q||!Number.isInteger(n)||n<=0||n>q.max)return false;
 const net=n*q.rate-q.fee;
 biz.money+=net;biz.stock-=n;
 if(id==='owner')biz.last=calendar();
 note((id==='buyer'?'吴伯收菜':onFair()?venue().name+'大集':'桥头摆摊')+'　'+n+' 根　+'+cash(net));
 return true
}
function improve(k){
 if(!trip.ended||!['land','level'].includes(k)||k==='level'&&!unlocked())return false;
 const cost=(k==='land'?landCosts:costs)[biz[k]];
 if(!cost||cost>biz.money)return false;
 biz.money-=cost;biz[k]++;
 note((k==='level'?tiers[biz.level]:'扩种菜地')+'　−'+cash(cost));return true
}
const farmers=[
 {id:'lan',name:'兰婶',home:'wheat',goods:'馒头和鸡蛋',hello:'刚揭了锅盖，半个村都闻得着。赶集那天，我挑两笼去。',again:'又来啦？这回可别踩着院门旁那只芦花鸡。',busy:'浩林，又碰上你啦。来，替婶看看馒头蒸开花了没？'},
 {id:'he',name:'何大爷',home:'stone',goods:'河鲜',hello:'石桥底下那片回水湾，鱼都爱往那儿钻。',again:'来瞧桥底下的鱼？你一跺脚，它们就藏起来了。',busy:'认出我啦？今早刚从石桥下捞的，看这尾巴还会甩呢。'}
];
function talkFarmer(id){
 const f=farmers.find(item=>item.id===id),known=biz.met.includes(id);
 if(!known){biz.met.push(id);saveGarden()}
 say(f.name+(onFair()?'　·　'+f.goods:''),[onFair()?(known?f.busy:'浩林吧？我从'+villages.find(v=>v.id===f.home).name+'来卖'+f.goods+'。旁边给你留了块地方。'):known?f.again:f.hello])
}
