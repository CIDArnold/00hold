// UI, hit tests and camera stay in 1672 x 941 logical units on every display.
let displayChanged=true;
window.addEventListener('resize',()=>{displayChanged=true});
function screenTransform(){c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)}
function fitDisplay(){
 const ratio=canvas.getBoundingClientRect().width*(window.devicePixelRatio||1)/W;
 const scale=clamp(ratio,1,2),w=Math.round(W*scale),h=Math.round(H*scale);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 screenTransform();displayChanged=false
}

// Soft directional shade plus a short contact shadow. The same sun lights everyone.
function groundShadow(h){
 c.save();c.scale(h,h);
 c.translate(.12,-.036);c.rotate(-.21);c.scale(.47,.115);
 const shade=c.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'#45271967');shade.addColorStop(.62,'#562e2044');shade.addColorStop(1,'#48272100');
 disk(0,0,1,shade);c.restore();
 c.save();c.scale(h,h*.19);
 const foot=c.createRadialGradient(0,0,0,0,0,.25);
 foot.addColorStop(0,'#341c17ab');foot.addColorStop(.62,'#3d231d79');foot.addColorStop(1,'#42261500');
 disk(0,0,.25,foot);c.restore()
}

function drawVillageTerrain(g){g.drawImage(villageArt.land,0,0)}
const villageWidth=1448,villageHeight=1086;
let villageClose=null,villageDraft=null;
function drawVillageGround(){
 c.imageSmoothingEnabled=true;
 if(!villageClose&&!villageDraft){
  villageDraft=document.createElement('canvas');villageDraft.width=villageWidth;villageDraft.height=villageHeight;
  const g=villageDraft.getContext('2d');
  drawVillageTerrain(g);paintVillagePaths(g)
 }
 c.drawImage(villageClose||villageDraft,0,0,villageWidth,villageHeight);
 // Sprite sheets are much larger than their on-screen footprints.
 c.imageSmoothingQuality='medium'
}

// Spatial detail comes from neighbouring texels, never from the camera or frame time.
// Keep chroma intact. Limit local contrast on sunlit leaves and dark tile edges.
function terrainLighting(p,w,h){
 const lum=new Uint8Array(w*h);
 for(let i=0,j=0;i<lum.length;i++,j+=4)lum[i]=(p[j]*3+p[j+1]*6+p[j+2])*.1;
 for(let y=2;y<h-2;y++)for(let i=y*w+2;i<(y+1)*w-2;i++){
  const near=(lum[i-1]+lum[i+1]+lum[i-w]+lum[i+w])*.25;
  const wide=(lum[i-2]+lum[i+2]+lum[i-w*2]+lum[i+w*2]+lum[i-w-1]+lum[i-w+1]+lum[i+w-1]+lum[i+w+1])*.125;
  const d=(lum[i]-near)*.98+(lum[i]-wide)*.29;
  const light=d/(1+Math.abs(d)/41),j=i*4;
  p[j]+=light;p[j+1]+=light;p[j+2]+=light
 }
 return lum
}

// Build the close view once, in strips. No readbacks or procedural painting in the frame loop.
async function prepareVillage(){
 if(villageClose)return;
 const w=villageWidth,h=villageHeight,k=navigator.deviceMemory<=2?2:3;
 const base=document.createElement('canvas');base.width=w;base.height=h;
 const b=base.getContext('2d',{willReadFrequently:true,alpha:false});
 drawVillageTerrain(b);
 const result=document.createElement('canvas');result.width=w*k;result.height=h*k;
 const g=result.getContext('2d',{alpha:false});
 g.scale(k,k);g.imageSmoothingQuality='high';
 let data;
 try{data=b.getImageData(0,0,w,h)}catch(e){
  // Some browsers sandbox separate local files in the unbundled developer entry.
  if(e.name!=='SecurityError')throw e
 }
 if(data){
  const light=terrainLighting(data.data,w,h);
  const scaleRows=villageSampler(g,data.data,w,h,k);
  const paint=terrainPainter(g,data.data,light,w);
  for(let y=0;y<h;y+=64){
   await new Promise(resolve=>setTimeout(resolve,0));
   scaleRows(y,Math.min(y+64,h))
  }
  for(let y=0;y<h;y+=64){
   await new Promise(resolve=>setTimeout(resolve,0));
   paint(y,Math.min(y+64,h))
  }
 }else g.drawImage(base,0,0);
 villageClose=await stageVillage(result,k);villageDraft=null
}

