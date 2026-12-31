// Töne für die Games. Alles wird live im Browser erzeugt, es werden keine Tondateien geladen.
const KLANG=(()=>{
let ac=null,aus=null,rausch=null,motor=null,regen=null,wind=null,an=true,spricht=null,redeBis=0,ruhe=1;const stimmen={},hol=n=>stimmen[n]??=fetch(`stimme/${n}.mp3`).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ac?ac.decodeAudioData(b):null).catch(()=>{delete stimmen[n];return null});
const klemm01=v=>Math.max(0,Math.min(1,v)),UPM=[560,850,1200,1600,2000],GANG=[9,15,23,34,48,66,90,122,165,225,300],getr={g:0,upm:560,pause:0,t:0};
// zuendung: Reihenfolge der Auspuffbänke, rohr: Laufzeit der beiden Rohre in ms, tief: Dauer eines Druckstoßes in ms
const MOTOR={
 Scania:{baenke:[0,1,0,0,1,0,1,1],rohr:[11.3,14.2],anteil:[1,.72],tief:3.1,klack:.5,pfeif:3300,laut:1.05},
 Volvo:{baenke:[0,1,0,1,0,1],rohr:[9.1,9.6],anteil:[1,.93],tief:2.5,klack:.75,pfeif:4600,laut:.92},
 Mercedes:{baenke:[0,1,0,1,0,1],rohr:[12.6,12.1],anteil:[.94,1],tief:2.9,klack:.6,pfeif:3900,laut:.92},
 DAF:{baenke:[0,1,0,1,0,1],rohr:[7.8,8.7],anteil:[1,.86],tief:2.2,klack:.95,pfeif:5200,laut:.92}},fertigeSaetze={};
// Rechnet eine nahtlose Schleife: ein paar Arbeitsspiele bei fester Drehzahl
function schleife(M,upm,last,sr){
 const zyl=M.baenke.length,spiel=120/upm*sr,anz=Math.max(4,Math.round(1.1*sr/spiel)),N=Math.round(spiel*anz),sp=N/anz,roh=[new Float32Array(N),new Float32Array(N)],kl=new Float32Array(N);
 let z=zyl*7919+upm;const w=()=>(z=(z*16807)%2147483647)/2147483647,eigen=M.baenke.map(()=>.86+w()*.28),voll=last==='voll',br=last==='bremse';
 for(let s=0;s<anz;s++)for(let k=0;k<zyl;k++){const t0=(s+k/zyl)*sp+(w()-.5)*sr*.0004*(voll?1:2),a=eigen[k]*(.93+w()*.14)*(voll?1:br?1.05:.62),ta=M.tief*.001*sr*(br?.42:voll?.85:1.15),b=roh[M.baenke[k]],len=Math.min(N,ta*9|0),r=voll?.34:br?.5:.16;let n1=0;
  for(let i=0;i<len;i++){const x=i/ta,p=x*Math.exp(1-x)-.34*Math.max(0,x-1.2)*Math.exp(1.6-x*.75);n1+=((w()*2-1)-n1)*.35;b[(t0+i+N|0)%N]+=a*(p+n1*r*Math.exp(-x*.55)*Math.min(1,x*2))}
  const kn=sr*.006|0,kf=(1500+k*130)/sr*Math.PI*2,ka=M.klack*(voll?.13:br?.05:.15)*(.7+w()*.6);for(let i=0;i<kn;i++)kl[(t0+i-sr*.001+N|0)%N]+=ka*Math.exp(-i/(sr*.0012))*(Math.sin(i*kf)+Math.sin(i*kf*1.73)*.6)}
 // Auspuffrohre mit Rückwurf am Ende, zwei Durchläufe für einen nahtlosen Übergang
 const aus=new Float32Array(N);for(const q of [0,1]){const d=M.rohr[q]*.001*sr|0,d2=d*.37|0,v=new Float32Array(N);let tp=0;for(let r=0;r<3;r++)for(let i=0;i<N;i++){const h=v[(i-d+N)%N];tp+=(h-tp)*.42;v[i]=roh[q][i]-tp*.52+roh[q][(i-d2+N)%N]*.25}for(let i=0;i<N;i++)aus[i]+=v[i]*M.anteil[q]}
 let mi=0;for(const x of aus)mi+=x;mi/=N;let e=0;for(let i=0;i<N;i++){const x=Math.tanh((aus[i]-mi)*(voll?1.25:.9))+kl[i];aus[i]=x;e+=x*x}
 e=(voll?.23:br?.2:.16)/Math.sqrt(e/N);for(let i=0;i<N;i++)aus[i]*=e;return aus}
const saetze=marke=>fertigeSaetze[marke]??=UPM.flatMap(upm=>['leer','voll','bremse'].filter(l=>l!=='bremse'||upm>=1200).map(last=>{const d=schleife(MOTOR[marke]||MOTOR.Scania,upm,last,32000),b=ac.createBuffer(1,d.length,32000);b.copyToChannel(d,0);return{upm,last,b}}));
try{an=localStorage.getItem('funk-spiel-ton')!=='aus'}catch{}
const start=()=>{
 if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(!K)return false;ac=new K();aus=ac.createGain();aus.gain.value=an?.8:0;const k=ac.createDynamicsCompressor();aus.connect(k).connect(ac.destination);
  rausch=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=rausch.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume();return true};
const huelle=(l,d,t=0,ein=.005)=>{const g=ac.createGain(),n=ac.currentTime+t;g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(l,n+ein);g.gain.exponentialRampToValueAtTime(.0001,n+d);g.connect(aus);return g};
const ton=(f,d=.15,{art='triangle',l=.2,t=0,zu=f,ein}={})=>{if(!ac||!an)return;const o=ac.createOscillator(),n=ac.currentTime+t;o.type=art;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,zu),n+d);o.connect(huelle(l,d,t,ein));o.start(n);o.stop(n+d+.05)};
// Presslufthorn: vier Trompeten mit scharrender Membran, Druckluft, die erst Druck aufbaut, und Nachhall vom Straßenrand.
// Es tönt, solange die Taste gedrückt ist. fern: kurzer Gruß eines Kollegen von weiter weg
let hornT=null,hornW=null,hall=null;
const hornAus=()=>{const h=hornT;if(!h||h.zu)return;h.zu=true;hornT=null;const n=Math.max(ac.currentTime,h.t0+.3);h.laut.gain.cancelScheduledValues(n);h.laut.gain.setTargetAtTime(0,n,.045);h.hell.frequency.cancelScheduledValues(n);h.hell.frequency.setTargetAtTime(350,n,.05);for(const [o,f] of h.o){o.frequency.setTargetAtTime(f*.93,n,.07);o.stop(n+.5)}h.r.stop(n+.5);clearTimeout(h.uhr)};
const horn=fern=>{if(!ac||!an||fern&&hornT)return;hornAus();const n=ac.currentTime+.005,v=fern||1;
 if(!hornW){const N=48,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++)im[k]=(k===1?.62:1)*k**-.42/(1+(k/15)**3.2)*(1+.35*Math.sin(k*1.9));hornW=ac.createPeriodicWave(re,im);
  const L=ac.sampleRate*1.5|0;hall=ac.createBuffer(2,L,ac.sampleRate);for(const c of [0,1]){const d=hall.getChannelData(c);let q=0;for(let i=0;i<L;i++){q+=((Math.random()*2-1)-q)*(.55-.4*i/L);d[i]=q*Math.exp(-i/L*6.5)*(i<ac.sampleRate*.018?0:1)}}}
 const summe=ac.createGain(),druck=ac.createWaveShaper(),hell=ac.createBiquadFilter(),trichter=ac.createBiquadFilter(),bauch=ac.createBiquadFilter(),laut=ac.createGain(),raum=ac.createConvolver(),nass=ac.createGain(),K=new Float32Array(513);for(let i=0;i<513;i++)K[i]=Math.tanh((i/256-1)*1.7);
 druck.curve=K;hell.type='lowpass';hell.Q.value=.6;hell.frequency.setValueAtTime(500,n);hell.frequency.exponentialRampToValueAtTime(fern?780:5200,n+.11);trichter.type='peaking';trichter.frequency.value=1150;trichter.Q.value=.9;trichter.gain.value=fern?-6:5;bauch.type='peaking';bauch.frequency.value=230;bauch.Q.value=.8;bauch.gain.value=4;
 laut.gain.setValueAtTime(0,n);laut.gain.linearRampToValueAtTime(.45*v,n+(fern?.09:.035));laut.gain.linearRampToValueAtTime((fern?.5:.62)*v,n+.16);raum.buffer=hall;nass.gain.value=fern?1.1:.5;
 summe.connect(druck).connect(hell).connect(trichter).connect(bauch).connect(laut);laut.connect(aus);laut.connect(raum).connect(nass).connect(aus);
 const o=(fern?[[174.6,.3],[220,.24]]:[[138.6,.3],[174.6,.27],[207.7,.24],[277.2,.17]]).flatMap(([f,l],i)=>[-1,1].map(s=>{const o=ac.createOscillator(),g=ac.createGain(),z=f*(1+s*.0016*(1+i*.4)),t=n+i*.009;o.setPeriodicWave(hornW);o.frequency.setValueAtTime(z*.9,t);o.frequency.exponentialRampToValueAtTime(z*1.006,t+.07);o.frequency.exponentialRampToValueAtTime(z,t+.22);g.gain.value=l*.5;o.connect(g).connect(summe);o.start(t);return[o,z]}));
 // Luftrauschen und leichtes Flattern der Membran
 const r=ac.createBufferSource(),rb=ac.createBiquadFilter(),rg=ac.createGain();r.buffer=rausch;r.loop=true;rb.type='bandpass';rb.frequency.value=2600;rb.Q.value=.7;rg.gain.value=fern?.015:.07;r.connect(rb).connect(rg).connect(summe);r.start(n);
 const h={o,r,laut,hell,t0:n,zu:false};hornT=h;h.uhr=setTimeout(()=>{if(hornT===h)hornAus()},fern?420:7000)};
