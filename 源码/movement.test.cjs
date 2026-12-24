// npm dependencies are not required. Run with node movement.test.cjs
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const env={audio:{cue(){},start(){}},Image:class{},document:{getElementById:()=>({getContext:()=>({})})},window:{addEventListener(){}}};
vm.createContext(env);
const src=fs.readFileSync('game.js','utf8').split('Promise.all([yard.decode()')[0];
for(const name of ['roads.js','stride.js','motion.js','residents.js','trade.js','journey.js','garden.js','family.js','life.js','farm.js','grove.js','forest.js','neighborhood.js'])vm.runInContext(fs.readFileSync(name,'utf8'),env);vm.runInContext(src,env);
const move=vm.runInContext(`(x,y,seq,fps,fast)=>{
 reset();hero.x=x;hero.y=y;
 for(const [input,s] of seq){
  keys=new Set(input.split(''));if(fast)keys.add('shift');
  for(let i=0;i<Math.round(fps*s);i++){
   updateHero(1/fps);
   if(!legal(hero.x,hero.y))throw Error('entered obstacle');
   if(path.length||aim)throw Error('unexpected auto walk')
  }
 }
 return [Math.round(hero.x),Math.round(hero.y)]
}`,env);
const cases=[
 [701,566,[['d',1.22]],x=>x>1030,'spawn to right of pump'],
 [800,610,[['w',.21],['d',1.05]],x=>x>1040,'top after filling'],
 [800,610,[['s',.31],['d',1.15]],x=>x>1040,'bottom after filling'],
 [1080,565,[['a',1]],x=>x<802,'upper return'],
 [1080,690,[['a',1]],x=>x<802,'lower return'],
 [800,610,[['d',1.2]],x=>x>1050,'hold right after filling'],
 [1080,610,[['a',1.2]],x=>x<805,'slide back'],
 [701,566,[['wd',1.45]],x=>x>1000,'diagonal up'],
 [800,610,[['sd',1.35]],x=>x>1020,'diagonal down'],
 [921,505,[['s',1]],(x,y)=>y<=605,'pump solid from top'],
 [921,686,[['w',1]],(x,y)=>y>=658,'pump solid from bottom']
];
let failures=[],total=0;
for(const fps of [20,30,60,144])for(const fast of [false,true])for(const [x,y,seq,ok,name] of cases){
 const at=move(x,y,seq,fps,fast);total++;if(!ok(...at))failures.push([name,fps,fast,at]);
}
console.log(total,'checks;',failures.length,'failed',failures.slice(0,6));
assert.equal(failures.length,0);
