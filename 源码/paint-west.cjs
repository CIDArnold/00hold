// Developer-only export. The offline game loads these two WebP textures directly.
const fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const read=f=>fs.readFileSync(f,'utf8');
  const prepare=read('journey.js').split('\n').find(l=>l.startsWith('function prepare('));
  await page.addScriptTag({content:prepare+'\n'+read('grove.js')+'\n'+read('west-paint.js')});
  const exportImage=async (name,code)=>{
   const data=await page.evaluate(code);
   if(!data.startsWith('data:image/webp;'))throw Error('WebP export failed');
   fs.writeFileSync(name,Buffer.from(data.split(',')[1],'base64'))
  };
  await exportImage('west-land.webp',()=>westLand().toDataURL('image/webp',.95));
  await exportImage('west-trees.webp',()=>{
   const a=document.createElement('canvas');a.width=2220;a.height=2676;
   const g=a.getContext('2d');
   for(let t=0;t<4;t++)for(let v=0;v<5;v++)g.drawImage(westTreeSkin(t,v),444*v,476*t);
   g.drawImage(westTreeSkin(1,33,true),0,1904);g.drawImage(westStone(),880,1904);
   return a.toDataURL('image/webp',.965)
  });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
