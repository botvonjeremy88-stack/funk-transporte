// Die 3D-Spiele: Nachtfahrt und Container-Turm. Wird erst geladen, wenn jemand eins davon öffnet.
import * as T from './lib/three.js?v=20261231b';
export {T};
const {zufall,wahl,klemm,misch,text,kasten,herzen}=window.funkSpiele.hilfe,TAU=Math.PI*2;
let gl=null,qual=1.5;
const lader=new T.TextureLoader(),texturen={};
const tex=n=>texturen[n]??=(()=>{const t=lader.load(n);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
const leinwand=(b,h,f,wdh)=>{const c=document.createElement('canvas');c.width=b;c.height=h;f(c.getContext('2d'),b,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(wdh)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const mat=(o={})=>new T.MeshStandardMaterial({roughness:.75,...o}),leucht=(f,o={})=>new T.MeshBasicMaterial({color:f,...o});
const bau=(geo,m,x=0,y=0,z=0,p)=>{const k=new T.Mesh(geo,m);k.position.set(x,y,z);p?.add(k);return k};
const kiste=(b,h,l)=>new T.BoxGeometry(b,h,l);
const schein=leinwand(128,128,(c)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.35,'#fff7');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)});
const glanz=(f,b,h,st=1)=>new T.Mesh(new T.PlaneGeometry(b,h),new T.MeshBasicMaterial({map:schein,color:f,transparent:true,opacity:st,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));

// Himmel als Rundumbild: Verlauf, Sonne, Wolken, Sterne. Dient auch als Spiegelung auf Lack und nasser Straße.
const rausch2=(()=>{const h=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)},w=t=>t*t*(3-2*t);return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=w(x-i),v=w(y-j);return misch(misch(h(i,j),h(i+1,j),u),misch(h(i,j+1),h(i+1,j+1),u),v)}})();
function himmelBild({oben,mitte,rand,boden,sonne=null,sf=[255,240,210],wolken=.5,wf=[255,255,255],ws=[150,160,180],sterne=0},B=1024){
 const H=B/2,c=document.createElement('canvas');c.width=B;c.height=H;const x=c.getContext('2d'),d=x.createImageData(B,H),p=d.data,f=h=>[h>>16&255,h>>8&255,h&255],[o,m,r,b]=[oben,mitte,rand,boden].map(f);
 for(let j=0;j<H;j++){const el=(.5-j/H)*Math.PI,q=Math.sin(el);for(let i=0;i<B;i++){const az=i/B*TAU,k=(j*B+i)*4;let R,G,L;if(q<0){[R,G,L]=b.map((w,z)=>misch(r[z],w,klemm(-q*9,0,1)))}else{const e=klemm(q*2.2,0,1);[R,G,L]=e<.35?r.map((w,z)=>misch(w,m[z],e/.35)):m.map((w,z)=>misch(w,o[z],(e-.35)/.65));
   let nah=0;if(sonne){const w=Math.cos(el)*Math.cos(sonne[1])*Math.cos(az-sonne[0])+q*Math.sin(sonne[1]);nah=w>.9995?3:Math.max(0,w)**180*.9+Math.max(0,w)**14*.35;R=misch(R,sf[0],Math.min(1,nah));G=misch(G,sf[1],Math.min(1,nah));L=misch(L,sf[2],Math.min(1,nah))}
   if(sterne&&q>.05){const n=Math.sin(i*12.9898+j*78.233)*43758.5453;if(n-Math.floor(n)>.9985){const w=90+Math.abs(n*7%1)*165;R+=w;G+=w;L+=w}}
   if(wolken){const g=1/(q+.13),X=Math.cos(az)*g*Math.cos(el),Y=Math.sin(az)*g*Math.cos(el),z=(rausch2(X*1.2+9,Y*1.2)*.5+rausch2(X*2.6,Y*2.6+4)*.26+rausch2(X*5.6,Y*5.6)*.14+rausch2(X*12,Y*12)*.07+rausch2(X*25,Y*25)*.04),a=klemm((z-(.78-wolken*.5))*4.2,0,1)*klemm(q*9,0,1),t=klemm((z-(.86-wolken*.5))*3,0,1);const C=wf.map((w,u)=>misch(w,ws[u],t)+nah*50);R=misch(R,C[0],a*.93);G=misch(G,C[1],a*.93);L=misch(L,C[2],a*.93)}}
   p[k]=R;p[k+1]=G;p[k+2]=L;p[k+3]=255}}
 x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;return t}

// Bühne: ein Zeichner für alle 3D-Spiele, mit Lichtschein und Spiegelungen. Ist das Gerät zu langsam, wird automatisch einfacher gezeichnet.
let schein3=true;
function buehne(leinw,himmel,{glueh=.35,schwelle=.82,umwelt=null,spiegel=.5,weit=900}={}){
 if(!gl){try{gl=new T.WebGLRenderer({canvas:leinw,antialias:true,powerPreference:'high-performance'})}catch(e){gl=new T.WebGLRenderer({canvas:leinw})}gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.type=T.PCFShadowMap}
 gl.shadowMap.enabled=false;const szene=new T.Scene();szene.background=new T.Color(himmel);const kam=new T.PerspectiveCamera(60,1,.3,weit);let b=1,h=1,letzte=0,lang=0,n=0,film=null,glanzP=null,env=null;
 if(umwelt){const p=new T.PMREMGenerator(gl);env=p.fromEquirectangular(umwelt);szene.environment=env.texture;szene.environmentIntensity=spiegel;p.dispose()}
 const filmWeg=()=>{if(film){film.passes.forEach(p=>p.dispose?.());film.dispose();film=null}};
 const filmNeu=()=>{if(!glueh||!schein3||film)return;film=new T.EffectComposer(gl,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));film.addPass(new T.RenderPass(szene,kam));glanzP=new T.UnrealBloomPass(new T.Vector2(4,4),glueh,.55,schwelle);film.addPass(glanzP);film.addPass(new T.OutputPass())};
 return{szene,kam,gl,hoch:false,get fein(){return schein3},groesse(w,hh){b=w;h=hh;this.hoch=w<h;const r=Math.min(devicePixelRatio||1,qual);gl.setPixelRatio(r);gl.setSize(b,h,false);filmNeu();if(film){film.setPixelRatio(r);film.setSize(b,h)}kam.aspect=b/h;kam.updateProjectionMatrix()},
  male(){const t=performance.now(),d=t-letzte;letzte=t;if(d<200){lang+=d;if(++n===45){if(lang/n>25){if(schein3&&qual<=1.13){schein3=false;filmWeg()}else if(qual>.7)qual*=.75;this.groesse(b,h)}lang=n=0}}if(film)film.render();else gl.render(szene,kam)},
  weg(){filmWeg();env?.dispose();umwelt?.dispose();szene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())m?.dispose?.()});szene.clear()}}}

