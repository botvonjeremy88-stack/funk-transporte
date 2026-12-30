// Games: fünf kleine Spiele mit unseren LKWs. Läuft komplett im Browser, ohne fremde Dienste.
// Aufbau: Hilfen, dann die Spiele (jedes mit neu/schritt/male), dann das Spielfenster und die Übersicht.
(()=>{
const bilder={},lade=n=>bilder[n]??=(()=>{const i=new Image();i.src=n;return i})();
const zufall=(a,b)=>a+Math.random()*(b-a),wahl=l=>l[Math.random()*l.length|0],klemm=(x,a,b)=>Math.max(a,Math.min(b,x)),misch=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2,SCHRIFT="'Barlow Condensed',sans-serif";
const speicher={lies:k=>{try{return JSON.parse(localStorage.getItem('funk-spiel-'+k))}catch{return null}},merk:(k,w)=>{try{localStorage.setItem('funk-spiel-'+k,JSON.stringify(w))}catch{}}};

// LKWs mit drehenden Rädern (Räder: Bild, Abstand links, Abstand oben, Breite in Prozent)
const SCANIA=[["rad-reifen",6.92,73.25,7.29],["rad-reifen",16.61,73.25,7.29],["rad-reifen",26.26,73.40,7.29],["rad-nabe",9.88,79.64,2.95],["rad-nabe",19.52,79.79,2.95],["rad-nabe",29.16,79.94,2.95],["rad-hinten",57.87,75.68,7.11],["rad-hinten-nabe",58.93,78.88,4.61],["rad-vorn",86.16,75.68,7.29]];
const LKWS=[{name:'Scania',bild:'lkw.webp',f:1600/486/3,v:1600/486,raeder:SCANIA},...KOLONNE.map((w,i)=>({name:['Volvo','Mercedes','DAF'][i],bild:w.bild,f:w.f,v:eval2(w.v),raeder:w.raeder}))];
function eval2(v){const [a,b]=v.split('/');return a/b}
function maleLkw(c,l,x,y,b,grad){ // x,y = linke untere Ecke
 const i=lade(l.bild),h=b/l.v;if(i.complete&&i.naturalWidth)c.drawImage(i,x,y-h,b,h);
 for(const [n,lx,ty,br] of l.raeder){const r=lade(n+'.webp');if(!r.complete||!r.naturalWidth)continue;const w=b*br/100,rh=w*r.naturalHeight/r.naturalWidth;
  c.save();c.translate(x+b*lx/100+w/2,y-h+h*ty/100+rh/2);c.rotate(grad);c.drawImage(r,-w/2,-rh/2,w,rh);c.restore()}
}
const kasten=(c,x,y,b,h,r)=>{c.beginPath();c.roundRect(x,y,b,h,r)};
const text=(c,t,x,y,g,f='#fff',a='left')=>{c.font=`800 ${g}px ${SCHRIFT}`;c.textAlign=a;c.textBaseline='alphabetic';c.fillStyle=f;c.fillText(t,x,y)};

// Kleine Geräusche, nur wenn die Musik auf der Website an ist
let ac;const ton=(f,d=.12,art='triangle',l=.09)=>{if(!musikAn)return;try{ac??=new AudioContext();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=art;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(art==='sawtooth'?.4:1.5),t+d);g.gain.setValueAtTime(l,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start();o.stop(t+d)}catch{}};
const gut=()=>ton(620),schlecht=()=>ton(170,.3,'sawtooth',.12);

// Kieler Skyline als Schattenriss, zieht langsam vorbei
const SKY=[[0,60,34],[62,40,58],[104,70,26],[176,26,120],[204,60,44],[266,90,30],[358,14,96],[374,60,40],[436,46,64],[484,80,24]];
function skyline(c,W,y,weg,f){c.fillStyle=f;for(let o=-(weg%570);o<W;o+=570)for(const [x,b,h] of SKY){c.fillRect(o+x,y-h,b,h);if(h>90){c.beginPath();c.moveTo(o+x-2,y-h);c.lineTo(o+x+b/2,y-h-38);c.lineTo(o+x+b+2,y-h);c.fill()}}}
const funken=()=>{let l=[];return{neu(x,y,n,f,v=160){for(let i=0;i<n;i++){const w=Math.random()*TAU,s=Math.random()*v;l.push({x,y,vx:Math.cos(w)*s,vy:Math.sin(w)*s-60,t:0,d:zufall(.3,.8),r:zufall(2,5),f})}},schritt(dt){l=l.filter(p=>(p.t+=dt,p.x+=p.vx*dt,p.y+=p.vy*dt,p.vy+=400*dt,p.t<p.d))},male(c){for(const p of l){c.globalAlpha=1-p.t/p.d;c.fillStyle=p.f;c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill()}c.globalAlpha=1}}};
const herzen=(c,W,n)=>{for(let i=0;i<3;i++){const x=W-34-i*34,y=30;c.fillStyle=i<n?'#ff4d4d':'#fff3';c.beginPath();c.moveTo(x,y+11);c.bezierCurveTo(x-22,y-4,x-11,y-18,x,y-6);c.bezierCurveTo(x+11,y-18,x+22,y-4,x,y+11);c.fill()}};

/* 1. Autobahn-Slalom: Spur wechseln, ausweichen, Pakete sammeln */
const slalom=g=>{
 const N=4,l=g.lkw,b=()=>Math.min(290,g.W*.36)*l.f/1.1,lh=()=>klemm(g.H*.115,56,84),oben=()=>g.H-46-N*lh(),spurY=s=>oben()+lh()*(s+.86);
 let spur=1,y=1,v=330,weg=0,leben=3,schutz=0,dinge=[],naechste=500,pakete=0,frei=1,f=funken(),wackel=0;
 const FARBEN=['#d8dde3','#c9473d','#e2b33c','#4b8a5a','#7c5cab','#8f9aa6'];
 return{pruef:()=>({spur,dinge,v,vorn:g.W*.05+b(),pb:b()}),
  taste(k){if(k==='hoch'&&spur>0){spur--;ton(320,.07)}if(k==='runter'&&spur<N-1){spur++;ton(260,.07)}},
  tipp(x,yy){const s=klemm(Math.floor((yy-oben())/lh()),0,N-1);this.taste(s<spur?'hoch':s>spur?'runter':'')},
  schritt(dt){
   v=Math.min(860,v+dt*7.5);weg+=v*dt;y+=klemm(spur-y,-dt*5.2,dt*5.2);schutz=Math.max(0,schutz-dt);wackel=Math.max(0,wackel-dt*3);f.schritt(dt);
   if(weg>naechste){ // eine Welle: mindestens eine Spur bleibt frei und ist vom letzten freien Platz aus erreichbar
    frei=klemm(frei+wahl([-2,-1,0,1,2]),0,N-1);const voll=weg>14000?3:weg>5000?wahl([2,3]):wahl([1,2]),spuren=[0,1,2,3].filter(s=>s!==frei).sort(()=>Math.random()-.5).slice(0,voll);
    for(const s of spuren){const art=wahl(['auto','auto','bus','sperre']);dinge.push({s,x:g.W+60+zufall(0,50),art,b:art==='auto'?96:art==='bus'?150:58,f:wahl(FARBEN)})}
    if(Math.random()<.75)dinge.push({s:frei,x:g.W+100,art:Math.random()<.12&&leben<3?'herz':'paket',b:40});
    naechste=weg+b()+Math.max(260,v*.95)+zufall(0,160)}
   const px=g.W*.05,pb=b();
   dinge=dinge.filter(d=>{d.x-=v*dt;const nah=Math.abs(d.s-y)<.55&&d.x<px+pb*.97&&d.x+d.b>px+8;
    if(nah&&d.art==='paket'){pakete++;gut();f.neu(d.x,spurY(d.s)-24,10,'#ffd36b');return false}
    if(nah&&d.art==='herz'){leben=Math.min(3,leben+1);gut();return false}
    if(nah&&!schutz){leben--;schutz=1.7;wackel=1;schlecht();f.neu(Math.max(d.x,px+pb*.5),spurY(d.s)-24,26,'#ff9d3c',260);v=Math.max(330,v*.8);if(leben<=0)g.ende('Unfall!',`${(weg/1000).toFixed(1).replace('.',',')} km gefahren und ${pakete} Pakete gesammelt.`,Math.round(weg/100)+pakete*10);return false}
    return d.x>-220});
   g.punkte(Math.round(weg/100)+pakete*10)},
  male(c){
   const {W,H}=g,o=oben(),h=lh();c.save();if(wackel)c.translate(zufall(-6,6)*wackel,zufall(-6,6)*wackel);
   const s=c.createLinearGradient(0,0,0,o);s.addColorStop(0,'#060a1c');s.addColorStop(.7,'#1b2d5c');s.addColorStop(1,'#6b5a8e');c.fillStyle=s;c.fillRect(-9,-9,W+18,o+18);
   c.fillStyle='#fff';for(let i=0;i<50;i++)c.fillRect((i*197.3)%W,(i*83.7)%(o*.7),1.6,1.6);c.fillStyle='#f6f0d8';c.beginPath();c.arc(W*.8,o*.28,Math.min(34,o*.12),0,TAU);c.fill();
   skyline(c,W,o-14,weg*.05,'#16224a');skyline(c,W,o-14,weg*.12+200,'#0c1430');
   c.fillStyle='#1c3a24';c.fillRect(-9,o-14,W+18,16);c.fillStyle='#30343b';c.fillRect(-9,o,W+18,N*h);c.fillStyle='#14281a';c.fillRect(-9,o+N*h,W+18,60);
   c.fillStyle='#fff';c.fillRect(-9,o+3,W+18,4);c.fillRect(-9,o+N*h-7,W+18,4);for(let i=1;i<N;i++)for(let x=-(weg%120);x<W;x+=120)c.fillRect(x,o+i*h-2,60,4);
   for(let x=-(weg%240);x<W;x+=240){c.fillStyle='#8b939c';c.fillRect(x,o-34,5,34)}c.fillStyle='#b9c0c8';c.fillRect(-9,o-30,W+18,8);
   const alle=[...dinge.map(d=>({y:d.s,m:()=>ding(c,d,spurY(d.s))})),{y:y+.01,m:()=>{if(schutz&&(schutz*9|0)%2)c.globalAlpha=.4;const px=W*.05,pb=b(),py=spurY(y);c.fillStyle='#0006';c.beginPath();c.ellipse(px+pb/2,py,pb*.49,7,0,0,TAU);c.fill();
    const li=c.createLinearGradient(px+pb,0,px+pb+230,0);li.addColorStop(0,'#fff6c066');li.addColorStop(1,'#fff6c000');c.fillStyle=li;c.beginPath();c.moveTo(px+pb*.98,py-26);c.lineTo(px+pb+230,py-44);c.lineTo(px+pb+230,py+14);c.lineTo(px+pb*.98,py-12);c.fill();
    maleLkw(c,l,px,py+3,pb,weg/(pb*.035));c.globalAlpha=1}}];
   alle.sort((a,b)=>a.y-b.y).forEach(a=>a.m());f.male(c);c.restore();herzen(c,W,leben);text(c,`${Math.round(60+(v-330)/10)} km/h`,16,38,28)}};
 function ding(c,d,y){const x=d.x;c.fillStyle='#0006';c.beginPath();c.ellipse(x+d.b/2,y,d.b*.5,6,0,0,TAU);c.fill();
  if(d.art==='paket'){const o=Math.sin(weg/60)*4;c.fillStyle='#c98f4e';kasten(c,x,y-44+o,38,34,4);c.fill();c.fillStyle='#89cff0';c.fillRect(x+15,y-44+o,8,34);c.strokeStyle='#ffd36b';c.lineWidth=2;kasten(c,x-3,y-47+o,44,40,6);c.stroke()}
  else if(d.art==='herz'){c.save();c.translate(x-g.W+34,y-60);herzen(c,g.W,1);c.restore()}
  else if(d.art==='sperre'){c.fillStyle='#666';c.fillRect(x+6,y-30,5,30);c.fillRect(x+d.b-11,y-30,5,30);for(let i=0;i<4;i++){c.fillStyle=i%2?'#fff':'#e23b2e';c.fillRect(x+i*d.b/4,y-46,d.b/4,18)}c.fillStyle=(weg/90|0)%2?'#ffb300':'#7a5600';c.beginPath();c.arc(x+d.b/2,y-54,7,0,TAU);c.fill()}
  else{const bus=d.art==='bus',h=bus?56:26;c.fillStyle=d.f;kasten(c,x,y-h-8,d.b,h,8);c.fill();if(!bus){kasten(c,x+18,y-h-26,d.b*.55,24,[12,14,2,2]);c.fill()}
   c.fillStyle='#16202c';if(bus)for(let i=0;i<5;i++){kasten(c,x+9+i*27,y-h,22,19,3);c.fill()}else{kasten(c,x+24,y-h-22,20,15,4);c.fill();kasten(c,x+48,y-h-22,18,15,4);c.fill()}
   c.fillStyle='#ff4030';c.fillRect(x-1,y-24,5,9);for(const r of [x+d.b*.2,x+d.b*.8]){c.fillStyle='#0b0b0d';c.beginPath();c.arc(r,y-7,10,0,TAU);c.fill();c.fillStyle='#aab';c.beginPath();c.arc(r,y-7,4,0,TAU);c.fill()}}}
};

/* 2. Großglockner-Tour: mit 23 Tonnen Steinen auf den Berg, ohne die Ladung zu verlieren */
const berg=g=>{
 const l=g.lkw,ZIEL=11500,h=x=>x<0?0:x>ZIEL?h(ZIEL)-0:(x*.13+Math.min(1,x/900)*(95*Math.sin(x/330)+46*Math.sin(x/171+1)+16*Math.sin(x/97))*Math.min(1,(ZIEL-x)/500));
 const b=()=>Math.min(330,g.W*.5)*l.f/1.1;let x=60,v=0,last=23,zeit=75,rad=0,f=funken(),fertig=false,ruck=0,kam=0,rutsch=0;const steine=[];
 const flocken=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),t:Math.random()}));
 return{pruef:()=>v,
  schritt(dt){
   f.schritt(dt);for(const p of steine){p.vy-=700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}while(steine.length&&steine[0].y<h(steine[0].x)-40)steine.shift();
   for(const p of flocken){p.y+=dt*(.08+p.t*.14);p.x-=dt*(.02+v*.00025);if(p.y>1){p.y=0;p.x=Math.random()}if(p.x<0)p.x=1}
   if(fertig)return;zeit-=dt;const br=b(),hinten=x+br*.18,vorn=x+br*.9,steig=(h(vorn)-h(hinten))/(vorn-hinten);
   const gas=g.tasten.rechts||g.tasten.hoch,bremse=g.tasten.links||g.tasten.runter;
   v+=((gas?290:0)-steig*330-v*.42)*dt;if(bremse)v-=Math.sign(v)*Math.min(Math.abs(v),520*dt);if(!gas&&!bremse&&v<0&&Math.abs(steig)<.02)v*=.9;v=klemm(v,-120,520);x+=v*dt;if(x<20){x=20;v=Math.max(0,v)}rad+=v*dt/(br*.035);
   // Krümmung der Straße mal Tempo zum Quadrat = Ruckeln, darüber fliegen Steine
   const m=x+br*.4,k=Math.abs(h(m+60)-2*h(m)+h(m-60))/3600;ruck=misch(ruck,v*v*k/205,Math.min(1,dt*9));
   if(ruck>1&&last>0){rutsch+=dt*(ruck-1)*7+dt*1.2;while(rutsch>1&&last>0){rutsch--;last--;ton(130,.12,'sawtooth',.08);for(let i=0;i<4;i++)steine.push({x:x+br*zufall(.1,.6),y:h(m)+br/l.v*.9,vx:v*.6+zufall(-80,60),vy:zufall(130,300),r:zufall(4,9)})}}
   g.punkte(last*100);
   if(last<=0){fertig=true;g.ende('Ladung weg!','Alle Steine sind unterwegs runtergefallen. Fahr über die Kuppen etwas langsamer.',Math.round(x/ZIEL*100))}
   else if(zeit<=0){fertig=true;g.ende('Zu spät!','Die Zeit ist um. Gib auf den langen Steigungen mehr Gas.',Math.round(x/ZIEL*100))}
   else if(x>ZIEL+60){fertig=true;gut();g.ende('Oben angekommen!',`${last} von 23 Tonnen abgeliefert, noch ${Math.ceil(zeit)} Sekunden übrig. Jetzt erst mal die Aussicht genießen!`,last*100+Math.ceil(zeit)*20)}},
  male(c){
   const {W,H}=g,br=b(),px=W*.16,boden=H*.72;kam=h(x+br*.5);const Y=q=>boden-(h(q)-kam),X=q=>px+q-x;
   const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#53698f');s.addColorStop(.45,'#a9b5cb');s.addColorStop(.75,'#ffe3b0');c.fillStyle=s;c.fillRect(0,0,W,H);c.fillStyle='#fff4d0';c.beginPath();c.arc(W*.78,H*.36,30,0,TAU);c.fill();
   for(const [t,f1,hh,o] of [[.04,'#8c9ab3',.34,0],[.1,'#6d7d99',.22,140]]){c.fillStyle=f1;c.beginPath();c.moveTo(0,H);for(let i=0;i<=W+20;i+=20){const q=i+x*t+o;c.lineTo(i,H*.62-(Math.abs(Math.sin(q/210))*.6+Math.abs(Math.sin(q/83))*.25)*H*hh)}c.lineTo(W,H);c.fill();}
   c.fillStyle='#e8eef6';c.beginPath();c.moveTo(0,H);for(let i=0;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+3);c.lineTo(W+12,H);c.fill();
   c.strokeStyle='#4a525e';c.lineWidth=16;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+7);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([30,26]);c.lineDashOffset=x%56;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+7);c.stroke();c.setLineDash([]);
   c.fillStyle='#5a4634';for(let q=Math.ceil((x-px)/90)*90;q<x+W;q+=90)c.fillRect(X(q),Y(q)-26,6,26);c.strokeStyle='#6b5540';c.lineWidth=6;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)-20);c.stroke();
   if(X(ZIEL)<W+400){const zx=X(ZIEL+br+130),zy=Y(ZIEL);c.fillStyle='#7d8794';c.fillRect(zx,zy-80,190,80);c.fillStyle='#f4f7fb';c.beginPath();c.moveTo(zx-14,zy-78);c.lineTo(zx+95,zy-126);c.lineTo(zx+204,zy-78);c.fill();c.fillStyle='#ffd98a';for(let i=0;i<4;i++)c.fillRect(zx+14+i*44,zy-52,30,26);text(c,'RESTAURANT',zx+95,zy-62,20,'#c9302c','center');
    const zl=X(ZIEL+br);c.fillStyle='#fff';c.fillRect(zl,zy-150,5,150);for(let i=0;i<4;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#000':'#fff';c.fillRect(zl+5+i*13,zy-150+j*13,13,13)}}
   const hi=x+br*.18,vo=x+br*.9,w=-Math.atan2(h(vo)-h(hi),vo-hi),hx=X(hi),hy=Y(hi)+2;c.save();c.translate(hx,hy);c.rotate(w);
   c.fillStyle='#6f7378';const n=last;for(let i=0;i<n;i++){const q=i/22;c.beginPath();c.arc(-br*.12+q*br*.62,-br/l.v*.87-(i%3)*4+(ruck>.8?zufall(-3,1):0),9+(i*7%4),0,TAU);c.fillStyle=['#767b82','#8b9097','#5f646b'][i%3];c.fill()}
   maleLkw(c,l,-br*.18,2,br,rad);c.restore();
   c.fillStyle='#6f7378';for(const p of steine){c.beginPath();c.arc(X(p.x),boden-(p.y-kam),p.r,0,TAU);c.fill()}
   c.fillStyle='#fff';for(const p of flocken){c.globalAlpha=.5+p.t*.5;c.beginPath();c.arc(p.x*W,p.y*H,1.2+p.t*2.2,0,TAU);c.fill()}c.globalAlpha=1;
   c.fillStyle='#05070fb0';kasten(c,12,12,Math.min(W-24,430),92,10);c.fill();text(c,`${last} t Steine`,26,42,28,last>15?'#fff':last>7?'#ffd36b':'#ff7a6a');text(c,`${Math.max(0,Math.ceil(zeit))} s`,Math.min(W-24,430)-4,42,28,zeit<15?'#ff7a6a':'#fff','right');
   const bb=Math.min(W-24,430)-28;c.fillStyle='#fff3';c.fillRect(26,54,bb,10);c.fillStyle='#89cff0';c.fillRect(26,54,bb*klemm(x/ZIEL,0,1),10);text(c,'Ruckeln',26,92,19,'#ccd');c.fillStyle='#fff3';c.fillRect(90,78,bb-64,12);c.fillStyle=ruck>1?'#ff4d4d':ruck>.7?'#ffd36b':'#5fd38a';c.fillRect(90,78,(bb-64)*klemm(ruck/1.4,0,1),12)}}
};