const luft=(d,{l=.3,t=0,art='lowpass',f=800,zu=f,q=1,ein}={})=>{if(!ac||!an)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),n=ac.currentTime+t;s.buffer=rausch;s.loop=true;b.type=art;b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(Math.max(30,zu),n+d);s.connect(b).connect(huelle(l,d,t,ein));s.start(n,Math.random());s.stop(n+d+.05)};
return{
 start,ton,luft,get an(){return an},
 schalte(){an=!an;try{localStorage.setItem('funk-spiel-ton',an?'an':'aus')}catch{}if(ac)aus.gain.setTargetAtTime(an?.8:0,ac.currentTime,.03);return an},
 // Motoren: Jeder Zylinder zündet einzeln in der echten Zündfolge, die Druckstöße laufen durch zwei Auspuffrohre.
 // Der Scania ist ein V8 mit ungleich verteilten Bänken (daher das Blubbern), die anderen sind Reihensechser wie in echt.
 motor(drehzahl,gas=0,laut=1,marke='Scania'){if(!ac)return;this._motor(520+klemm01(drehzahl)*1480,gas,laut,marke)},
 _motor(upm,gas,laut,marke){ruhe+=((this.redet?.42:1)-ruhe)*.12;laut*=ruhe;const n=ac.currentTime,M=MOTOR[marke]||MOTOR.Scania;
  if(motor&&motor.marke!==marke)this.motorAus();
  if(!motor){const s=saetze(marke),g=ac.createGain(),f=ac.createBiquadFilter(),b=ac.createBiquadFilter();g.gain.value=0;f.type='lowpass';f.frequency.value=900;f.Q.value=.6;b.type='lowshelf';b.frequency.value=110;b.gain.value=5;f.connect(b).connect(g).connect(aus);
   const spuren=s.map(q=>{const x=ac.createBufferSource(),m=ac.createGain();x.buffer=q.b;x.loop=true;m.gain.value=0;x.connect(m).connect(f);x.start(0,Math.random()*q.b.duration*.5);return{...q,x,m}});
   const p=ac.createOscillator(),pg=ac.createGain(),ps=ac.createBufferSource(),pf=ac.createBiquadFilter(),pn=ac.createGain();p.type='sine';pg.gain.value=0;pn.gain.value=0;p.connect(pg).connect(aus);p.start();ps.buffer=rausch;ps.loop=true;pf.type='bandpass';pf.Q.value=5;ps.connect(pf).connect(pn).connect(aus);ps.start();
   motor={marke,g,f,spuren,p,pg,ps,pf,pn,lade:0,gas:0,t:n,upm}}
  const m=motor,dt=Math.min(.1,n-m.t);m.t=n;m.gas+=(gas-m.gas)*Math.min(1,dt*9);m.upm+=(upm-m.upm)*Math.min(1,dt*14);
  // Ladedruck baut sich träge auf; geht der Fuß vom Gas, bläst er ab
  const soll=gas*klemm01((m.upm-700)/900);if(m.lade>.55&&gas<.15&&!m.ab){m.ab=1;luft(.38,{l:.16*laut,art:'highpass',f:1700,zu:4200,ein:.01})}if(gas>.4)m.ab=0;m.lade+=(soll-m.lade)*Math.min(1,dt*(soll>m.lade?1.8:4));
  const z=(p,v,t=.04)=>p.setTargetAtTime(v,n,t),br=gas<.12&&m.upm>1050?1:0;
  for(const q of m.spuren){let w=0;const i=UPM.indexOf(q.upm),u=UPM[i-1],o=UPM[i+1];if(m.upm===q.upm)w=1;else if(m.upm>q.upm)w=o?klemm01((o-m.upm)/(o-q.upm)):1;else w=u?klemm01((m.upm-u)/(q.upm-u)):1;
   const l=q.last==='voll'?m.gas:q.last==='bremse'?(1-m.gas)*br:(1-m.gas)*(1-br);z(q.m.gain,Math.sqrt(w)*Math.sqrt(Math.max(0,l)));z(q.x.playbackRate,m.upm/q.upm,.03)}
  z(m.f.frequency,650+m.gas*3200+m.upm*.9);z(m.g.gain,laut*(.5+m.gas*.32)*M.laut,.06);
  z(m.p.frequency,1500+m.lade*M.pfeif+m.upm*.5,.09);z(m.pg.gain,laut*m.lade*m.lade*.016);z(m.pf.frequency,2200+m.lade*2600,.09);z(m.pn.gain,laut*m.lade*.05)},
 // Fahrt mit Automatikgetriebe: Tempo rein, Gang und Drehzahl kommen raus
 fahrt(kmh,gas,laut=1,marke='Scania'){const n=performance.now()/1000,dt=Math.min(.1,n-(getr.t||n));getr.t=n;const v=Math.abs(kmh);getr.pause=Math.max(0,getr.pause-dt);
  let u=v/GANG[getr.g]*1750;if(getr.pause<=0){if(u>1680&&getr.g<GANG.length-1){getr.g++;getr.pause=.42;if(ac)this.gangwechsel()}else if(u<880&&getr.g>0){getr.g--;getr.pause=.3}}
  u=Math.max(560,Math.min(2050,v/GANG[getr.g]*1750));if(v<4)u=560+gas*380;getr.upm+=(u-getr.upm)*Math.min(1,dt*9);const kuppel=getr.pause>.12;
  if(ac){this._motor(getr.upm,kuppel?0:gas,laut,marke);if(!wind){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=rausch;s.loop=true;f.type='bandpass';f.Q.value=.5;g.gain.value=0;s.connect(f).connect(g).connect(aus);s.start();wind={s,f,g}}wind.f.frequency.setTargetAtTime(260+v*5,ac.currentTime,.1);wind.g.gain.setTargetAtTime(Math.min(.16,(v/150)**1.6*.13)*laut,ac.currentTime,.1)}
  return getr},
 get gang(){return getr},
 gangwechsel(){luft(.07,{l:.2,art:'bandpass',f:900,zu:350,q:2});luft(.24,{l:.13,art:'highpass',f:2800,zu:5600,t:.12})},
 anlassen(marke='Scania'){if(!ac||!an)return;saetze(marke);for(let i=0;i<5;i++){ton(58+i*3,.13,{art:'sawtooth',l:.2,t:i*.13,zu:44});luft(.1,{l:.2,t:i*.13,art:'bandpass',f:700,zu:420,q:1.5})}luft(.7,{l:.35,f:300,zu:90,t:.62,ein:.05})},
 motorAus(){if(wind){const w=wind;wind=null;w.g.gain.setTargetAtTime(0,ac.currentTime,.15);setTimeout(()=>{w.s.stop();w.g.disconnect()},900)}Object.assign(getr,{g:0,upm:560,pause:0});if(!motor)return;const m=motor,n=ac.currentTime;motor=null;for(const p of [m.g.gain,m.pg.gain,m.pn.gain]){p.cancelScheduledValues(n);p.setTargetAtTime(0,n,.12)}setTimeout(()=>{for(const q of m.spuren)q.x.stop();m.p.stop();m.ps.stop();for(const q of [m.g,m.pg,m.pn])q.disconnect()},900)},
 regen(l){if(!ac)return;if(!regen){if(!l)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=rausch;s.loop=true;f.type='highpass';f.frequency.value=1500;g.gain.value=0;s.connect(f).connect(g).connect(aus);s.start();regen={s,g}}regen.g.gain.setTargetAtTime(l,ac.currentTime,.3);if(!l){const r=regen;regen=null;setTimeout(()=>r.s.stop(),1200)}},
 hupe(fern=0){horn(fern)},hupeAus(){hornAus()},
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
 boeller(){luft(.9,{l:.22,f:520,zu:60,t:.12});luft(.5,{l:.05,art:'highpass',f:3200,zu:5200,t:.3})},
 jubel(l=1){for(let i=0;i<4;i++)luft(1.9,{l:.13*l,art:'bandpass',f:700+i*260,zu:900+i*300,q:1.6,t:i*.28,ein:.5});for(let i=0;i<3;i++)ton(1700+Math.random()*700,.34,{art:'sine',l:.025*l,t:.4+Math.random()*1.4,zu:2500})},
 piep(){ton(1180,.24,{art:'square',l:.05})},
 schalten(){luft(.09,{l:.35,art:'bandpass',f:1500,zu:600,q:2});ton(210,.08,{art:'square',l:.12,zu:90});luft(.3,{l:.16,art:'highpass',f:3000,zu:6000,t:.07})},
 klick(){ton(520,.06,{art:'triangle',l:.18,zu:700})},
 karte(){luft(.1,{l:.2,art:'bandpass',f:900,zu:2600,q:2})},
 zaehl(los){ton(los?1046:523,los?.55:.16,{art:'square',l:.12})},
 sieg(){[523,659,784,1046,784,1046,1319].forEach((f,i)=>{ton(f,i===6?.9:.18,{art:'square',l:.1,t:i*.11});ton(f/2,i===6?.9:.18,{art:'triangle',l:.2,t:i*.11})})},
 verloren(){[392,370,349,262].forEach((f,i)=>ton(f,i===3?.8:.24,{art:'sawtooth',l:.11,t:i*.2,zu:i===3?f*.8:f}))},
 rekord(){[784,988,1175,1568].forEach((f,i)=>ton(f,.5,{art:'triangle',l:.2,t:.9+i*.09}))},
 blinker(an){ton(an?1900:1450,.022,{art:'square',l:.05,zu:an?900:700});luft(.018,{l:.16,art:'bandpass',f:an?2600:1900,zu:1400,q:3})},
 // Navi-Stimme: spielt fertige Aufnahmen ab und macht den Motor solange leiser
 stimmenLaden(vor=[]){for(const n of [...vor,'schnell','ort','baustelle','links','rechts','folgen','halb','abstand','spaet','ruhig','blitzer50','blitzer60','blitzer80','geblitzt','fast','hof','ziel'])hol(n)},
 sprich(n,wichtig){if(!ac||!an)return;hol(n).then(b=>{if(!b||!an)return;const t=ac.currentTime;if(spricht&&t<redeBis){if(!wichtig)return;try{spricht.stop()}catch{}}const s=ac.createBufferSource(),v=ac.createGain();s.buffer=b;v.gain.value=1.5;s.connect(v).connect(aus);s.start();spricht=s;redeBis=t+b.duration})},
 sprichAus(){try{spricht?.stop()}catch{}spricht=null;redeBis=0},
 get redet(){return!!ac&&ac.currentTime<redeBis},
 still(){hornAus();this.sprichAus();this.motorAus();this.regen(0)}
}})();
