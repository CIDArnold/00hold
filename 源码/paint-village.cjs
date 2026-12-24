// Run from 源码. This developer export has no effect on a running game or a save.
const fs=require('node:fs'),{chromium}=require('playwright');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const p=await browser.newPage();
  const top=read('village-layers.js').split('function villageRandom')[1].split('const villagePasses')[0];
  const neighborhood=read('neighborhood.js').split('function sceneryTile')[1].split('function drawTownship')[0];
  await p.addScriptTag({content:'const clamp=(a,b,c)=>Math.max(b,Math.min(a,c)),landscape=new Image(),yard=new Image(),stoneView=new Image(),marketArt=new Image();\nfunction villageRandom'+top+'\nfunction sceneryTile'+neighborhood+'\n'+read('village-render.js')+'\n'+read('village-paint.js')});
  await p.evaluate(async urls=>{
    await Promise.all([landscape,yard,stoneView,marketArt].map((im,i)=>{im.src=urls[i];return im.decode()}));
    window.skin=preparedSprites()
  },['village-base.png','yard.png','stone.png','market-empty.png'].map(f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')));
  for(const name of ['land','tree','homes','shops']){
   if(process.argv[2]&&!process.argv.slice(2).includes(name))continue;
   const data=await p.evaluate(key=>{
    let a;
    if(key==='land'){
     a=document.createElement('canvas');a.width=1448;a.height=1086;paintMeadow(a.getContext('2d'))
    }else a=key==='tree'?drawOrchard(skin):drawBuildings(skin,key==='homes');
    return a.toDataURL('image/webp',.982)
   },name);
   if(!data.startsWith('data:image/webp;'))throw Error(name);
   fs.writeFileSync('hw-'+name+'.webp',Buffer.from(data.split(',')[1],'base64'));console.log(name,data.length)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