/* 3. Rückwärts einparken: Sattelzug von oben, drei Aufgaben */
const parken=g=>{
 const PW=620,PH=540,ZL=58,ZB=26,AL=122,AB=27,L=42,LT=96; // Zugmaschine und Auflieger
 const STUFEN=[
  {start:[300,330,Math.PI/2],ziel:310,wagen:[[120,64],[500,64]]},
  {start:[320,330,Math.PI/2],ziel:230,wagen:[[180,64],[280,64],[560,64]]},
  {start:[330,400,0],ziel:200,wagen:[[148,64],[252,64],[420,64],[480,64]]}];
 let st=0,x,y,a,b,v,lenk,zeit,rempler=0,punkte=0,blink=0,geschafft=0;
 const laden=()=>{[x,y,a]=STUFEN[st].start;b=a;v=0;lenk=0;zeit=0;geschafft=0};laden();
 const eck=(cx,cy,w,vor,zur,br)=>{const c=Math.cos(w),s=Math.sin(w);return[[vor,-br/2],[vor,br/2],[-zur,br/2],[-zur,-br/2]].map(([p,q])=>[cx+p*c-q*s,cy+p*s+q*c])};
 const wagen=(px,py)=>[[px-AB/2,py],[px+AB/2,py],[px+AB/2,py+AL],[px-AB/2,py+AL]];
 const achsen=p=>p.map((q,i)=>{const n=p[(i+1)%p.length];return[-(n[1]-q[1]),n[0]-q[0]]});
 const trifft=(p,q)=>![...achsen(p),...achsen(q)].some(([ax,ay])=>{const s=l=>{let mi=1e9,ma=-1e9;for(const [m,n] of l){const d=m*ax+n*ay;mi=Math.min(mi,d);ma=Math.max(ma,d)}return[mi,ma]},[a1,a2]=s(p),[b1,b2]=s(q);return a2<b1||b2<a1});
 const teile=(X,Y,A,B)=>[eck(X,Y,A,ZL-10,10,ZB),eck(X,Y,B,14,AL-14,AB)];
 const stoss=(X,Y,A,B)=>{const t=teile(X,Y,A,B);return t.some(p=>p.some(([m,n])=>m<8||m>PW-8||n<62||n>PH-8))||STUFEN[st].wagen.some(w=>t.some(p=>trifft(p,wagen(...w))))};
 const physik=(z,V,D,dt)=>{const A=z[2]+V/L*Math.tan(D)*dt;let B=z[3]+V/LT*Math.sin(z[2]-z[3])*dt;const n=[z[0]+Math.cos(A)*V*dt,z[1]+Math.sin(A)*V*dt,A,B];return Math.abs(A-B)>1.25&&Math.abs(A-B)>Math.abs(z[2]-z[3])?null:n};
 const amZiel=(X,Y,A,B)=>{const hx=X-Math.cos(B)*(AL-14),hy=Y-Math.sin(B)*(AL-14);return Math.abs(hx-STUFEN[st].ziel)<14&&hy<85&&Math.abs(Math.sin(B-Math.PI/2))<.15};
 return{pruef:{physik,stoss,amZiel,STUFEN,setze:i=>{st=i;laden()}},
  lage:()=>y-Math.sin(b)*(AL-14),
  schritt(dt){blink=Math.max(0,blink-dt);if(geschafft){geschafft-=dt;if(geschafft<=0){if(++st>=STUFEN.length){st=2;g.ende('Sauber eingeparkt!',`Alle drei Rampen geschafft, mit ${rempler===1?'einem Rempler':rempler?rempler+' Remplern':'keinem einzigen Rempler'}.`,punkte)}else laden()}return}
   zeit+=dt;const t=g.tasten,zielV=t.hoch?92:t.runter?-70:0;v+=klemm(zielV-v,-230*dt,230*dt);const zl=(t.rechts?.62:0)-(t.links?.62:0);lenk+=klemm(zl-lenk,-1.9*dt,1.9*dt);
   const n=physik([x,y,a,b],v,lenk,dt);if(!n)v=0;else if(stoss(...n)){if(Math.abs(v)>14){rempler++;blink=.5;schlecht()}v=-v*.3}else[x,y,a,b]=n;
   if(Math.abs(v)<4&&amZiel(x,y,a,b)){const p=Math.max(200,1000-Math.floor(zeit)*8);punkte+=p;geschafft=1.3;gut();ton(880,.3)}
   g.punkte(Math.max(0,punkte-rempler*50))},
  get wert(){return punkte},
  male(c){
   const {W,H}=g;c.fillStyle='#22262d';c.fillRect(0,0,W,H);c.save();c.translate((W-PW)/2,(H-PH)/2);
   c.fillStyle='#3b4049';c.fillRect(0,0,PW,PH);c.fillStyle='#ffffff10';for(let i=0;i<60;i++)c.fillRect((i*137)%PW,60+(i*89)%(PH-60),18,3);c.strokeStyle='#f0c040';c.lineWidth=4;c.strokeRect(4,4,PW-8,PH-8);
   c.fillStyle='#8d97a5';c.fillRect(0,0,PW,58);c.fillStyle='#6a7381';c.fillRect(0,50,PW,8);text(c,'FUNK TRANSPORTE · LAGER KIEL',PW/2,26,22,'#0d1620','center');
   const s=STUFEN[st];for(let i=48;i<PW-20;i+=52){c.fillStyle='#4d5663';c.fillRect(i-16,34,32,18)}
   c.strokeStyle='#fff6';c.lineWidth=2;for(const [wx] of [...s.wagen,[s.ziel]]){c.strokeRect(wx-22,60,44,AL+16)}
   const an=geschafft||(Math.sin(performance.now()/220)>0);c.fillStyle=geschafft?'#36c26a88':an?'#36c26a55':'#36c26a2a';c.fillRect(s.ziel-22,60,44,AL+16);c.strokeStyle='#5fe08f';c.lineWidth=3;c.strokeRect(s.ziel-22,60,44,AL+16);c.fillStyle='#5fe08f';c.fillRect(s.ziel-16,34,32,18);
   for(const w of s.wagen)auflieger(c,w[0],w[1]+AL-14,Math.PI/2,'#7b8490','#a5aeb9');
   c.fillStyle='#0004';c.save();c.translate(4,6);for(const p of teile(x,y,a,b)){c.beginPath();p.forEach(q=>c.lineTo(...q));c.fill()}c.restore();
   zug(c);if(geschafft)text(c,'Passt!',PW/2,PH/2+40,64,'#5fe08f','center');c.restore();
   text(c,`Rampe ${st+1} von 3`,16,H-18,26);text(c,`${Math.floor(zeit)} s · Rempler ${rempler}`,W-16,H-18,26,blink?'#ff7a6a':'#fff','right')}};
 function auflieger(c,X,Y,B,f1,f2){c.save();c.translate(X,Y);c.rotate(B);c.fillStyle='#111';for(const q of [-94,-80,-66])c.fillRect(q,-AB/2-1.5,11,AB+3);c.fillStyle=f1;kasten(c,-(AL-14),-AB/2,AL,AB,2);c.fill();c.strokeStyle=f2;c.lineWidth=2;c.strokeRect(-(AL-14)+3,-AB/2+3,AL-6,AB-6);c.restore()}
 function zug(c){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#0a0a0c';for(const q of [-7])c.fillRect(q,-ZB/2-1,14,ZB+2);for(const s of [-1,1]){c.save();c.translate(L-7,s*(ZB/2-2));c.rotate(lenk);c.fillRect(-7,-3,14,6);c.restore()}
  c.fillStyle='#20262e';c.fillRect(-10,-8,ZL-8,16);const gr=c.createLinearGradient(20,0,48,0);gr.addColorStop(0,'#0d1a2e');gr.addColorStop(1,'#2d8fc4');c.fillStyle=gr;kasten(c,20,-ZB/2,28,ZB,4);c.fill();c.fillStyle='#89cff0';c.fillRect(24,-ZB/2+3,14,3);c.fillRect(24,ZB/2-6,14,3);c.fillStyle='#0b1118';c.fillRect(41,-ZB/2+3,5,ZB-6);c.fillStyle='#fff3b0';c.fillRect(46,-ZB/2+2,3,5);c.fillRect(46,ZB/2-7,3,5);c.fillStyle='#111';c.fillRect(38,-ZB/2-5,4,5);c.fillRect(38,ZB/2,4,5);c.restore();
  auflieger(c,x,y,b,'#0e1830','#2d8fc4');c.save();c.translate(x,y);c.rotate(b);c.strokeStyle='#6ec6ff';c.lineWidth=2;c.beginPath();c.moveTo(-102,-6);c.lineTo(-78,3);c.lineTo(-70,-5);c.lineTo(-40,6);c.lineTo(-28,-3);c.lineTo(8,5);c.stroke();text(c,'FUNK',-46,6,16,'#fff','center');
  c.fillStyle=v<-3||g.tasten.runter?'#fff':'#e0302a';c.fillRect(-(AL-14)-1,-AB/2+2,3,6);c.fillRect(-(AL-14)-1,AB/2-8,3,6);c.restore()}
};

