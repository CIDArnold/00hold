// Verify both backing densities without a browser or a graphics driver.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const canvas={width:1672,height:941,getBoundingClientRect:()=>({width:1280})};
let matrix;
const env={window:{addEventListener(){},devicePixelRatio:2},canvas,W:1672,H:941,
 c:{setTransform(...m){matrix=m}},clamp:(x,a,b)=>Math.max(a,Math.min(x,b))};
vm.createContext(env);vm.runInContext(fs.readFileSync('village-render.js','utf8'),env);
env.fitDisplay();assert.equal(canvas.width,2560);
assert.deepEqual(matrix,[2560/1672,0,0,canvas.height/941,0,0]);
for(const [ratio,width] of [[1,1672],[4,3344],[1.5,1920]]){
 env.window.devicePixelRatio=ratio;env.fitDisplay();assert.equal(canvas.width,width)
}
const w=9,h=7;
for(const k of [2,3]){
 function draw(strip,flat){
  const out=new Uint8ClampedArray(w*h*k*k*4),p=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<w*h;i++)p.set(flat?[190,137,40,255]:[i*3,i,255-i,255],i*4);
  const g={createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),
   putImageData:(a,x,y)=>out.set(a.data,(x+y*w*k)*4)};
  const fn=env.villageSampler(g,p,w,h,k);
  for(let y=0;y<h;y+=strip)fn(y,Math.min(y+strip,h));
  return out
 }
 const flat=draw(3,true),out=draw(2,false);
 assert.deepEqual(draw(h,false),out);
 for(let j=0;j<flat.length;j+=4){
  assert.deepEqual([...flat.slice(j,j+4)],[190,137,40,255]);assert.equal(out[j+3],255)
 }
 if(k===3)for(let i=0;i<w*h;i++){
  const t=((Math.floor(i/w)*k+1)*w*k+i%w*k+1)*4;
  assert.deepEqual([...out.slice(t,t+3)],[3*i,i,255-i])
 }
}
console.log('PASS — display density, pixel centres, colour preservation and continuous terrain strips');
