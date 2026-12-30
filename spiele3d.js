// Die 3D-Spiele: Nachtfahrt, Liefertour und Container-Turm. Wird erst geladen, wenn jemand eins davon öffnet.
import * as T from './lib/three.js';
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

// Bühne: ein Zeichner für alle 3D-Spiele. Ist das Gerät zu langsam, wird automatisch etwas gröber gezeichnet.
function buehne(leinw,himmel){
 if(!gl){gl=new T.WebGLRenderer({canvas:leinw,antialias:true,powerPreference:'high-performance'});gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.type=T.PCFShadowMap}
 gl.shadowMap.enabled=false;const szene=new T.Scene();szene.background=new T.Color(himmel);const kam=new T.PerspectiveCamera(60,1,.3,900);let b=1,h=1,letzte=0,lang=0,n=0;
 return{szene,kam,hoch:false,groesse(w,hh){b=w;h=hh;this.hoch=w<h;gl.setPixelRatio(Math.min(devicePixelRatio||1,qual));gl.setSize(b,h,false);kam.aspect=b/h;kam.updateProjectionMatrix()},
  male(){const t=performance.now(),d=t-letzte;letzte=t;if(d<200){lang+=d;if(++n===45){if(lang/n>27&&qual>.7){qual*=.75;this.groesse(b,h)}lang=n=0}}gl.render(szene,kam)},
  weg(){szene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())m?.dispose?.()});szene.clear()}}}