/* 4. Steine laden: Kipper unter die Schütte fahren, Kabine schützen */
const laden=g=>{
 const l=LKWS[0],b=()=>Math.min(400,g.W*.52);let x=g.W/2-b()/2,ziel=null,v=0,leben=3,zeit=60,t=0,dinge=[],naechste=.6,tonnen=0,f=funken(),rad=0,schutz=0,zeige=[],fertig=false;
 return{pruef:()=>({dinge}),
  tipp(px){ziel=px-b()*.37},zieh(px){ziel=px-b()*.37},los(){ziel=null},
  schritt(dt){f.schritt(dt);zeige=zeige.filter(z=>(z.t+=dt)<.9);if(fertig)return;t+=dt;zeit-=dt;schutz=Math.max(0,schutz-dt);const br=b(),T=g.tasten,alt=x;
   if(T.links||T.rechts){ziel=null;v=misch(v,(T.rechts?1:-1)*620,Math.min(1,dt*9))}else if(ziel!==null)v=klemm((ziel-x)*9,-760,760);else v=misch(v,0,Math.min(1,dt*10));
   x=klemm(x+v*dt,-br*.05,g.W-br*.72);if(x===-br*.05||x===g.W-br*.72)v=0;rad+=(x-alt)/(br*.035);
   if((naechste-=dt)<0){naechste=zufall(.55,.95)/(1+t/55);const r=Math.random(),art=r<.09?'gold':r<.3?'gross':r<.42?'reifen':'stein';dinge.push({x:zufall(30,g.W-30),y:-30,v:zufall(150,220)*(1+t/70)*g.H/540,art,r:{stein:14,gross:23,gold:17,reifen:20}[art],w:0,d:zufall(-4,4)})}
   const boden=g.H-34,oben=boden-br/l.v*.88;
   dinge=dinge.filter(d=>{d.v+=190*dt;const y0=d.y;d.y+=d.v*dt;d.w+=d.d*dt;
    if(y0<=oben&&d.y>oben){if(d.x>x+br*.01&&d.x<x+br*.745){if(d.art==='reifen'){zeit-=3;schlecht();zeige.push({x:d.x,y:oben,t:0,s:'−3 s',f:'#ff7a6a'})}else{const n={stein:1,gross:3,gold:5}[d.art];tonnen+=n;gut();f.neu(d.x,oben,8,d.art==='gold'?'#ffd36b':'#9aa0a8');zeige.push({x:d.x,y:oben,t:0,s:`+${n} t`,f:d.art==='gold'?'#ffd36b':'#fff'})}return false}
     if(d.x>=x+br*.75&&d.x<x+br*1.01&&!schutz){leben--;schutz=1.2;schlecht();f.neu(d.x,oben,24,'#ff9d3c',240);if(leben<=0){fertig=true;g.ende('Kabine kaputt!',`${tonnen} Tonnen geladen. Pass auf, dass nichts vorn auf die Kabine fällt.`,tonnen)}return false}}
    if(d.y>boden){f.neu(d.x,boden,5,'#777');return false}return true});
   g.punkte(tonnen);if(!fertig&&zeit<=0){fertig=true;g.ende('Feierabend!',`Du hast ${tonnen} Tonnen geladen.`,tonnen)}},
  male(c){
   const {W,H}=g,br=b(),boden=H-34;const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#7fb8e0');s.addColorStop(1,'#f3d9ae');c.fillStyle=s;c.fillRect(0,0,W,H);
   for(let i=0;i<4;i++){c.fillStyle=['#cdb08a','#b9986f','#a48259','#8f6d47'][i];const y=H*(.34+i*.14);c.beginPath();c.moveTo(0,H);for(let q=0;q<=W+40;q+=40)c.lineTo(q,y+Math.sin(q/90+i*2)*12+(q%80?10:0));c.lineTo(W+40,H);c.fill()}
   c.fillStyle='#5e472f';c.fillRect(0,boden-4,W,60);c.fillStyle='#39424d';c.fillRect(0,0,W,20);c.fillStyle='#f0c040';for(let q=0;q<W;q+=44){c.beginPath();c.moveTo(q,20);c.lineTo(q+18,20);c.lineTo(q+30,8);c.lineTo(q+12,8);c.fill()}
   for(const d of dinge){c.save();c.translate(d.x,d.y);c.rotate(d.w);if(d.art==='reifen'){c.fillStyle='#111';c.beginPath();c.arc(0,0,d.r,0,TAU);c.fill();c.fillStyle='#c9473d';c.beginPath();c.arc(0,0,d.r*.5,0,TAU);c.fill()}else{c.fillStyle=d.art==='gold'?'#ffcf4a':d.art==='gross'?'#6a6f77':'#868c94';c.strokeStyle=d.art==='gold'?'#fff2b8':'#3f444b';c.lineWidth=2;c.beginPath();for(let i=0;i<7;i++){const q=i/7*TAU,m=d.r*(.82+(i*37%10)/28);c.lineTo(Math.cos(q)*m,Math.sin(q)*m)}c.closePath();c.fill();c.stroke()}c.restore()}
   const voll=Math.min(26,tonnen%60/2+(tonnen?4:0));for(let i=0;i<voll;i++){c.fillStyle=['#868c94','#6a6f77','#9aa0a8'][i%3];c.beginPath();c.arc(x+br*(.05+.66*((i*7%26)/26)),boden-br/l.v*.88+2-(i%3)*3,10,0,TAU);c.fill()}
   if(schutz&&(schutz*10|0)%2)c.globalAlpha=.45;maleLkw(c,l,x,boden+2,br,rad);c.globalAlpha=1;f.male(c);for(const z of zeige){c.globalAlpha=1-z.t/.9;text(c,z.s,z.x,z.y-20-z.t*50,30,z.f,'center')}c.globalAlpha=1;
   herzen(c,W,leben);text(c,`${Math.max(0,Math.ceil(zeit))} s`,16,50,34,zeit<10?'#c9302c':'#000')}}
};