// Material-specific, sub-texel brushwork in world space. Keep changes to value
// small on the dirt paths so characters and interactable items remain legible.
function terrainPainter(g,p,light,w){
 let seed=49961;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function mark(x,y,dx,dy,width,col){
  g.strokeStyle=col;g.lineWidth=width;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.stroke()
 }
 function dot(x,y,s,t,col){g.fillStyle=col;g.fillRect(x,y,s,t)}
 return (top,bottom)=>{
  g.lineCap='round';
  for(let y=Math.max(3,top);y<Math.min(bottom,villageHeight-3);y++){
   for(let x=3,i=y*w+3;x<w-3;x++,i++){
    const j=i*4,r=p[j],v=p[j+1],b=p[j+2],l=light[i],q=random();
    const dx=light[i+1]-light[i-1],dy=light[i+w]-light[i-w];
    if(v>b*1.75&&v>r*.94&&v>60&&r>b*1.23){
     if(q>.084)continue;
     const u=x+random(),z=y+random();
     const canopy=(y<130||Math.abs(dx)+Math.abs(dy)>49||v<102||r>v+6||(x>475&&x<828&&y>440&&y<626));
     if(canopy){
      // A leaf is a pair of connected facets with light on its upper edge.
      const len=.68+random()*1.21,h=(random()-.52)*2.2;
      mark(u,z+.35,len,h,.91,l>146?'#4b501b49':'#0b33294d');
      mark(u-.16,z-.32,len*.83,h*.84,.57,l>161?'#fff5a078':l>89?'#dfed6358':'#9eba4548')
     }else if(q<.014){
      const len=1.05+random()*3.1,slant=random()-.12;
      const tips=random()<.5?1:0;
      for(let k=-1;k<=tips;k++){
       const xx=u+k*.63,dd=(slant+k*.48)*len*.51,hh=len*(.65+random()*.42);
       mark(xx,z,dd,-hh,.58,'#3c501c49');
       mark(xx-.28+dd*.43,z-hh*.45,dd*.55,-hh*.59,.48,l>136?'#f9ed7a7a':'#c0d54b67')
      }
      if(random()<.055){dot(u+slant*2,z-len,.88,.75,'#fff2b3');dot(u+slant*2+.54,z-len+.44,.55,.53,'#d69e2f')}
     }else{
      dot(u,z,.38+random(),.46,l>145?'#fff1a426':'#c4df662f')
     }
    }else if(b>r+18&&v>r+14&&b>=v-17&&v>83&&q<.038&&(y>694||x>690&&x<1040||x>890&&y<393||y>566&&x<503)){
     const len=1+random()*4.5;
     mark(x,y,len,-.18,.45,'#0a485958');
     mark(x+.35,y-.5,len*.71,0,.39,l>154?'#fffbdeab':'#b3eee968')
    }else if(r>190&&v>134&&v<225&&r-v>24&&b<v-24&&q<.062&&(y>421||y>350&&x>446&&x<775)){
     const len=.5+random()*1.55;
     if(q<.0027){
      mark(x,y,len,-.26,.93,'#925a3480');mark(x-.2,y-.59,len*.72,-.18,.59,'#fff1bcbd')
     }else dot(x,y,len,.26+random()*.48,random()>.56?'#fff2b958':'#a85e3228')
    }else if(q<.087&&l>200&&Math.abs(dx)+Math.abs(dy)>43){
     dot(x,y,.77,.56,'#fffbd79c')
    }
   }
  }
 }
}

function villageDeck(g){
 function stroke(points,color,width){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 const planks=[721,734,747,760,773,786,799,811,823,835];
 for(let i=0;i<planks.length-1;i++){
  const a=planks[i],b=planks[i+1],lean=3.7-i*.36;
  for(let t=0;t<4;t++){
   const u=a+1.8+t*(b-a-3)/4,y=723+(i*5+t*13)%7;
   stroke([[u,y],[u-lean*.53+.41*Math.sin(t),735],[u-lean,747-t]],t%2?'#5c382c84':'#fce3b587',.48)
  }
  for(const y of [724,746]){
   const x=(a+b)/2-(y===724?0:lean);
   g.fillStyle='#46342b';g.fillRect(x-.6,y-.46,1.3,1.12);
   g.fillStyle='#ead4aa';g.fillRect(x-.6,y-.68,.94,.43)
  }
 }
 }
// Separable four-tap reconstruction. Read at pixel centres in both directions.
// Reuse four expanded rows so no second full-resolution pixel array is needed.
function villageSampler(g,p,w,h,k){
 const width=w*k,pitch=width*4;
 const rows=Array.from({length:4},()=>new Float32Array(pitch));
 function kernel(x){
  const t=(x+.5)/k-.5,i=Math.floor(t),f=t-i;
  const a=-.64*f*(1-f)*(1-f),d=-.64*f*f*(1-f);
  const c=f+a-2*d;
  return [i,a,1-a-c-d,c,d]
 }
 const weights=Array.from({length:k},(_,i)=>kernel(i));
 function expand(y){
  const row=rows[(y+4)%4],base=clamp(y,0,h-1)*w*4;
  for(let z=0;z<k;z++){
   const [offset,a,b,c,d]=weights[z];
   for(let x=0,j=z*4;x<w;x++,j+=4*k){
    const i=x+offset,m=base+Math.max(0,i-1)*4,n=base+Math.max(0,i)*4;
    const o=base+Math.min(w-1,i+1)*4,r=base+Math.min(w-1,i+2)*4;
    for(let t=0;t<3;t++)row[j+t]=p[m+t]*a+p[n+t]*b+p[o+t]*c+p[r+t]*d
   }
  }
 }
 let last=-3;
 return (top,bottom)=>{
  const strip=g.createImageData(width,(bottom-top)*k),dst=strip.data;
  for(let y=top;y<bottom;y++)for(let z=0;z<k;z++){
   const [offset,a,b,c,d]=weights[z],i=y+offset;
   while(last<i+2)expand(++last);
   const m=rows[(i+3)%4],n=rows[(i+4)%4],o=rows[(i+5)%4],r=rows[(i+6)%4];
   for(let j=0,t=((y-top)*k+z)*pitch;j<pitch;j+=4,t+=4){
    for(let u=0;u<3;u++)dst[t+u]=m[j+u]*a+n[j+u]*b+o[j+u]*c+r[j+u]*d;
    dst[t+3]=255
   }
  }
  g.putImageData(strip,0,top*k)
 }
}
