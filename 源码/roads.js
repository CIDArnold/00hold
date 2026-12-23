// World coordinates match the original artwork. A road is a chain of capsules.
function roadNetwork(w,h,roads){
 const edges=[];
 for(const [radius,...points] of roads){
  for(let i=2;i<points.length;i+=2){
   const x=points[i-2],y=points[i-1],vx=points[i]-x,vy=points[i+1]-y;
   edges.push({x,y,vx,vy,len:vx*vx+vy*vy||1,r2:radius**2})
  }
 }
 function project(t){return t<=0?0:t>=1?1:t}
 function legal(x,y){
  if(x<0||y<0||x>=w||y>=h)return false;
  for(const e of edges){
   const dx=x-e.x,dy=y-e.y,t=project((dx*e.vx+dy*e.vy)/e.len);
   if((dx-t*e.vx)**2+(dy-t*e.vy)**2<=e.r2)return true
  }
  return false
 }
 // Route over the same footprint as manual walking. Use real endpoints for interaction.
 const step=5,nx=Math.ceil(w/step),ny=Math.ceil(h/step),grid=new Uint8Array(nx*ny);
 const point=k=>({x:(k%nx)*step,y:Math.floor(k/nx)*step});
 for(let k=0;k<grid.length;k++){const p=point(k);grid[k]=legal(p.x,p.y)?1:0}
 function connect(p,q){
  const d=Math.ceil(Math.hypot(q.x-p.x,q.y-p.y));
  for(let i=1;i<d;i++)if(!legal(p.x+(q.x-p.x)*i/d,p.y+(q.y-p.y)*i/d))return false;
  return true
 }
 const neighbors=[];
 function find(from,to){
  const prev=new Int32Array(grid.length).fill(-1),queue=[];
  const f=Math.round(from.y/step)*nx+Math.round(from.x/step);
  for(const a of [0,-1,1,-nx,nx,-nx-1,-nx+1,nx-1,nx+1]){
   if(grid[f+a]&&connect(from,point(f+a))){queue.push(f+a);prev[f+a]=f+a;break}
  }
  if(!queue.length)return [];
  let end=queue[0],best=Infinity;
  for(let i=0;i<queue.length;i++){
   const k=queue[i],p=point(k),d=(p.x-to.x)**2+(p.y-to.y)**2;
   if(d<best){end=k;best=d;if(d<6.25)break}
   if(!neighbors[k]){
    const list=[];
    for(const a of [-1,1,-nx,nx,-nx-1,-nx+1,nx-1,nx+1]){
     const next=k+a;
     if(!grid[next])continue;
     if(Math.abs(a)>1&&Math.abs(a)!==nx&&(!grid[k+nx*Math.sign(a)]||!grid[next-nx*Math.sign(a)]))continue;
     if(connect(p,point(next)))list.push(next)
    }
    neighbors[k]=list
   }
   for(const next of neighbors[k]){
    if(prev[next]!==-1)continue;
    prev[next]=k;queue.push(next)
   }
  }
  const result=[],raw=[];
  for(let k=end;k!==prev[k];k=prev[k])raw.push(point(k));
  raw.push(point(queue[0]));raw.reverse();
  if(best<=64&&legal(to.x,to.y)&&connect(point(end),to))raw.push({x:to.x,y:to.y});
  let base=from;
  for(let i=0;i<raw.length;){
   let j=raw.length-1;
   while(j>i&&!connect(base,raw[j]))j--;
   if(!connect(base,raw[j]))break;
   base=raw[j];result.push(base);i=j+1
  }
  return result
 }
 function walk(p,dx,dy,speed){
  const n=Math.ceil(speed/1.75);
  // Guide horizontal steps onto the planks from the wide bends on either bank.
  if(w===1448&&dy===0&&p.y>653&&p.y<775){
   if(dx>0&&p.x>556&&p.x<722)dy=Math.max(-.74,Math.min(.74,(732-p.y)/Math.max(20,712-p.x)));
   if(dx<0&&p.x>829&&p.x<895)dy=Math.max(-.85,Math.min(.85,(732-p.y)/Math.max(16,p.x-831)));
   if(dx<0&&p.x>528&&p.x<720)dy=Math.max(-.6,Math.min(.6,(682-p.y)/(p.x-507)));
  }
  const angle=Math.atan2(dy,dx);
  // Project the step along a bank when walking around a bend, never across the water.
  for(let i=0;i<n;i++){
   const len=speed/n;
   for(const t of [0,15,-15,30,-30,45,-45,60,-60,75,-75]){
    const a=angle+t*Math.PI/180,x=p.x+Math.cos(a)*len,y=p.y+Math.sin(a)*len;
    if(legal(x,y)){p.x=x;p.y=y;break}
   }
  }
 }
 return {legal,find,walk,connect}
}
const lanes=[
 [15,544,421,542,450,519,471,481,498,448,530,427,564,423,606],
 [15,475,494,395,479,316,473,254,455,213,458],
 [17,421,606,397,643,357,663,308,678,211,686,148,684],
 [16,421,609,465,635,493,654],
 [22,482,651,515,680,560,689,612,699,663,716,718,732],
 [18,550,690,609,680,653,697,709,730],
 [27,551,689,474,738,396,810,313,895,233,948,152,1038,99,1061],
 [15,704,733,847,733],
 [19,834,733,846,701,881,662,922,642,930,604,943,562,1000,555,1052,543,1117,508,1186,474,1186,441],
 [18,836,734,895,752,955,771,1008,790,1095,797,1163,811,1269,795,1371,768],
 [20,847,700,852,661,875,640],
 [22,489,524,465,549,448,588]
];
const townRoads=roadNetwork(1448,1086,lanes);
const footpaths=roadNetwork(1448,1086,lanes.map(([r,...pts])=>[r-3,...pts]));
const marketRoads=roadNetwork(1672,941,[
 [28,146,600,179,645,274,755],
 [46,108,742,274,755,497,719,865,730,1210,716,1540,738],
 [55,190,670,255,671,590,660,928,649,1206,674,1516,691],
 [51,280,785,863,807,1290,784]
]);
