// Source art for the west forest. Run paint-west.cjs after changing it.
function westBrush(width,height,seed,scale=1){
 const a=document.createElement('canvas');a.width=Math.ceil(width*scale);a.height=Math.ceil(height*scale);
 const g=a.getContext('2d'),rnd=westRandom(seed);
 g.scale(scale,scale);g.lineCap=g.lineJoin='round';
 const pick=list=>list[Math.floor(rnd()*list.length)];
 function oval(x,y,r,h,color,turn=0){
  g.beginPath();g.ellipse(x,y,r,h,turn,0,Math.PI*2);g.fillStyle=color;g.fill()
 }
 function path(p,col,w){
  g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}
  else{g.fillStyle=col;g.fill()}
 }
 function dot(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function leaves(x,y,n,r,light){
  const colors=light?['#435a1c','#758321','#98a92d','#c5c943','#dfd754']:['#142f20','#24421b','#516520','#839528','#bdb935'];
  for(let j=0;j<n;j++){
   const f=(rnd()-.5)*r,l=rnd()*r*.54+2;
   path([x,y,x+f*.5,y-l*.76,x+f,y-l],pick(colors),1.2+rnd()*2)
  }
 }
 function bed(x,y,w,n){
  for(let i=0;i<n;i++){
   const u=x+(rnd()-.5)*w,v=y+rnd()*16;
   if(i%3===0){
    const t=3+rnd()*9;oval(u,v,t,t*.6,'#2c321d');oval(u-2,v-2,t*.8,t*.41,pick(['#63563a','#9e8557','#55492e']));dot(u-t*.54,v-4,t*.6,2,'#c2ad70')
   }else leaves(u,v,6,7+rnd()*21,rnd()>.48);
   if(i%5===0){
    for(let j=0;j<3;j++){
     const s=u+rnd()*10,b=v-9-rnd()*13;
     path([u,v,s,b],'#677028',1.2);oval(s,b,2.6,2,pick(['#eabd30','#fff7af','#fff5d5']));dot(s-1,b,1,1,'#8e541a')
    }
   }
  }
 }
 return {a,g,rnd,pick,oval,path,dot,leaves,bed}
}
function westLand(){
 const {a,g,dot,oval,rnd,pick,path,leaves}=westBrush(westWidth,westHeight,717,2/3);
 const w=a.width,h=a.height,b=g.createImageData(w,h),data=b.data;
 const rows=Array.from({length:w},(_,x)=>westRoad(x*1.5));
 const ns=Array.from({length:h},(_,y)=>northTrail(y*1.5)),ss=Array.from({length:h},(_,y)=>southTrail(y*1.5));
 const noise=Float32Array.from({length:256*256},()=>rnd()-.5);
 function patch(x,y){
  const i=x|0,j=y|0,k=(i&255)+(j&255)*256,dx=x-i,dy=y-j;
  return (noise[k]*(1-dx)+noise[(k+1)&65535]*dx)*(1-dy)+(noise[(k+256)&65535]*(1-dx)+noise[(k+257)&65535]*dx)*dy
 }
 for(let j=0;j<h;j++){
  const y=j*1.5;
  for(let i=0;i<w;i++){
   const x=i*1.5,k=(i+j*w)*4;
   const d=Math.min(Math.abs(y-rows[i])+Math.max(0,813-x),
    Math.max(Math.abs(x-ns[j]),630-y,y-1400),Math.max(Math.abs(x-ss[j]),1460-y,y-2220),
    Math.sqrt((x-3100)**2+(y-2240)**2)-85,Math.sqrt((x-800)**2+(y-1435)**2)-105,
    Math.sqrt((x-2580)**2+(y-636)**2)-52,Math.sqrt((x-4540)**2+(y-1370)**2)-72);
   const big=patch(x/154,y/117),med=patch(x/38,y/29),fine=patch(x/9,y/6),grain=rnd()-.5;
   const e=d+big*78+med*43+fine*17+grain*13;
   const soil=Math.max(0,Math.min(1,(74-e)*.043));
   const sun=Math.min(1.18,.81+big*.48+med*.26+fine*.18+Math.max(0,175-d)*.0014);
   const grit=grain*22+fine*30+med*17;
   data[k]=(99+soil*126+grit+big*28)*sun;data[k+1]=(124+soil*53+grit)*sun;
   data[k+2]=(49+soil*68+grit*.61)*sun;data[k+3]=255
  }
 }
 g.putImageData(b,0,0);
 const grass=['#87912d','#a5ad39','#596d26','#bec455','#405525','#c1bc46','#47592b','#677e2b'];
 for(let i=0;i<84000;i++){
  const x=rnd()*westWidth,y=rnd()*westHeight,d=toDirt(x,y);
  if(d<65+rnd()*10){
   const size=rnd()*3+1;
   dot(x,y,size*1.6,2,pick(['#89613666','#fff8af80','#78432033']));
   if(rnd()<.07){oval(x,y,size*1.9,size,'#895f37aa');oval(x-2,y-2,size*1.7,size*.67,'#efca94')}
   continue
  }
  const height=3+rnd()*9;
  for(let n=0;n<4;n++){
   const u=x+rnd()*13,l=height*rnd();
   path([u,y,u+rnd()*6-3,y-l],pick(grass),1+rnd()*1.5)
  }
  if(i%34===0){
   for(let z=0;z<6;z++){
    const u=x+rnd()*34,v=y+rnd()*20;
    path([u,v,u+1,v-12],'#546329',1.5);
    oval(u+1,v-13,2.6,2,pick(['#ffd75c','#fff5d4','#fef1ae','#edaa24']));dot(u+1,v-12,1,1,'#b36324')
   }
  }
 }
 // Project shadows to the right, broken up by small patches of sun.
 for(const t of [...westTrees,{ax:800,base:1320,size:2.1}]){
  const {ax:x,base:y,size:s}=t;
  path([x-12*s,y,x+164*s,y-64*s,x+176*s,y-26*s,x+8*s,y+4*s],'#162d2157');
  oval(x,y,52*s,14*s,'#1c281885');
  for(let n=0;n<42;n++)oval(x+s*(32+rnd()*207),y+s*(rnd()*122-94),s*(16+rnd()*41),s*(6+rnd()*15),'#102f221c',-.27);
  for(let n=0;n<34;n++){
   const u=x+rnd()*171-86,v=y+rnd()*56-23;
   if(n<25)dot(u,v,4+rnd()*6,2,pick(['#c8913b','#583f1d','#ffd461','#44371d','#b56123']));
   else leaves(u,v,7,17,n%2)
  }
 }
 return a
}
// Wood grain follows the direction of each bough instead of horizontal strips.
function westTreeSkin(type,variant,ancient=false){
 const {a,g,rnd,oval,dot,pick,bed,path,leaves}=westBrush(ancient?870:444,ancient?772:476,8021+type*341+variant*178,1);
 const birch=type===0,slim=type===2;
 const bark=birch?['#362e25','#776452','#c8b596','#efe3c7','#fff8d9']:
  slim?['#292620','#594c38','#938265','#b6a383','#e9cf9c']:['#241912','#462c20','#69432c','#916039','#b68146'];
 const palettes=[
  ['#102e23','#234523','#395c22','#578223','#859d27','#adbd2d','#d4d943','#fff290'],
  ['#152d1f','#233c1e','#385122','#586827','#79862b','#9baa30','#c8c93c','#f0e663'],
  ['#11382b','#25512c','#426c2d','#689538','#95b434','#bcca47','#e2df67','#fff5a4'],
  ['#0d3025','#154731','#285832','#427530','#689334','#91af35','#b9cb3d','#e1ec74']
 ];
 const palette=palettes[type];
 g.translate(a.width/2,a.height-30);
 function limb(x,y,u,v,r,q){
  const dx=u-x,dy=v-y,l=Math.hypot(dx,dy);
  g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx)+Math.PI/2);
  path([-r,0,-q,-l,q,-l,r,0],bark[0]);oval(0,-1,r*.985,Math.min(r*.66,9),bark[2]);
  for(let i=0;i<9;i++){
   const f=i/5-1,t=f+.25;
   const ext=Math.min(9,r*.4);
   path([f*r,ext*(1-f*f),f*q,-l-1,t*q,-l-1,t*r,ext*(1-t*t)],bark[[1,2,3,4,3,3,2,2,1][i]])
  }
  for(let i=0;i<l*r*.066;i++){
   const p=rnd(),w=r*(1-p)+q*p,z=(rnd()-.5)*1.86*w;
   if(birch&&rnd()<.28)dot(z,-p*l,Math.min(w-z,rnd()*9+2),1+rnd()*3,pick(['#312d27','#6d5c4a','#403327']));
   else path([z,-l*p,z+(rnd()-.5)*3,-l*p-rnd()*Math.min(18,l*(1-p))],pick(['#1a1c2044','#30190688','#fff0ae5c','#05080030']),.7+rnd()*2)
  }
  g.restore()
 }
 function bough(x,y,pts,r,q){
  const n=pts.length/2;
  for(let i=0;i<n;i++){
   const u=pts[i*2],v=pts[i*2+1];
   limb(x,y,u,v,r+(q-r)*i/n,r+(q-r)*(i+1)/n);x=u;y=v
  }
 }
 const radius=ancient?88:birch?15:slim?16:type===1?27:20;
 const shoulder=ancient?-318:-185,lean=ancient?-40:(rnd()-.5)*33;
 for(let i=0;i<(ancient?18:7);i++){
  const x=(rnd()-.5)*radius*4.8;
  bough(x*.23,-radius*.89,[x*.58,-9,x*.88,rnd()*12-4,x,rnd()*18-3],radius*(.18+rnd()*.24),1.8)
 }
 bough(0,-5,[lean*.4,shoulder*.27,lean*.14,shoulder*.56,lean,shoulder,lean+17,shoulder*1.45],radius,radius*.47);
 const tips=[];
 for(let j=0;j<10;j++){
  const side=j%2?1:-1,wide=(ancient?290:slim?69:type===1?133:105);
  const x=side*wide*(.57+rnd()*.43),y=shoulder*(1.08+j*.052+rnd()*.19);
  bough(lean*.3,shoulder*(.58+rnd()*.38),[x*.4,y*.66,x*.58,y*.83,x*.91,y*.89,x,y],radius*(.19+rnd()*.29),2);
  tips.push([x,y])
 }
 if(ancient){
  // Nest opening, scar tissue, root flares, moss and bracket fungi.
  for(let i=0;i<17;i++){
   const s=i%2?1:-1,span=58+i*2;
   bough(-32+s*(22+i),-306+rnd()*48,[s*span*.73-13,-203,s*span,-136,s*(span+4),-68,s*(span+32),-21,s*(span+70+rnd()*40),1],10+rnd()*7,2)
  }
  for(let i=0;i<12;i++){
   const r=67-i*1.85;
   g.save();g.scale(r/64,r/64);g.translate(0,-10-i*2);
   const ring=new Path2D('M-62 -4 Q-53 -21 -62 -70 Q-71 -107 -36 -139 Q-21 -157 -17 -199 Q-10 -173 4 -167 C43 -152 65 -101 58 -68 Q50 -31 69 -8 Q22 1 -62 -4');
   g.fillStyle=['#301f12','#795432','#c78849','#7e4a20','#855c31','#512f1d','#402112','#693918','#321a12','#2b1411','#1e120c','#110d08'][i];g.fill(ring);
   g.restore()
  }
  for(let j=0;j<68;j++){
   const u=(rnd()-.5)*189;
   oval(u,-1+rnd()*11,4+rnd()*13,2+rnd()*5,pick(['#64442b','#51311e','#94623a','#927733','#54561e']))
  }
  for(let j=0;j<34;j++){
   const s=j%2?1:-1,h=rnd()*85;
   const u=s*(54+rnd()*23);
   path([u,-h-24,u+s*3,-h-54,u-s*8,-h-90],pick(['#291811aa','#dd9d4877','#b97e4955']),2)
  }
  for(const side of [-1,1])for(let i=0;i<24;i++){
   const x=side*(65+rnd()*59),y=-rnd()*49;
   leaves(x,y,9,16+rnd()*25,i%3)
  }
  for(let i=0;i<8;i++){
   const x=-80-rnd()*15,y=-61-rnd()*96,r=8+rnd()*14;
   oval(x,y,r,6,'#643214');oval(x,y-2,r,5,'#ffc873');oval(x+1,y-4,r*.92,4,'#b5591e');
   oval(x+1,y-5,r*.58,2,'#e9812b')
  }
 }
 bed(0,0,radius*4+23,ancient?49:12);
 function mass(x,y,r){
  // Lit and shaded clusters of leaves with jagged, open silhouettes.
  const bumps=[];
  for(let n=0;n<24;n++){
   const t=rnd()*6.283,d=Math.sqrt(rnd())*.82;
   const u=x+Math.cos(t)*d*r,v=y+Math.sin(t)*d*r*.72,s=r*(.19+rnd()*.26);
   bumps.push({u,v,s});oval(u,v,s,s*.8,palette[0])
  }
  bumps.sort((p,q)=>q.v-p.v);
  for(const {u,v,s} of bumps){
   const light=Math.max(1,Math.min(5,Math.round(3-(v-y)*2/r-(u-x)/r+rnd()-.45)));
   oval(u,v,s*.94,s*.72,palette[light-1]);
   for(let i=0;i<s*3.6;i++){
    const t=rnd()*Math.PI*2,d=Math.sqrt(rnd()),dx=Math.cos(t)*d,dy=Math.sin(t)*d;
    const a=u+s*dx,b=v+dy*s*.81;
    const l=Math.max(0,Math.min(7,Math.round(light-dy*1.68-dx*.87+rnd()*2.9-1.59)));
    oval(a,b,1.2+rnd()*2.8,1.3+rnd()*4.9,palette[l],dx+(.5-rnd())*.93);
    if(l>=5&&rnd()>.35)dot(a-1,b-2,2,2,palette[Math.min(7,l+1)])
   }
  }
 }
 const spread=ancient?125:slim?55:birch?66:75;
 tips.sort((p,q)=>q[1]-p[1]);
 for(const [x,y] of tips)mass(x,y,spread*(.63+rnd()*.37));
 for(let j=0;j<9;j++){
  const x=(rnd()-.5)*(ancient?280:slim?83:144);
  const y=(ancient?-410:-241)-(ancient?156:slim?126:83)*(j/9)-rnd()*28;
  mass(x,y,spread*(.85+rnd()*.33))
 }
 return a
}
function westStone(){
 const {a,g,oval,dot,pick,path,rnd,bed,leaves}=westBrush(332,258,10523);
 g.translate(166,216);
 oval(23,-1,114,26,'#29251085');
 const outline=[-67,4,-72,-109,-67,-123,-70,-152,-55,-177,-40,-178,-32,-188,24,-185,56,-170,63,-133,60,-99,67,-95,69,4];
 path(outline,'#392e24');
 path([-60,-4,-64,-137,-51,-175,-29,-187,29,-181,56,-168,65,0],'#786e5c');
 path([-64,0,-70,-113,-64,-129,-65,-152,-53,-175,-15,-174,35,-157,42,-73,38,-69,45,-63,45,0],'#bcab89');
 path([-65,-152,-54,-175,-33,-187,24,-183,55,-168,36,-157,-20,-168],'#e4d3a5');
 path([-64,-122,-68,-153,-55,-175,-49,-171,-58,-135,-58,-114,-63,-90,-58,-3,-68,0],'#e8d29d');
 path([35,-156,55,-169,61,-133,59,-99,66,-94,64,-32,50,-51,48,-109],'#6a624e');
 g.save();g.beginPath();for(let i=0;i<outline.length;i+=2)g.lineTo(outline[i],outline[i+1]);g.clip();
 for(let i=0;i<2600;i++){
  const x=rnd()*142-72,y=-rnd()*187;
  dot(x,y,1+rnd()*3,1+rnd()*2,pick(['#3a302034','#fff9ce65','#fff0bc51','#28241720']));
  if(i<135)dot(x,y,2,rnd()*23,'#3e322409')
 }
 for(let n=0;n<8;n++){
  const x=rnd()*120-65,y=n%2?-170:-40;
  path([x,y,x+5,y+8,x+2,y+17,x+10,y+22],'#4b453480',1.5)
 }
 g.font='bold 78px "KaiTi","STKaiti","Noto Serif CJK SC",SimSun,serif';g.textAlign='center';
 for(const [col,x,y] of [['#f9e2af',-11,-58],['#533529',-13,-61],['#a44127',-12,-59]]){
  g.fillStyle=col;g.fillText('界',x,y)
 }
 for(let j=0;j<330;j++)dot(rnd()*80-53,-135+rnd()*89,1+rnd()*1.5,2,'#dbc79c78');
 g.restore();
 for(let i=0;i<180;i++){
  const x=rnd()*132-66,y=i<42?-170+Math.abs(x)*.26+rnd()*8:-rnd()*31;
  oval(x,y,2+rnd()*4,1+rnd()*3,pick(['#586123','#80862b','#a4a93e','#40461f']))
 }
 bed(0,-4,216,42);for(let i=0;i<8;i++)leaves(68+i*5,6,8,rnd()*33+23,i%2);
 return a
}
