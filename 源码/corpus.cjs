// UTF-8 with BOM for Excel. One line per turn, in story order.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dest=path.resolve(__dirname,'../语料库');
fs.mkdirSync(dest,{recursive:true});
const entries=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'lines.js'),'utf8')+'\nvillageLines');
const rows=[['对话编号','场景和触发条件','当时的心情','句序','说话人','台词']];
for(const {id,scene,mood,turns} of entries){
 turns.forEach(([name,line],i)=>rows.push([id,scene,mood,i+1,name,line]))
}
const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');
fs.writeFileSync(path.join(dest,'槐湾村对白.csv'),'\uFEFF'+csv+'\n');
console.log(entries.length,'scenes,',rows.length-1,'turns,',new Set(rows.slice(1).map(row=>row[4])).size,'speakers or written notes')
