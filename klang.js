// Töne für die Games. Alles wird live im Browser erzeugt, es werden keine Tondateien geladen.
const KLANG=(()=>{
let ac=null,aus=null,rausch=null,motor=null,regen=null,an=true;
try{an=localStorage.getItem('funk-spiel-ton')!=='aus'}catch{}
const start=()=>{
 if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(!K)return false;ac=new K();aus=ac.createGain();aus.gain.value=an?.8:0;const k=ac.createDynamicsCompressor();aus.connect(k).connect(ac.destination);
  rausch=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=rausch.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume();return true};
const huelle=(l,d,t=0,ein=.005)=>{const g=ac.createGain(),n=ac.currentTime+t;g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(l,n+ein);g.gain.exponentialRampToValueAtTime(.0001,n+d);g.connect(aus);return g};
const ton=(f,d=.15,{art='triangle',l=.2,t=0,zu=f,ein}={})=>{if(!ac||!an)return;const o=ac.createOscillator(),n=ac.currentTime+t;o.type=art;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,zu),n+d);o.connect(huelle(l,d,t,ein));o.start(n);o.stop(n+d+.05)};
const luft=(d,{l=.3,t=0,art='lowpass',f=800,zu=f,q=1,ein}={})=>{if(!ac||!an)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),n=ac.currentTime+t;s.buffer=rausch;s.loop=true;b.type=art;b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(Math.max(30,zu),n+d);s.connect(b).connect(huelle(l,d,t,ein));s.start(n,Math.random());s.stop(n+d+.05)};
return{
 start,ton,luft,get an(){return an},
 schalte(){an=!an;try{localStorage.setItem('funk-spiel-ton',an?'an':'aus')}catch{}if(ac)aus.gain.setTargetAtTime(an?.8:0,ac.currentTime,.03);return an},
 // Dieselmotor: drehzahl und gas von 0 bis 1
 motor(drehzahl,gas=0,laut=1){if(!ac)return;const n=ac.currentTime;
  if(!motor){const g=ac.createGain(),f=ac.createBiquadFilter(),w=ac.createWaveShaper(),puls=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain(),o=['sawtooth','sawtooth','square'].map(a=>{const x=ac.createOscillator();x.type=a;return x}),s=ac.createBufferSource(),sg=ac.createGain(),sf=ac.createBiquadFilter();
   w.curve=Float32Array.from({length:257},(_,i)=>Math.tanh((i/128-1)*2.6));f.type='lowpass';f.Q.value=2;g.gain.value=0;puls.gain.value=.7;lg.gain.value=.3;s.buffer=rausch;s.loop=true;sf.type='bandpass';sf.Q.value=.8;
   o.forEach((x,i)=>{const m=ac.createGain();m.gain.value=[.5,.42,.2][i];x.connect(m).connect(w);x.start()});s.connect(sf).connect(sg).connect(puls);s.start();w.connect(f).connect(puls).connect(g).connect(aus);lfo.connect(lg).connect(puls.gain);lfo.start();motor={g,f,o,lfo,sg,sf}}
  const h=34+drehzahl*88,z=(p,v,t=.05)=>p.setTargetAtTime(v,n,t);motor.o.forEach((x,i)=>z(x.frequency,h*[1,.503,2.01][i]));z(motor.lfo.frequency,h/4);z(motor.f.frequency,170+drehzahl*620+gas*520);z(motor.sf.frequency,500+drehzahl*1400);z(motor.sg.gain,.05+gas*.16);z(motor.g.gain,laut*(.13+gas*.09),.06)},
 motorAus(){if(!motor)return;const m=motor,n=ac.currentTime;motor=null;m.g.gain.setTargetAtTime(0,n,.12);setTimeout(()=>{m.o.forEach(o=>o.stop());m.lfo.stop();m.g.disconnect()},900)},
 regen(l){if(!ac)return;if(!regen){if(!l)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=rausch;s.loop=true;f.type='highpass';f.frequency.value=1500;g.gain.value=0;s.connect(f).connect(g).connect(aus);s.start();regen={s,g}}regen.g.gain.setTargetAtTime(l,ac.currentTime,.3);if(!l){const r=regen;regen=null;setTimeout(()=>r.s.stop(),1200)}},
 hupe(){for(const [f,l] of [[155.6,.16],[196,.14],[233.1,.13],[311.1,.07]]){ton(f,.85,{art:'sawtooth',l,zu:f*.985,ein:.05});ton(f*1.006,.85,{art:'square',l:l*.35,ein:.05})}},
 muenze(){ton(988,.09,{art:'square',l:.09});ton(1319,.28,{art:'square',l:.09,t:.07})},
 stufe(n){const f=392*2**([0,2,4,7,9,12,14,16,19,21,24][Math.min(10,n)]/12);ton(f,.5,{art:'triangle',l:.3});ton(f*2,.4,{art:'sine',l:.14,t:.03})},
 crash(){luft(.75,{l:.85,f:2600,zu:90});ton(120,.45,{art:'sawtooth',l:.4,zu:32});for(let i=0;i<5;i++)ton(900+Math.random()*2600,.14+Math.random()*.2,{art:'square',l:.05,t:.05+i*.06})},
 rums(){luft(.3,{l:.7,f:420,zu:60});ton(95,.32,{art:'sine',l:.8,zu:38})},
 stein(){luft(.12,{l:.4,f:900,zu:200});ton(160+Math.random()*60,.1,{art:'triangle',l:.35,zu:70})},
 zisch(){luft(.55,{l:.22,art:'highpass',f:2600,zu:5200,ein:.02})},
 wusch(){luft(.45,{l:.4,art:'bandpass',f:500,zu:2600,q:1.4,ein:.12})},
 turbo(){luft(1.1,{l:.45,art:'bandpass',f:300,zu:4200,q:2,ein:.2});ton(120,.9,{art:'sawtooth',l:.16,zu:720})},
 donner(){luft(2.6,{l:.75,f:260,zu:45,t:.35,ein:.08});luft(.25,{l:.3,art:'highpass',f:2500,zu:900,t:.3})},
 quietsch(){ton(1250,.28,{art:'sawtooth',l:.05,zu:820});luft(.28,{l:.12,art:'bandpass',f:1900,zu:1200,q:6})},
 piep(){ton(1180,.24,{art:'square',l:.05})},
 schalten(){luft(.09,{l:.35,art:'bandpass',f:1500,zu:600,q:2});ton(210,.08,{art:'square',l:.12,zu:90});luft(.3,{l:.16,art:'highpass',f:3000,zu:6000,t:.07})},
 klick(){ton(520,.06,{art:'triangle',l:.18,zu:700})},
 karte(){luft(.1,{l:.2,art:'bandpass',f:900,zu:2600,q:2})},
 zaehl(los){ton(los?1046:523,los?.55:.16,{art:'square',l:.12})},
 sieg(){[523,659,784,1046,784,1046,1319].forEach((f,i)=>{ton(f,i===6?.9:.18,{art:'square',l:.1,t:i*.11});ton(f/2,i===6?.9:.18,{art:'triangle',l:.2,t:i*.11})})},
 verloren(){[392,370,349,262].forEach((f,i)=>ton(f,i===3?.8:.24,{art:'sawtooth',l:.11,t:i*.2,zu:i===3?f*.8:f}))},
 rekord(){[784,988,1175,1568].forEach((f,i)=>ton(f,.5,{art:'triangle',l:.2,t:.9+i*.09}))},
 still(){this.motorAus();this.regen(0)}
}})();