/* 5. LKW-Memory */
const MEMO=[['scania.jpg','Scania'],['volvo-fh16.jpg','Volvo'],['daf.jpg','DAF'],['mercedes.jpg','Mercedes'],['chef-kevin.jpg','Kevins Scania'],['chef-jeremy.jpg','Jeremys Scania'],['kipper.jpg','Kipper'],['kuehler.jpg','Kühlauflieger']];
const memory=g=>{
 const feld=document.createElement('div');feld.className='memo';let offen=[],zuege=0,paare=0,warte=0;
 const karten=[...MEMO,...MEMO].map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(([,[bild,name]],i)=>{const k=document.createElement('button');k.type='button';k.className='karte';k.setAttribute('aria-label',`Karte ${i+1}, verdeckt`);k.innerHTML=`<span class="zu-seite" aria-hidden="true">FUNK<small>Transporte</small></span><span class="bild-seite"><img src="${bild}" alt=""><b>${name}</b></span>`;
  k.onclick=()=>{if(warte||k.classList.contains('auf')||!g.laeuft)return;k.classList.add('auf');k.setAttribute('aria-label',`Karte ${i+1}: ${name}`);offen.push(k);ton(420,.07);if(offen.length<2)return;zuege++;g.punkte(zuege);const [p,q]=offen;offen=[];
   if(p.name===q.name){p.classList.add('paar');q.classList.add('paar');gut();if(++paare===MEMO.length)g.ende('Alle gefunden!',`Du hast ${zuege} Züge gebraucht.`,zuege,900)}
   else{warte=1;setTimeout(()=>{for(const z of [p,q]){z.classList.remove('auf');z.setAttribute('aria-label',`Karte ${karten.indexOf(z)+1}, verdeckt`)}warte=0},850)}};k.name=name;return k});
 feld.append(...karten);return{feld,schritt(){},male(){}}};

