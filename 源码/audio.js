// Short synthesized cues. All clocks stop with the page.
const audio=(()=>{
 let ac,g,white,enabled=true,next=2;
 function start(){
  if(!enabled||!window.AudioContext)return;
  if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new AudioContext();g=ac.createGain();g.gain.value=.47;g.connect(ac.destination);
  white=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  let v=white.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
  const wind=ac.createBufferSource();wind.buffer=white;wind.loop=true;
  const low=ac.createBiquadFilter();low.frequency.value=560;
  const gain=ac.createGain();gain.gain.value=.043;
  wind.connect(low).connect(gain).connect(g);wind.start();
 }
 function play(f,to,dur,volume,delay=0,shape='sine'){
  if(!ac||!enabled)return;
  const t=ac.currentTime+delay,env=ac.createGain(),noisy=shape==='noise';
  let src=noisy?ac.createBufferSource():ac.createOscillator(),osc=src;
  if(noisy){src.buffer=white;osc=ac.createBiquadFilter();osc.type='bandpass';osc.Q.value=.85;src.connect(osc)}
  else src.type=shape;
  osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur);
  env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(volume,t+Math.min(.02,dur*.25));env.gain.exponentialRampToValueAtTime(.0001,t+dur);
  osc.connect(env).connect(g);src.start(t);src.stop(t+dur+.02)
 }
 function cue(n){
  if(n==='step'){play(470+Math.random()*110,210,.15,.19,0,'noise');play(150,60,.085,.065)}
  if(n==='pump'){[0,.35,.7].forEach(t=>{play(430,205,.23,.1,t,'triangle');play(950,270,.19,.12,t,'noise');play(1340,1280,.25,.028,t+.12)});splash(.77,20)}
  if(n==='pour')splash(.32,16);
  if(n==='wood'){play(240,120,.18,.19);play(640,180,.18,.23,0,'noise')}
  if(n==='plink'){play(1160,1000,.29,.065);play(1880,1830,.15,.035)}
  if(n==='win')[523,659,784,1046].forEach((f,i)=>play(f,f,.85,.088,i*.095,'triangle'))
 }
 function splash(at,n){for(let i=0;i<n;i++){let t=at+i*.044;play(3500,1400,.19,.09,t,'noise');let f=480+Math.random()*470;play(f,1.8*f,.09,.034,t)}}
 return {start,cue,tick(t){if(t>next&&ac){next=t+5+Math.random()*8;let f=2200+Math.random()*780;play(f,f*1.4,.28,.024);play(f*1.23,.82*f,.24,.02,.22);play(f*1.29,f,.19,.016,.4)}},
 toggle(){enabled=!enabled;if(enabled)start();if(g)g.gain.setTargetAtTime(enabled?.47:0,ac.currentTime,.02);return enabled}}
})();
