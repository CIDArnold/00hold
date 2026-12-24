// The terrain, camera, paths and trees all use world pixels, independent of screen size.
const westWidth=4800,westHeight=2700,westEntry=[4460,1370];
const westSigns=prepare([
 ['hollow','老栎树洞',800,1435,800,1110,660,1040,940,1390],
 ['stoneMark','旧界碑',2580,645,2580,380,2480,392,2680,590],
 ['branch','捡落枝',3100,2260,3100,2125,3000,2130,3200,2298],
 ['return','回树屋',4660,1370,4620,1240,4550,1220,4800,1480]
]);
function westRandom(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function westRoad(x){return 1400+110*Math.sin((x-150)*.0025)+85*Math.sin((x+510)*.00345)}
function northTrail(y){return 2480+135*Math.sin(y*.004)}
function southTrail(y){return 2920+200*Math.sin(y*.004)}
function toDirt(x,y){
 return Math.min(Math.abs(y-westRoad(x))+(x<813?813-x:0),
  Math.hypot(x-northTrail(y),Math.max(0,630-y,y-1400)),
  Math.hypot(x-southTrail(y),Math.max(0,1460-y,y-2220)),
  Math.hypot(x-3100,y-2240)-88,Math.hypot(x-800,y-1435)-109,
  Math.hypot(x-2580,y-636)-52,Math.hypot(x-4540,y-1370)-72)
}
const species=['白桦','栎树','山杨','榆树'];
function createWestTrees(){
 const rand=westRandom(90417),list=[];
 // One persistent number per trunk. Never renumber these when filtering a harvest.
 for(let i=0;i<18000;i++){
  const x=Math.round(75+rand()*(westWidth-150)),y=Math.round(281+rand()*(westHeight-388));
  if(toDirt(x,y)<100||westSigns.some(a=>Math.hypot((x-a.x)*.92,y-a.y)<(a.id==='hollow'?322:224)))continue;
  if(list.some(t=>((x-t.ax)/184)**2+((y-t.base)/146)**2<1))continue;
  const type=rand()<.55?(x>3150?0:y<900?2:x<1900?1:3):Math.floor(rand()*4);
  const size=.76+rand()*.48;
  const r=Math.ceil([27,38,26,33][type]*size);
  const tag=list.length+1;
  list.push({id:'trunk'+tag,tag,type,label:species[type],size,variant:Math.floor(rand()*5),
   ax:x,ay:y-110*size,base:y,r,x,y:y+r+20,flip:rand()<.5?-1:1})
 }
 return list.sort((a,b)=>a.base-b.base)
}
const westTrees=createWestTrees();
function makeWestRoads(){
 const obstacles=westTrees.map(t=>({x:t.ax,y:t.base,r:t.r})).concat([{x:800,y:1320,r:104},{x:2580,y:548,r:75}]);
 const bins=new Map(),cell=160;
 for(const o of obstacles){
  for(let j=Math.floor((o.y-o.r)/cell);j<=Math.floor((o.y+o.r)/cell);j++)
   for(let i=Math.floor((o.x-o.r)/cell);i<=Math.floor((o.x+o.r)/cell);i++){
    const k=j*40+i;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)
   }
 }
 function legal(x,y){
  if(x<28||x>westWidth-28||y<194||y>westHeight-30)return false;
  const group=bins.get(Math.floor(y/cell)*40+Math.floor(x/cell));
  return !group||group.every(o=>(x-o.x)**2+(y-o.y)**2>=o.r**2)
 }
 function connect(a,b){
  if(!legal(a.x,a.y)||!legal(b.x,b.y))return false;
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
  for(const o of obstacles){
   if(o.x+o.r<Math.min(a.x,b.x)||o.x-o.r>Math.max(a.x,b.x)||o.y+o.r<Math.min(a.y,b.y)||o.y-o.r>Math.max(a.y,b.y))continue;
   const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/len));
   if((a.x+dx*t-o.x)**2+(a.y+dy*t-o.y)**2<o.r**2)return false
  }
  return true
 }
 const step=24,nx=200,ny=113,points=Array.from({length:nx*ny},(_,i)=>({x:i%nx*step,y:Math.floor(i/nx)*step}));
 const free=points.map(p=>legal(p.x,p.y));
 function find(a,b){
  if(!legal(a.x,a.y))return [];
  if(connect(a,b))return [{x:b.x,y:b.y}];
  const prev=new Int32Array(points.length).fill(-1),queue=new Int32Array(points.length);
  let start=0,end=0,best=-1,d=Infinity;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const k=(Math.round(a.y/step)+j)*nx+Math.round(a.x/step)+i;
   if(free[k]&&connect(a,points[k])){queue[end++]=k;prev[k]=k}
  }
  while(start<end){
   const u=queue[start++],p=points[u],dd=(b.x-p.x)**2+(b.y-p.y)**2;
   if(dd<d){d=dd;best=u;if(d<step**2&&connect(p,b))break}
   for(const v of [u-1,u+1,u-nx,u+nx]){
    if(prev[v]!==-1||!free[v]||!legal((p.x+points[v].x)/2,(p.y+points[v].y)/2))continue;
    prev[v]=u;queue[end++]=v
   }
  }
  if(best<0)return [];
  const raw=[];
  for(let k=best;;k=prev[k]){raw.push(points[k]);if(k===prev[k])break}
  raw.reverse();if(connect(points[best],b))raw.push({x:b.x,y:b.y});
  const out=[];let here=a;
  for(let i=0;i<raw.length;){
   let j=raw.length-1;
   while(j>=i&&!connect(here,raw[j]))j--;
   if(j<i)return [];
   out.push(here=raw[j]);i=j+1
  }
  return out
 }
 function walk(p,dx,dy,speed){
  const turns=[0,.26,-.26,.52,-.52,.78,-.78,1.04,-1.04,1.31,-1.31,1.51,-1.51];
  const count=Math.ceil(speed/4),angle=Math.atan2(dy,dx);
  for(let i=0;i<count;i++)for(const turn of turns){
   const x=p.x+speed/count*Math.cos(angle+turn),y=p.y+speed/count*Math.sin(angle+turn);
   if(legal(x,y)){p.x=x;p.y=y;break}
  }
 }
 return {legal,connect,walk,find}
}
const westRoads=makeWestRoads();
function westCamera(){
 if(overview)return {x:0,y:0,zoom:W/westWidth};
 return {zoom:1,x:clamp(hero.x-W/2,0,westWidth-W),y:clamp(hero.y-H*.61,0,westHeight-H)}
}
function westTarget(x,y){
 const sign=westSigns.find(o=>x>=o.l&&x<=o.r&&y>=o.t&&y<=o.b);
 if(sign)return sign;
 // Hit the rooted trunk, never the canopy hiding a walkable gap.
 return westTrees.findLast(t=>Math.abs(x-t.ax)<t.r+5&&y>=t.base-(overview?70:124*t.size)&&y<=t.base+14)
}
function nearbyWest(){
 let near=null,best=92;
 for(const o of westSigns){
  const d=dist(hero.x-o.x,hero.y-o.y);
  if(d<best){near=o;best=d}
 }
 if(near)return near;
 best=46;
 for(const t of westTrees){
  const d=dist(hero.x-t.ax,hero.y-t.base)-t.r;
  if(d<best){best=d;near=t}
 }
 return near
}
let treeMotion=null;
function examineTree(t){
 const m=biz.life;
 treeMotion={tag:t.tag,when:time};
 const id=m.ribbon===t.tag?'tree.own':m.pal===1&&!m.leafBook?'tree.lele':m.pal===3&&!m.leafBook?'tree.hu':
  'tree.'+t.type+(m.leafBook&(1<<t.type)?'.again':'');
 talk(id,()=>{
  m.leafBook|=1<<t.type;saveGarden();
  notify(t.label+'　·　认得 '+species.filter((_,i)=>m.leafBook&(1<<i)).length+' / 4 种树。',2.6)
 })
}
function markWestTree(){
 const t=nearbyWest();
 if(!t?.tag){notify('先走到树干旁。');return}
 const m=biz.life;m.ribbon=m.ribbon===t.tag?0:t.tag;
 saveGarden();notify(m.ribbon?'红绳系好了。按 V 能找到这棵树。':'把红绳收进兜里。',3)
}
function westHints(){
 if(path.length){
  c.save();c.setLineDash([3,13]);c.lineCap='round';
  line([[hero.x,hero.y],...path.map(p=>[p.x,p.y])],'#fff0a2c7',5);c.restore()
 }
 const tagged=westTrees.find(t=>t.tag===biz.life.ribbon),aim=heading||hover||nearbyWest();
 c.save();screenTransform();
 for(const o of [...westSigns,tagged,aim]){
  if(!o||markers.some(m=>m.place===o))continue;
  const x=(o.ax-cam.x)*cam.zoom,y=((o.tag?o.base-88:o.ay)-cam.y)*cam.zoom;
  if(x<10||x>W-10||y<10||y>H-10)continue;
  const label=o.tag?(o===tagged?'红绳 · ':'')+o.label:o.id==='branch'&&biz.life.lastStick===calendar()?'草坡':o.label;
  const yy=overview?y-32:y;
  if(!overview&&x<395&&yy<240)continue;
  ribbon(clamp(x,106,W-106),clamp(yy,45,H-116),label,aim===o||o===tagged,o)
 }
 if(overview){
  const x=hero.x*cam.zoom,y=hero.y*cam.zoom;
  disk(x,y,12,'#ffebaf');disk(x,y,8,'#b62c16')
 }
 c.restore()
}
function westHud(){
 const t=nearbyWest(),canTie=!overview&&t?.tag;
 panel(1442,844,193,64);text(overview?'返回  V':'西林图  V',1539,876,25,'#fff1cc','center',600);
 if(canTie){
  panel(1190,844,233,64,'#77301ff0');text((biz.life.ribbon===t.tag?'解下红绳':'系上红绳')+'  R',1306,876,23,'#fff3ca','center',600)
 }
 const s=overview?'点地标或树干前往':toast&&toast.until>time?toast.text:
  heading?'去'+heading.label+'　·　方向键接手':t?'E　'+(t.tag?'看看这棵':'')+t.label:'点树干认树　·　按 V 看西林';
 const w=s.length*23+52;panel(836-w/2,855,w,53);text(s,836,882,22,'#fff3c9','center')
}