const P=w=>`${w.toLocaleString('de-DE')} Punkte`;
const SPIELE=[
 {id:'slalom',name:'Autobahn-Slalom',text:'Wechsel die Spur, weich dem Verkehr aus und sammel Pakete ein. Je länger du durchhältst, desto schneller wird es.',hilfe:'<b>Pfeil hoch</b> und <b>Pfeil runter</b> wechseln die Spur. Am Handy nimmst du die Knöpfe oder tippst auf eine Spur.',neu:slalom,tasten:['hoch','runter'],wahl:true,wert:P},
 {id:'berg',name:'Großglockner-Tour',text:'Bring 23 Tonnen Steine auf den Berg. Gibst du auf den Kuppen zu viel Gas, fliegt dir die Ladung vom Auflieger.',hilfe:'<b>Pfeil rechts</b> gibt Gas, <b>Pfeil links</b> bremst. Wird der Balken „Ruckeln“ rot, verlierst du Steine. Du hast 75 Sekunden.',neu:berg,tasten:['links','rechts'],namen:{links:'Bremse',rechts:'Gas'},wahl:true,wert:P},
 {id:'parken',name:'Rückwärts einparken',text:'Setz den Auflieger rückwärts an die Rampe. Drei Aufgaben, und jede ist kniffliger als die davor.',hilfe:'<b>Pfeil hoch</b> fährt vor, <b>Pfeil runter</b> zurück, <b>links</b> und <b>rechts</b> lenken. Stell den Auflieger gerade in die grüne Lücke und halt dort an.',neu:parken,tasten:['links','rechts','runter','hoch'],wert:P},
 {id:'laden',name:'Steine laden',text:'Fang in 60 Sekunden so viele Steine wie möglich mit dem Kipper. Goldene zählen fünffach, alte Reifen kosten Zeit.',hilfe:'<b>Pfeil links</b> und <b>Pfeil rechts</b> oder einfach mit Maus und Finger ziehen. Auf die Kabine darf nichts fallen.',neu:laden,tasten:['links','rechts'],wert:w=>`${w} Tonnen`},
 {id:'memory',name:'LKW-Memory',text:'Finde die acht Paare mit unseren LKWs und Aufliegern. Wie wenige Züge brauchst du?',hilfe:'Deck immer zwei Karten auf. Zwei gleiche bleiben liegen.',neu:memory,tasten:[],weniger:true,wert:w=>`${w} ${w===1?'Zug':'Züge'}`}];

