// Games: Spiele mit unseren LKWs. Töne stehen in klang.js, die 3D-Spiele in spiele3d.js. Läuft komplett im Browser, ohne fremde Dienste.
// Aufbau: Hilfen, dann die Spiele (jedes mit neu/schritt/male), dann das Spielfenster und die Übersicht.
(()=>{
const bilder={},lade=n=>bilder[n]??=(()=>{const i=new Image();i.src=n;return i})();
const zufall=(a,b)=>a+Math.random()*(b-a),wahl=l=>l[Math.random()*l.length|0],klemm=(x,a,b)=>Math.max(a,Math.min(b,x)),misch=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2,SCHRIFT="'Barlow Condensed',sans-serif";
const speicher={lies:k=>{try{return JSON.parse(localStorage.getItem('funk-spiel-'+k))}catch{return null}},merk:(k,w)=>{try{localStorage.setItem('funk-spiel-'+k,JSON.stringify(w))}catch{}}};

// LKWs mit drehenden Rädern (Räder: Bild, Abstand links, Abstand oben, Breite in Prozent)
const SCANIA=[["rad-auflieger",7.09,73.05,7.18],["rad-auflieger",16.58,73.34,7.18],["rad-auflieger",26.32,73.78,7.18],["rad-hinten",57.81,75.49,7.0],["rad-vorn",86.13,76.06,7.18]];
const LKWS=[{name:'Scania',bild:'lkw.webp',f:1600/486/3,v:1600/486,raeder:SCANIA},...KOLONNE.map((w,i)=>({name:['Volvo','Mercedes','DAF'][i],bild:w.bild,f:w.f,v:eval2(w.v),raeder:w.raeder}))];
function eval2(v){const [a,b]=v.split('/');return a/b}
// Am Großglockner ziehen alle den Kipper: Volvo und Mercedes haben dafür ein eigenes Bild mit eigenen Radpositionen
const KIPPER={
 Volvo:{bild:'lkw-volvo-kipper.webp',f:1.164,v:1697/513,stein:.83,raeder:[["rad-auflieger",6.68,73.88,6.77],["rad-auflieger",15.63,74.16,6.77],["rad-auflieger",24.82,74.58,6.77],["rad-volvo-hinten",51.09,73.81,6.39],["rad-volvo-hinten",60.97,74.18,6.53],["rad-volvo-vorn",85.12,75.31,6.88]],trenn:{l:[[.726,0],[.726,.686],[.6,.69],[.4626,.694],[.4626,1]],k:[.6073,.69]}},
 Mercedes:{bild:'lkw-mercedes-kipper.webp',f:1.164,v:1697/520,stein:.808,raeder:[["rad-auflieger",6.68,75.39,6.77],["rad-auflieger",15.63,75.66,6.77],["rad-auflieger",24.82,76.07,6.77],["rad-mercedes-hinten",51.98,75.76,6.77],["rad-mercedes-hinten",61.96,75.96,6.68],["rad-mercedes-vorn",87.08,74.49,7.01]],trenn:{l:[[.726,0],[.726,.685],[.684,.7],[.65,.722],[.4626,.728],[.4626,1]],k:[.6073,.715]}}},
 fuer=(l,id)=>id==='berg'?{...l,...KIPPER[l.name]}:l;
function maleLkw(c,l,x,y,b,grad){ // x,y = linke untere Ecke
 const i=lade(l.bild),h=b/l.v;if(i.complete&&i.naturalWidth)c.drawImage(i,x,y-h,b,h);
 for(const [n,lx,ty,br] of l.raeder){const r=lade(n+'.webp');if(!r.complete||!r.naturalWidth)continue;const w=b*br/100,rh=w*r.naturalHeight/r.naturalWidth;
  c.save();c.translate(x+b*lx/100+w/2,y-h+h*ty/100+rh/2);c.rotate(grad);c.drawImage(r,-w/2,-rh/2,w,rh);c.restore()}
}
// Trennlinie zwischen Auflieger und Zugmaschine (Anteile von Bildbreite und Bildhöhe), k = Königszapfen in der Sattelplatte
const TRENN={Scania:{l:[[.757,0],[.753,.123],[.7125,.668],[.62,.683],[.545,.68],[.545,1]],k:[.616,.68]},Volvo:{l:[[.787,0],[.787,.596],[.775,.686],[.556,.693],[.556,1]],k:[.672,.69]},Mercedes:{l:[[.803,0],[.803,.625],[.79,.735],[.582,.742],[.578,1]],k:[.692,.74]},DAF:{l:[[.756,0],[.751,.079],[.7067,.664],[.62,.688],[.564,.696],[.564,1]],k:[.613,.69]}};
// Ein Teil des Zugs: c steht schon im Koordinatensystem des Teils, Ursprung am Königszapfen
function maleTeil(c,l,b,auflieger){const i=lade(l.bild),t=l.trenn||TRENN[l.name],h=b/l.v,[kx,ky]=t.k;if(!i.complete||!i.naturalWidth)return;c.save();c.translate(-kx*b,-ky*h);
 if(!auflieger){c.fillStyle='#0a0d11';c.fillRect(b*(t.l.at(-1)[0]+.012),h*(ky-.03),b*(t.k[0]-t.l.at(-1)[0]+(l.trenn?.03:.085)),h*.075)}
 c.beginPath();if(auflieger){c.moveTo(-9,-9)}else c.moveTo(b+9,-9);t.l.forEach(([x,y],n)=>c.lineTo(x*b,y?y===1?h+9:y*h:-9));c.lineTo(auflieger?-9:b+9,h+9);c.closePath();c.clip();c.drawImage(i,0,0,b,h);c.restore()}
const kasten=(c,x,y,b,h,r)=>{c.beginPath();c.roundRect(x,y,b,h,r)};
const text=(c,t,x,y,g,f='#fff',a='left')=>{c.font=`800 ${g}px ${SCHRIFT}`;c.textAlign=a;c.textBaseline='alphabetic';if(!/^#[01]/.test(f)){c.strokeStyle='#050810b0';c.lineWidth=g*.16;c.lineJoin='round';c.strokeText(t,x,y)}c.fillStyle=f;c.fillText(t,x,y)};

const ton=(f,d=.1)=>KLANG.ton(f,d,{l:.16,zu:f*1.3}),gut=()=>KLANG.muenze(),schlecht=()=>KLANG.crash();

// Kieler Skyline als Schattenriss, zieht langsam vorbei
const SKY=[[0,60,34],[62,40,58],[104,70,26],[176,26,120],[204,60,44],[266,90,30],[358,14,96],[374,60,40],[436,46,64],[484,80,24]];
function skyline(c,W,y,weg,f,licht){for(let o=-(weg%570);o<W;o+=570)for(const [x,b,h] of SKY){c.fillStyle=f;c.fillRect(o+x,y-h,b,h);if(h>90){c.beginPath();c.moveTo(o+x-2,y-h);c.lineTo(o+x+b/2,y-h-38);c.lineTo(o+x+b+2,y-h);c.fill()}
 if(licht)for(let i=5;i<b-6;i+=9)for(let j=8;j<h-4;j+=11)if((x*3+i*7+j*5)%4<2){c.fillStyle=(x+i+j)%3?'#ffd98a99':'#9fd4ff88';c.fillRect(o+x+i,y-h+j,4,5)}}}
const funken=()=>{let l=[];return{neu(x,y,n,f,v=160){for(let i=0;i<n;i++){const w=Math.random()*TAU,s=Math.random()*v;l.push({x,y,vx:Math.cos(w)*s,vy:Math.sin(w)*s-60,t:0,d:zufall(.3,.8),r:zufall(2,5),f})}},schritt(dt){l=l.filter(p=>(p.t+=dt,p.x+=p.vx*dt,p.y+=p.vy*dt,p.vy+=400*dt,p.t<p.d))},male(c){for(const p of l){c.globalAlpha=1-p.t/p.d;c.fillStyle=p.f;c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill()}c.globalAlpha=1}}};
const herzen=(c,W,n)=>{for(let i=0;i<3;i++){const x=W-34-i*34,y=30;c.fillStyle=i<n?'#ff4d4d':'#fff3';c.beginPath();c.moveTo(x,y+11);c.bezierCurveTo(x-22,y-4,x-11,y-18,x,y-6);c.bezierCurveTo(x+11,y-18,x+22,y-4,x,y+11);c.fill()}};

/* 1. Autobahn-Slalom: Spur wechseln, ausweichen, Pakete sammeln */
const slalom=g=>{
 const N=4,l=g.lkw,b=()=>Math.min(290,g.W*.36)*l.f/1.1,lh=()=>klemm(g.H*.115,56,84),oben=()=>g.H-46-N*lh(),spurY=s=>oben()+lh()*(s+.86);
 let spur=1,y=1,v=330,weg=0,leben=3,schutz=0,dinge=[],naechste=500,pakete=0,frei=1,f=funken(),wackel=0;
 const FARBEN=['#d8dde3','#c9473d','#e2b33c','#4b8a5a','#7c5cab','#8f9aa6'];
 return{motor:()=>[klemm(.25+(v-330)/800,0,1),.6],pruef:()=>({spur,dinge,v,vorn:g.W*.05+b(),pb:b(),y,leben,schutz,pakete}),
  taste(k){if(k==='hoch'&&spur>0){spur--;KLANG.wusch()}if(k==='runter'&&spur<N-1){spur++;KLANG.wusch()}if(k==='aktion')KLANG.hupe()},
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
   skyline(c,W,o-14,weg*.05,'#16224a',true);skyline(c,W,o-14,weg*.12+200,'#0c1430',true);
   c.fillStyle='#1c3a24';c.fillRect(-9,o-14,W+18,16);{const a=c.createLinearGradient(0,o,0,o+N*h);a.addColorStop(0,'#3d4350');a.addColorStop(1,'#1f2229');c.fillStyle=a;c.fillRect(-9,o,W+18,N*h)}c.fillStyle='#14281a';c.fillRect(-9,o+N*h,W+18,60);
   c.fillStyle='#fff';c.fillRect(-9,o+3,W+18,4);c.fillRect(-9,o+N*h-7,W+18,4);for(let i=1;i<N;i++)for(let x=-(weg%120);x<W;x+=120)c.fillRect(x,o+i*h-2,60,4);
   for(let x=-(weg%240);x<W;x+=240){c.fillStyle='#8b939c';c.fillRect(x,o-34,5,34)}c.fillStyle='#b9c0c8';c.fillRect(-9,o-30,W+18,8);for(let x=-(weg%480);x<W+240;x+=480){c.fillStyle='#59616d';c.fillRect(x+60,o-150,6,150);c.fillRect(x+60,o-150,50,5);const l=c.createRadialGradient(x+106,o-142,2,x+106,o-142,120);l.addColorStop(0,'#ffe0a0cc');l.addColorStop(.2,'#ffcf8044');l.addColorStop(1,'#ffcf8000');c.fillStyle=l;c.fillRect(x-14,o-262,240,240);c.save();c.translate(x+106,o+N*h*.4);c.scale(1,N*h*.6/210);const m=c.createRadialGradient(0,0,0,0,0,210);m.addColorStop(0,'#ffd08040');m.addColorStop(1,'#ffd08000');c.fillStyle=m;c.fillRect(-210,-210,420,420);c.restore()}
   const alle=[...dinge.map(d=>({y:d.s,m:()=>ding(c,d,spurY(d.s))})),{y:y+.01,m:()=>{if(schutz&&(schutz*9|0)%2)c.globalAlpha=.4;const px=W*.05,pb=b(),py=spurY(y);c.fillStyle='#0006';c.beginPath();c.ellipse(px+pb/2,py,pb*.49,7,0,0,TAU);c.fill();
    const li=c.createLinearGradient(px+pb,0,px+pb+230,0);li.addColorStop(0,'#fff6c066');li.addColorStop(1,'#fff6c000');c.fillStyle=li;c.beginPath();c.moveTo(px+pb*.98,py-26);c.lineTo(px+pb+230,py-44);c.lineTo(px+pb+230,py+14);c.lineTo(px+pb*.98,py-12);c.fill();
    maleLkw(c,l,px,py+3,pb,weg/(pb*.035));if(!schutz){c.globalAlpha=.12;c.save();c.translate(0,(py+3)*2);c.scale(1,-1);maleLkw(c,l,px,py+3,pb,weg/(pb*.035));c.restore()}c.globalAlpha=1;c.strokeStyle='#ffffff30';c.lineWidth=2;for(let i=0;i<v/90;i++){const q=py-zufall(8,pb/l.v),w=px+pb*zufall(-.2,1);c.beginPath();c.moveTo(w,q);c.lineTo(w-zufall(20,v/7),q);c.stroke()}}}];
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
 // Zug: Räder folgen der Straße, Zugmaschine und Auflieger sind an der Sattelplatte verbunden und federn einzeln
 const mitte=r=>(r[1]+r[3]/2)/100,hin=l.raeder.filter(r=>r[0].includes('auflieger')).map(mitte),zugR=l.raeder.filter(r=>!r[0].includes('auflieger')).map(mitte),aA=hin.reduce((p,q)=>p+q,0)/hin.length,zv=Math.max(...zugR),zhL=zugR.filter(q=>q!==zv),zh=zhL.reduce((p,q)=>p+q,0)/zhL.length,K=(l.trenn||TRENN[l.name]).k,unten=(ty,rb)=>Math.min(1,ty/100+rb/100*l.v),uA=l.raeder.filter(r=>r[0].includes('auflieger')).reduce((p,r)=>p+unten(r[2],r[3]),0)/hin.length;
 const feder=()=>({z:0,vz:0,w:null}),fz=feder(),fa=feder();let nick=0,vnick=0,valt=0,kamZ=null;
 const lage=()=>{const br=b(),hh=br/l.v,H0=x+br*zh,V0=x+br*zv,wz=Math.atan2(h(V0)-h(H0),V0-H0);return{br,hh,H0,wz}};
 const federn=(f,w,q,dt,hart)=>{f.w=f.w===null?w:f.w+(w-f.w)*Math.min(1,dt*hart);const a=v*v*(h(q+40)-2*h(q)+h(q-40))/1600;f.vz+=(-a*.5-f.z*150-f.vz*9)*dt;f.z=klemm(f.z+f.vz*dt,-b()*.011,b()*.016)};
 const flocken=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),t:Math.random()}));
 return{motor:()=>[klemm(.15+Math.abs(v)/520*.8,0,1),(g.tasten.rechts||g.tasten.hoch)?1:.1],taste(k){if(k==='aktion')KLANG.hupe()},pruef:()=>v,zustand:()=>({x,v,last,zeit,ruck,steine,rad,h,ZIEL,b:b()}),
  schritt(dt){
   f.schritt(dt);for(const p of steine){p.vy-=700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}while(steine.length&&steine[0].y<h(steine[0].x)-40)steine.shift();
   for(const p of flocken){p.y+=dt*(.08+p.t*.14);p.x-=dt*(.02+v*.00025);if(p.y>1){p.y=0;p.x=Math.random()}if(p.x<0)p.x=1}
   if(fertig)return;zeit-=dt;const br=b(),hinten=x+br*.18,vorn=x+br*.9,steig=(h(vorn)-h(hinten))/(vorn-hinten);
   const gas=g.tasten.rechts||g.tasten.hoch,bremse=g.tasten.links||g.tasten.runter;
   v+=((gas?290:0)-steig*330-v*.42)*dt;if(bremse)v-=Math.sign(v)*Math.min(Math.abs(v),520*dt);if(!gas&&!bremse&&v<0&&Math.abs(steig)<.02)v*=.9;v=klemm(v,-120,520);x+=v*dt;if(x<20){x=20;v=Math.max(0,v)}rad+=v*dt/(br*.035);
   for(let n=0;n<2;n++){const d=dt/2,o=lage();federn(fz,o.wz,o.H0,d,16);vnick+=((klemm((v-valt)/dt,-500,400)*.00011-nick)*90-vnick*8)*d;nick+=vnick*d}valt=v;
   {const o=lage(),hh=o.hh,c1=Math.cos(fz.w),s1=Math.sin(fz.w),dx=(K[0]-zh)*br,dy=(1-K[1])*hh,kx=o.H0+c1*dx-s1*dy,ky=h(o.H0)+s1*dx+c1*dy,ax=x+br*aA,w=Math.atan2(ky-h(ax),kx-ax)-Math.atan2((uA-K[1])*hh,(K[0]-aA)*br);federn(fa,w,ax,dt,20)}
   kamZ=kamZ===null?h(x+br*.5):kamZ+(h(x+br*.5)-kamZ)*Math.min(1,dt*9);
   // Krümmung der Straße mal Tempo zum Quadrat = Ruckeln, darüber fliegen Steine
   const m=x+br*.4,k=Math.abs(h(m+60)-2*h(m)+h(m-60))/3600;ruck=misch(ruck,v*v*k/205,Math.min(1,dt*9));
   if(ruck>1&&last>0){rutsch+=dt*(ruck-1)*7+dt*1.2;while(rutsch>1&&last>0){rutsch--;last--;KLANG.stein();for(let i=0;i<4;i++)steine.push({x:x+br*zufall(.1,.6),y:h(m)+br/l.v*.9,vx:v*.6+zufall(-80,60),vy:zufall(130,300),r:zufall(4,9)})}}
   g.punkte(last*100);
   if(last<=0){fertig=true;g.ende('Ladung weg!','Alle Steine sind unterwegs runtergefallen. Fahr über die Kuppen etwas langsamer.',Math.round(x/ZIEL*100))}
   else if(zeit<=0){fertig=true;g.ende('Zu spät!','Die Zeit ist um. Gib auf den langen Steigungen mehr Gas.',Math.round(x/ZIEL*100))}
   else if(x>ZIEL+60){fertig=true;g.ende('Oben angekommen!',`${last} von 23 Tonnen abgeliefert, noch ${Math.ceil(zeit)} Sekunden übrig. Jetzt erst mal die Aussicht genießen!`,last*100+Math.ceil(zeit)*20)}},
  male(c){
   const {W,H}=g,br=b(),px=W*.16,boden=H*.72;kam=kamZ??h(x+br*.5);const Y=q=>boden-(h(q)-kam),X=q=>px+q-x;
   const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#53698f');s.addColorStop(.45,'#a9b5cb');s.addColorStop(.75,'#ffe3b0');c.fillStyle=s;c.fillRect(0,0,W,H);{const q=c.createRadialGradient(W*.78,H*.36,10,W*.78,H*.36,H*.5);q.addColorStop(0,'#fff6d8');q.addColorStop(.08,'#ffe9b8dd');q.addColorStop(1,'#ffe0a000');c.fillStyle=q;c.fillRect(0,0,W,H)}
   for(const [t,f1,hh,o] of [[.04,'#8c9ab3',.34,0],[.1,'#6d7d99',.22,140]]){c.fillStyle=f1;c.beginPath();c.moveTo(0,H);for(let i=0;i<=W+20;i+=20){const q=i+x*t+o;c.lineTo(i,H*.62-(Math.abs(Math.sin(q/210))*.6+Math.abs(Math.sin(q/83))*.25)*H*hh)}c.lineTo(W,H);c.fill();}
   for(let q=Math.floor((x-px)/190)*190;q<x+W+100;q+=190){const n=Math.abs(Math.sin(q*12.9))*1,s=70+n*70,X0=X(q+n*90),Y0=Y(q+n*90)-6;c.fillStyle='#3a2a1e';c.fillRect(X0-4,Y0-14,8,16);for(let i=0;i<3;i++){const w=s*(.42-i*.1),y0=Y0-10-i*s*.26;c.fillStyle='#24513f';c.beginPath();c.moveTo(X0-w,y0);c.lineTo(X0,y0-s*.42);c.lineTo(X0+w,y0);c.fill();c.fillStyle='#f4f8fd';c.beginPath();c.moveTo(X0-w*.55,y0-s*.19);c.lineTo(X0,y0-s*.42);c.lineTo(X0+w*.55,y0-s*.19);c.lineTo(X0+w*.2,y0-s*.14);c.lineTo(X0-w*.15,y0-s*.2);c.fill()}}
   c.fillStyle='#e8eef6';c.beginPath();c.moveTo(0,H);for(let i=0;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+3);c.lineTo(W+12,H);c.fill();
   c.strokeStyle='#4a525e';c.lineWidth=16;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+7);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([30,26]);c.lineDashOffset=x%56;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)+7);c.stroke();c.setLineDash([]);
   c.fillStyle='#5a4634';for(let q=Math.ceil((x-px)/90)*90;q<x+W;q+=90)c.fillRect(X(q),Y(q)-26,6,26);c.strokeStyle='#6b5540';c.lineWidth=6;c.beginPath();for(let i=-12;i<=W+12;i+=12)c.lineTo(i,Y(x-px+i)-20);c.stroke();
   if(X(ZIEL)<W+400){const zx=X(ZIEL+br+130),zy=Y(ZIEL);c.fillStyle='#7d8794';c.fillRect(zx,zy-80,190,80);c.fillStyle='#f4f7fb';c.beginPath();c.moveTo(zx-14,zy-78);c.lineTo(zx+95,zy-126);c.lineTo(zx+204,zy-78);c.fill();c.fillStyle='#ffd98a';for(let i=0;i<4;i++)c.fillRect(zx+14+i*44,zy-52,30,26);text(c,'RESTAURANT',zx+95,zy-62,20,'#c9302c','center');
    const zl=X(ZIEL+br);c.fillStyle='#fff';c.fillRect(zl,zy-150,5,150);for(let i=0;i<4;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#000':'#fff';c.fillRect(zl+5+i*13,zy-150+j*13,13,13)}}
   {const o=lage(),hh=o.hh,wz=fz.w??o.wz,c1=Math.cos(wz),s1=Math.sin(wz),dx=(K[0]-zh)*br,dy=(1-K[1])*hh,kx=o.H0+c1*dx-s1*dy,ky=h(o.H0)+s1*dx+c1*dy,wa=fa.w??wz,nk=klemm(nick,-.012,.012),zz=klemm(fz.z,-br*.006,br*.006),za=zz*.6+klemm(fa.z,-br*.006,br*.006)*.4;
    // Die Räder drehen sich genau über den Rädern im Bild, im selben gedrehten Koordinatensystem
    const reifen=art=>{for(const [n,lx,ty,rb] of l.raeder)if(n.includes('auflieger')===art){const r=lade(n+'.webp');if(!r.complete||!r.naturalWidth)continue;const w=br*rb/100,rh=w*r.naturalHeight/r.naturalWidth;c.save();c.translate((lx/100-K[0])*br+w/2,(ty/100-K[1])*hh+rh/2);c.rotate(rad);c.drawImage(r,-w/2,-rh/2,w,rh);c.restore()}};
    c.save();c.translate(X(kx),boden-(ky-kam)+2-zz);c.rotate(-wz-nk);maleTeil(c,l,br,false);reifen(false);c.restore();
    c.save();c.translate(X(kx),boden-(ky-kam)+2-za);c.rotate(-wa);c.save();c.translate(-K[0]*br,(1-K[1])*hh);
    c.fillStyle='#6f7378';const n=last;for(let i=0;i<n;i++){const q=i/22;c.beginPath();c.arc(br*.06+q*br*(l.stein?.585:.62),-hh*(l.stein||.87)-(i%3)*4+(ruck>.8?zufall(-3,1):0),9+(i*7%4),0,TAU);c.fillStyle=['#767b82','#8b9097','#5f646b'][i%3];c.fill()}c.restore();
    maleTeil(c,l,br,true);reifen(true);c.restore();
    if(v>60)for(const [m,wk] of [[aA,wa],[zh,wz]]){const q=kx+(m-K[0])*br;for(let i=0;i<v/60;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.7})`;c.beginPath();c.arc(X(q)-Math.random()*v*.16-br*.03,Y(q)-Math.random()*v*.06,1+Math.random()*4,0,TAU);c.fill()}}}
   c.fillStyle='#6f7378';for(const p of steine){c.beginPath();c.arc(X(p.x),boden-(p.y-kam),p.r,0,TAU);c.fill()}
   c.fillStyle='#fff';for(const p of flocken){c.globalAlpha=.5+p.t*.5;c.beginPath();c.arc(p.x*W,p.y*H,1.2+p.t*2.2,0,TAU);c.fill()}c.globalAlpha=1;
   c.fillStyle='#05070fb0';kasten(c,12,12,Math.min(W-24,430),92,10);c.fill();text(c,`${last} t Steine`,26,42,28,last>15?'#fff':last>7?'#ffd36b':'#ff7a6a');text(c,`${Math.max(0,Math.ceil(zeit))} s`,Math.min(W-24,430)-4,42,28,zeit<15?'#ff7a6a':'#fff','right');
   const bb=Math.min(W-24,430)-28;c.fillStyle='#fff3';c.fillRect(26,54,bb,10);c.fillStyle='#89cff0';c.fillRect(26,54,bb*klemm(x/ZIEL,0,1),10);text(c,'Ruckeln',26,92,19,'#ccd');c.fillStyle='#fff3';c.fillRect(90,78,bb-64,12);c.fillStyle=ruck>1?'#ff4d4d':ruck>.7?'#ffd36b':'#5fd38a';c.fillRect(90,78,(bb-64)*klemm(ruck/1.4,0,1),12)}}
};

/* 3. Rückwärts einparken: Sattelzug von oben, drei Aufgaben */
const parken=g=>{
 const PW=620,PH=540,ZL=58,ZB=26,AL=122,AB=27,L=42,LT=96; // Zugmaschine und Auflieger
 const STUFEN=[ // Mitte der Tore: 48 + 52 je Tor
  {start:[300,330,Math.PI/2],ziel:308,wagen:[[100,64],[516,64]]},
  {start:[330,335,Math.PI/2],ziel:256,wagen:[[204,64],[360,64],[568,64]]},
  {start:[350,345,Math.PI/2],ziel:412,wagen:[[360,64],[464,64],[152,64],[100,64]]},
  {start:[330,400,0],ziel:204,wagen:[[152,64],[256,64],[412,64],[464,64]]},
  {start:[330,410,Math.PI],ziel:412,wagen:[[360,64],[464,64],[204,64],[152,64],[516,64]]}];
 let st=0,x,y,a,b,v,lenk,zeit,rempler=0,punkte=0,blink=0,geschafft=0,gab=0;
 const laden=()=>{[x,y,a]=STUFEN[st].start;b=a;v=0;lenk=0;zeit=0;geschafft=0};laden();
 const eck=(cx,cy,w,vor,zur,br)=>{const c=Math.cos(w),s=Math.sin(w);return[[vor,-br/2],[vor,br/2],[-zur,br/2],[-zur,-br/2]].map(([p,q])=>[cx+p*c-q*s,cy+p*s+q*c])};
 const wagen=(px,py)=>[[px-AB/2,py],[px+AB/2,py],[px+AB/2,py+AL],[px-AB/2,py+AL]];
 const achsen=p=>p.map((q,i)=>{const n=p[(i+1)%p.length];return[-(n[1]-q[1]),n[0]-q[0]]});
 const trifft=(p,q)=>![...achsen(p),...achsen(q)].some(([ax,ay])=>{const s=l=>{let mi=1e9,ma=-1e9;for(const [m,n] of l){const d=m*ax+n*ay;mi=Math.min(mi,d);ma=Math.max(ma,d)}return[mi,ma]},[a1,a2]=s(p),[b1,b2]=s(q);return a2<b1||b2<a1});
 const teile=(X,Y,A,B)=>[eck(X,Y,A,ZL-10,10,ZB),eck(X,Y,B,14,AL-14,AB)];
 const stoss=(X,Y,A,B)=>{const t=teile(X,Y,A,B);return t.some(p=>p.some(([m,n])=>m<8||m>PW-8||n<62||n>PH-8))||STUFEN[st].wagen.some(w=>t.some(p=>trifft(p,wagen(...w))))};
 const physik=(z,V,D,dt)=>{const A=z[2]+V/L*Math.tan(D)*dt;let B=z[3]+V/LT*Math.sin(z[2]-z[3])*dt;const n=[z[0]+Math.cos(A)*V*dt,z[1]+Math.sin(A)*V*dt,A,B];return Math.abs(A-B)>1.25&&Math.abs(A-B)>Math.abs(z[2]-z[3])?null:n};
 const amZiel=(X,Y,A,B)=>{const hx=X-Math.cos(B)*(AL-14),hy=Y-Math.sin(B)*(AL-14);return Math.abs(hx-STUFEN[st].ziel)<14&&hy<85&&Math.abs(Math.sin(B-Math.PI/2))<.15};
 let pt=0;return{motor:()=>[.1+Math.abs(v)/170,(g.tasten.hoch||g.tasten.runter)?.7:.05,.9],taste(k){if(k==='aktion')KLANG.hupe();if(k==='runter')KLANG.zisch()},pruef:{physik,stoss,amZiel,STUFEN,setze:i=>{st=i;laden()}},
  lage:()=>y-Math.sin(b)*(AL-14),
  schritt(dt){blink=Math.max(0,blink-dt);if(geschafft){geschafft-=dt;if(geschafft<=0){if(++st>=STUFEN.length){st=STUFEN.length-1;g.ende('Sauber eingeparkt!',`Alle fünf Rampen geschafft, mit ${rempler===1?'einem Rempler':rempler?rempler+' Remplern':'keinem einzigen Rempler'}.`,punkte)}else laden()}return}
   zeit+=dt;const t=g.tasten,zielV=t.hoch?92:t.runter?-70:0;v+=klemm(zielV-v,-230*dt,230*dt);const zl=(t.rechts?.62:0)-(t.links?.62:0);lenk+=klemm(zl-lenk,-1.9*dt,1.9*dt);
   const n=physik([x,y,a,b],v,lenk,dt);if(!n)v=0;else if(stoss(...n)){if(Math.abs(v)>14){rempler++;blink=.5;KLANG.rums();KLANG.quietsch()}v=-v*.3}else[x,y,a,b]=n;
   if(Math.abs(v)<4&&amZiel(x,y,a,b)){const p=Math.max(200,1000-Math.floor(zeit)*8);punkte+=p;gab=p;geschafft=1.8;KLANG.zisch();KLANG.stufe(7)}if(v<-6&&(pt-=dt)<0){pt=.55;KLANG.piep()}
   g.punkte(Math.max(0,punkte-rempler*50))},
  get wert(){return punkte},stand:()=>({x,y,a,b,v,lenk,st,geschafft,blink,PW,PH,AL,STUFEN}),
  hud(c){const {W,H}=g;if(geschafft){text(c,'Passt perfekt!',W/2,H*.3,64,'#5fe08f','center');text(c,`+${gab} Punkte`,W/2,H*.3+46,34,'#fff','center')}text(c,`Rampe ${st+1} von ${STUFEN.length}`,16,40,28);text(c,`${Math.floor(zeit)} s · Rempler ${rempler}`,W-16,40,28,blink?'#ff7a6a':'#fff','right')},
  male(c){
   const {W,H}=g;c.fillStyle='#22262d';c.fillRect(0,0,W,H);c.save();c.translate((W-PW)/2,(H-PH)/2);
   c.fillStyle='#3b4049';c.fillRect(0,0,PW,PH);c.fillStyle='#ffffff0c';for(let i=0;i<160;i++)c.fillRect((i*137)%PW,60+(i*89)%(PH-60),18,2);for(let i=0;i<6;i++){const q=c.createRadialGradient(60+i*100,70,4,60+i*100,70,210);q.addColorStop(0,'#ffe0a03a');q.addColorStop(1,'#ffe0a000');c.fillStyle=q;c.fillRect(0,58,PW,300)}c.fillStyle='#e8c040';for(let i=0;i<PW;i+=26){c.beginPath();c.moveTo(i,PH-8);c.lineTo(i+12,PH-8);c.lineTo(i+20,PH-18);c.lineTo(i+8,PH-18);c.fill()}c.strokeStyle='#f0c040';c.lineWidth=4;c.strokeRect(4,4,PW-8,PH-8);
   c.fillStyle='#8d97a5';c.fillRect(0,0,PW,58);c.fillStyle='#6a7381';c.fillRect(0,50,PW,8);text(c,'FUNK TRANSPORTE · LAGER KIEL',PW/2,26,22,'#0d1620','center');
   const s=STUFEN[st];for(let i=48;i<PW-20;i+=52){c.fillStyle='#4d5663';c.fillRect(i-16,34,32,18)}
   c.strokeStyle='#fff6';c.lineWidth=2;for(const [wx] of [...s.wagen,[s.ziel]]){c.strokeRect(wx-22,60,44,AL+16)}
   const an=geschafft||(Math.sin(performance.now()/220)>0);c.fillStyle=geschafft?'#36c26a88':an?'#36c26a55':'#36c26a2a';c.fillRect(s.ziel-22,60,44,AL+16);c.strokeStyle='#5fe08f';c.lineWidth=3;c.strokeRect(s.ziel-22,60,44,AL+16);c.fillStyle='#5fe08f';c.fillRect(s.ziel-16,34,32,18);
   for(const w of s.wagen)auflieger(c,w[0],w[1]+AL-14,Math.PI/2,'#7b8490','#a5aeb9');
   c.fillStyle='#0004';c.save();c.translate(4,6);for(const p of teile(x,y,a,b)){c.beginPath();p.forEach(q=>c.lineTo(...q));c.fill()}c.restore();
   zug(c);if(geschafft)text(c,'Passt!',PW/2,PH/2+40,64,'#5fe08f','center');c.restore();
   text(c,`Rampe ${st+1} von ${STUFEN.length}`,16,H-18,26);text(c,`${Math.floor(zeit)} s · Rempler ${rempler}`,W-16,H-18,26,blink?'#ff7a6a':'#fff','right')}};
 function auflieger(c,X,Y,B,f1,f2){c.save();c.translate(X,Y);c.rotate(B);c.fillStyle='#111';for(const q of [-94,-80,-66])c.fillRect(q,-AB/2-1.5,11,AB+3);c.fillStyle=f1;kasten(c,-(AL-14),-AB/2,AL,AB,2);c.fill();c.strokeStyle=f2;c.lineWidth=2;c.strokeRect(-(AL-14)+3,-AB/2+3,AL-6,AB-6);c.restore()}
 function zug(c){
  c.save();c.translate(x,y);c.rotate(a);for(const s of [-8,8]){const q=c.createLinearGradient(48,0,190,0);q.addColorStop(0,'#fff3b066');q.addColorStop(1,'#fff3b000');c.fillStyle=q;c.beginPath();c.moveTo(48,s);c.lineTo(190,s*3.4-26);c.lineTo(190,s*3.4+26);c.fill()}c.fillStyle='#0a0a0c';for(const q of [-7])c.fillRect(q,-ZB/2-1,14,ZB+2);for(const s of [-1,1]){c.save();c.translate(L-7,s*(ZB/2-2));c.rotate(lenk);c.fillRect(-7,-3,14,6);c.restore()}
  c.fillStyle='#20262e';c.fillRect(-10,-8,ZL-8,16);const gr=c.createLinearGradient(20,0,48,0);gr.addColorStop(0,'#0d1a2e');gr.addColorStop(1,'#2d8fc4');c.fillStyle=gr;kasten(c,20,-ZB/2,28,ZB,4);c.fill();c.fillStyle='#89cff0';c.fillRect(24,-ZB/2+3,14,3);c.fillRect(24,ZB/2-6,14,3);c.fillStyle='#0b1118';c.fillRect(41,-ZB/2+3,5,ZB-6);c.fillStyle='#fff3b0';c.fillRect(46,-ZB/2+2,3,5);c.fillRect(46,ZB/2-7,3,5);c.fillStyle='#111';c.fillRect(38,-ZB/2-5,4,5);c.fillRect(38,ZB/2,4,5);c.restore();
  auflieger(c,x,y,b,'#0e1830','#2d8fc4');if(v<-3||g.tasten.runter){c.save();c.translate(x,y);c.rotate(b);const q=c.createRadialGradient(-(AL-14),0,2,-(AL-14),0,60);q.addColorStop(0,'#ffffff77');q.addColorStop(1,'#ffffff00');c.fillStyle=q;c.fillRect(-(AL-14)-60,-60,60,120);c.restore()}c.save();c.translate(x,y);c.rotate(b);c.strokeStyle='#6ec6ff';c.lineWidth=2;c.beginPath();c.moveTo(-102,-6);c.lineTo(-78,3);c.lineTo(-70,-5);c.lineTo(-40,6);c.lineTo(-28,-3);c.lineTo(8,5);c.stroke();{const i=lade('drei/seite.webp');if(i.complete&&i.naturalWidth)c.drawImage(i,-(AL-14)+2,-AB/2+2,AL-4,AB-4)}
  c.fillStyle=v<-3||g.tasten.runter?'#fff':'#e0302a';c.fillRect(-(AL-14)-1,-AB/2+2,3,6);c.fillRect(-(AL-14)-1,AB/2-8,3,6);c.restore()}
};


/* 5. LKW-Memory */
const MEMO=[['scania.jpg','Scania'],['volvo-fh16.jpg','Volvo'],['daf.jpg','DAF'],['mercedes.jpg','Mercedes'],['chef-kevin.jpg','Kevins Scania'],['chef-jeremy.jpg','Jeremys Scania'],['kipper.jpg','Kipper'],['kuehler.jpg','Kühlauflieger']];

/* 6. Truck-Duell: Ampelstart, dann im richtigen Moment schalten */
const duell=g=>{
 const MAX=[7,12,18,25,33,43],KRAFT=[7.2,5.6,4.4,3.4,2.6,1.9],STRECKE=520,kurve=r=>r<.35?.35+r:r<.95?1-Math.abs(r-.8)*.55:.12,GEGNER=LKWS.filter(l=>l!==g.lkw);
 let runde=0,siege=0,punkte=0,f=funken(),jetzt=0,ich,er,phase,t,ampel,startzeit,meld=null,meldT=0,reaktion=0,wackel=0,feuer=0;
 const neuW=(l)=>({l,s:0,v:0,gang:-1,r:.15,schub:0,sperre:0,rad:0,naechst:.86});
 const auf=()=>{ich=neuW(g.lkw);er=neuW(GEGNER[runde%3]);phase='ampel';t=0;ampel=0;startzeit=2.4+Math.random()*1.5;meld=[`Rennen ${runde+1}: gegen ${er.l.name}`,'#fff'];meldT=2};auf();
 const zeig=(s,q,d=1)=>{meld=[s,q];meldT=d};
 const fahr=(w,dt,k=1)=>{if(w.gang<0||w.sperre>0){w.sperre-=dt;w.v=Math.max(0,w.v-w.v*.1*dt)}else{w.r=w.v/MAX[w.gang];w.schub=Math.max(0,w.schub-dt);w.v+=KRAFT[w.gang]*kurve(w.r)*k*(w.schub>0?1.7:1)*dt;w.v=Math.min(w.v,MAX[w.gang]*1.01)}w.s+=w.v*dt;w.rad+=w.v*dt*1.7};
 const bw=()=>Math.min(430,g.W*.5);
 return{pruef:()=>({ich,er,phase,t,ampel,feuer,runde,wackel}),motor:()=>[ich.gang<0?.16+Math.abs(Math.sin(jetzt*5))*.22:klemm(ich.r,.12,1),ich.gang<0?.5:ich.sperre>0?0:1,1.25],
  taste(k){if(!['aktion','hoch','rechts'].includes(k))return;
   if(phase==='ampel'){if(ich.fehl)return;ich.fehl=true;zeig('Fehlstart!','#ff7a6a',1.4);KLANG.verloren()}
   else if(phase==='rennen'){if(ich.gang<0){if(ich.sperre>0)return;ich.gang=0;ich.v=1.5;reaktion=t;const b=Math.max(0,Math.round(150-reaktion*220));punkte+=b;zeig(`Reaktion ${reaktion.toFixed(2).replace('.',',')} s`,reaktion<.35?'#7dff9a':'#ffd36b');KLANG.zisch();f.neu(g.W*.1,g.H*.8,14,'#cfd6de',200)}
    else if(ich.gang<5&&ich.sperre<=0){const r=ich.r;ich.gang++;ich.r=ich.v/MAX[ich.gang];ich.sperre=.16;KLANG.schalten();if(r>.84&&r<.965){ich.schub=.55;punkte+=40;zeig('Perfekt geschaltet!','#7dff9a',.8);feuer=.35}else if(r>.72){zeig('Gut!','#ffd36b',.6);punkte+=10}else{ich.sperre=.42;zeig('Zu früh!','#ff7a6a',.7)}}}},
  tipp(){this.taste('aktion')},
  schritt(dt){jetzt+=dt;meldT-=dt;feuer=Math.max(0,feuer-dt);f.schritt(dt);
   if(phase==='ampel'){t+=dt;const a=Math.min(3,Math.floor(t/(startzeit/3.6)));if(a>ampel){ampel=a;KLANG.zaehl(false)}if(t>=startzeit){phase='rennen';t=0;KLANG.zaehl(true);if(ich.fehl)ich.sperre=1.2}}
   else if(phase==='rennen'){t+=dt;if(er.gang<0&&t>.42-Math.min(.2,runde*.03)){er.gang=0;er.v=1.5}if(ich.gang<0&&ich.sperre>0)ich.sperre-=dt;else fahr(ich,dt);if(er.gang>=0){fahr(er,dt,Math.min(1.45,.79+runde*.075));if(er.gang<5&&er.r>er.naechst){er.gang++;er.sperre=.18;er.naechst=zufall(.8,.95);if(Math.random()<.45+runde*.1)er.schub=.5}}
    if(ich.gang>=0&&ich.gang<5&&ich.r>.99){wackel=.3;if((jetzt*14|0)%2)f.neu(g.W*.1+bw()*.75,g.H*.62,1,'#aab',90)}wackel=Math.max(0,wackel-dt);
    if(ich.s>=STRECKE||er.s>=STRECKE){phase='ziel';t=0;ich.sieg=ich.s>=er.s;if(ich.sieg){siege++;punkte+=500+runde*150;zeig('GEWONNEN!','#7dff9a',2.4);KLANG.sieg();for(let i=0;i<5;i++)f.neu(g.W*zufall(.1,.9),g.H*zufall(.1,.35),26,wahl(['#ffd36b','#6ec6ff','#ff5a4d','#7dff9a']),300)}else{zeig(`${er.l.name} war schneller!`,'#ff7a6a',2.4);KLANG.verloren()}}}
   else{t+=dt;for(const w of [ich,er]){w.v=Math.max(0,w.v-9*dt);w.s+=w.v*dt;w.rad+=w.v*dt*1.7}ich.r=.2;if(t>2.6){if(ich.sieg){runde++;auf()}else g.ende(siege?'Starke Serie!':'Knapp vorbei!',`${siege} ${siege===1?'Rennen':'Rennen'} gewonnen. Schalte im grünen Bereich, das gibt extra Schub.`,punkte)}}
   g.punkte(punkte)},
  male(c){this.bild(c);this.hud(c)},
  bild(c){
   const {W,H}=g,br=bw(),kam=ich.s*26,o=H*.36;c.save();if(wackel||ich.schub>0)c.translate(zufall(-2,2),zufall(-2,2));
   const s=c.createLinearGradient(0,0,0,o);s.addColorStop(0,'#050817');s.addColorStop(.6,'#2a1d52');s.addColorStop(1,'#d0587a');c.fillStyle=s;c.fillRect(-9,-9,W+18,o+18);c.fillStyle='#fff';for(let i=0;i<60;i++)c.fillRect((i*197)%W,(i*71)%(o*.55),1.5,1.5);
   skyline(c,W,o-34,kam*.03,'#1a1340',true);skyline(c,W,o-34,kam*.07+230,'#0d0a26',true);
   for(let x=-(kam*.35%520);x<W+260;x+=520){const g2=c.createRadialGradient(x+60,o-190,4,x+60,o-190,190);g2.addColorStop(0,'#fff8');g2.addColorStop(1,'#fff0');c.fillStyle='#20242c';c.fillRect(x+56,o-190,8,190);c.fillStyle='#e8f2ff';c.fillRect(x+26,o-204,68,18);c.fillStyle=g2;c.fillRect(x-130,o-380,380,380)}
   // Tribüne mit Fans
   c.fillStyle='#161a24';c.fillRect(-9,o-62,W+18,66);for(let r=0;r<3;r++)for(let i=-1;i<W/17+2;i++){const q=Math.floor(kam*.6/17)+i,x=i*17-(kam*.6%17),h=Math.abs(Math.sin(jetzt*7+q*1.7+r))*6;c.fillStyle=['#2d8fc4','#d8dde3','#c9473d','#e2b33c','#5a6b80'][(q*7+r*3)%5]||'#2d8fc4';c.fillRect(x,o-52+r*17-h,10,16);c.fillStyle='#e6b996';c.beginPath();c.arc(x+5,o-56+r*17-h,4.5,0,TAU);c.fill();if((q+r)%9===0){c.fillStyle='#89cff0';c.fillRect(x+5,o-86+r*17-h,2,30);c.fillRect(x+7,o-86+r*17-h,22,13)}}
   for(let x=-(kam*.8%900);x<W;x+=900){c.fillStyle='#0b1f38';c.fillRect(x,o-14,460,26);text(c,'FUNK TRANSPORTE  •  TRUCK-DUELL KIEL',x+14,o+6,20,'#89cff0')}
   const b=c.createLinearGradient(0,o,0,H);b.addColorStop(0,'#3a3d46');b.addColorStop(1,'#1d1f26');c.fillStyle=b;c.fillRect(-9,o+10,W+18,H-o);c.fillStyle='#fff';c.fillRect(-9,o+16,W+18,4);const yE=o+(H-o)*.42,yI=o+(H-o)*.8;for(let x=-(kam%130);x<W;x+=130)c.fillRect(x,o+(H-o)*.5,70,5);
   const zu=q=>W*.05+br+(q-ich.s)*26;for(const [q,z] of [[0,1],[STRECKE,2]]){const x=zu(q);if(x>-80&&x<W+80)for(let i=0;i<20;i++)for(let j=0;j<z*2;j++){c.fillStyle=(i+j)%2?'#fff':'#000';c.fillRect(x+j*12,o+20+i*(H-o-20)/20,12,(H-o-20)/20+1)}}
   const lk=(w,y,x)=>{c.fillStyle='#0007';c.beginPath();c.ellipse(x+br*w.l.f/2.2,y,br*w.l.f/2.2,9,0,0,TAU);c.fill();const n=w.v>12?Math.min(8,w.v/5):0;c.strokeStyle='#fff3';c.lineWidth=2;for(let i=0;i<n;i++){const yy=y-zufall(10,110),xx=x-zufall(10,160);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-zufall(40,130),yy);c.stroke()}
    maleLkw(c,w.l,x,y+4,br*w.l.f/1.1,w.rad);c.globalAlpha=.13;c.save();c.translate(0,(y+4)*2);c.scale(1,-1);maleLkw(c,w.l,x,y+4,br*w.l.f/1.1,w.rad);c.restore();c.globalAlpha=1;if(w===ich&&feuer>0){for(let i=0;i<7;i++){c.fillStyle=wahl(['#6ed0ff','#fff','#ffb84a']);c.beginPath();c.arc(x+br*.73+zufall(-7,7),y-br/w.l.v*1.02-zufall(0,46)*feuer*3,zufall(3,9),0,TAU);c.fill()}}};
   const xi=W*.05-br*(g.lkw.f/1.1-1);lk(er,yE,W*.05-br*(er.l.f/1.1-1)+(er.s-ich.s)*26);lk(ich,yI,xi);f.male(c);c.restore();
   },
  hud(c){const {W,H}=g;
   // Ampel
   if(phase==='ampel'||phase==='rennen'&&t<1.2){const x=W/2-105;c.fillStyle='#07090e';kasten(c,x,20,210,72,14);c.fill();c.strokeStyle='#89cff0';c.lineWidth=2;c.stroke();for(let i=0;i<3;i++){const gr=phase==='rennen',an=gr||i<ampel;c.fillStyle=an?gr?'#3dff7a':'#ff3a2a':'#26282e';c.shadowColor=c.fillStyle;c.shadowBlur=an?24:0;c.beginPath();c.arc(x+40+i*65,56,23,0,TAU);c.fill();c.shadowBlur=0}}
   else{const x=W*.2,l=W*.6;c.fillStyle='#05070faa';kasten(c,x-14,22,l+28,30,15);c.fill();c.fillStyle='#fff5';c.fillRect(x,35,l,4);for(const [w,q] of [[er,'#ff9d3c'],[ich,'#89cff0']]){c.fillStyle=q;c.beginPath();c.arc(x+l*Math.min(1,w.s/STRECKE),37,9,0,TAU);c.fill()}}
   // Drehzahlmesser
   const R=Math.min(92,H*.15),mx=W-R-22,my=H-R*.7-16,w=q=>Math.PI*.8+q*Math.PI*1.4,r=ich.gang<0?.16+Math.abs(Math.sin(jetzt*5))*.22:klemm(ich.r,0,1.02);c.fillStyle='#05070fdd';c.beginPath();c.arc(mx,my,R+10,0,TAU);c.fill();c.strokeStyle='#89cff0';c.lineWidth=3;c.stroke();c.lineWidth=11;for(const [a,e,q] of [[0,.72,'#5a6b80'],[.72,.84,'#ffd36b'],[.84,.965,'#3dff7a'],[.965,1.04,'#ff3a2a']]){c.strokeStyle=q;c.beginPath();c.arc(mx,my,R-8,w(a),w(e));c.stroke()}
   c.strokeStyle='#fff';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(mx,my);c.lineTo(mx+Math.cos(w(r))*(R-16),my+Math.sin(w(r))*(R-16));c.stroke();c.lineCap='butt';text(c,ich.gang<0?'N':ich.gang+1,mx,my+R*.62,38,'#fff','center');text(c,`${Math.round(ich.v*3.6)} km/h`,mx-R-22,H-20,34,'#fff','right');
   if(phase==='rennen'&&ich.gang>=0&&ich.gang<5&&ich.r>.84&&ich.r<.965)text(c,'SCHALTEN!',mx-R-22,H-62,40,'#3dff7a','right');if(phase==='rennen'&&ich.gang<0&&!(ich.sperre>0))text(c,'LOS!',W/2,150,66,'#3dff7a','center');
   if(meldT>0){c.globalAlpha=Math.min(1,meldT*2);text(c,meld[0],W/2,phase==='ampel'?140:H*.3,50,meld[1],'center');c.globalAlpha=1}}}
};

const P=w=>`${w.toLocaleString('de-DE')} Punkte`;
// Die Nummer hinter dem ? bei jeder Änderung an den Spielen überall erhöhen (index.html, spiele.js, spiele3d.js, simulator.js, hof3d.js),
// sonst mischt der Browser alte und neue Dateien, und die 3D-Spiele starten nicht.
// Ist die Seite beim letzten Mal mitten im Spiel abgestürzt, startet das Handy mit der sparsamsten Grafik
const WACHE='funk-spiel-wache',wache=an=>{if(HANDY)try{an?localStorage.setItem(WACHE,'1'):localStorage.removeItem(WACHE)}catch{}};
if(HANDY)try{if(localStorage.getItem(WACHE)){window.ABGESTUERZT=true;localStorage.setItem('funk-spiel-grafik','{"wahl":"auto","stufe":5}');wache()}}catch{}
addEventListener('pagehide',()=>wache());
const lade3d=async()=>({...await import('./spiele3d.js?v=20261231za'),...await import('./simulator.js?v=20261231za'),...await import('./hof3d.js?v=20261231za'),...await import('./duell.js?v=20261231za')});
if(speicher.lies('duell')>200)try{localStorage.removeItem('funk-spiel-duell')}catch{}
const SPIELE=[
 {id:'sim',name:'Funk Truck-Simulator',drei:true,menue:true,text:'Setz dich selbst ans Steuer: Nimm Aufträge an, fahr mit Fahrersicht und V8 quer durchs Land, verdien Geld und kauf dir weitere LKWs aus unserem Fuhrpark.',hilfe:'',neu3d:'sim',tasten:['links','rechts','runter','hoch'],namen:{links:'',rechts:'',runter:'',hoch:''},wert:w=>`${w.toLocaleString('de-DE')} €`},
 {id:'nacht',name:'Nachtfahrt nach Kiel',drei:true,text:'Mit Vollgas durchs Gewitter: Überhol haarscharf, sammel Pakete und zünde den Turbo, dann fliegen die Autos nur so zur Seite.',hilfe:'<b>Links</b> und <b>rechts</b> lenken, <b>Pfeil runter</b> bremst. Knappes Überholen füllt den Turbo. Ist er voll, zündest du ihn mit <b>Pfeil hoch</b>.',finger:'Lenk mit den Knöpfen <b>links</b> und <b>rechts</b>, der <b>Pfeil nach unten</b> bremst. Knappes Überholen füllt den Turbo. Ist er voll, tipp auf <b>Turbo</b>.',neu3d:'nacht',tasten:['links','rechts','runter','hoch'],namen:{links:'',rechts:'',runter:'',hoch:'Turbo'},wert:P},
 {id:'turm',name:'Container-Turm',drei:true,text:'Stapel am Hafen coole Container auf unseren Tieflader. Triff genau, dann kommst du bis ins Weltall.',hilfe:'<b>Leertaste</b>, Mausklick oder Tippen lässt den Container fallen. Was übersteht, bricht ab. Drei perfekte Treffer hintereinander machen ihn wieder größer.',finger:'<b>Tippen</b> lässt den Container fallen. Was übersteht, bricht ab. Drei perfekte Treffer hintereinander machen ihn wieder größer.',neu3d:'turm',tasten:['aktion'],namen:{aktion:'Fallen lassen'},wert:P},
 {id:'duell',name:'Truck-Duell',drei:true,menue:true,neu3d:'duell3',text:'Acht Gänge, Nitro und bis zu 280 km/h: Schlag zwölf Gegner, verdien Geld und tune deinen LKW, bis dich keiner mehr einholt.',hilfe:'<b>Leertaste</b> oder Tippen: erst starten, wenn die Ampel grün wird, dann jedes Mal schalten, wenn die Nadel im grünen Bereich steht.',tasten:['rechts','hoch'],namen:{rechts:'Nitro',hoch:'Gas / Schalten'},eigenerStart:true,weniger:true,wert:w=>w?`${w.toFixed(2).replace('.',',')} s`:''},
 {id:'slalom',name:'Autobahn-Slalom',text:'Wechsel die Spur, weich dem Verkehr aus und sammel Pakete ein. Je länger du durchhältst, desto schneller wird es.',hilfe:'<b>Pfeil hoch</b> und <b>Pfeil runter</b> wechseln die Spur. Am Handy nimmst du die Knöpfe oder tippst auf eine Spur.',finger:'Wechsel die Spur mit den Knöpfen <b>hoch</b> und <b>runter</b> oder tipp einfach auf die Spur, auf die du willst.',neu:slalom,tasten:['hoch','runter'],wahl:true,wert:P},
 {id:'berg',name:'Großglockner-Tour',text:'Bring 23 Tonnen Steine auf den Berg. Gibst du auf den Kuppen zu viel Gas, fliegt dir die Ladung vom Auflieger.',hilfe:'<b>Pfeil rechts</b> gibt Gas, <b>Pfeil links</b> bremst. Wird der Balken „Ruckeln“ rot, verlierst du Steine. Du hast 75 Sekunden.',finger:'Halte <b>Gas</b> gedrückt, um zu fahren, und <b>Bremse</b>, um langsamer zu werden. Wird der Balken „Ruckeln“ rot, verlierst du Steine. Du hast 75 Sekunden.',neu:berg,tasten:['links','rechts'],namen:{links:'Bremse',rechts:'Gas'},wahl:true,wert:P},
 {id:'parken',drei:true,neu3d:'parken3',name:'Rückwärts einparken',text:'Setz den Auflieger mit Rückfahrkamera rückwärts an die Rampe. Fünf Tore, und jedes ist kniffliger als das davor.',hilfe:'<b>Pfeil hoch</b> fährt vor, <b>Pfeil runter</b> zurück, <b>links</b> und <b>rechts</b> lenken. Die Rückfahrkamera zeigt dir, wie weit es noch ist. Stell ihn gerade in die grüne Lücke und halt dort an.',finger:'Der Knopf <b>hoch</b> fährt vor, <b>runter</b> fährt zurück, <b>links</b> und <b>rechts</b> lenken. Die Rückfahrkamera zeigt dir, wie weit es noch ist. Stell ihn gerade in die grüne Lücke und halt dort an.',neu:parken,tasten:['links','rechts','runter','hoch'],wert:P}];

// Spielfenster
const fenster=document.getElementById('spiel'),[flaeche3d,flaeche]=fenster.querySelectorAll('canvas'),sichtKnopf=fenster.querySelector('.s-sicht'),hupKnopf=fenster.querySelector('.s-hupe'),c=flaeche.getContext('2d'),buehne=fenster.querySelector('.s-buehne'),tafel=fenster.querySelector('.s-tafel'),pult=fenster.querySelector('.s-pult'),stand=fenster.querySelector('.s-punkte'),zahl=fenster.querySelector('.s-zahl'),tonKnopf=fenster.querySelector('.s-laut');
let spiel=null,lauf=null,g=null,vor=0,rahmen=0,gewaehlt=0,drei=null,brummt=false;
const PFEIL={hoch:'M12 5l8 11H4z',runter:'M12 19L4 8h16z',links:'M5 12l11-8v16z',rechts:'M19 12L8 20V4z',aktion:'M12 3a9 9 0 100 18 9 9 0 000-18z'},NAMEN={hoch:'Hoch',runter:'Runter',links:'Links',rechts:'Rechts',aktion:'Los'};
// Ranglisten: einmal den Namen eingeben, danach trägt sich jedes Ergebnis von selbst ein (Speicher: cloudflare/index.js)
const RANG='https://funk-transporte.botvonjeremy88.workers.dev/rang',rangFeld=fenster.querySelector('.s-rang'),rangKnopf=fenster.querySelector('.s-liste-auf'),sauber=t=>String(t).replace(/[&<>"]/g,z=>`&#${z.charCodeAt(0)};`);
let name=speicher.lies('name'),platzText='',pausiert=false,frage=0;
const rangRuf=async(d,zeit=9000)=>{const r=await fetch(d.text?RANG:RANG+`?spiel=${d.spiel}&name=${encodeURIComponent(name||'')}`,{...d.text?{method:'POST',body:JSON.stringify(d.text)}:{},cache:'no-store',signal:AbortSignal.timeout?.(zeit)});return{gut:r.ok,...await r.json()}};
// Zeile unter dem Ergebnis, sie füllt sich, sobald die Antwort da ist
const zeigePlatz=()=>{const e=tafel.querySelector('.s-ergebnis');if(!e||!platzText)return;let q=tafel.querySelector('.s-platz');if(!q){q=document.createElement('p');q.className='s-platz';e.after(q)}q.innerHTML=platzText};
// Ergebnisse, die noch nicht angekommen sind, werden gemerkt und beim nächsten Mal nachgereicht
const melde=async(sp,wert)=>{if(!name||!(wert>0))return;const offen=speicher.lies('offen')||{},k=sp.id+'|'+name,a=offen[k];if(a===undefined||(sp.weniger?wert<a:wert>a)){offen[k]=wert;speicher.merk('offen',offen)}platzText='Ergebnis wird eingetragen …';const mein=g;await reiche(k,true);if(g===mein)zeigePlatz()};
const reiche=async(k,zeigen)=>{const offen=speicher.lies('offen')||{},[spielId,n]=k.split('|'),wert=offen[k],sp=SPIELE.find(q=>q.id===spielId);if(wert===undefined||!sp)return;
 try{const r=await rangRuf({text:{spiel:spielId,name:n,wert}});if(r.gut||r.fehler&&!/Pause|viele|eingerichtet/.test(r.fehler)){const o=speicher.lies('offen')||{};if(o[k]===wert){delete o[k];speicher.merk('offen',o)}}
  if(zeigen)platzText=r.ich?`<b>Platz ${r.ich.platz}</b> von ${r.anzahl} in der Rangliste${r.ich.wert!==wert?`, dein Bestwert: ${sp.wert(r.ich.wert)}`:''} <button type="button" data-rang>Ansehen</button>`:sauber(r.fehler||'')}
 catch{if(zeigen)platzText='Die Rangliste ist gerade nicht erreichbar. Dein Ergebnis reichen wir beim nächsten Mal nach.'}};
const nachreichen=async()=>{for(const k of Object.keys(speicher.lies('offen')||{}))await reiche(k,false)};
const namensForm=(t,knopf)=>`<form class="s-name-form"><label for="s-name-feld">${t}</label><input id="s-name-feld" name="n" value="${sauber(name||'')}" maxlength="16" minlength="2" required autocomplete="nickname" spellcheck="false" enterkeyhint="go"><p class="s-fehler" role="alert"></p><button type="submit" class="s-start">${knopf}</button><small>Name und Ergebnis sind für alle sichtbar. Nimm am besten einen Spitznamen.</small></form>`;
// Prüft den Namen und merkt ihn. Ist die Rangliste nicht erreichbar, geht es trotzdem weiter
const nimmName=(f,fertig)=>{const e=f.querySelector('input'),m=f.querySelector('.s-fehler'),b=f.querySelector('button');f.onsubmit=async ev=>{ev.preventDefault();if(b.disabled)return;const n=e.value.replace(/\s+/g,' ').trim();if(!/^[\p{L}\p{N} ._-]{2,16}$/u.test(n)){m.textContent='Nimm 2 bis 16 Buchstaben oder Zahlen.';e.focus();return}
  b.disabled=true;let r=null;try{r=await rangRuf({text:{name:n}},3500)}catch{}b.disabled=false;if(!f.isConnected)return;if(r?.name===false){m.textContent=r.fehler;e.focus();return}
  const erster=!name;name=r?.name||n;speicher.merk('name',name);if(erster){const o=speicher.lies('offen')||{};for(const q of SPIELE){const w=speicher.lies(q.id);if(w>0)o[q.id+'|'+name]=w}speicher.merk('offen',o)}await fertig()}};
async function zeigeRang(aendern){if(!spiel)return;if(rangFeld.hidden){pausiert=!!g?.laeuft;if(g){g.laeuft=false;g.tasten={}}stumm();rangFeld.hidden=false;rangKnopf.setAttribute('aria-expanded','true')}
 const kopf=`<h2>Rangliste</h2><p>${spiel.name}${spiel.weniger?', schnellste Zeit':''}</p>`,zu='<button type="button" class="s-start" data-zu>Weiter</button>',ich=++frage,setz=h=>{rangFeld.innerHTML=`<div>${kopf}${h}</div>`;rangFeld.querySelector('input,.s-start')?.focus()};
 if(aendern){setz(namensForm('Wie heißt du?','Speichern'));nimmName(rangFeld.querySelector('form'),()=>zeigeRang());return}
 setz(`<p class="s-warte">Wird geladen …</p>${zu}`);await nachreichen();let r;try{r=await rangRuf({spiel:spiel.id})}catch{}if(ich!==frage||rangFeld.hidden)return;
 if(!r?.top){setz(`<p>Die Rangliste ist gerade nicht erreichbar. Versuch es gleich noch einmal.</p>${zu}`);return}
 const zeile=(p,q,ist)=>`<li${ist?' class="ist" aria-current="true"':''}><i>${p}</i><span>${sauber(q.name)}</span><b>${spiel.wert(q.wert)}</b></li>`,nah=r.ich&&r.ich.platz<=r.top.length;
 setz(`${r.top.length?`<ol>${r.top.map((q,i)=>zeile(i+1,q,r.ich&&q.name===r.ich.name)).join('')}</ol>${r.ich&&!nah?`<ol class="s-ich">${zeile(r.ich.platz,r.ich,true)}</ol>`:''}`:'<p>Hier steht noch niemand. Hol dir Platz 1!</p>'}<p class="s-du">${name?`Du spielst als <b>${sauber(name)}</b>. `:''}<button type="button" data-name>Name ändern</button></p>${zu}`);rangFeld.querySelector('.ist')?.scrollIntoView({block:'nearest'})}
const schliesseRang=()=>{if(rangFeld.hidden)return;frage++;rangFeld.hidden=true;rangFeld.innerHTML='';rangKnopf.setAttribute('aria-expanded','false');if(pausiert&&g&&!g.vorbei){g.laeuft=true;vor=performance.now();fenster.focus()}else tafel.querySelector('.s-start')?.focus();pausiert=false};
rangKnopf.onclick=()=>{KLANG.start();KLANG.klick();if(!rangFeld.hidden)schliesseRang();else if(name)zeigeRang();else tafel.querySelector('input')?.focus()};
rangFeld.addEventListener('click',e=>{if(e.target.closest('[data-zu]'))schliesseRang();else if(e.target.closest('[data-name]'))zeigeRang(true)});
fenster.addEventListener('cancel',e=>{if(!rangFeld.hidden){e.preventDefault();schliesseRang()}});
const stumm=()=>{KLANG.hupeAus();if(brummt){KLANG.motorAus();brummt=false}};
function masse(){if(!g)return;const w=buehne.clientWidth,h=buehne.clientHeight;if(!w||!h)return;const s=Math.min(h/540,w/620),d=Math.min(2,devicePixelRatio||1);g.W=w/s;g.H=h/s;g.s=s;flaeche.width=w*d;flaeche.height=h*d;c.setTransform(s*d,0,0,s*d,0,0);lauf?.groesse?.(w,h);if(lauf)lauf.male(c,0)}
function neuesSpiel(){stumm();platzText='';lauf?.weg?.();lauf=null;g={W:960,H:540,s:1,tasten:{},lkw:fuer(LKWS[spiel.wahl?gewaehlt:0],spiel.id),laeuft:false,zaehlt:false,vorbei:false,punkte(p){const t=spiel.wert(p);if(t!==stand.textContent)stand.textContent=t},
  uhr(t){if(t!==stand.textContent)stand.textContent=t},merk(w){const a=speicher.lies(spiel.id);if(a===null||w<a)speicher.merk(spiel.id,w);melde(spiel,w)},tafel(h){stumm();tafel.innerHTML=`<div>${h}</div>`;tafel.hidden=false;tafel.scrollTop=0;zeigePlatz();tafel.querySelector('.s-start')?.focus()},
  ende(titel,t,wert,pause=700){if(!g.laeuft)return;g.laeuft=false;g.vorbei=true;g.tasten={};stumm();const mein=g,alt=speicher.lies(spiel.id),neu=wert>0&&(alt===null||(spiel.weniger?wert<alt:wert>alt));if(neu)speicher.merk(spiel.id,wert);melde(spiel,wert);stand.textContent=spiel.wert(wert);karten();
   setTimeout(()=>{if(g===mein&&fenster.open){if(neu){KLANG.sieg();KLANG.rekord()}else if(!lauf?.menue||!wert)KLANG.verloren();zeigeTafel(titel,`<p>${t}</p><p class="s-ergebnis">${spiel.wert(wert)}</p><p>${neu?'Neuer Bestwert! 🎉':`Dein Bestwert: ${alt===null?'–':spiel.wert(alt)}`}</p>`,lauf?.menue?'Nächster Auftrag':'Nochmal spielen');zeigePlatz()}},pause)}};
 flaeche3d.hidden=!spiel.drei;masse();lauf=null;if(spiel.drei){try{lauf=drei[spiel.neu3d](g,flaeche3d)}catch(e){if(!spiel.neu)throw e;console.error(e);flaeche3d.hidden=true}}lauf??=spiel.neu(g);if(lauf.feld)buehne.prepend(lauf.feld);flaeche.hidden=!!lauf.feld;g.punkte(0);masse();sichtKnopf.hidden=!lauf.sichtbar;hupKnopf.hidden=!lauf.taste||!!lauf.feld||spiel.tasten.includes('aktion')||lauf.keineHupe||!(lauf.motor||lauf.fahrt)}
const zeigeMenue=()=>{const oben=tafel.hidden||!tafel.querySelector('.s-kasse')?0:tafel.scrollTop;tafel.innerHTML=`<div>${`<h2>${spiel.name}</h2>`}${lauf.menue()}</div>`;tafel.hidden=false;tafel.scrollTop=oben};
function zeigeTafel(titel,inhalt,knopf){tafel.innerHTML=`<div><h2>${titel}</h2>${inhalt}${spiel.wahl?`<div class="s-lkws" role="group" aria-label="LKW aussuchen">${LKWS.map((l,i)=>`<button type="button" data-lkw="${i}" aria-pressed="${i===gewaehlt}"><img src="${fuer(l,spiel.id).bild}" alt="">${l.name}</button>`).join('')}</div>`:''}${knopf?`<button type="button" class="s-start">${knopf}</button>`:''}</div>`;tafel.hidden=false;tafel.querySelector('.s-start')?.focus()}
function starte(){KLANG.start();if(g.vorbei){neuesSpiel();if(lauf.menue){zeigeMenue();return}}tafel.hidden=true;fenster.focus();if(spiel.eigenerStart){g.laeuft=true;return}
 g.zaehlt=true;const mein=g;let n=3;const tick=()=>{if(g!==mein||!fenster.open){zahl.textContent='';return}if(!rangFeld.hidden){setTimeout(tick,250);return}zahl.textContent=n||'LOS!';zahl.animate([{transform:'scale(2.2)',opacity:0},{transform:'scale(1)',opacity:1,offset:.3},{transform:'scale(.8)',opacity:0}],{duration:n?620:700,fill:'forwards'});KLANG.zaehl(!n);if(!n){g.zaehlt=false;g.laeuft=true;return}n--;setTimeout(tick,620)};tick()}
async function oeffneSpiel(id){spiel=SPIELE.find(s=>s.id===id);KLANG.start();fenster.setAttribute('aria-label',spiel.name);fenster.querySelector('.s-name').textContent=spiel.name;pult.innerHTML=spiel.tasten.map(t=>`<button type="button" data-taste="${t}" aria-label="${spiel.namen?.[t]||NAMEN[t]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PFEIL[t]}"/></svg>${spiel.namen?.[t]?`<span>${spiel.namen[t]}</span>`:''}</button>`).join('');pult.dataset.n=spiel.tasten.length;stand.textContent='';zahl.textContent='';
 lied.volume=LAUTSTAERKE*.3;fenster.showModal();wache(spiel.drei);wurzel.style.overflow='hidden';
 const laedt=spiel.drei&&!drei?lade3d().catch(e=>{console.error(e)}):null;
 if(name)nachreichen();else{flaeche3d.hidden=flaeche.hidden=true;const mein=spiel;await new Promise(ok=>{tafel.innerHTML=`<div><h2>${spiel.name}</h2>${namensForm('Wie heißt du?','Weiter')}</div>`;tafel.hidden=false;nimmName(tafel.querySelector('form'),()=>{nachreichen();ok()});tafel.querySelector('input').focus();fenster.addEventListener('close',ok,{once:true})});if(!fenster.open||spiel!==mein||!name)return}
 if(spiel.drei&&!drei){flaeche3d.hidden=flaeche.hidden=true;zeigeTafel(spiel.name,'<p>Der LKW wird warmgefahren …</p>','');const mein=spiel;try{const m=await laedt;await m?.bereit;drei=m||null}catch(e){console.error(e)}if(!fenster.open||spiel!==mein)return;if(!drei&&!spiel.neu){zeigeTafel(spiel.name,'<p>Das Spiel konnte nicht geladen werden. Lade die Seite einmal neu, dann klappt es.</p><button type="button" class="s-start" data-neu>Seite neu laden</button>','');return}}
 try{neuesSpiel()}catch(e){console.error(e);lauf=g=null;flaeche3d.hidden=flaeche.hidden=true;zeigeTafel(spiel.name,'<p>Dein Browser hat die 3D-Grafik ausgeschaltet. Such in den Einstellungen deines Browsers nach „Grafikbeschleunigung“ oder „Hardwarebeschleunigung“, schalte sie ein und starte den Browser neu.</p>','');return}
 lauf.warm?.();if(lauf.menue)zeigeMenue();else zeigeTafel(spiel.name,`<p>${HANDY&&spiel.finger||spiel.hilfe}</p>`,'Los geht’s');vor=performance.now();cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(bild)}
function bild(t){if(!fenster.open||!g)return;rahmen=requestAnimationFrame(bild);const dt=Math.min(.04,Math.max(0,(t-vor)/1000));vor=t;if(lauf.feld)return;if(g.laeuft){lauf.schritt(dt);const m=g.laeuft&&lauf.motor?.(),w=g.laeuft&&lauf.fahrt?.();if(m){KLANG.motor(m[0],m[1],m[2]??1,g.lkw.name);brummt=true}if(w){KLANG.fahrt(...w);brummt=true}}if(spiel.id==='nacht')KLANG.regen(g.laeuft?.05:.02);lauf.male(c,dt)}
new ResizeObserver(masse).observe(buehne);
fenster.addEventListener('close',()=>{wache();rangFeld.hidden=true;rangFeld.innerHTML='';rangKnopf.setAttribute('aria-expanded','false');pausiert=false;frage++;cancelAnimationFrame(rahmen);if(g)g.laeuft=false;brummt=false;KLANG.still();lauf?.weg?.();g=lauf=null;wurzel.style.overflow='';lied.volume=LAUTSTAERKE;karten()});
document.addEventListener('visibilitychange',()=>{wache(!document.hidden&&fenster.open&&spiel?.drei);if(document.hidden&&g){g.tasten={};KLANG.still();brummt=false}});
fenster.querySelector('.s-zu').onclick=()=>fenster.close();addEventListener('hashchange',()=>fenster.open&&fenster.close());
const zeigTon=()=>{tonKnopf.setAttribute('aria-pressed',KLANG.an);tonKnopf.setAttribute('aria-label',KLANG.an?'Töne ausschalten':'Töne einschalten')};zeigTon();tonKnopf.onclick=()=>{KLANG.start();KLANG.schalte();zeigTon();fenster.focus()};
tafel.addEventListener('click',e=>{if(e.target.closest('form'))return;if(e.target.closest('[data-rang]')){zeigeRang();return}if(e.target.closest('[data-neu]')){location.reload();return}const sm=e.target.closest('[data-sim]');if(sm){KLANG.start();KLANG.klick();const w=lauf.waehle(sm.dataset.sim);if(w==='menue')zeigeMenue();else if(w==='start'){masse();starte()}return}const l=e.target.closest('[data-lkw]');if(l){gewaehlt=+l.dataset.lkw;KLANG.klick();tafel.querySelectorAll('[data-lkw]').forEach(k=>k.setAttribute('aria-pressed',k===l));neuesSpiel()}else if(e.target.closest('.s-start'))starte()});
const TASTE={ArrowUp:'hoch',ArrowDown:'runter',ArrowLeft:'links',ArrowRight:'rechts',w:'hoch',s:'runter',a:'links',d:'rechts',W:'hoch',S:'runter',A:'links',D:'rechts',' ':'aktion',h:'aktion',H:'aktion',c:'sicht',C:'sicht',t:'tempo',T:'tempo',n:'tempo',N:'tempo',q:'blinkl',Q:'blinkl',e:'blinkr',E:'blinkr'};
sichtKnopf.onclick=()=>{lauf?.taste?.('sicht');fenster.focus()};hupKnopf.onpointerdown=e=>{e.preventDefault();hupKnopf.setPointerCapture(e.pointerId);if(g?.laeuft)lauf.taste('aktion')};for(const n of ['pointerup','pointercancel','lostpointercapture'])hupKnopf.addEventListener(n,()=>{KLANG.hupeAus();fenster.focus()});
const druck=(t,an,wdh)=>{if(!g?.laeuft)return;if(an&&!wdh&&!g.tasten[t])lauf.taste?.(t);if(g)g.tasten[t]=an};
fenster.addEventListener('keydown',e=>{const t=TASTE[e.key];if(!t||lauf?.feld||!rangFeld.hidden||e.target.closest('form'))return;if(g?.laeuft||g?.zaehlt){if(t==='aktion'&&e.target.closest('button'))fenster.focus();e.preventDefault()}druck(t,true,e.repeat)});
addEventListener('keyup',e=>{const t=TASTE[e.key];if(t==='aktion')KLANG.hupeAus();if(t&&g)g.tasten[t]=false});addEventListener('blur',()=>{KLANG.hupeAus();if(g)g.tasten={}});
pult.addEventListener('pointerdown',e=>{const k=e.target.closest('button');if(!k)return;e.preventDefault();k.setPointerCapture(e.pointerId);k.classList.add('an');druck(k.dataset.taste,true)});
for(const n of ['pointerup','pointercancel','lostpointercapture'])pult.addEventListener(n,e=>{const k=e.target.closest('button');if(k){k.classList.remove('an');if(g)g.tasten[k.dataset.taste]=false}});
pult.addEventListener('contextmenu',e=>e.preventDefault());
const ort=e=>{const r=flaeche.getBoundingClientRect();return[(e.clientX-r.left)/g.s,(e.clientY-r.top)/g.s]};
flaeche.addEventListener('pointerdown',e=>{if(g?.laeuft){flaeche.setPointerCapture(e.pointerId);lauf.tipp?.(...ort(e))}});
flaeche.addEventListener('pointermove',e=>{if(g?.laeuft&&(e.buttons||e.pointerType==='mouse'))lauf.zieh?.(...ort(e))});
for(const n of ['pointerup','pointercancel'])flaeche.addEventListener(n,()=>lauf?.sichtbar&&lauf.los?.());

// Übersicht mit Bestwerten
const liste=document.getElementById('spiele-liste');
liste.innerHTML=SPIELE.map(s=>`<button type="button" class="s-karte" data-spiel="${s.id}"><span class="s-bild"><img src="spiel-${s.id}.webp?b=4" width="1200" height="675" alt="" loading="lazy"></span>${s.drei?'<u>3D</u>':''}<span class="s-info"><b>${s.name}</b><span>${s.text}</span><em></em></span></button>`).join('');
function karten(){for(const s of SPIELE){const w=speicher.lies(s.id);liste.querySelector(`[data-spiel="${s.id}"] em`).textContent=w===null?'Noch nicht gespielt':`Dein Bestwert: ${s.wert(w)}`}}
karten();liste.addEventListener('click',e=>{const k=e.target.closest('[data-spiel]');if(k)oeffneSpiel(k.dataset.spiel)});
liste.querySelectorAll('.s-karte').forEach((k,i)=>{k.style.opacity=0;new IntersectionObserver((e,o)=>{if(!e.some(x=>x.isIntersecting))return;o.disconnect();k.style.opacity='';k.animate([{opacity:0,transform:ruhig?'none':'translateY(70px) rotate(2deg)'},{opacity:1,transform:'none'}],{duration:800,delay:i%3*110,fill:'backwards',easing:'cubic-bezier(.2,1.2,.4,1)'})},{threshold:.1}).observe(k)});
// Spielhalle im Hintergrund: zwei Reihen Automaten, Neonröhren und Pixel-Figuren ziehen langsam vorbei
{const halle=document.getElementById('s-halle'),N=HANDY?7:12,bild8=(m,f)=>`<svg viewBox="0 0 ${m[0].length} ${m.length}" shape-rendering="crispEdges">${m.map((z,y)=>[...z].map((q,x)=>q==='.'?'':`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${f[q]}"/>`).join('')).join('')}</svg>`,F={w:'#fff',b:'#89cff0',s:'#04070b',d:'#1b84d4'},DINGE=[['..www..','.wbbbw.','wbbwbbw','wbwbbbw','wbbwbbw','.wbbbw.','..www..'],['.bb.bb.','bwbbbbb','bwbbbbb','.bbbbb.','..bbb..','...b...'],['...w...','...w...','..www..','wwwwwww','.wwwww.','.ww.ww.','ww...ww'],['wwwwww...','wbbbbwbb.','wbbbbwbsb','wbbbbwbbb','wwwwwwbbb','.s..s..s.'],['.ddddd.','dwdwdwd','ddddddd','.ddddd.','d.d.d.d']];let h='';
 for(let i=0;i<N;i++){h+=`<div class="h-zug" style="--n:${(i+.5)/N}"><i class="h-rohr"></i></div>`;for(const s of [-1,1])h+=`<div class="h-zug" style="--n:${i/N};--s:${s};--b:${(i*2+(s>0?3:0))%7}"><i class="h-vorn"></i>${HANDY?'':'<i class="h-seite"></i><i class="h-spiegel"></i>'}</div>`}
 for(let i=0,D=HANDY?7:14;i<D;i++)h+=`<div class="h-ding" style="--n:${(i+Math.random()*.6)/D};--x:${Math.round((i%2?1:-1)*zufall(90,400))}px;--y:${Math.round(zufall(-330,120))}px;--r:${Math.round(zufall(-40,40))}deg">${bild8(DINGE[i%5],F)}</div>`;
 halle.innerHTML=`<div class="h-raum"><div class="h-boden"></div>${h}</div><div class="h-nebel"></div><div class="h-strahl"></div><div class="h-strahl"></div>`;
 // Während eines Spiels ruht die Halle, dann hat das Spiel die ganze Leistung
 new MutationObserver(()=>halle.classList.toggle('h-aus',fenster.open)).observe(fenster,{attributes:true,attributeFilter:['open']})}
window.funkSpiele={SPIELE,logik:{duell,parken,berg,slalom},hilfe:{zufall,wahl,klemm,misch,text,kasten,herzen},get lauf(){return lauf},get g(){return g}};
})();
// Läuft noch eine ältere Fassung der Seite, lädt sich die Games-Seite selbst neu
{const jetzt=[...document.scripts].map(s=>s.src.match(/spiele\.js\?v=(\w+)/)?.[1]).find(Boolean),schau=async()=>{if(location.hash!=='#games'||document.hidden||document.querySelector('#spiel')?.open)return;try{const t=await(await fetch('index.html?t='+Date.now(),{cache:'no-store'})).text(),neu=t.match(/spiele\.js\?v=(\w+)/)?.[1];if(neu&&neu>jetzt&&sessionStorage.getItem('funk-neu')!==neu&&!document.querySelector('#spiel')?.open){sessionStorage.setItem('funk-neu',neu);location.replace(location.pathname+'?v='+neu+'#games')}}catch{}};
 addEventListener('hashchange',schau);document.addEventListener('visibilitychange',schau);setInterval(schau,60000);schau()}
