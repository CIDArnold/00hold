const fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
let s=read('index.html').replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>');
for(const f of ['parents-room.png','mother.png','parents.png','birch.png','yard.png','boy.png','harvest.png','village-base.png','locals.png','kids.png','adults.png','market-empty.png','market.png','friend.png','crowd.png','farmers.png','stand.png','vendors.png','wheat.png','stone.png'])s=s.replace("'"+f+"'","'data:image/png;base64,"+fs.readFileSync(f).toString('base64')+"'");
for(const f of ['west-land.webp','west-trees.webp','hw-land.webp','hw-tree.webp','hw-homes.webp','hw-shops.webp'])s=s.replace("'"+f+"'","'data:image/webp;base64,"+fs.readFileSync(f).toString('base64')+"'");
fs.writeFileSync('../槐湾村 · 浩林家的院子.html',s);