/* Unser LKW: Fahrtrichtung -z, Nullpunkt an der Hinterachse der Zugmaschine, dort hängt auch der Auflieger */
function lkw3d({nacht=false,flach=false}={}){
 const zug=new T.Group(),auf=new T.Group(),raeder=[],schwarz=mat({color:0x15181d,roughness:.6}),chrom=mat({color:0xaab4c0,metalness:.7,roughness:.35});
 const bild=(n,o={})=>{const t=tex(n);return mat({map:t,roughness:.45,...(nacht?{emissive:0xffffff,emissiveMap:t,emissiveIntensity:.6}:{emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12}),...o})};
 // Fahrerhaus: Umriss aus dem Foto, als Körper mit den echten Seiten beklebt
 const m=7.4/1024,px=([x,y])=>[(x-880)*1024/720*m-1.05,(486-y)/486*4],umriss=[[1226,150],[1240,34],[1288,22],[1330,12],[1492,16],[1528,34],[1560,52],[1572,78],[1576,216],[1588,250],[1590,340],[1580,436],[1500,436],[1492,398],[1466,370],[1436,360],[1404,370],[1382,398],[1374,440],[1226,440]].map(px),form=new T.Shape();
 umriss.forEach(([x,y],i)=>i?form.lineTo(x,y):form.moveTo(x,y));
 const kab=new T.Mesh(new T.ExtrudeGeometry(form,{depth:2.4,bevelEnabled:false}),mat({color:0x1b5a94,roughness:.35,metalness:.25,emissive:nacht?0x0b2a4a:0}));kab.rotation.y=Math.PI/2;kab.position.x=-1.2;zug.add(kab);
 for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(7.4,4),bild('drei/zug.webp',{alphaTest:.5,side:T.DoubleSide}));p.rotation.y=s*Math.PI/2;p.scale.x=s;p.position.set(s*1.23,2,-2.65);zug.add(p)}
 const fr=bau(new T.PlaneGeometry(2.42,3.3),bild('drei/front.webp'),0,2.18,-6.3,zug);fr.rotation.y=Math.PI;
 bau(kiste(1,.35,7),schwarz,0,.85,-2.6,zug);bau(kiste(2.3,.5,1.7),schwarz,0,.75,-2.2,zug);
 const reifen=new T.CylinderGeometry(.56,.56,.34,20),felge=new T.CircleGeometry(.56,24),rad=(p,z,bildn)=>{for(const s of [1,-1]){const r=new T.Group(),w=new T.Mesh(reifen,schwarz);w.rotation.z=Math.PI/2;r.add(w);const f=new T.Mesh(felge,mat({map:tex(bildn),transparent:true,emissive:0xffffff,emissiveMap:tex(bildn),emissiveIntensity:nacht?.35:.1}));f.rotation.y=s*Math.PI/2;f.position.x=s*.176;r.add(f);r.position.set(s*1.1,.56,z);p.add(r);raeder.push(r)}};
 rad(zug,0,'rad-hinten.webp');rad(zug,-4.5,'rad-vorn.webp');
 for(const s of [1,-1]){bau(new T.CylinderGeometry(.09,.09,1.7,10),chrom,s*.95,3.3,-2.35,zug);bau(kiste(.16,.75,.3),schwarz,s*1.42,2.9,-5.6,zug)}
 // Lampenbügel auf dem Dach
 bau(kiste(2.1,.07,.07),chrom,0,4.12,-5.2,zug);for(let i=0;i<5;i++){const l=bau(new T.CylinderGeometry(.14,.14,.1,14),leucht(0xfff2c0),-.8+i*.4,4.24,-5.22,zug);l.rotation.x=Math.PI/2}
 const vorn=[];for(const s of [1,-1]){const l=glanz(0xfff3cc,nacht?2.6:1,nacht?2.6:1,.9);l.position.set(s*.9,.95,-6.42);zug.add(l);vorn.push(l)}
 // Auflieger
 const heck=[];
 if(flach){bau(kiste(2.5,.3,13.4),schwarz,0,1.15,5.8,auf);bau(kiste(2.55,.12,13.5),mat({color:0x5b3b22}),0,1.33,5.8,auf)}
 else{const s=bild('drei/seite.webp'),d=mat({color:0xb9c3cf,roughness:.5});auf.add(new T.Mesh(kiste(2.5,2.78,13.6),[s,s,d,schwarz,bild('drei/heck.webp'),schwarz]));auf.children[0].position.set(0,2.62,5.8);
  for(const q of [1,-1]){bau(kiste(.06,.09,13.6),chrom,q*1.25,1.25,5.8,auf);bau(kiste(.05,.55,4.2),bild('drei/seite.webp'),q*1.2,.85,4.4,auf)}
  for(let z=-.5;z<13;z+=2.1)for(const q of [1,-1])bau(kiste(.05,.08,.18),leucht(0xffa020),q*1.28,1.18,z,auf)}
 bau(kiste(1.1,.3,12),schwarz,0,.98,6,auf);for(const z of [8.1,9.4,10.7])rad(auf,z,'rad-hinten.webp');bau(kiste(2.45,.28,.1),schwarz,0,.85,12.6,auf);
 const rot=leucht(0xff2a1a);for(const q of [1,-1]){bau(kiste(.55,.17,.06),rot,q*.9,.87,12.67,auf);bau(kiste(.14,.14,.06),rot,q*1.12,3.9,12.63,auf);const l=glanz(0xff2010,nacht?2.2:.8,nacht?1.6:.6,.8);l.position.set(q*.9,.87,12.75);auf.add(l);heck.push(l)}
 // rotes Unterbodenlicht wie am echten LKW
 const u1=glanz(0xff1530,4.6,9,nacht?.85:.25),u2=glanz(0xff1530,4.6,16,nacht?.75:.2);u1.rotation.x=u2.rotation.x=-Math.PI/2;u1.position.set(0,.06,-2.8);u2.position.set(0,.07,6);zug.add(u1);auf.add(u2);
 const alles=new T.Group();alles.add(zug,auf);
 return{alles,zug,auf,vorn,rot,heck,dreh(w){for(const r of raeder)r.children[0].rotation.x=r.children[1].rotation.z=0,r.rotation.x=-w},schatten(){alles.traverse(o=>{if(o.isMesh&&o.material.blending!==T.AdditiveBlending)o.castShadow=true})},bremse(an){rot.color.set(an?0xff5040:0xc01810);for(const h of heck)h.material.opacity=an?1:.55}}}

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
 const uB={value:new T.Vector2()},b=buehne(leinw,0x070b18),{szene,kam}=b,SPUR=3.75,xs=s=>(s-1.5)*SPUR;szene.fog=new T.Fog(0x0b1226,60,330);
 // Die ganze Straße wird beim Zeichnen gebogen, so entstehen Kurven und Kuppen
 const bieg=o=>o.traverse(k=>{k.frustumCulled=false;for(const m of [k.material].flat())if(m&&!m.userData.b){m.userData.b=1;m.onBeforeCompile=s=>{s.uniforms.uB=uB;s.vertexShader='uniform vec2 uB;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{float bz=mvPosition.z;mvPosition.xy+=uB*bz*bz;gl_Position=projectionMatrix*mvPosition;}')}}});
 const hemi=new T.HemisphereLight(0x7fa0e0,0x10131c,1.1),mond=new T.DirectionalLight(0xa8c4ff,1);mond.position.set(-30,60,30);szene.add(hemi,mond);
 const strasseT=leinwand(512,1024,(c,B,H)=>{c.fillStyle='#23262d';c.fillRect(0,0,B,H);for(let i=0;i<9000;i++){c.fillStyle=`rgba(${wahl(['255,255,255','0,0,0'])},${Math.random()*.07})`;c.fillRect(Math.random()*B,Math.random()*H,2,3)}for(let s=0;s<4;s++)for(const q of [.27,.73]){c.fillStyle='#0004';c.fillRect(B*(.0588+(s+q)*.2206)-15,0,30,H)}
  c.fillStyle='#eef';c.fillRect(B*.0588-7,0,8,H);c.fillRect(B*.9412-1,0,8,H);for(let s=1;s<4;s++)for(let i=0;i<2;i++)c.fillRect(B*(.0588+s*.2206)-3,i*H/2,6,H*.2)},true);strasseT.repeat.set(1,18);
 const strasse=new T.Mesh(new T.PlaneGeometry(17,430,1,90),mat({map:strasseT,roughness:.42,metalness:.15}));strasse.rotation.x=-Math.PI/2;strasse.position.z=-185;const wiese=new T.Mesh(new T.PlaneGeometry(420,430,2,90),mat({color:0x0c1a16,roughness:1}));wiese.rotation.x=-Math.PI/2;wiese.position.set(0,-.08,-185);szene.add(strasse,wiese);
 const kiel=new T.Mesh(new T.PlaneGeometry(520,146),new T.MeshBasicMaterial({map:tex('drei/kiel.webp'),transparent:true,fog:false,depthWrite:false}));kiel.position.set(0,52,-400);kiel.renderOrder=-1;szene.add(kiel);
 {const n=500,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([zufall(-420,420),zufall(70,330),-430],i*3);const s=new T.BufferGeometry();s.setAttribute('position',new T.BufferAttribute(p,3));szene.add(new T.Points(s,new T.PointsMaterial({color:0xcfe0ff,size:1.6,fog:false,transparent:true,opacity:.7})))}
 const laeufer=[],L=360,dazu=(o,z,rand=26)=>{o.position.z=o.userData.z=z;o.userData.rand=rand;szene.add(o);laeufer.push(o);return o};
 const pfosten=mat({color:0x68727f,metalness:.6,roughness:.4}),lampeG=new T.CylinderGeometry(.08,.13,9,8);
 for(let i=0;i<10;i++){const o=new T.Group();for(const s of [1,-1]){bau(lampeG,pfosten,s*9.6,4.5,0,o);bau(kiste(2.6,.12,.16),pfosten,s*8.4,9,0,o);bau(kiste(1,.1,.4),leucht(0xffe2a8),s*7.4,8.92,0,o);const q=glanz(0xffc878,6,6,.75);q.position.set(s*7.4,8.8,.2);const f=glanz(0xffb860,11,20,.3);f.rotation.x=-Math.PI/2;f.position.set(s*5.4,.03,0);o.add(q,f)}dazu(o,-i*36)}
 for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(430,.34,90,1),mat({color:0xaab6c4,metalness:.7,roughness:.35,side:T.DoubleSide}));p.rotation.y=Math.PI/2;p.position.set(s*8.9,.75,-185);szene.add(p)}
 for(let i=0;i<45;i++){const o=new T.Group();for(const s of [1,-1]){bau(kiste(.1,.9,.1),pfosten,s*8.95,.45,0,o);bau(kiste(.05,.12,.03),leucht(s>0?0xff8a30:0xe8f0ff),s*8.8,.75,.06,o)}dazu(o,-i*8)}
 const fensterT=[0,1,2].map(k=>leinwand(128,256,(c,B,H)=>{c.fillStyle=['#10151f','#171420','#0f1a22'][k];c.fillRect(0,0,B,H);for(let y=8;y<H-8;y+=16)for(let x=8;x<B-8;x+=15){c.fillStyle=Math.random()<.42?wahl(['#ffd98a','#fff0c0','#9fd4ff','#ffb765']):'#1d2533';c.fillRect(x,y,9,10)}}));
 for(let i=0;i<34;i++){const s=i%2?1:-1,B=zufall(9,17),H=zufall(9,38),o=new T.Group(),f=mat({map:fensterT[i%3],emissive:0xffffff,emissiveMap:fensterT[i%3],emissiveIntensity:.95}),d=mat({color:0x0b0e15});o.add(new T.Mesh(kiste(B,H,B),[f,f,d,d,f,f]));o.children[0].position.y=H/2;if(H>26)o.add(glanz(0xff3020,3,3,.9)),o.children[1].position.y=H+.8;o.position.x=s*zufall(30,64);dazu(o,-i*L/34,34)}
 const nadel=mat({color:0x123524,roughness:1}),stamm=mat({color:0x2a1d14});for(let i=0;i<40;i++){const s=i%2?1:-1,o=new T.Group(),h=zufall(3.5,7);bau(new T.CylinderGeometry(.15,.2,1,6),stamm,0,.5,0,o);for(let k=0;k<3;k++)bau(new T.ConeGeometry(h*(.32-k*.07),h*.42,7),nadel,0,1+h*(.2+k*.25),0,o);o.position.x=s*zufall(13,25);dazu(o,-i*L/40)}
 let km=230;const schildC=document.createElement('canvas');schildC.width=768;schildC.height=192;const schildT=new T.CanvasTexture(schildC);schildT.colorSpace=T.SRGBColorSpace;schildT.anisotropy=8;
 const schild=()=>{const c=schildC.getContext('2d');c.fillStyle='#0b4ea2';c.fillRect(0,0,768,192);c.strokeStyle='#fff';c.lineWidth=7;c.strokeRect(8,8,752,176);text(c,km>0?'Kiel':'Kiel erreicht!',40,82,72);if(km>0)text(c,`${km} km`,728,82,72,'#fff','right');text(c,wahl(['Hafen','Förde','Lager Funk Transporte','Fährterminal','Großglockner (Umweg)']),40,160,56);schildT.needsUpdate=true};schild();
 {const o=new T.Group();for(const s of [1,-1])bau(kiste(.4,8.6,.4),pfosten,s*9.3,4.3,0,o);bau(kiste(19,.4,.4),pfosten,0,8.5,0,o);bau(new T.PlaneGeometry(11.5,2.9),mat({map:schildT,emissive:0xffffff,emissiveMap:schildT,emissiveIntensity:.8}),0,8.4,.3,o);dazu(o,-200).userData.schild=1}
 const l=lkw3d({nacht:true});szene.add(l.alles);const kegel=glanz(0xfff0c0,15,46,.5);kegel.rotation.x=-Math.PI/2;kegel.position.set(0,.09,-27);l.zug.add(kegel);
 const flammen=[1,-1].map(s=>{const f=glanz(0x4cc3ff,1.6,5,0);f.position.set(s*.95,4.9,-2.2);l.zug.add(f);return f});
 const RN=520,rp=new Float32Array(RN*6),rg=new T.BufferGeometry(),tropfen=Array.from({length:RN},()=>[zufall(-26,26),zufall(0,24),zufall(-60,14)]);rg.setAttribute('position',new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage));const regen=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xaecbff,transparent:true,opacity:.32}));szene.add(regen);
 const FN=160,fp=new Float32Array(FN*3).fill(-99),fg=new T.BufferGeometry(),fu=[];fg.setAttribute('position',new T.BufferAttribute(fp,3).setUsage(T.DynamicDrawUsage));szene.add(new T.Points(fg,new T.PointsMaterial({color:0xffc060,size:.42,transparent:true,blending:T.AdditiveBlending,depthWrite:false})));
 const spruehe=(x,y,z,n)=>{for(let i=0;i<n;i++){fu.push({p:[x,y,z],v:[zufall(-9,9),zufall(2,13),zufall(-4,14)],t:zufall(.4,1.1)});if(fu.length>FN)fu.shift()}};
 bieg(szene);
 let x=xs(1),vx=0,v=26,weg=0,leben=3,schutz=0,rad=0,naechste=70,frei=1,punkte=0,combo=0,combot=0,turbo=.35,brennt=0,wackel=0,blitz=0,blitzIn=6,zeit=0,gier=0,meld=null,meldT=0,pakete=0,intro=0,fov=60;const dinge=[],fliegt=[];
 const melde=(t,f='#ffd36b')=>{meld=[t,f];meldT=1.3},vorrat=[[],[],[]];
 const neuesAuto=()=>{const a=Math.random()<.5?0:Math.random()<.6?1:2,o=vorrat[a].pop()||auto3d(true,a);o.userData.a=a;if(!o.parent){szene.add(o)}bieg(o);o.visible=true;o.rotation.set(0,0,0);return o};
 const sammel=art=>{let o;if(art==='paket')o=paketKiste();else{o=new T.Group();const f=art==='turbo'?0x35b8ff:0xff4d5e;if(art==='turbo'){const s=new T.Shape();[[.25,1.1],[-.7,-.1],[-.05,-.1],[-.3,-1.1],[.7,.25],[.05,.25]].forEach(([p,q],i)=>i?s.lineTo(p,q):s.moveTo(p,q));bau(new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}),leucht(0x9fe2ff),0,0,-.15,o)}else{bau(kiste(1.5,.5,.5),leucht(0xffffff),0,0,0,o);bau(kiste(.5,1.5,.5),leucht(0xffffff),0,0,0,o)}o.add(glanz(f,5.5,5.5,.95))}szene.add(o);bieg(o);return o};
 return{b,groesse:(w,h)=>b.groesse(w,h),weg(){b.weg()},pruef:()=>({x,v,dinge,xs,frei,leben,turbo,brennt}),motor:()=>[klemm((v-20)/62*.8+(brennt>0?.2:0),.1,1),brennt>0?1:.5],
  taste(k){if((k==='hoch'||k==='aktion')&&turbo>=1){turbo=0;brennt=3.2;KLANG.turbo();melde('TURBO!','#7fd8ff')}},
  schritt(dt){
   zeit+=dt;const t=g.tasten,basis=Math.min(62,27+weg/170);v+=((t.runter?20:brennt>0?basis*1.55:basis)-v)*Math.min(1,dt*(t.runter?1.6:1.1));l.bremse(t.runter);
   const zv=((t.rechts?1:0)-(t.links?1:0))*11.5;vx+=(zv-vx)*Math.min(1,dt*8);x+=vx*dt;if(Math.abs(x)>7.1){x=klemm(x,-7.1,7.1);if(Math.abs(vx)>4){spruehe(x+Math.sign(x)*1.3,.8,2,6);wackel=.35;KLANG.quietsch()}vx=0}
   gier+=(-vx*.022-gier)*Math.min(1,dt*7);l.zug.rotation.y=gier;l.auf.rotation.y+=(gier*.35-l.auf.rotation.y)*Math.min(1,dt*3.2);l.alles.rotation.z=-vx*.0035;rad+=v*dt/.56;l.dreh(rad);
   const ds=v*dt;weg+=ds;punkte+=ds*.1*(brennt>0?2:1);strasseT.offset.y=(weg/430*18)%1;
   for(const o of laeufer){const u=o.userData;u.z+=ds;if(u.z>u.rand){u.z-=u.schild?L*2:L;if(u.schild){km=Math.max(0,km-wahl([7,9,11]));schild();if(km===0){melde('Willkommen in Kiel! +500');punkte+=500;km=230;KLANG.rekord()}}}o.position.z=u.z}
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
   l.alles.position.x=x;l.alles.visible=!(schutz>0&&(schutz*9|0)%2&&g.laeuft);for(const f of flammen)f.material.opacity=brennt>0?zufall(.7,1):0;
   fov+=((brennt>0?80:b.hoch?74:60)-fov)*Math.min(1,dt*4);kam.fov=fov;kam.updateProjectionMatrix();const s=wackel*.5;
   if(g.laeuft||g.zaehlt||g.vorbei){const k=Math.min(1,dt*(g.laeuft?7:4)),z=[x*.82,b.hoch?12.5:9.2,b.hoch?31:26];kam.position.x+=(z[0]-kam.position.x)*k;kam.position.y+=(z[1]-kam.position.y)*k;kam.position.z+=(z[2]-kam.position.z)*k;kam.lookAt(x*.88+zufall(-s,s),2.4+zufall(-s,s),-22)}
   else{const w=intro*.22-.9;kam.position.set(x+Math.sin(w)*17,4.6,2+Math.cos(w)*21);kam.lookAt(x,2.2,1)}
   b.male();c.clearRect(0,0,W,H);if(!g.laeuft)return;
   herzen(c,W,leben);text(c,`${Math.round(v*2.6)} km/h`,16,44,38);const tb=Math.min(230,W*.35);c.fillStyle='#05070f99';kasten(c,14,56,tb+8,26,8);c.fill();c.fillStyle=turbo>=1?(zeit*6|0)%2?'#bfeaff':'#35b8ff':'#2d8fc4';kasten(c,18,60,Math.max(8,tb*(brennt>0?brennt/3.2:turbo)),18,6);c.fill();text(c,turbo>=1?'TURBO BEREIT!':'TURBO',26,75,16);
   if(meldT>0){c.globalAlpha=Math.min(1,meldT*2);text(c,meld[0],W/2,H*.26-(1.3-meldT)*26,46,meld[1],'center');c.globalAlpha=1}
   if(brennt>0){c.strokeStyle='#bfeaff55';c.lineWidth=2;for(let i=0;i<26;i++){const w=Math.random()*TAU,r=zufall(.42,.6)*Math.max(W,H);c.beginPath();c.moveTo(W/2+Math.cos(w)*r,H*.45+Math.sin(w)*r);c.lineTo(W/2+Math.cos(w)*r*1.35,H*.45+Math.sin(w)*r*1.35);c.stroke()}}}}}