// Spielfenster
const fenster=document.getElementById('spiel'),flaeche=fenster.querySelector('canvas'),c=flaeche.getContext('2d'),buehne=fenster.querySelector('.s-buehne'),tafel=fenster.querySelector('.s-tafel'),pult=fenster.querySelector('.s-pult'),stand=fenster.querySelector('.s-punkte');
let spiel=null,lauf=null,g=null,vor=0,rahmen=0,gewaehlt=0;
const PFEIL={hoch:'M12 5l8 11H4z',runter:'M12 19L4 8h16z',links:'M5 12l11-8v16z',rechts:'M19 12L8 20V4z'},NAMEN={hoch:'Hoch',runter:'Runter',links:'Links',rechts:'Rechts'};
function masse(){if(!g)return;const w=buehne.clientWidth,h=buehne.clientHeight;if(!w||!h)return;const s=Math.min(h/540,w/620),d=Math.min(2,devicePixelRatio||1);g.W=w/s;g.H=h/s;g.s=s;flaeche.width=w*d;flaeche.height=h*d;c.setTransform(s*d,0,0,s*d,0,0);if(lauf)lauf.male(c)}
function neuesSpiel(){buehne.querySelector('.memo')?.remove();g={W:960,H:540,s:1,tasten:{},lkw:LKWS[spiel.wahl?gewaehlt:0],laeuft:false,punkte(p){stand.textContent=spiel.wert(p)},
  ende(titel,t,wert,pause=600){if(!g.laeuft)return;g.laeuft=false;g.tasten={};const mein=g,alt=speicher.lies(spiel.id),neu=wert>0&&(alt===null||(spiel.weniger?wert<alt:wert>alt));if(neu)speicher.merk(spiel.id,wert);stand.textContent=spiel.wert(wert);karten();
   setTimeout(()=>{if(g===mein&&fenster.open)zeigeTafel(titel,`<p>${t}</p><p class="s-ergebnis">${spiel.wert(wert)}</p><p>${neu?'Neuer Bestwert! 🎉':`Dein Bestwert: ${alt===null?'–':spiel.wert(alt)}`}</p>`,'Nochmal spielen')},pause)}};
 masse();lauf=spiel.neu(g);if(lauf.feld)buehne.prepend(lauf.feld);flaeche.hidden=!!lauf.feld;g.punkte(0);masse()}