/* Unser LKW: Fahrtrichtung -z, Nullpunkt an der Hinterachse der Zugmaschine, dort hängt auch der Auflieger */
// Funk-Muster mit Blitzen für alles, was auf den Fotos nicht zu sehen ist: Dächer, Rückwand, Innenraum
const blitz=(c,x,y,l,w,b)=>{const z=(q,f)=>{c.strokeStyle=f;c.lineWidth=q;c.stroke()};c.beginPath();c.moveTo(x,y);let n=0;while(n<l){const d=zufall(18,46);n+=d;w+=zufall(-.7,.7);x+=Math.cos(w)*d;y+=Math.sin(w)*d;c.lineTo(x,y)}c.lineJoin='miter';z(b*7,'#1a7fd018');z(b*3.6,'#38a8ff40');z(b*1.5,'#6cc6ff');z(b*.6,'#fff')};
const muster=(B,H,schrift)=>leinwand(B,H,(c)=>{const g=c.createLinearGradient(0,0,B,H);g.addColorStop(0,'#0a1424');g.addColorStop(.5,'#12325c');g.addColorStop(1,'#0a1220');c.fillStyle=g;c.fillRect(0,0,B,H);for(let i=0;i<7;i++){c.fillStyle=['#dfe9f2','#2d8fc4','#05080e'][i%3]+(i%3?'cc':'99');const x=zufall(-.1,1)*B,w=zufall(.02,.07)*B;c.beginPath();c.moveTo(x,H);c.lineTo(x+w,H);c.lineTo(x+w*.6+H*.55,0);c.lineTo(x+H*.55-w*.3,0);c.fill()}for(let i=0;i<9;i++)blitz(c,zufall(0,B),zufall(0,H*.4),zufall(.4,1)*Math.max(B,H),zufall(.2,1.4),zufall(1.5,3.4));if(schrift){c.save();c.translate(B/2,H/2);c.rotate(-Math.PI/2);c.font=`800 ${B*.42}px 'Barlow Condensed',sans-serif`;c.textAlign='center';c.lineJoin='round';c.lineWidth=B*.07;c.strokeStyle='#04080f';c.strokeText('FUNK TRANSPORTE',0,B*.15);c.fillStyle='#fff';c.fillText('FUNK TRANSPORTE',0,B*.15);c.restore()}});
let dachT=null,kabT=null;const dach=()=>{if(!dachT){dachT=muster(512,2048,true);kabT=muster(512,512);kabT.wrapS=kabT.wrapT=T.RepeatWrapping;kabT.repeat.set(.33,.33)}return dachT};
const MARKEN={ // Maße aus den Fotos: Breite in m, Achsen und Kabinenumriss in Bildpunkten (500 breit)
 Volvo:{bild:'volvo',b:7.1,h:282,achsen:[75,168],vorn:393,rh:'volvo-hinten',rv:'volvo-vorn',u:[[262,12],[330,8],[440,22],[470,60],[493,120],[495,262],[440,262],[425,225],[393,205],[350,225],[338,262],[262,262]]},
 Mercedes:{bild:'mercedes',b:7.03,h:284,achsen:[88,180],vorn:413,rh:'mercedes-hinten',rv:'mercedes-vorn',u:[[275,16],[350,12],[465,25],[478,60],[493,140],[493,256],[455,256],[440,228],[413,212],[380,228],[368,260],[275,260]]},
 DAF:{bild:'daf',b:6.12,h:327,achsen:[60],vorn:387,rh:'daf-hinten',rv:'daf-vorn',u:[[220,5],[270,3],[460,12],[488,45],[497,110],[497,255],[470,298],[440,298],[425,262],[387,240],[345,262],[335,298],[220,298]]}};