/* 2. Container-Turm: am Kieler Hafen auf unseren Auflieger stapeln, bis ins Weltall */
export function turm(g,leinw){
 const b=buehne(leinw,0x6f8fc0),{szene,kam}=b,HO=2.6;gl.shadowMap.enabled=true;szene.fog=new T.Fog(0xf0b98a,90,420);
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

/* 3. Liefertour: frei durch die verschneite Stadt fahren */
export function tour(g,leinw){
 const b=buehne(leinw,0xf3c9a0),{szene,kam}=b,N=5,BL=48,R=18,P=BL+R,MITTE=(N*P)/2,RAND=MITTE+R/2-2;gl.shadowMap.enabled=true;szene.fog=new T.Fog(0xf0cdb0,90,330);
 const linie=i=>-MITTE+i*P,mitte=i=>-MITTE+P/2+i*P;
 szene.add(new T.HemisphereLight(0xcfe0ff,0xb8a898,1.45));const sonne=new T.DirectionalLight(0xffc58a,2.7);sonne.castShadow=true;sonne.shadow.mapSize.set(2048,2048);Object.assign(sonne.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:220});sonne.shadow.bias=-.0008;sonne.shadow.normalBias=.05;szene.add(sonne,sonne.target);
 const GB=N*P+R,bodenT=leinwand(2048,2048,(c,B)=>{const k=B/GB,q=w=>(w+GB/2)*k;c.fillStyle='#eef3f9';c.fillRect(0,0,B,B);for(let i=0;i<9000;i++){c.fillStyle=`rgba(120,150,190,${Math.random()*.09})`;c.fillRect(Math.random()*B,Math.random()*B,5,5)}
  for(let i=0;i<=N;i++){c.fillStyle='#5a6069';c.fillRect(q(linie(i)-R/2+2),0,(R-4)*k,B);c.fillRect(0,q(linie(i)-R/2+2),B,(R-4)*k)}
  for(let i=0;i<=N;i++)for(const s of [-5.4,-3,3,5.4]){c.fillStyle='#3d424a88';c.fillRect(q(linie(i)+s)-3,0,6,B);c.fillRect(0,q(linie(i)+s)-3,B,6)}
  c.fillStyle='#f4f6fa';for(let i=0;i<=N;i++)for(let t=0;t<B;t+=26){const m=(t/k-GB/2+MITTE)%P;if(m>R/2&&m<P-R/2){c.fillRect(q(linie(i))-1.5,t,3,13);c.fillRect(t,q(linie(i))-1.5,13,3)}}
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let z=0;z<6;z++){const o=-6.3+z*2.3;for(const s of [-1,1]){c.fillRect(q(linie(i)+o),q(linie(j)+s*(R/2+1.4))-5,1.3*k,3*k);c.fillRect(q(linie(i)+s*(R/2+1.4))-5,q(linie(j)+o),3*k,1.3*k)}}
  for(let i=0;i<700;i++){c.fillStyle='#ffffff30';c.beginPath();c.arc(Math.random()*B,Math.random()*B,zufall(6,30),0,TAU);c.fill()}});
 const boden=new T.Mesh(new T.PlaneGeometry(GB,GB),mat({map:bodenT,roughness:.85}));boden.rotation.x=-Math.PI/2;boden.receiveShadow=true;const aussen=new T.Mesh(new T.PlaneGeometry(1400,1400),mat({color:0xe6edf5}));aussen.rotation.x=-Math.PI/2;aussen.position.y=-.1;szene.add(boden,aussen);
 const wandT=[['#b5533c','#8c3f2e'],['#e3d3b0','#c9b78e'],['#7f98ad','#667f94'],['#c98d4a','#a87238']].map(([a,d])=>leinwand(256,256,(c,B)=>{c.fillStyle=a;c.fillRect(0,0,B,B);c.fillStyle=d;for(let y=0;y<B;y+=8)c.fillRect(0,y,B,1);for(let y=22;y<B-60;y+=62)for(let x=18;x<B-20;x+=60){c.fillStyle='#fff';c.fillRect(x-4,y-4,38,46);c.fillStyle=Math.random()<.55?wahl(['#ffd27a','#ffe2a0']):'#33465c';c.fillRect(x,y,30,38);c.fillStyle='#fff';c.fillRect(x+13,y,3,38)}c.fillStyle='#4a3020';c.fillRect(112,206,32,50);c.fillStyle='#ffcf70';c.fillRect(24,208,66,34);c.fillRect(168,208,66,34)})),wandM=wandT.map(t=>mat({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22})),schneeM=mat({color:0xf7faff,roughness:.9});
 const mauern=[],baumO=[],dach=(B,L,h)=>{const s=new T.Shape();s.moveTo(-B/2-.6,0);s.lineTo(0,h);s.lineTo(B/2+.6,0);const q=new T.ExtrudeGeometry(s,{depth:L+1.2,bevelEnabled:false});q.translate(0,0,-(L+1.2)/2);return q};
 const haus=(x,z,B,L,H,i)=>{const m=wandM[i%4],k=bau(kiste(B,H,L),[m,m,schneeM,schneeM,m,m],x,H/2,z,szene);k.castShadow=k.receiveShadow=true;const d=bau(dach(B,L,H*.42+1),schneeM,x,H,z,szene);d.castShadow=true;if(i%2)bau(kiste(1,2.6,1),mat({color:0x7a3c2c}),x+B*.25,H+2.6,z+L*.2,szene);mauern.push([x-B/2,x+B/2,z-L/2,z+L/2])};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=mitte(i),z=mitte(j),k=i*7+j*3;
  if((i+j*2)%7===3){for(let t=0;t<11;t++)baumO.push([x+zufall(-17,17),z+zufall(-17,17),zufall(5,9)]);if(k%2){const e=bau(new T.CircleGeometry(8,28),mat({color:0xa8d4f0,roughness:.15,metalness:.2}),x,.05,z,szene);e.rotation.x=-Math.PI/2}}
  else if(i===2&&j===2){bau(kiste(30,8,18),mat({color:0x9aa6b4}),x,4,z-8,szene).castShadow=true;const s=bau(new T.PlaneGeometry(29,6),mat({map:tex('drei/seite.webp'),emissive:0xffffff,emissiveMap:tex('drei/seite.webp'),emissiveIntensity:.4}),x,4.6,z+1.05,szene);bau(kiste(31,.7,19),schneeM,x,8.3,z-8,szene);mauern.push([x-15,x+15,z-17,z+1]);bau(new T.CylinderGeometry(1,1.4,30,10),mat({color:0xc9cfd8}),x+9,15,z+13,szene).castShadow=true;bau(new T.SphereGeometry(3,18,12),mat({color:0x2d8fc4}),x+9,30,z+13,szene);bau(new T.CylinderGeometry(.12,.3,12,6),mat({color:0xd03020}),x+9,38,z+13,szene);mauern.push([x+7.5,x+10.5,z+11.5,z+14.5])}
  else for(const [a,d] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const h=zufall(5,11);haus(x+a*10,z+d*10,zufall(12,15),zufall(12,15),h,k+a+d*2+4);if(Math.random()<.5)baumO.push([x+a*20,z+d*20.5,zufall(3.5,5.5)])}}
 {const n=baumO.length,o=new T.Object3D(),gr=new T.InstancedMesh(new T.ConeGeometry(.36,.9,8),mat({color:0x2c5a44}),n*2),sch=new T.InstancedMesh(new T.ConeGeometry(.29,.62,8),schneeM,n*2);baumO.forEach(([x,z,h],i)=>{for(let k=0;k<2;k++){o.position.set(x,h*(.42+k*.33),z);o.scale.set(h*(1-k*.32),h*(.8-k*.2),h*(1-k*.32));o.updateMatrix();gr.setMatrixAt(i*2+k,o.matrix);o.position.y+=h*.11;o.updateMatrix();sch.setMatrixAt(i*2+k,o.matrix)}});gr.castShadow=true;szene.add(gr,sch)}
 {const pf=mat({color:0x3a4048});for(let i=0;i<=N;i++)for(let j=0;j<N;j++){const x=linie(i)+(R/2+.2),z=mitte(j);bau(new T.CylinderGeometry(.09,.13,6,6),pf,x,3,z,szene);bau(new T.SphereGeometry(.38,10,8),leucht(0xffe6b0),x,6.1,z,szene);const q=glanz(0xffc070,4,4,.6);q.position.set(x,6.1,z);szene.add(q)}}
 {const berg=mat({color:0x9db0cc}),kappe=schneeM;for(let i=0;i<26;i++){const w=i/26*TAU,r=zufall(300,360),h=zufall(50,120);bau(new T.ConeGeometry(h*.9,h,6),berg,Math.cos(w)*r,h/2-4,Math.sin(w)*r,szene);bau(new T.ConeGeometry(h*.42,h*.46,6),kappe,Math.cos(w)*r,h*.78-3,Math.sin(w)*r,szene)}}
 const l=lkw3d();l.schatten();szene.add(l.alles);
 let x=linie(2)+3.6,z=mitte(2)+6,a=0,ba=0,v=0,lenk=0,rad=0,zeit=70,geld=0,liefer=0,laedt=false,meld=null,meldT=0,intro=0,wackel=0,uhr=0,piepT=0,hupT=0,schadenT=0;
 const WARE=['23 t Steine','5 t Impfstoffe','Fischbrötchen','Weihnachtsbäume','Ersatzreifen','Glühwein','Streusalz','Kieler Sprotten','Energydrinks'];let ware=wahl(WARE),ziel=null,start=[0,0];
 const strahl=new T.Group(),kegelM=new T.MeshBasicMaterial({color:0x35b8ff,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});bau(new T.CylinderGeometry(6,6,26,30,1,true),kegelM,0,13,0,strahl);const ringM=leucht(0x35b8ff,{transparent:true,opacity:.9,side:T.DoubleSide}),rg=bau(new T.RingGeometry(5.4,7,36),ringM,0,.12,0,strahl);rg.rotation.x=-Math.PI/2;const pk=paketKiste();pk.position.y=5;pk.scale.setScalar(1.7);strahl.add(pk);szene.add(strahl);
 const pfeil=new T.Group(),pf=new T.Shape();[[0,2],[1.5,0],[.6,0],[.6,-1.7],[-.6,-1.7],[-.6,0],[-1.5,0]].forEach(([p,q],i)=>i?pf.lineTo(p,q):pf.moveTo(p,q));const pm=new T.Mesh(new T.ExtrudeGeometry(pf,{depth:.45,bevelEnabled:false}),leucht(0x35b8ff));pm.rotation.x=-Math.PI/2;pfeil.add(pm);szene.add(pfeil);
 const neuesZiel=()=>{let p,n=0;do{const i=Math.random()*(N+1)|0,j=Math.random()*N|0;p=Math.random()<.5?[linie(i),mitte(j)]:[mitte(j),linie(i)]}while(Math.hypot(p[0]-x,p[1]-z)<(laedt?110:60)&&n++<60);ziel=p;start=[x,z];strahl.position.set(p[0],0,p[1]);const f=laedt?0x3ddc84:0x35b8ff;kegelM.color.set(f);ringM.color.set(f);pm.material.color.set(f);pk.visible=!laedt};neuesZiel();
 const autos=Array.from({length:14},(_,i)=>{const o=auto3d(false);szene.add(o);const quer=i%2===0,s=i%4<2?1:-1;return{o,quer,s,q:linie(i%(N+1)),p:zufall(-MITTE,MITTE),v:zufall(7,11),akt:0,flug:null}});
 const SN=900,sp=new Float32Array(SN*3);for(let i=0;i<SN;i++)sp.set([zufall(-60,60),zufall(0,40),zufall(-60,60)],i*3);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3).setUsage(T.DynamicDrawUsage));const schnee=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.32,transparent:true,opacity:.9}));schnee.frustumCulled=false;szene.add(schnee);
 const punkt=(w,px,pz,X=x,Z=z)=>[X+Math.cos(w)*px+Math.sin(w)*pz,Z-Math.sin(w)*px+Math.cos(w)*pz],ecken=()=>[...[[-1.25,-6.3],[1.25,-6.3],[-1.25,-2.5],[1.25,-2.5]].map(p=>[...punkt(a,...p),0]),...[[-1.25,12.6],[1.25,12.6],[-1.25,6],[1.25,6]].map(p=>[...punkt(ba,...p),1])];
 const stoss=()=>{let hart=false;for(let n=0;n<2;n++)for(const [px,pz,auf] of ecken()){for(const [x0,x1,z0,z1] of mauern)if(px>x0&&px<x1&&pz>z0&&pz<z1){const w=[[x0-px,0],[x1-px,0],[0,z0-pz],[0,z1-pz]].sort((p,q)=>Math.hypot(...p)-Math.hypot(...q))[0];x+=w[0]*1.02;z+=w[1]*1.02;if(!auf)hart=true;else v*=.96}const u=klemm(px,-RAND,RAND)-px,t=klemm(pz,-RAND,RAND)-pz;if(u||t){x+=u;z+=t;if(!auf)hart=true}}return hart};
 return{groesse:(w,h)=>b.groesse(w,h),weg(){gl.shadowMap.enabled=false;b.weg()},pruef:()=>({x,z,a,v,ziel,mauern,laedt,zeit,setze(p,q){x=p;z=q}}),motor:()=>[klemm(.12+Math.abs(v)/26*.75,0,1),g.tasten.hoch||g.tasten.runter?.9:.15],
  taste(k){if(k==='aktion'&&hupT<=0){KLANG.hupe();hupT=.9}},
  schritt(dt){uhr+=dt;zeit-=dt;hupT-=dt;meldT-=dt;schadenT-=dt;wackel=Math.max(0,wackel-dt*2);const t=g.tasten;
   const gas=t.hoch?1:0,rueck=t.runter?1:0;if(gas)v+=(v<0?26:13*(1-v/27))*dt;else if(rueck)v-=(v>0?30:8*(1+v/9))*dt;else v-=v*.7*dt;v=klemm(v,-8.5,26.5);l.bremse(rueck&&v>1);if(rueck&&v<-.5&&(piepT-=dt)<0){piepT=.55;KLANG.piep()}
   const lz=((t.links?1:0)-(t.rechts?1:0))*(.62-Math.abs(v)*.0125);lenk+=(lz-lenk)*Math.min(1,dt*7);a+=v/4.5*Math.tan(lenk)*dt;x-=Math.sin(a)*v*dt;z-=Math.cos(a)*v*dt;ba+=v/9.5*Math.sin(a-ba)*dt;const kn=a-ba;if(Math.abs(kn)>1.35)ba=a-Math.sign(kn)*1.35;rad+=v*dt/.56;
   if(stoss()){if(Math.abs(v)>7&&schadenT<=0){KLANG.crash();wackel=1;schadenT=.8;zeit-=1;meld=['Autsch! −1 s','#ff7a6a'];meldT=1}v*=-.25}
   for(const q of autos){if(q.flug){q.flug.t-=dt;q.flug.v[1]-=22*dt;q.o.position.x+=q.flug.v[0]*dt;q.o.position.y=Math.max(0,q.o.position.y+q.flug.v[1]*dt);q.o.position.z+=q.flug.v[2]*dt;q.o.rotation.x+=q.flug.w*dt;q.o.rotation.z+=q.flug.w*.7*dt;if(q.flug.t<0){q.flug=null;q.o.position.y=0;q.o.rotation.set(0,0,0);q.p=-MITTE*q.s}continue}
    const sx=q.quer?q.p:q.q-q.s*3.6,sz=q.quer?q.q+q.s*3.6:q.p,vor=q.quer?[q.s,0]:[0,q.s];let frei=1;for(const p of [[x,z],punkt(a,0,-5),punkt(ba,0,6),punkt(ba,0,12)]){const u=(p[0]-sx)*vor[0]+(p[1]-sz)*vor[1],w=Math.abs((p[0]-sx)*vor[1])+Math.abs((p[1]-sz)*vor[0]);if(u>0&&u<15&&w<3.4)frei=0;if(Math.hypot(p[0]-sx,p[1]-sz)<3.1&&Math.abs(v)>4){const h=Math.sin(a),k=Math.cos(a);q.flug={v:[-h*v*.8+zufall(-3,3),9+Math.abs(v)*.2,-k*v*.8+zufall(-3,3)],w:zufall(-5,5),t:2};KLANG.crash();wackel=1;v*=.62;zeit-=2;meld=['Blechschaden! −2 s','#ff7a6a'];meldT=1.1;break}}
    q.akt+=((frei?q.v:0)-q.akt)*Math.min(1,dt*3);q.p+=q.s*q.akt*dt;if(Math.abs(q.p)>MITTE+8)q.p=-Math.sign(q.p)*(MITTE+8);if(!q.flug){q.o.position.set(q.quer?q.p:q.q-q.s*3.6,0,q.quer?q.q+q.s*3.6:q.p);q.o.rotation.y=q.quer?-q.s*Math.PI/2:q.s>0?Math.PI:0}}
   if(Math.min(Math.hypot(x-ziel[0],z-ziel[1]),Math.hypot(punkt(a,0,-5)[0]-ziel[0],punkt(a,0,-5)[1]-ziel[1]))<7.5){const d=Math.hypot(start[0]-ziel[0],start[1]-ziel[1]);KLANG.zisch();if(laedt){const lohn=Math.round((120+d*1.6)/10)*10;geld+=lohn;liefer++;zeit+=Math.max(6,d/12+4-liefer*.35);meld=[`Geliefert! +${lohn} €`,'#7dff9a'];KLANG.sieg();ware=wahl(WARE);laedt=false}else{laedt=true;zeit+=6;meld=[`${ware} geladen!`,'#8fd8ff'];KLANG.muenze()}meldT=1.7;neuesZiel()}
   if(zeit<=10&&zeit>0&&Math.ceil(zeit)!==Math.ceil(zeit+dt))KLANG.klick();g.punkte(geld);if(zeit<=0){zeit=0;g.ende('Feierabend!',`${liefer} ${liefer===1?'Lieferung':'Lieferungen'} geschafft.`,geld,1200)}},
  male(c,dt){intro+=dt;l.alles.position.set(x,0,z);l.zug.rotation.y=a;l.auf.rotation.y=ba;l.dreh(rad);sonne.position.set(x+55,62,z+38);sonne.target.position.set(x,0,z);strahl.children[1].scale.setScalar(1+Math.sin(intro*4)*.06);pk.rotation.y=intro*2;pk.position.y=5+Math.sin(intro*3)*.5;
   const wz=Math.atan2(-(ziel[0]-x),-(ziel[1]-z));pfeil.position.set(x-Math.sin(a)*3,7.6+Math.sin(intro*5)*.25,z-Math.cos(a)*3);pfeil.rotation.y=wz;pfeil.visible=g.laeuft;
   for(let i=0;i<SN;i++){let y=sp[i*3+1]-dt*(3+i%5);sp[i*3]+=dt*Math.sin(intro+i)*.8;if(y<0)y+=40;sp[i*3+1]=y}sg.attributes.position.needsUpdate=true;schnee.position.set(x,0,z);
   const f=b.hoch?1.4:1,w=ba+(a-ba)*.35,s=wackel*.6;if(g.laeuft||g.zaehlt||g.vorbei){const k=Math.min(1,dt*4.5),fern=(22+Math.abs(v)*.22)*f;kam.position.lerp(new T.Vector3(x+Math.sin(w)*fern,23*f,z+Math.cos(w)*fern),k);kam.lookAt(x-Math.sin(a)*3+zufall(-s,s),1+zufall(-s,s),z-Math.cos(a)*3)}else{const q=intro*.2+.6;kam.position.set(x+Math.sin(q)*21,7,z+Math.cos(q)*21);kam.lookAt(x,2,z+2)}
   kam.fov=56;kam.updateProjectionMatrix();b.male();const {W,H}=g;c.clearRect(0,0,W,H);if(!g.laeuft)return;
   c.fillStyle='#05070fa8';kasten(c,W/2-54,10,108,90,14);c.fill();kasten(c,8,H-54,150,44,10);c.fill();text(c,`${Math.ceil(zeit)}`,W/2,70,70,zeit<10?'#ff6a5a':'#fff','center');text(c,'Sekunden',W/2,91,20,'#fff','center');c.fillStyle='#05070fb0';kasten(c,12,12,Math.min(300,W*.42),66,10);c.fill();text(c,laedt?'LIEFERN:':'ABHOLEN:',26,38,20,laedt?'#7dff9a':'#8fd8ff');text(c,ware,26,66,28);text(c,`${Math.round(Math.abs(v)*3.4)} km/h`,16,H-20,34);
   const gr=Math.min(140,W*.24),mx=W-gr-14,my=H-gr-14,k=gr/GB,q=p=>[mx+(p[0]+GB/2)*k,my+(p[1]+GB/2)*k];c.fillStyle='#05070fc0';kasten(c,mx-5,my-5,gr+10,gr+10,8);c.fill();c.fillStyle='#8592a4';for(let i=0;i<=N;i++){const [p]=q([linie(i),0]),[,o]=q([0,linie(i)]);c.fillRect(p-2.5,my,5,gr);c.fillRect(mx,o-2.5,gr,5)}const [zx,zy]=q(ziel);c.fillStyle=laedt?'#3ddc84':'#35b8ff';c.beginPath();c.arc(zx,zy,6+Math.sin(intro*6)*1.5,0,TAU);c.fill();const [lx,ly]=q([x,z]);c.save();c.translate(lx,ly);c.rotate(-a);c.fillStyle='#ffd36b';c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(-6,7);c.fill();c.restore();
   if(meldT>0){c.globalAlpha=Math.min(1,meldT*2);text(c,meld[0],W/2,H*.32,46,meld[1],'center');c.globalAlpha=1}}}}