function zeigeTafel(titel,inhalt,knopf){tafel.innerHTML=`<div><h2>${titel}</h2>${inhalt}${spiel.wahl?`<div class="s-lkws" role="group" aria-label="LKW aussuchen">${LKWS.map((l,i)=>`<button type="button" data-lkw="${i}" aria-pressed="${i===gewaehlt}"><img src="${l.bild}" alt="">${l.name}</button>`).join('')}</div>`:''}<button type="button" class="s-start">${knopf}</button></div>`;tafel.hidden=false;tafel.querySelector('.s-start').focus()}
function starte(){neuesSpiel();tafel.hidden=true;g.laeuft=true;fenster.focus()}
function oeffneSpiel(id){spiel=SPIELE.find(s=>s.id===id);fenster.setAttribute('aria-label',spiel.name);fenster.querySelector('.s-name').textContent=spiel.name;pult.innerHTML=spiel.tasten.map(t=>`<button type="button" data-taste="${t}" aria-label="${spiel.namen?.[t]||NAMEN[t]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PFEIL[t]}"/></svg>${spiel.namen?`<span>${spiel.namen[t]}</span>`:''}</button>`).join('');pult.dataset.n=spiel.tasten.length;
 fenster.showModal();wurzel.style.overflow='hidden';neuesSpiel();zeigeTafel(spiel.name,`<p>${spiel.hilfe}</p>`,'Los geht’s');vor=performance.now();cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(bild)}