const frontBild=()=>leinwand(512,700,(c,B,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#123a66');g.addColorStop(1,'#08121f');c.fillStyle=g;c.fillRect(0,0,B,H);c.fillStyle='#071018';kasten(c,26,120,B-52,190,22);c.fill();c.fillStyle='#ffffff14';c.beginPath();c.moveTo(60,120);c.lineTo(200,120);c.lineTo(120,310);c.lineTo(26,310);c.fill();c.fillStyle='#e8f6ff';kasten(c,96,36,B-192,62,10);c.fill();text(c,'FUNK TRANSPORTE',B/2,82,44,'#0b2a4a','center');c.fillStyle='#0b0e13';kasten(c,90,340,B-180,220,14);c.fill();c.fillStyle='#38424f';for(let i=0;i<7;i++)c.fillRect(104,356+i*29,B-208,9);c.strokeStyle='#5ec4ff';c.lineWidth=7;c.beginPath();c.moveTo(20,330);c.lineTo(150,420);c.lineTo(110,440);c.lineTo(230,560);c.moveTo(B-20,330);c.lineTo(B-150,420);c.lineTo(B-110,440);c.lineTo(B-230,560);c.stroke();for(const x of [22,B-112]){c.fillStyle='#fffbe8';kasten(c,x,580,90,44,10);c.fill()}c.fillStyle='#0a0c10';c.fillRect(0,640,B,60)});
function lkw3d({nacht=false,flach=false,marke='Scania'}={}){
 const M=MARKEN[marke],aussen=[];
 const zug=new T.Group(),auf=new T.Group(),raeder=[],schwarz=mat({color:0x15181d,roughness:.6}),chrom=mat({color:0xaab4c0,metalness:.7,roughness:.35});
 const bild=(n,o={})=>{const t=tex(n);return mat({map:t,roughness:.45,...(nacht?{emissive:0xffffff,emissiveMap:t,emissiveIntensity:.6}:{emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12}),...o})};
 // Fahrerhaus: Umriss aus dem Foto, als Körper mit den echten Seiten beklebt
 const m=M?M.b/500:7.4/1024,null0=M?(M.achsen[0]+M.achsen.at(-1))/2*m:1.05,nase=M?M.b-null0:6.3,px=M?([x,y])=>[x*m-null0,(M.h-y)/M.h*4]:([x,y])=>[(x-880)*1024/720*m-1.05,(486-y)/486*4],umriss=(M?M.u:[[1226,150],[1240,34],[1288,22],[1330,12],[1492,16],[1528,34],[1560,52],[1572,78],[1576,216],[1588,250],[1590,340],[1580,436],[1500,436],[1492,398],[1466,370],[1436,360],[1404,370],[1382,398],[1374,440],[1226,440]]).map(px),form=new T.Shape();
 umriss.forEach(([x,y],i)=>i?form.lineTo(x,y):form.moveTo(x,y));
 const kab=new T.Mesh(new T.ExtrudeGeometry(form,{depth:2.4,bevelEnabled:false}),(dach(),mat({map:kabT,roughness:.24,metalness:.3,emissive:0xffffff,emissiveMap:kabT,emissiveIntensity:nacht?.35:.06})));aussen.push(kab);kab.rotation.y=Math.PI/2;kab.position.x=-1.2;zug.add(kab);
 for(const s of [1,-1]){const w=M?M.b:7.4,p=new T.Mesh(new T.PlaneGeometry(w,4),bild(M?`drei/zug-${M.bild}.webp`:'drei/zug.webp',{alphaTest:.5,side:T.DoubleSide,roughness:.28,metalness:.12}));p.rotation.y=s*Math.PI/2;p.scale.x=s;p.position.set(s*1.23,2,null0-w/2);zug.add(p);aussen.push(p)}
 const fr=bau(new T.PlaneGeometry(2.42,3.3),M?(t=>mat({map:t,roughness:.3,metalness:.2,emissive:0xffffff,emissiveMap:t,emissiveIntensity:nacht?.35:.08}))(frontBild()):bild('drei/front.webp',{roughness:.3}),0,2.18,-nase,zug);fr.rotation.y=Math.PI;aussen.push(fr);
 bau(kiste(1,.35,7),schwarz,0,.85,-2.6,zug);bau(kiste(2.3,.5,1.7),schwarz,0,.75,-2.2,zug);
 const reifen=new T.CylinderGeometry(.56,.56,.34,20),felge=new T.CircleGeometry(.56,24),rad=(p,z,bildn)=>{for(const s of [1,-1]){const r=new T.Group(),w=new T.Mesh(reifen,schwarz);w.rotation.z=Math.PI/2;r.add(w);const f=new T.Mesh(felge,mat({map:tex(bildn),transparent:true,emissive:0xffffff,emissiveMap:tex(bildn),emissiveIntensity:nacht?.35:.1}));f.rotation.y=s*Math.PI/2;f.position.x=s*.176;r.add(f);r.position.set(s*1.1,.56,z);p.add(r);raeder.push(r)}};
 const lenkR=[];if(M){for(const q of M.achsen)rad(zug,null0-q*m,`rad-${M.rh}.webp`);rad(zug,null0-M.vorn*m,`rad-${M.rv}.webp`)}else{rad(zug,0,'rad-hinten.webp');rad(zug,-4.5,'rad-vorn.webp')}lenkR.push(...raeder.slice(-2));for(const r of lenkR)r.rotation.order='YXZ';
 for(const s of [1,-1]){bau(new T.CylinderGeometry(.09,.09,1.7,10),chrom,s*.95,3.3,-2.35,zug);if(!M){}aussen.push(bau(kiste(.16,.75,.3),schwarz,s*1.42,2.9,-nase+.7,zug))}
 // Lampenbügel auf dem Dach
 aussen.push(bau(kiste(2.1,.07,.07),chrom,0,4.12,-nase+1.1,zug));for(let i=0;i<5;i++){const l=bau(new T.CylinderGeometry(.14,.14,.1,14),leucht(0xfff2c0),-.8+i*.4,4.24,-nase+1.08,zug);l.rotation.x=Math.PI/2;aussen.push(l)}
 const vorn=[];for(const s of [1,-1]){const l=glanz(0xfff3cc,nacht?2.6:1,nacht?2.6:1,.9);l.position.set(s*.9,.95,-nase-.12);zug.add(l);vorn.push(l)}
 // Auflieger
 const heck=[];
 if(flach){bau(kiste(2.5,.3,13.4),schwarz,0,1.15,5.8,auf);bau(kiste(2.55,.12,13.5),mat({color:0x5b3b22}),0,1.33,5.8,auf)}
 else{const s=bild('drei/seite.webp'),d=mat({map:dach(),roughness:.4,emissive:0xffffff,emissiveMap:dachT,emissiveIntensity:nacht?.4:.1});auf.add(new T.Mesh(kiste(2.5,2.78,13.6),[s,s,d,schwarz,bild('drei/heck.webp'),bild('drei/heck.webp')]));auf.children[0].position.set(0,2.62,5.8);
  for(const q of [1,-1]){bau(kiste(.06,.09,13.6),chrom,q*1.25,1.25,5.8,auf);bau(kiste(.05,.55,4.2),bild('drei/seite.webp'),q*1.2,.85,4.4,auf)}
  for(let z=-.5;z<13;z+=2.1)for(const q of [1,-1])bau(kiste(.05,.08,.18),leucht(0xffa020),q*1.28,1.18,z,auf)}
 bau(kiste(1.1,.3,12),schwarz,0,.98,6,auf);for(const z of [8.1,9.4,10.7])rad(auf,z,'rad-auflieger.webp');bau(kiste(2.45,.28,.1),schwarz,0,.85,12.6,auf);
 const rot=leucht(0xff2a1a);for(const q of [1,-1]){bau(kiste(.55,.17,.06),rot,q*.9,.87,12.67,auf);bau(kiste(.14,.14,.06),rot,q*1.12,3.9,12.63,auf);const l=glanz(0xff2010,nacht?2.2:.8,nacht?1.6:.6,.8);l.position.set(q*.9,.87,12.75);auf.add(l);heck.push(l)}
 // rotes Unterbodenlicht wie am echten LKW
 const u1=glanz(0xff1530,4.6,9,nacht?.85:.25),u2=glanz(0xff1530,4.6,16,nacht?.75:.2);u1.rotation.x=u2.rotation.x=-Math.PI/2;u1.position.set(0,.06,-2.8);u2.position.set(0,.07,6);zug.add(u1);auf.add(u2);
 const alles=new T.Group();alles.add(zug,auf);
 return{alles,zug,auf,vorn,rot,heck,aussen,nase,lenke(w){for(const r of lenkR)r.rotation.y=w},innen(an){for(const o of aussen)o.visible=!an},dreh(w){for(const r of raeder)r.children[0].rotation.x=r.children[1].rotation.z=0,r.rotation.x=-w},schatten(){alles.traverse(o=>{if(o.isMesh&&o.material.blending!==T.AdditiveBlending)o.castShadow=true})},bremse(an){rot.color.set(an?0xff5040:0xc01810);for(const h of heck)h.material.opacity=an?1:.55}}}

// Autos: ein paar Karosserien aus Profilen, in vielen Farben
const PROFILE=[
 {l:4.4,b:1.8,u:[[0,.35],[0,.85],[.1,.95],[.9,1.02],[1.5,1.45],[2.9,1.45],[3.5,1],[4.3,.85],[4.4,.55],[4.4,.35]],g:[[1.05,1.02],[1.58,1.38],[2.84,1.38],[3.35,1.02]]},
 {l:4.7,b:1.95,u:[[0,.4],[0,1.05],[.15,1.75],[3.0,1.8],[3.7,1.2],[4.6,1.05],[4.7,.6],[4.7,.4]],g:[[.3,1.15],[.42,1.68],[2.94,1.7],[3.5,1.18]]},
 {l:6,b:2.05,u:[[0,.4],[0,2.5],[4.6,2.55],[5.4,1.5],[5.95,1.3],[6,.4]],g:[[3.9,1.5],[3.9,2.3],[4.5,2.32],[5.15,1.5]]}];
const FARBEN=[0xd9dee5,0xc23a30,0x2c5fa8,0xe0ac2f,0x3a3f47,0x3f7f57,0x8a94a1,0x6d4aa0];
function auto3d(nacht,art=Math.random()*3|0){const p=PROFILE[art],a=new T.Group(),prof=(u,b)=>{const s=new T.Shape();u.forEach(([x,y],i)=>i?s.lineTo(x-p.l/2,y):s.moveTo(x-p.l/2,y));const g=new T.ExtrudeGeometry(s,{depth:b,bevelEnabled:false});g.translate(0,0,-b/2);g.rotateY(Math.PI/2);return g};
 const k=new T.Mesh(prof(p.u,p.b),mat({color:wahl(FARBEN),roughness:.3,metalness:.35}));k.castShadow=true;a.add(k,new T.Mesh(prof(p.g,p.b+.04),mat({color:0x0b1219,roughness:.15,metalness:.5})));
 const w=new T.CylinderGeometry(.34,.34,p.b+.08,14);w.rotateZ(Math.PI/2);for(const z of [-p.l*.31,p.l*.31])bau(w,mat({color:0x0a0a0c}),0,.34,z,a);
 for(const s of [1,-1]){bau(kiste(.42,.14,.05),leucht(0xff2516),s*(p.b/2-.3),.78,p.l/2+.02,a);bau(kiste(.4,.16,.05),leucht(0xfff4d0),s*(p.b/2-.3),.68,-p.l/2-.02,a);if(nacht){const g=glanz(0xff2010,1.5,1.1,.75);g.position.set(s*(p.b/2-.3),.78,p.l/2+.1);a.add(g)}}
 if(nacht){const g=glanz(0xff2010,2.6,6,.35);g.rotation.x=-Math.PI/2;g.position.set(0,.05,p.l/2+2.4);a.add(g)}
 a.userData={l:p.l,b:p.b};return a}

const paketKiste=()=>{const p=new T.Group(),t=leinwand(128,128,c=>{c.fillStyle='#c98f4e';c.fillRect(0,0,128,128);c.fillStyle='#89cff0';c.fillRect(50,0,28,128);c.fillRect(0,50,128,28);c.fillStyle='#fff';c.font="800 34px 'Barlow Condensed',sans-serif";c.textAlign='center';c.fillText('FUNK',64,76)});bau(kiste(1.5,1.5,1.5),mat({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.6}),0,0,0,p);p.add(glanz(0xffd36b,5,5,.7));return p};

/* 1. Nachtfahrt: Autobahn bei Gewitter nach Kiel */
export function nacht(g,leinw){
 const uB={value:new T.Vector2()},b=buehne(leinw,0x070b18,{umwelt:himmelBild({oben:0x0a1230,mitte:0x1c3a74,rand:0x3f7fc8,boden:0x0a0e16,wolken:.6,wf:[90,130,200],ws:[20,30,60]},512),spiegel:.55,glueh:.5,schwelle:.75}),{szene,kam}=b,SPUR=3.75,xs=s=>(s-1.5)*SPUR;szene.fog=new T.Fog(0x0b1226,60,330);
 // Die ganze Straße wird beim Zeichnen gebogen, so entstehen Kurven und Kuppen
 const bieg=o=>o.traverse(k=>{k.frustumCulled=false;for(const m of [k.material].flat())if(m&&!m.userData.b){m.userData.b=1;m.onBeforeCompile=s=>{s.uniforms.uB=uB;s.vertexShader='uniform vec2 uB;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{float bz=mvPosition.z;mvPosition.xy+=uB*bz*bz;gl_Position=projectionMatrix*mvPosition;}')}}});
 const hemi=new T.HemisphereLight(0x7fa0e0,0x10131c,1.1),mond=new T.DirectionalLight(0xa8c4ff,1);mond.position.set(-30,60,30);szene.add(hemi,mond);
 const strasseT=leinwand(512,1024,(c,B,H)=>{c.fillStyle='#23262d';c.fillRect(0,0,B,H);for(let i=0;i<9000;i++){c.fillStyle=`rgba(${wahl(['255,255,255','0,0,0'])},${Math.random()*.07})`;c.fillRect(Math.random()*B,Math.random()*H,2,3)}for(let s=0;s<4;s++)for(const q of [.27,.73]){c.fillStyle='#0004';c.fillRect(B*(.0588+(s+q)*.2206)-15,0,30,H)}
  c.fillStyle='#eef';c.fillRect(B*.0588-7,0,8,H);c.fillRect(B*.9412-1,0,8,H);for(let s=1;s<4;s++)for(let i=0;i<2;i++)c.fillRect(B*(.0588+s*.2206)-3,i*H/2,6,H*.2)},true);strasseT.repeat.set(1,18);
 const strasse=new T.Mesh(new T.PlaneGeometry(17,430,1,90),mat({map:strasseT,roughness:.3,metalness:.2,transparent:true,opacity:.8}));strasse.renderOrder=-1;strasse.rotation.x=-Math.PI/2;strasse.position.z=-185;const spiegel=new T.Group();spiegel.scale.y=-1;szene.add(strasse,spiegel);for(const s of [1,-1]){const w=new T.Mesh(new T.PlaneGeometry(210,430,2,90),mat({color:0x0c1a16,roughness:1}));w.rotation.x=-Math.PI/2;w.position.set(s*113.4,-.04,-185);szene.add(w)}const unten=o=>{o.traverse(k=>{if(k.isMesh)k.renderOrder=-2});return o};
 const kiel=new T.Mesh(new T.PlaneGeometry(520,146),new T.MeshBasicMaterial({map:tex('drei/kiel.webp'),transparent:true,fog:false,depthWrite:false}));kiel.position.set(0,52,-400);kiel.renderOrder=-4;szene.add(kiel);const kiel2=kiel.clone();kiel2.renderOrder=-3;spiegel.add(kiel2);
 {const n=500,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([zufall(-420,420),zufall(70,330),-430],i*3);const s=new T.BufferGeometry();s.setAttribute('position',new T.BufferAttribute(p,3));szene.add(new T.Points(s,new T.PointsMaterial({color:0xcfe0ff,size:1.6,fog:false,transparent:true,opacity:.7})))}
 const laeufer=[],L=360,dazu=(o,z,rand=26)=>{o.position.z=o.userData.z=z;o.userData.rand=rand;szene.add(o);laeufer.push(o);if(rand===34||L/o.userData.l2){}if(o.userData.sp){const q=unten(o.clone());spiegel.add(q);o.userData.bild=q}return o};
 const pfosten=mat({color:0x68727f,metalness:.6,roughness:.4}),lampeG=new T.CylinderGeometry(.08,.13,9,8);
 for(let i=0;i<10;i++){const o=new T.Group();for(const s of [1,-1]){bau(lampeG,pfosten,s*9.6,4.5,0,o);bau(kiste(2.6,.12,.16),pfosten,s*8.4,9,0,o);bau(kiste(1,.1,.4),leucht(0xffe2a8),s*7.4,8.92,0,o);const q=glanz(0xffc878,6,6,.75);q.position.set(s*7.4,8.8,.2);const f=glanz(0xffb860,11,20,.3);f.rotation.x=-Math.PI/2;f.position.set(s*5.4,.03,0);o.add(q,f)}o.userData.sp=1;dazu(o,-i*36)}
 for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(430,.34,90,1),mat({color:0xaab6c4,metalness:.7,roughness:.35,side:T.DoubleSide}));p.rotation.y=Math.PI/2;p.position.set(s*8.9,.75,-185);szene.add(p)}
 for(let i=0;i<45;i++){const o=new T.Group();for(const s of [1,-1]){bau(kiste(.1,.9,.1),pfosten,s*8.95,.45,0,o);bau(kiste(.05,.12,.03),leucht(s>0?0xff8a30:0xe8f0ff),s*8.8,.75,.06,o)}dazu(o,-i*8)}
 const fensterT=[0,1,2].map(k=>leinwand(128,256,(c,B,H)=>{c.fillStyle=['#10151f','#171420','#0f1a22'][k];c.fillRect(0,0,B,H);for(let y=8;y<H-8;y+=16)for(let x=8;x<B-8;x+=15){c.fillStyle=Math.random()<.42?wahl(['#ffd98a','#fff0c0','#9fd4ff','#ffb765']):'#1d2533';c.fillRect(x,y,9,10)}}));
 for(let i=0;i<34;i++){const s=i%2?1:-1,B=zufall(9,17),H=zufall(9,38),o=new T.Group(),f=mat({map:fensterT[i%3],emissive:0xffffff,emissiveMap:fensterT[i%3],emissiveIntensity:.95}),d=mat({color:0x0b0e15});o.add(new T.Mesh(kiste(B,H,B),[f,f,d,d,f,f]));o.children[0].position.y=H/2;if(H>26)o.add(glanz(0xff3020,3,3,.9)),o.children[1].position.y=H+.8;o.position.x=s*zufall(30,64);o.userData.sp=1;dazu(o,-i*L/34,34)}
 const nadel=mat({color:0x123524,roughness:1}),stamm=mat({color:0x2a1d14});for(let i=0;i<40;i++){const s=i%2?1:-1,o=new T.Group(),h=zufall(3.5,7);bau(new T.CylinderGeometry(.15,.2,1,6),stamm,0,.5,0,o);for(let k=0;k<3;k++)bau(new T.ConeGeometry(h*(.32-k*.07),h*.42,7),nadel,0,1+h*(.2+k*.25),0,o);o.position.x=s*zufall(13,25);dazu(o,-i*L/40)}
 let km=230;const schildC=document.createElement('canvas');schildC.width=768;schildC.height=192;const schildT=new T.CanvasTexture(schildC);schildT.colorSpace=T.SRGBColorSpace;schildT.anisotropy=8;
 const schild=()=>{const c=schildC.getContext('2d');c.fillStyle='#0b4ea2';c.fillRect(0,0,768,192);c.strokeStyle='#fff';c.lineWidth=7;c.strokeRect(8,8,752,176);text(c,km>0?'Kiel':'Kiel erreicht!',40,82,72);if(km>0)text(c,`${km} km`,728,82,72,'#fff','right');text(c,wahl(['Hafen','Förde','Lager Funk Transporte','Fährterminal','Großglockner (Umweg)']),40,160,56);schildT.needsUpdate=true};schild();
 {const o=new T.Group();for(const s of [1,-1])bau(kiste(.4,8.6,.4),pfosten,s*9.3,4.3,0,o);bau(kiste(19,.4,.4),pfosten,0,8.5,0,o);bau(new T.PlaneGeometry(11.5,2.9),mat({map:schildT,emissive:0xffffff,emissiveMap:schildT,emissiveIntensity:.8}),0,8.4,.3,o);o.userData.sp=1;dazu(o,-200).userData.schild=1}
 const l=lkw3d({nacht:true}),l2=lkw3d({nacht:true});szene.add(l.alles);unten(l2.alles);spiegel.add(l2.alles);const kegel=glanz(0xfff0c0,15,46,.5);kegel.rotation.x=-Math.PI/2;kegel.position.set(0,.09,-27);l.zug.add(kegel);
 const flammen=[1,-1].map(s=>{const f=glanz(0x4cc3ff,1.6,5,0);f.position.set(s*.95,4.9,-2.2);l.zug.add(f);return f});
 const RN=520,rp=new Float32Array(RN*6),rg=new T.BufferGeometry(),tropfen=Array.from({length:RN},()=>[zufall(-26,26),zufall(0,24),zufall(-60,14)]);rg.setAttribute('position',new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage));const regen=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xaecbff,transparent:true,opacity:.32}));szene.add(regen);
 const FN=160,fp=new Float32Array(FN*3).fill(-99),fg=new T.BufferGeometry(),fu=[];fg.setAttribute('position',new T.BufferAttribute(fp,3).setUsage(T.DynamicDrawUsage));szene.add(new T.Points(fg,new T.PointsMaterial({color:0xffc060,size:.42,transparent:true,blending:T.AdditiveBlending,depthWrite:false})));
 const spruehe=(x,y,z,n)=>{for(let i=0;i<n;i++){fu.push({p:[x,y,z],v:[zufall(-9,9),zufall(2,13),zufall(-4,14)],t:zufall(.4,1.1)});if(fu.length>FN)fu.shift()}};
 bieg(szene);
 let x=xs(1),vx=0,v=26,weg=0,leben=3,schutz=0,rad=0,naechste=70,frei=1,punkte=0,combo=0,combot=0,turbo=.35,brennt=0,wackel=0,blitz=0,blitzIn=6,zeit=0,gier=0,meld=null,meldT=0,pakete=0,intro=0,fov=60;const dinge=[],fliegt=[];
 const melde=(t,f='#ffd36b')=>{meld=[t,f];meldT=1.3},vorrat=[[],[],[]];
 const neuesAuto=()=>{const a=Math.random()<.5?0:Math.random()<.6?1:2,o=vorrat[a].pop()||auto3d(true,a);o.userData.a=a;if(!o.parent){szene.add(o)}bieg(o);o.visible=true;o.rotation.set(0,0,0);return o};
 const sammel=art=>{let o;if(art==='paket')o=paketKiste();else{o=new T.Group();const f=art==='turbo'?0x35b8ff:0xff4d5e;if(art==='turbo'){const s=new T.Shape();[[.25,1.1],[-.7,-.1],[-.05,-.1],[-.3,-1.1],[.7,.25],[.05,.25]].forEach(([p,q],i)=>i?s.lineTo(p,q):s.moveTo(p,q));bau(new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}),leucht(0x9fe2ff),0,0,-.15,o)}else{bau(kiste(1.5,.5,.5),leucht(0xffffff),0,0,0,o);bau(kiste(.5,1.5,.5),leucht(0xffffff),0,0,0,o)}o.add(glanz(f,5.5,5.5,.95))}szene.add(o);bieg(o);return o};
 return{b,groesse:(w,h)=>b.groesse(w,h),weg(){b.weg()},pruef:()=>({x,v,dinge,xs,frei,leben,turbo,brennt}),fahrt:()=>[v*2.6,brennt>0?1:g.tasten.runter?0:.75],
  taste(k){if((k==='hoch'||k==='aktion')&&turbo>=1){turbo=0;brennt=3.2;KLANG.turbo();melde('TURBO!','#7fd8ff')}},
  schritt(dt){
   zeit+=dt;const t=g.tasten,basis=Math.min(62,27+weg/170);v+=((t.runter?20:brennt>0?basis*1.55:basis)-v)*Math.min(1,dt*(t.runter?1.6:1.1));l.bremse(t.runter);
   const zv=((t.rechts?1:0)-(t.links?1:0))*11.5;vx+=(zv-vx)*Math.min(1,dt*8);x+=vx*dt;if(Math.abs(x)>7.1){x=klemm(x,-7.1,7.1);if(Math.abs(vx)>4){spruehe(x+Math.sign(x)*1.3,.8,2,6);wackel=.35;KLANG.quietsch()}vx=0}
   gier+=(-vx*.022-gier)*Math.min(1,dt*7);l.zug.rotation.y=gier;l.auf.rotation.y+=(gier*.35-l.auf.rotation.y)*Math.min(1,dt*3.2);l.alles.rotation.z=-vx*.0035;rad+=v*dt/.56;l.dreh(rad);
   const ds=v*dt;weg+=ds;punkte+=ds*.1*(brennt>0?2:1);strasseT.offset.y=(weg/430*18)%1;
   for(const o of laeufer){const u=o.userData;u.z+=ds;if(u.z>u.rand){u.z-=u.schild?L*2:L;if(u.schild){km=Math.max(0,km-wahl([7,9,11]));schild();if(km===0){melde('Willkommen in Kiel! +500');punkte+=500;km=230;KLANG.rekord()}}}o.position.z=u.z;if(u.bild)u.bild.position.z=u.z}
   schutz=Math.max(0,schutz-dt);brennt=Math.max(0,brennt-dt);combot-=dt;if(combot<=0)combo=0;meldT-=dt;wackel=Math.max(0,wackel-dt*1.6);
   if((naechste-=(v-17)*dt)<0){const alt=frei;frei=klemm(frei+wahl([-2,-1,0,1,2]),0,3);const voll=weg>4500?3:weg>1500?wahl([2,3]):wahl([1,2]);for(const s of [0,1,2,3].filter(s=>s!==frei).sort(()=>Math.random()-.5).slice(0,voll)){const o=neuesAuto();o.position.set(xs(s)+zufall(-.25,.25),0,-250-zufall(0,7));dinge.push({o,art:'auto',s,l:o.userData.l,b:o.userData.b})}
    const r=Math.random(),art=r<.07&&leben<3?'herz':r<.24?'turbo':r<.85?'paket':null;if(art){const o=sammel(art);o.position.set(xs(frei),1.7,-252);dinge.push({o,art,s:frei,l:2,b:1.6})}naechste=30+(v-17)*(1.25+Math.abs(alt-frei)*.12)+zufall(0,14)}
   for(let i=dinge.length-1;i>=0;i--){const d=dinge[i],o=d.o,za=o.position.z;o.position.z+=(d.art==='auto'?v-17:v)*dt;const z=o.position.z,dx=Math.abs(o.position.x-x);if(d.art!=='auto')o.rotation.y+=dt*2.6;
    const nah=z+d.l/2>-6.3&&z-d.l/2<12.4,weg2=()=>{dinge.splice(i,1)};
    if(nah&&d.art!=='auto'&&dx<2.4&&z<4){szene.remove(o);weg2();if(d.art==='paket'){pakete++;punkte+=50;KLANG.muenze();melde('+50')}else if(d.art==='turbo'){turbo=Math.min(1,turbo+.5);KLANG.stufe(6);melde(turbo>=1?'Turbo bereit!':'Turbo +','#7fd8ff')}else{leben=Math.min(3,leben+1);KLANG.stufe(8);melde('Repariert!','#ff9aa5')}continue}
    if(nah&&d.art==='auto'&&dx<(2.5+d.b)/2-.12&&(brennt>0||!schutz)){weg2();fliegt.push({o,v:[(o.position.x-x)*5+zufall(-4,4),zufall(9,15),brennt>0?-v*.5:-9],w:[zufall(-5,5),zufall(-5,5),zufall(-6,6)],t:2.4});spruehe(misch(x,o.position.x,.5),1.2,klemm(z,-6,12),26);wackel=1;KLANG.crash();if(brennt>0){punkte+=75;melde('Weggerempelt! +75')}else{leben--;schutz=2.2;v*=.6;combo=0;if(leben<=0){KLANG.donner();g.ende('Unfall!',`${(weg/1000).toFixed(1).replace('.',',')} km durch die Nacht gefahren, ${pakete} Pakete eingesammelt.`,Math.round(punkte),1500)}}continue}
    if(d.art==='auto'&&za<=-4&&z>-4&&dx<3.05&&!d.knapp){d.knapp=1;combo++;combot=4;const p=15*Math.min(8,combo);punkte+=p;turbo=Math.min(1,turbo+.07);KLANG.wusch();melde(`Knapp! +${p}${combo>1?`  ×${combo}`:''}`,'#9fe8b8')}
    if(z>30){if(d.art==='auto'){o.visible=false;vorrat[o.userData.a].push(o)}else szene.remove(o);weg2()}}
   g.punkte(Math.round(punkte))},
  male(c,dt){
   const {W,H}=g;intro+=dt;for(let i=fliegt.length-1;i>=0;i--){const f=fliegt[i];f.t-=dt;f.v[1]-=20*dt;f.o.position.x+=f.v[0]*dt;f.o.position.y=Math.max(0,f.o.position.y+f.v[1]*dt);f.o.position.z+=f.v[2]*dt;f.w.forEach((w,k)=>f.o.rotation[['x','y','z'][k]]+=w*dt);if(f.t<0){f.o.visible=false;f.o.position.y=0;vorrat[f.o.userData.a].push(f.o);fliegt.splice(i,1)}}
   for(let i=0;i<FN;i++){const f=fu[i];if(f){f.t-=dt;f.v[1]-=22*dt;f.p.forEach((_,k)=>f.p[k]+=f.v[k]*dt)}fp.set(f&&f.t>0?f.p:[0,-99,0],i*3)}for(let i=fu.length-1;i>=0;i--)if(fu[i].t<0)fu.splice(i,1);fg.attributes.position.needsUpdate=true;
   const fz=g.laeuft?v:4;tropfen.forEach((p,i)=>{p[1]-=34*dt;p[2]+=fz*.6*dt;if(p[1]<0){p[1]=24;p[0]=zufall(-26,26);p[2]=zufall(-60,14)}rp.set([p[0]+x,p[1],p[2],p[0]+x,p[1]+.9,p[2]-fz*.017],i*6)});rg.attributes.position.needsUpdate=true;
   blitzIn-=dt;if(blitzIn<0){blitzIn=zufall(8,16);blitz=1;if(intro>1)KLANG.donner()}blitz=Math.max(0,blitz-dt*2.4);const bl=blitz>.75||blitz<.5&&blitz>.32?blitz:blitz*.25;hemi.intensity=1.1+bl*5;kiel.material.color.setScalar(.8+bl*1.6);szene.background.setRGB(.012+bl*.12,.018+bl*.15,.045+bl*.25);
   uB.value.set(Math.sin(weg/520)*.00042+Math.sin(weg/190)*.00016,Math.sin(weg/410+1)*.00016-.00006);kiel.position.x=-uB.value.x*-52000+x*.4;
   l.alles.position.x=l2.alles.position.x=x;l2.zug.rotation.copy(l.zug.rotation);l2.auf.rotation.copy(l.auf.rotation);kiel2.position.copy(kiel.position);kiel2.material.color.copy(kiel.material.color);l.alles.visible=!(schutz>0&&(schutz*9|0)%2&&g.laeuft);for(const f of flammen)f.material.opacity=brennt>0?zufall(.7,1):0;
   fov+=((brennt>0?80:b.hoch?74:60)-fov)*Math.min(1,dt*4);kam.fov=fov;kam.updateProjectionMatrix();const s=wackel*.5;
   if(g.laeuft||g.zaehlt||g.vorbei){const k=Math.min(1,dt*(g.laeuft?7:4)),z=[x*.82,b.hoch?12.5:9.2,b.hoch?31:26];kam.position.x+=(z[0]-kam.position.x)*k;kam.position.y+=(z[1]-kam.position.y)*k;kam.position.z+=(z[2]-kam.position.z)*k;kam.lookAt(x*.88+zufall(-s,s),2.4+zufall(-s,s),-22)}
   else{const w=intro*.22-.9;kam.position.set(x+Math.sin(w)*17,4.6,2+Math.cos(w)*21);kam.lookAt(x,2.2,1)}
   b.male();c.clearRect(0,0,W,H);if(!g.laeuft)return;
   herzen(c,W,leben);text(c,`${Math.round(v*2.6)} km/h`,16,44,38);const tb=Math.min(230,W*.35);c.fillStyle='#05070f99';kasten(c,14,56,tb+8,26,8);c.fill();c.fillStyle=turbo>=1?(zeit*6|0)%2?'#bfeaff':'#35b8ff':'#2d8fc4';kasten(c,18,60,Math.max(8,tb*(brennt>0?brennt/3.2:turbo)),18,6);c.fill();text(c,turbo>=1?'TURBO BEREIT!':'TURBO',26,75,16);
   if(meldT>0){c.globalAlpha=Math.min(1,meldT*2);text(c,meld[0],W/2,H*.26-(1.3-meldT)*26,46,meld[1],'center');c.globalAlpha=1}
   if(brennt>0){c.strokeStyle='#bfeaff55';c.lineWidth=2;for(let i=0;i<26;i++){const w=Math.random()*TAU,r=zufall(.42,.6)*Math.max(W,H);c.beginPath();c.moveTo(W/2+Math.cos(w)*r,H*.45+Math.sin(w)*r);c.lineTo(W/2+Math.cos(w)*r*1.35,H*.45+Math.sin(w)*r*1.35);c.stroke()}}}}}

