// Exercise navigation and actual renderer selection without launching the game.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const script=Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])
 .filter(f=>f!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
const canvas={getContext:()=>new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})};
const env={assert,console,Image:class{},audio:{cue(){}},window:{addEventListener(){}},
 document:{getElementById:()=>canvas,createElement:()=>canvas},localStorage:{setItem(){}}};
vm.runInNewContext(script+`
const shots=[],render=drawChild;
drawChild=(...args)=>{shots.push(args);render(...args)};
const maps=[['yard',701,566],['town',751,733],['market',400,732],['stone',400,732],['wheat',400,732]];
for(const [scene,x,y] of maps){
 reset();changeScene(scene,x,y);
 const step=()=>scene==='yard'?updateHero(1/60):walkStreet(1/60);
 const draw=()=>scene==='yard'?actor():traveler();
 const modes=['z','','shift'];
 let previous=0;
 for(const m of [1,2,0]){
  keys=new Set(['d',modes[m]]);const start=hero.x;step();
  assert.equal(hero.mode,m);assert.equal(hero.dir,1);
  assert.ok(Math.abs(hero.x-start-moveSpeed(scene,m)/60)<.001);
  assert.ok(hero.cycle>previous&&hero.cycle<previous+.08);
  previous=hero.cycle;draw();assert.equal(shots.at(-1)[2],m)
 }
 keys=new Set(['a']);step();assert.equal(hero.dir,3);draw();
 keys.clear();step();draw();assert.equal(hero.moving,false);
 assert.equal(shots.at(-1)[2],null);
 path=[{x:x+22,y}];keys.add('z');step();draw();assert.equal(hero.mode,0);
 for(let n=0;n<50;n++)step();
 assert.equal(hero.x,x+22);assert.equal(hero.moving,false);
 const before=shots.length;
 for(const key of ['w','s']){keys=new Set([key]);step();draw();assert.equal(hero.dir,key==='w'?2:0)}
 assert.equal(shots.length,before)
}
reset();
for(const i of [0,1,2,3,4,5,6,7,8]){
 const p=dayPlan(i,1),pt=positionAt(p,p.plan[0].depart+.1);
 const n=shots.length;drawLocal(pt);
 if(i<5){
  assert.equal(shots.at(-1)[0],i+1);
  assert.equal(shots.at(-1)[2],p.pace>=38?2:1);
  assert.equal(shots.at(-1)[3],Math.floor(pt.phase*8))
 }else assert.equal(shots.length,n)
}
reset();hero.dir=1;filled=true;
const n=shots.length;actor();act('pour',plots[0],1.26);actor();assert.equal(shots.length,n);
console.log('PASS — three speeds, keyboard, path, stop and turn on five maps, nine villagers and watering');
`,env)