function bild(t){if(!fenster.open)return;const dt=Math.min(.04,Math.max(0,(t-vor)/1000));vor=t;if(!lauf.feld){if(g.laeuft)lauf.schritt(dt);lauf.male(c)}rahmen=requestAnimationFrame(bild)}
new ResizeObserver(masse).observe(buehne);
fenster.addEventListener('close',()=>{cancelAnimationFrame(rahmen);if(g)g.laeuft=false;buehne.querySelector('.memo')?.remove();g=lauf=null;wurzel.style.overflow='';karten()});
fenster.querySelector('.s-zu').onclick=()=>fenster.close();addEventListener('hashchange',()=>fenster.open&&fenster.close());
tafel.addEventListener('click',e=>{const l=e.target.closest('[data-lkw]');if(l){gewaehlt=+l.dataset.lkw;tafel.querySelectorAll('[data-lkw]').forEach(k=>k.setAttribute('aria-pressed',k===l));if(!g.laeuft)neuesSpiel()}else if(e.target.closest('.s-start'))starte()});
const TASTE={ArrowUp:'hoch',ArrowDown:'runter',ArrowLeft:'links',ArrowRight:'rechts',w:'hoch',s:'runter',a:'links',d:'rechts',W:'hoch',S:'runter',A:'links',D:'rechts'};
const druck=(t,an,wdh)=>{if(!g?.laeuft)return;if(an&&!wdh&&!g.tasten[t])lauf.taste?.(t);g.tasten[t]=an};
fenster.addEventListener('keydown',e=>{const t=TASTE[e.key];if(!t||lauf?.feld)return;if(g?.laeuft)e.preventDefault();druck(t,true,e.repeat)});
addEventListener('keyup',e=>{const t=TASTE[e.key];if(t&&g)g.tasten[t]=false});addEventListener('blur',()=>{if(g)g.tasten={}});
pult.addEventListener('pointerdown',e=>{const k=e.target.closest('button');if(!k)return;e.preventDefault();k.setPointerCapture(e.pointerId);k.classList.add('an');druck(k.dataset.taste,true)});
for(const n of ['pointerup','pointercancel','lostpointercapture'])pult.addEventListener(n,e=>{const k=e.target.closest('button');if(k){k.classList.remove('an');if(g)g.tasten[k.dataset.taste]=false}});
pult.addEventListener('contextmenu',e=>e.preventDefault());
const ort=e=>{const r=flaeche.getBoundingClientRect();return[(e.clientX-r.left)/g.s,(e.clientY-r.top)/g.s]};
flaeche.addEventListener('pointerdown',e=>{if(g?.laeuft){flaeche.setPointerCapture(e.pointerId);lauf.tipp?.(...ort(e))}});
flaeche.addEventListener('pointermove',e=>{if(g?.laeuft&&(e.buttons||e.pointerType==='mouse'))lauf.zieh?.(...ort(e))});

// Übersicht mit Bestwerten
const liste=document.getElementById('spiele-liste');
liste.innerHTML=SPIELE.map(s=>`<button type="button" class="s-karte" data-spiel="${s.id}"><span class="s-bild"><img src="spiel-${s.id}.webp" width="800" height="450" alt="" loading="lazy"><i aria-hidden="true"></i></span><span class="s-info"><b>${s.name}</b><span>${s.text}</span><em></em></span></button>`).join('');
function karten(){for(const s of SPIELE){const w=speicher.lies(s.id);liste.querySelector(`[data-spiel="${s.id}"] em`).textContent=w===null?'Noch nicht gespielt':`Dein Bestwert: ${s.wert(w)}`}}
karten();liste.addEventListener('click',e=>{const k=e.target.closest('[data-spiel]');if(k)oeffneSpiel(k.dataset.spiel)});
liste.querySelectorAll('.s-karte').forEach((k,i)=>{k.style.opacity=0;new IntersectionObserver((e,o)=>{if(!e.some(x=>x.isIntersecting))return;o.disconnect();k.style.opacity='';k.animate([{opacity:0,transform:ruhig?'none':'translateY(70px) rotate(2deg)'},{opacity:1,transform:'none'}],{duration:800,delay:i%3*110,fill:'backwards',easing:'cubic-bezier(.2,1.2,.4,1)'})},{threshold:.1}).observe(k)});
window.funkSpiele={SPIELE,get lauf(){return lauf},get g(){return g}};
})();
