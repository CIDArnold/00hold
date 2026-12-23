// node trade.test.cjs — run with the same scene and calendar modules as the offline game.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const env={assert,Image:class{},audio:{cue(){}},window:{addEventListener(){}},document:{getElementById:()=>({getContext:()=>({})})},localStorage:{setItem(){}}};
const read=f=>fs.readFileSync(f,'utf8');
const bundle=[...Array.from(read('index.html').matchAll(/script src="([^"]+)"/g),m=>m[1])].filter(s=>s!=='audio.js').map(read).join('\n').split('Promise.all([yard.decode()')[0];
vm.runInNewContext(bundle+`
let routes=0;
const check=(v)=>assert.ok(v);
skipToFair(true);check(preview&&away()&&onFair()&&biz.date===14&&biz.stock===24&&biz.level===1);
skipToFair();check(!loaded&&!preview&&calendar()===1);
day=5;loadBasket();picked=new Set([0,2,4,5,7]);ride(villages[0]);
check(firstSale(4));check(!firstSale(4)&&balance()===12&&biz.stock===0);
const firstSave=snapshot();applyGarden(firstSave);check(balance()===12);
trip.ended=true;check(!improve('land'));check(!unlocked());
check(advanceTo(7)===5&&unlocked());ride(villages[0]);
check(!tradeSale('owner',6));check(!tradeSale('owner',-1));check(!tradeSale('owner',0.5));
check(tradeSale('owner',4));check(!tradeSale('owner',1));check(tradeSale('buyer',1));check(balance()===43);
check(improve('level')&&improve('land')&&!improve('level')&&balance()===8);
advanceTo(9);ride(villages[0]);check(offers().owner.rate===5&&offers().owner.max===8);
check(tradeSale('owner',2)&&balance()===18);ride(villages[1]);check(!tradeSale('buyer',1)&&!tradeSale('owner',1));
check(spot('lan')&&!spot('he'));talkFarmer('lan');
advanceTo(14);ride(villages[1]);check(onFair()&&spot('lan')&&spot('he'));
check(offers().owner.max===11&&tradeSale('owner',11)&&balance()===103);
ride(villages[0]);check(!tradeSale('owner',1)&&tradeSale('buyer',1)&&balance()===106);
const save=snapshot();skipToFair(true);skipToFair();check(biz.met.includes('lan')&&balance()===106);
reset();applyGarden(save);check(biz.last===14&&balance()===106&&biz.met.includes('lan'));
check(improve('level')&&improve('land')&&!improve('level')&&!improve('land'));
advanceTo(21);ride(villages[2]);check(offers().owner.max===17&&tradeSale('owner',17)&&balance()===154);
for(const d of [21,22,28,29,35,36,42]){
 if(d>biz.date)advanceTo(d);
 for(const v of villages){
  ride(v);
  check(streets().legal(hero.x,hero.y));
  check(onFair()===(d%7===0&&v===villages[(d/7-1)%3]));
  check(Boolean(spot('owner'))===(onFair()||!away()));
  check(Boolean(spot('buyer'))===!away());
  for(const a of places()){
   check(streets().legal(a.x,a.y));
   for(const b of places()){
    if(a===b)continue;
    const p=streets().find(a,b).at(-1);
    assert.equal(p.x,b.x);assert.equal(p.y,b.y);routes++
   }
  }
  for(const dir of [1,-1]){
   const h={x:dir>0?255:1410,y:690};
   for(let j=0;j<288;j++)streets().walk(h,dir,0,5);
   check(dir>0?h.x>1400:h.x<265)
  }
 }
}
reset();const old={...firstSave,trip:{...firstSave.trip,ended:true,visits:['aunt','truck']}};delete old.biz;
applyGarden(old);check(calendar()===7&&balance()===20&&biz.stock===0);
globalThis.passed=routes;
`,env);
console.log('PASS — sales, upgrades, legacy saves, calendar, 42 crossings and',env.passed,'routes');