/* 2. Container-Turm: am Kieler Hafen auf unseren Auflieger stapeln, bis ins Weltall */
export function turm(g,leinw){
 const b=buehne(leinw,0x6f8fc0,{umwelt:himmelBild({oben:0x4f78b8,mitte:0x9fb8d8,rand:0xf0c090,boden:0x6a6a70,sonne:[.6,.5],wolken:.45},512),spiegel:.5,glueh:.22,schwelle:.93}),{szene,kam}=b,HO=2.6;gl.shadowMap.enabled=true;szene.fog=new T.Fog(0xf0b98a,90,420);
 const hemi=new T.HemisphereLight(0xcfe2ff,0x6a5a4a,1.5),sonne=new T.DirectionalLight(0xffd2a0,2.6);sonne.position.set(38,46,24);sonne.castShadow=true;sonne.shadow.mapSize.set(1024,1024);Object.assign(sonne.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:150});sonne.shadow.bias=-.0006;szene.add(hemi,sonne,sonne.target);
 const boden=leinwand(512,512,(c,B)=>{c.fillStyle='#7d8288';c.fillRect(0,0,B,B);for(let i=0;i<5000;i++){c.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;c.fillRect(Math.random()*B,Math.random()*B,3,3)}c.strokeStyle='#5c6167';c.lineWidth=3;for(let i=0;i<=B;i+=128){c.strokeRect(i,0,128,B);c.strokeRect(0,i,B,128)}c.fillStyle='#e8c040';c.fillRect(0,250,B,9)},true);boden.repeat.set(5,5);
 const kai=bau(kiste(90,4,90),mat({map:boden}),-18,-2,0,szene);kai.receiveShadow=true;
 const wg=new T.PlaneGeometry(900,900,60,60);wg.rotateX(-Math.PI/2);const wasser=bau(wg,mat({color:0x1d5a7c,roughness:.18,metalness:.35}),0,-2.6,0,szene);
 const kiel=new T.Mesh(new T.PlaneGeometry(330,92),new T.MeshBasicMaterial({map:tex('drei/kiel.webp'),transparent:true,fog:false,color:0xffd9c0}));kiel.position.set(-150,34,-170);kiel.lookAt(20,34,30);szene.add(kiel);
 const CF=[0x2d8fc4,0xc8402f,0xe0a52c,0x3b8f5a,0xd8dde3,0x7a4fb0,0x16324f,0xe06a2c],wand=leinwand(512,128,(c,B,H)=>{c.fillStyle='#fff';c.fillRect(0,0,B,H);for(let x=0;x<B;x+=16){c.fillStyle='#0002';c.fillRect(x,0,8,H);c.fillStyle='#0003';c.fillRect(x,0,2,H)}c.fillStyle='#0005';c.fillRect(0,0,B,5);c.fillRect(0,H-6,B,6)},true);
 const schrift=leinwand(1024,256,(c,B,H)=>{c.clearRect(0,0,B,H);c.fillStyle='#fff';c.font="800 150px 'Barlow Condensed',sans-serif";c.textAlign='center';c.lineWidth=14;c.strokeStyle='#0b1626';c.strokeText('FUNK TRANSPORTE',B/2,178,B-60);c.fillText('FUNK TRANSPORTE',B/2,178,B-60)});
 const container=(w,l,f,voll)=>{const q=kiste(w,HO,l),uv=q.attributes.uv;for(let i=0;i<24;i++){const s=i>>2,u=s<2?l:w;uv.setXY(i,uv.getX(i)*u/10.4,s===2||s===3?uv.getY(i)*l/HO:uv.getY(i))}const k=new T.Mesh(q,mat({map:wand,color:f,roughness:.55,metalness:.2,emissive:f,emissiveIntensity:.06}));k.castShadow=k.receiveShadow=true;
  if(voll)for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(l*.86,HO*.8),new T.MeshBasicMaterial({map:schrift,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));p.rotation.y=s*Math.PI/2;p.position.x=s*(w/2+.02);k.add(p)}return k};
 for(let i=0;i<26;i++){const r=i%13,k=container(2.6,12,wahl(CF),r%3===0);k.position.set(-24-(r%4)*3.4,HO/2+(i>12?HO:0),-26+(r/4|0)*14);szene.add(k)}
 // Schiff und Hafenkran
 {const s=new T.Group();bau(kiste(16,7,90),mat({color:0x15304d}),0,0,0,s);bau(kiste(16.2,.7,90.2),mat({color:0xc33a2c}),0,-2.6,0,s);bau(kiste(13,12,9),mat({color:0xf0f2f5}),0,9,36,s);for(let i=0;i<5;i++)for(let j=0;j<4;j++)for(let k=0;k<1+(i+j)%3;k++){const q=container(3,12,wahl(CF));q.position.set(-4.8+j*3.2,4.8+k*HO,-34+i*13);s.add(q)}s.position.set(52,-.5,-22);szene.add(s)}
 const kranM=mat({color:0xe07a1c,roughness:.5}),kran=new T.Group();for(const [x,z] of [[-9,-11],[9,-11],[-9,-19],[9,-19]])bau(kiste(.9,60,.9),kranM,x,30,z,kran);for(let y=8;y<60;y+=10){bau(kiste(18,.6,.6),kranM,0,y,-11,kran);bau(kiste(18,.6,.6),kranM,0,y,-19,kran)}szene.add(kran);
 const l=lkw3d({flach:true});l.alles.position.set(0,0,-5.8);l.schatten();szene.add(l.alles);
 const greifer=new T.Group();bau(kiste(2.7,.35,12.2),mat({color:0xf0c020}),0,HO/2+.2,0,greifer);const seilM=mat({color:0x222222});for(const [x,z] of [[-1,-5],[1,-5],[-1,5],[1,5]])bau(new T.CylinderGeometry(.05,.05,60,5),seilM,x,HO/2+30,z,greifer);szene.add(greifer);
 const SN=900,sp=new Float32Array(SN*3);for(let i=0;i<SN;i++){const w=Math.random()*TAU,h=Math.random(),r=Math.sqrt(1-h*h*.8);sp.set([Math.cos(w)*r*480,h*430-60,Math.sin(w)*r*480],i*3)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));const sterne=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:2.4,transparent:true,opacity:0,fog:false}));szene.add(sterne);
 const mond=bau(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:0xf4eedd,fog:false,transparent:true,opacity:0}),-190,200,-230,szene);
 const erde=bau(new T.SphereGeometry(60,40,24),new T.MeshBasicMaterial({map:tex('erde.webp'),fog:false,transparent:true,opacity:0}),-260,60,-300,szene);
 const POLAR=[0,1,2].map(i=>{const p=glanz([0x35ffa0,0x40c8ff,0xb060ff][i],420,90,0);p.position.set(-120+i*90,150+i*26,-300);p.material.fog=false;szene.add(p);return p});
 const B0=2.9,L0=12.2,basis=1.4;let stapel=[{x:0,z:0,w:B0,l:L0}],akt=null,fall=[],punkte=0,serie=0,zeit=0,hoehe=0,ring=[],kx=22,meld=null,meldT=0,intro=0,wackel=0,rauchend=0;
 const neu=()=>{const o=stapel.at(-1),n=stapel.length,achse=n%2?'z':'x',m=container(o.w,o.l,CF[n%CF.length],o.l>9&&o.w>1.6);akt={m,achse,x:o.x,z:o.z,w:o.w,l:o.l,t:-Math.PI/2*wahl([1,-1])*1,y:basis+(n-1)*HO+HO/2};szene.add(m)};
 const farbe=[[0,0x8fb4dc,0xf0b98a],[8,0x3a4f8a,0xb06a7a],[16,0x101a40,0x1a2450],[28,0x02030c,0x02030c]].map(([n,a,f])=>[n,new T.Color(a),new T.Color(f)]);
 const lage=()=>{if(!akt)return;const a=akt.achse==='z'?17:8.5,o=stapel.at(-1);akt.x=o.x+(akt.achse==='x'?Math.sin(akt.t)*a:0);akt.z=o.z+(akt.achse==='z'?Math.sin(akt.t)*a:0);akt.m.position.set(akt.x,akt.y+3.2*(akt.faellt===undefined?1:1-akt.faellt),akt.z)};
 neu();lage();
 const setze=()=>{const o=stapel.at(-1),k=akt.achse,gr=k==='z'?'l':'w',d=akt[k]-o[k],rest=o[gr]-Math.abs(d),f=akt.m.material.color.getHex();szene.remove(akt.m);
  if(rest<=.08){const m=akt.m;szene.add(m);fall.push({m,v:0,w:[k==='z'?Math.sign(d)*.9:0,0,k==='x'?-Math.sign(d)*.9:0],vx:k==='x'?Math.sign(d)*2:0,vz:k==='z'?Math.sign(d)*2:0});akt=null;KLANG.rums();const n=stapel.length-1;g.ende('Turm fertig!',`${n} Container hoch, das sind ${Math.round(n*HO)} Meter${n>=28?' und damit im Weltall':''}!`,punkte,2600);return}
  const genau=Math.abs(d)<(k==='z'?.5:.2);let n={x:o.x,z:o.z,w:o.w,l:o.l};
  if(genau){serie++;punkte+=10+Math.min(10,serie)*5;KLANG.rums();KLANG.stufe(serie-1);meld=[serie>1?`Perfekt ×${serie}`:'Perfekt!','#7dff9a'];meldT=1.2;if(serie>=3){n.w=Math.min(B0,n.w+.22);n.l=Math.min(L0,n.l+.9)}const r=new T.Mesh(kiste(n.w+.5,.12,n.l+.5),leucht(0xbfeaff,{transparent:true,opacity:.9}));r.position.set(n.x,akt.y-HO/2,n.z);szene.add(r);ring.push({m:r,t:0})}
  else{serie=0;punkte+=10;n[gr]=rest;n[k]=o[k]+d/2;KLANG.rums();wackel=.4;const ab=Math.abs(d),m=container(k==='x'?ab:o.w,k==='z'?ab:o.l,f);m.position.set(o.x,akt.y,o.z);m.position[k]=o[k]+Math.sign(d)*(o[gr]/2+ab/2);szene.add(m);fall.push({m,v:0,w:[k==='z'?Math.sign(d)*1.4:0,0,k==='x'?-Math.sign(d)*1.4:0],vx:k==='x'?Math.sign(d)*2.5:0,vz:k==='z'?Math.sign(d)*2.5:0})}
  const m=container(n.w,n.l,f,n.l>9&&n.w>1.6);m.position.set(n.x,akt.y,n.z);szene.add(m);stapel.push(n);if(stapel.length===29){meld=['Weltall erreicht!','#bfeaff'];meldT=2.4;KLANG.rekord()}g.punkte(punkte);neu()};
 return{groesse:(w,h)=>b.groesse(w,h),weg(){gl.shadowMap.enabled=false;b.weg()},pruef:()=>({akt,stapel}),
  taste(k){if(k==='aktion'||k==='runter'){if(akt&&akt.faellt===undefined){akt.faellt=0;KLANG.wusch()}}},tipp(){this.taste('aktion')},
  schritt(dt){if(!akt)return;if(akt.faellt===undefined)akt.t+=dt*(1.25+Math.min(1.5,stapel.length*.045));else{akt.faellt+=dt*5.5;if(akt.faellt>=1){akt.faellt=1;setze()}}lage();g.punkte(punkte)},
  male(c,dt){zeit+=dt;intro+=dt;const n=stapel.length-1,ziel=basis+n*HO;hoehe+=(ziel-hoehe)*Math.min(1,dt*2.6);wackel=Math.max(0,wackel-dt*2);meldT-=dt;
   for(let i=fall.length-1;i>=0;i--){const f=fall[i];f.v+=26*dt;f.m.position.y-=f.v*dt;f.m.position.x+=f.vx*dt;f.m.position.z+=f.vz*dt;f.m.rotation.x+=f.w[0]*dt;f.m.rotation.z+=f.w[2]*dt;if(f.m.position.y<-6){szene.remove(f.m);fall.splice(i,1);if(hoehe<60)KLANG.crash()}}
   for(let i=ring.length-1;i>=0;i--){const r=ring[i];r.t+=dt;r.m.scale.set(1+r.t*1.6,1,1+r.t*.6);r.m.material.opacity=.9-r.t*1.4;if(r.t>.64){szene.remove(r.m);ring.splice(i,1)}}
   greifer.visible=!!akt;if(akt)greifer.position.set(akt.x,akt.y+(akt.faellt===undefined?3.2:3.2+akt.faellt*4),akt.z);kran.position.y=Math.max(0,hoehe-32);
   const h=hoehe/HO;let i=0;while(i<farbe.length-2&&h>farbe[i+1][0])i++;const [n0,a0,f0]=farbe[i],[n1,a1,f1]=farbe[i+1],q=klemm((h-n0)/(n1-n0),0,1);szene.background.copy(a0).lerp(a1,q);szene.fog.color.copy(f0).lerp(f1,q);sonne.intensity=2.6-klemm(h/28,0,1)*1.1;hemi.intensity=1.5-klemm(h/28,0,1)*.6;sterne.material.opacity=klemm((h-9)/9,0,1);mond.material.opacity=klemm((h-11)/7,0,1);mond.position.y=hoehe+70;erde.material.opacity=klemm((h-24)/6,0,1);erde.position.y=hoehe-40;erde.rotation.y+=dt*.05;sterne.position.y=hoehe*.9;POLAR.forEach((p,k)=>{p.position.y=hoehe+60+k*24;p.material.opacity=klemm((h-14)/8,0,1)*(.28+Math.sin(zeit*.8+k*2)*.14);p.position.x=-120+k*90+Math.sin(zeit*.3+k)*30});
   const wp=wg.attributes.position;if(h<20){for(let k=0;k<wp.count;k++)wp.setY(k,Math.sin(wp.getX(k)*.09+zeit*1.3)*.35+Math.cos(wp.getZ(k)*.11+zeit)*.35);wp.needsUpdate=true;wg.computeVertexNormals()}
   sonne.position.set(38,hoehe+44,24);sonne.target.position.set(0,hoehe,0);const s=wackel*.3,fern=b.hoch?1.55:1;
   if(g.laeuft||g.zaehlt){const k=Math.min(1,dt*3);kx+=(1-kx)*0;kam.position.lerp(new T.Vector3(19*fern,hoehe+12*fern,23*fern),k);kam.lookAt(zufall(-s,s),hoehe+1.5+zufall(-s,s),0)}
   else if(g.vorbei){const r=24+hoehe*.75;kam.position.lerp(new T.Vector3(Math.sin(zeit*.25)*r*fern,hoehe*.62+9,Math.cos(zeit*.25)*r*fern),Math.min(1,dt*1.6));kam.lookAt(0,hoehe*.5,0)}
   else{const w=.75+Math.sin(intro*.25)*.5;kam.position.set(Math.sin(w)*30*fern,10,Math.cos(w)*30*fern);kam.lookAt(0,4,0)}
   kam.fov=50;kam.updateProjectionMatrix();b.male();c.clearRect(0,0,g.W,g.H);if(!g.laeuft)return;text(c,`${n}`,g.W/2,96,96,'#fff','center');text(c,`${Math.round(n*HO)} Meter hoch`,g.W/2,124,24,'#dff1ff','center');if(meldT>0){c.globalAlpha=Math.min(1,meldT*2);text(c,meld[0],g.W/2,176,46,meld[1],'center');c.globalAlpha=1}}}}

export{muster,blitz,buehne,lkw3d,auto3d,himmelBild,rausch2,tex,leinwand,mat,leucht,bau,kiste,glanz,schein,paketKiste,FARBEN};
