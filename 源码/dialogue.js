// Copy only the cursor, never shift or mutate the shared lines.
function talk(id,after=null,sleep=false){
 const scene=conversations.get(id);
 if(!scene)throw Error('Missing conversation '+id);
 if(quiet)toggleQuiet();
 dialog={scene,index:0,after,sleep,get name(){return scene.turns[this.index][0]}};
 keys.clear();hero.moving=false;toast=null;audio.cue('wood')
}
function sleepChoice(){return dialog?.sleep&&dialog.index===dialog.scene.turns.length-1}
function nextLine(){
 if(!dialog)return;
 if(dialog.index+1<dialog.scene.turns.length){dialog.index++;audio.cue('plink');return}
 const done=dialog.after;dialog=null;
 if(done)done()
}
function drawTalk(){
 const {scene,index,name}=dialog,prev=scene.turns[index-1],last=index===scene.turns.length-1;
 c.save();
 if(!outdoors()&&hero.y>713)c.translate(0,-535);
 panel(256,725,1160,170,'#241f17f5','#f5d197');
 text(name,302,774,29,name==='浩林'?'#c6e6ab':'#ffd582','left',700);
 if(prev&&prev[0]!==name){
  const words=prev[0]+'　'+prev[1];
  const size=Math.min(21,640/words.length);
  text(words,495,774,size,'#d6c5a6')
 }
 text(scene.turns[index][1],302,837,29);
 if(sleepChoice()){
  text('稍后  Esc',1220,774,22,'#eadbbf','right');
  text('睡觉  E',1368,774,24,'#ffda78','right',700)
 }else text(last&&!dialog.after?'收起  E':'继续  E',1368,774,22,'#eadbbf','right');
 c.restore()
}
function residentLine(o){
 const {index:i,voice}=o.person;
 const seen=biz.chat[i];
 if(o.status==='回家')return i===7&&seen%2?'chess.help':voice+'.home';
 if(o.status==='出门'&&i===3)return 'hu.first';
 if(i===2&&o.status==='出门')return 'man.last';
 if(i===5&&trip.sold&&!trip.ended&&biz.firstInPerson)return 'wu.street';
 if(i===1&&trip.sold){
  if(!biz.sketch)return trip.sold===4?'lele.gift':'lele.five';
  if(biz.sketch===1&&biz.chat[i]%3===1)return unlocked()?'lele.signed':'lele.keep'
 }
 if(o.status==='上工'||o.status==='去玩'||o.status==='散步'||o.status==='出门')return voice+'.go';
 if(i===5&&villageMinute>=1100)return 'wu.dusk';
 if((i===5||i===6)&&today()?.id==='market'&&biz.chat[i]%2===0)return voice+'.fairDay';
 if(i===6&&biz.greens===1)return 'wang.greens';
 if(i===6&&seen%3===2)return 'wang.plain';
 if(i===4&&seen%3===2)return 'tao.last';
 return voice+(seen%2?'.b':'.a')
}
function chatWith(o){
 const id=residentLine(o),i=o.person.index;
 talk(id,()=>{
  biz.chat[i]=(biz.chat[i]+1)%6;
  // A picture belongs to this save, including when the fair preview is active.
  if(id==='wang.greens')biz.greens=2;
  if(id==='lele.gift')biz.sketch=1;
  if(id==='lele.five')biz.sketch=2;
  saveGarden();
  if(id==='lele.gift')notify(unlocked()?'乐乐的画挂上摊了。':'收好招牌，摆摊时挂上。')
 })
}

// Pencil on a scrap of squared paper. The two roots deliberately differ in length.
function drawSketch(x,y,s){
 c.save();c.translate(x,y);c.rotate(-.085);c.scale(s,s);
 c.lineCap='round';c.lineJoin='round';
 rect(-33,0,6,62,'#543522');rect(-32,0,2,61,'#b7844d');
 rect(-42,-28,85,65,'#4e2b18');rect(-40,-26,81,61,'#c99358');
 rect(-38,-24,77,57,'#fff1c5');
 for(let j=-16;j<33;j+=8)rect(-37,j,75,1,'#bba2968a');
 for(let i=-30;i<38;i+=8)rect(i,-24,1,57,'#bba29677');
 for(const a of [-33,33])disk(a,-19,2.2,'#795330');
 for(const [u,v] of [[-14,-13],[-4,-19],[13,-15]]){
  line([[-2,-4],[u,v]],'#327042',4);line([[u,v],[u+2,v+6]],'#649434',2.5)
 }
 const roots=[[-1,-5],[-11,-6],[-16,-1],[-15,7],[-10,13],[-13,24],[-3,14],[1,11],[10,18],[9,9],[14,4],[13,-2],[8,-6],[-1,-5]];
 line(roots,'#aa362a',3);c.fillStyle='#e56947';c.fill();
 line([[-11,3],[-4,1],[9,-1],[-7,6],[5,4]],'#ffb56a',2);
 c.restore()
}
