// Aspecto: colores del tablero, piezas y colores generales. Dibujos y combinaciones propios, menos las piezas de piezaslib.js (ahí están sus autores y licencias).
(function(){
const PT=window.PT,INK='#1d1633';
/* ---------- Color ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,lum=h=>{const[r,g,b]=rgb(h).map(lin);return .2126*r+.7152*g+.0722*b};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)},on=(h,d=INK)=>ratio(h,'#ffffff')>ratio(h,d)?'#ffffff':d,mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
// Tono e intensidad de un color (OKLab), para teñir fondos y textos sin perder contraste
const tone=h=>{const[r,g,b]=rgb(h).map(lin),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return{h:(Math.atan2(B,A)*180/Math.PI+360)%360,k:Math.min(1,Math.hypot(A,B)/.14)}};
/* ---------- Combinaciones ---------- */
// l casilla clara, d oscura, h última jugada, w blancas, b negras, p color principal, a botones
const STY={violeta:{l:'#e2daf6',d:'#6a54b5',h:'#ffc531',w:'#ffffff',b:'#1d1633',p:'#6a54b5',a:'#ffc531'},
madera:{l:'#efdcb9',d:'#a56c3e',h:'#f3d23b',w:'#fff9ec',b:'#33200f',p:'#8a5526',a:'#f0b75a'},
bosque:{l:'#e8eed6',d:'#4c7f57',h:'#f6cf45',w:'#ffffff',b:'#14281c',p:'#2f7046',a:'#f6cf45'},
oceano:{l:'#dceaf5',d:'#3e79aa',h:'#ffb84d',w:'#ffffff',b:'#0f2438',p:'#1f6294',a:'#ffb84d'},
cereza:{l:'#fbe4e6',d:'#c04c62',h:'#ffd45c',w:'#ffffff',b:'#3b0f1b',p:'#a8304a',a:'#ffb3bf'},
grafito:{l:'#dfe0e3',d:'#767b84',h:'#ff9a4a',w:'#ffffff',b:'#1b1d21',p:'#6b7078',a:'#ff9a4a'},
noche:{l:'#9aa3c7',d:'#414a78',h:'#4fd6c6',w:'#f6f7ff',b:'#141833',p:'#4a5694',a:'#4fd6c6'},
papel:{l:'#ffffff',d:'#c6c6c6',h:'#ffe25a',w:'#ffffff',b:'#111111',p:'#777777',a:'#ffe25a'}};
// Piezas en relieve: colores naturales de cada material (blancas, negras) y otras parejas que le van bien
const REAL={madera:[['#e6bd82','#5b2d17'],['#efd3a2','#2c1810'],['#dfae6c','#7b2a1b'],['#f0ddb8','#8a5a2e']],torneo:[['#f2ead8','#26262b'],['#ffffff','#a8202e'],['#f2ead8','#1f4a86'],['#f6efdc','#256044']],marmol:[['#f4f1ea','#2c2f36'],['#f3ece0','#2f5e4a'],['#f5e6e3','#7c2b33'],['#eef1f5','#34507c']],metal:[['#dfe3e8','#a5612f'],['#e8c25e','#4a5059'],['#e4e7ea','#3a4048'],['#efcf86','#8c3b2c']],cristal:[['#e6f1f6','#33415c'],['#f6e3bd','#7a3a1c'],['#d9f3e6','#1c6350'],['#f7dbe6','#86305a']]};
// Colores de partida al elegir un juego: los del material o los de su autor
const NAT={...REAL,rhosgfx:[['#fff2d4','#d1774b'],['#ffffff','#6b58b8'],['#ffe6ee','#c4557a'],['#eaf5e4','#4d9160']]},LIB=window.PIEZASLIB||{};
// Tableros con textura: colores naturales (claras, oscuras) y otras parejas que les van bien
const TABS={madera:[['#e4c08a','#8a4f2a'],['#ecd2a2','#5f3320'],['#d9a868','#6e2f1c'],['#efdcb6','#a9743f']],marmol:[['#efece6','#676d75'],['#efe9dd','#3f6b57'],['#f3e6e1','#8d4248'],['#e9edf2','#3f5878']],vinilo:[['#f0eedd','#3f7a4f'],['#f0eedd','#7a4a2c'],['#eef0f2','#2f5f93'],['#eeeeee','#4b4e54']]},TEX=['liso','madera','marmol','vinilo'];
const SETS=['cburnett','clasicas','chessnut','celtic','fantasy','spatial','rhosgfx','volumen','geometricas','pixel','letras','madera','torneo','marmol','metal','cristal'],DEF={...STY.papel,p:STY.violeta.p,a:STY.violeta.a,tam:100,anc:false,tamO:150,ancO:true,lw:300,off:false,set:'cburnett',tab:'liso',marco:true,modo:'auto',coord:true};
let L={...DEF};
/* ---------- Piezas ---------- */
const BASE='<rect x="22" y="80" width="56" height="10" rx="4"/>';
const CLA={p:'<path d="M38 45h24l-5 8c2 12 7 19 13 25H30c6-6 11-13 13-25z"/><circle cx="50" cy="31" r="15"/>'+BASE,
r:'<path d="M25 18h12v8h8v-8h10v8h8v-8h12v20l-8 8v24l6 10H27l6-10V46l-8-8z"/><path class="n" d="M33 47h34M33 69h34"/>'+BASE,
b:'<path d="M50 19c13 9 20 20 20 31 0 8-4 13-9 17l8 13H31l8-13c-5-4-9-9-9-17 0-11 7-22 20-31z"/><circle cx="50" cy="14" r="6"/><path class="n" d="M50 34v18M41 43h18M39 67h22"/>'+BASE,
n:'<path d="M31 80c-1-15 9-21 16-30-6 3-10 7-16 8-6 1-11-6-8-12l14-19 1-14 11 8c21 1 31 19 31 40 0 8-1 13-3 19z"/><circle class="d" cx="42" cy="32" r="3"/><path class="n" d="M58 28c8 7 12 17 12 30"/>'+BASE,
q:'<path d="M17 31l15 17 5-27 13 23 13-23 5 27 15-17-10 38 3 11H24l3-11z"/><circle cx="16" cy="27" r="6"/><circle cx="37" cy="17" r="6"/><circle cx="63" cy="17" r="6"/><circle cx="84" cy="27" r="6"/><path class="n" d="M28 68h44"/>'+BASE,
k:'<path d="M50 28c7 0 10 6 9 13 8-9 26-6 26 9 0 11-9 16-13 24l2 6H26l2-6c-4-8-13-13-13-24 0-15 18-18 26-9-1-7 2-13 9-13z"/><path class="x" d="M50 8v18M42 15h16"/><path class="n" d="M50 42v26M30 69h40"/>'+BASE};
const GEO={p:'<path d="M37 58h26l9 30H28z"/><circle cx="50" cy="42" r="16"/>',
r:'<path d="M22 20h15v10h26V20h15v26H66v42H34V46H22z"/>',
b:'<path d="M50 12l25 76H25z"/><path class="n" d="M50 38l10 21"/>',
n:'<path d="M34 88l6-29-20 4-4-15 29-34h16l17 22v52z"/><circle class="d" cx="45" cy="35" r="3.6"/>',
q:'<path d="M14 30l22 18 14-24 14 24 22-18-10 58H24z"/><circle cx="50" cy="18" r="8"/>',
k:'<path d="M20 40h60l-9 48H29z"/><path class="x" d="M50 9v27M38 20h24"/><path class="n" d="M36 72h28"/>'};
// Píxeles: # cuerpo, + detalle. El contorno se calcula.
const PIX={p:'///6.4/5.6/4.8/4.8/5.6/6.4/4.8/6.4/6.4/5.6/3.10/3.10',r:'//3.2,7.2,11.2/3.2,7.2,11.2/3.10/3.0+10/4.8/4.8/4.8/4.8/4.0+8/3.10/2.12/2.12',n:'/8.1/6.1,8.2/6.6/5.8/4.2+1,7.6/3.10/2.11/2.5,8.5/3.2,7.6/6.6/5.6/4.8/3.10/3.10',b:'/7.2/7.2/6.4/5.4+1,10.1/4.4+1,9.3/4.3+1,8.4/4.8/5.6/6.4/5.0+6/6.4/5.6/3.10/3.10',q:'//0.1,5.1,10.1,15.1/0.2,5.1,10.1,14.2/0.2,4.3,9.3,14.2/1.2,4.3,9.3,13.2/1.2,4.8,13.2/1.14/2.12/2.12/3.10/3.0+10/4.8/2.12/2.12',k:'7.2/5.6/7.2/2.4,7.2,10.4/1.5,7.2,10.5/1.14/1.6+2,9.6/1.6+2,9.6/2.5+2,9.5/3.4+2,9.4/3.10/3.0+10/4.8/2.12/2.12'},pxs={};
// Cada tramo es «columna.anchura», con «+n» píxeles de detalle detrás
const pixel=t=>pxs[t]||=(()=>{const g=new Map(),K=(x,y)=>y*32+x;PIX[t].split('/').forEach((r,y)=>r.split(',').forEach(k=>{const m=/^(\d+)\.(\d+)(?:\+(\d+))?$/.exec(k);if(!m)return;let x=+m[1];for(let i=0;i<+m[2];i++)g.set(K(x++,y),1);for(let i=0;i<+(m[3]||0);i++)g.set(K(x++,y),2)}));
  const o=['','','',''];for(let y=-1;y<17;y++)for(let x=-1;x<17;x++){const v=x>=0&&y>=0&&g.get(K(x,y)),has=(a,b)=>a>=0&&b>=0&&g.has(K(a,b));if(!v){if(has(x-1,y)||has(x+1,y)||has(x,y-1)||has(x,y+1))o[0]+=`M${x} ${y}h1v1h-1z`;continue}o[v===2?3:!has(x+1,y)||!has(x+2,y)&&has(x-3,y)?2:1]+=`M${x} ${y}h1v1h-1z`}return o})();
/* Piezas en relieve. El archivo trae capas en gris por pieza: contorno, luz, brillo suave, brillo fuerte, reflejo de metal, veta de madera, veta de mármol y sombra. */
const N=224,ORD='prnbqk',R=[1,1.85,.32,.32,4.6];let raw=null,load=null;const made=new Map();
const ready=()=>raw?Promise.resolve(true):load||=(async()=>{try{const i=new Image();i.src=window.PIEZAS;await i.decode();const c=document.createElement('canvas');c.width=N*6;c.height=N*8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,N*6,N*8).data;raw=new Uint8Array(N*6*N*8);for(let k=0;k<raw.length;k++)raw[k]=d[k*4];return true}catch{load=null;return false}})();
const enc=Uint8ClampedArray.from({length:4097},(_,i)=>{const v=i/4096;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)+.5}),sq=k=>Float32Array.from({length:256},(_,i)=>(i/255)**2*R[k]),Q=[0,sq(1),sq(2),sq(3),sq(4)];
function relief(mat,t,f){const key=mat+t+f;let u=made.get(key);if(u)return u;const col=rgb(f).map(lin),light=lum(f)>.2,vet=col.map(c=>light?c*.42:c+(.55-c)*.8),cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d'),im=x.createImageData(N,N),o=im.data,W=N*6,x0=ORD.indexOf(t)*N,L=k=>k*N*W;
  for(let y=0;y<N;y++)for(let i=0;i<N;i++){const p=y*W+x0+i,a=raw[p]/255,s=raw[L(7)+p]/255*.8,A=a+s*(1-a),j=(y*N+i)*4;if(A<.004)continue;const D=Q[1][raw[L(1)+p]]*.62,gl=mat==='cristal',hd=gl?Math.min(1,D*(light?1.25:1.1))**(light?2.1:1.4):0,ga=gl?Math.min(1,.70+.28*(1-hd)+Q[3][raw[L(3)+p]]*2):1,AA=gl?a*ga+s*(1-a*ga):A,w=raw[L(5)+p]/255,m=raw[L(6)+p]/255*.8;
    for(let c=0;c<3;c++){const b=col[c];let v=mat==='madera'?(b*(1-w*.62)+b*b*w*.3)*D+Q[2][raw[L(2)+p]]*.85:mat==='marmol'?(b*(1-m)+vet[c]*m)*D+Q[3][raw[L(3)+p]]:mat==='metal'?b*Q[4][raw[L(4)+p]]*1.02+Q[3][raw[L(3)+p]]*.02:gl?b*(light?.10+.98*hd:.22+1.15*hd)+Q[3][raw[L(3)+p]]*2.2+b*Q[4][raw[L(4)+p]]*.22+Q[2][raw[L(2)+p]]*.3:b*D+Q[2][raw[L(2)+p]]*.8;v=v/(1+v*.18)*1.18;o[j+c]=enc[Math.min(4096,v*4096|0)]*a*ga/AA}o[j+3]=AA*255+.5}
  x.putImageData(im,0,0);u=cv.toDataURL();if(made.size>140)made.clear();made.set(key,u);return u}
/* ---------- Tableros con textura ---------- */
const BN=1200,SQ=150,FR=64,tex={},tl={};
const texture=m=>tex[m]?Promise.resolve(true):tl[m]||=(async()=>{try{const i=new Image();i.src=window.TABLEROS[m];await i.decode();const c=document.createElement('canvas');c.width=BN;c.height=BN+FR;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,BN,BN+FR).data,o=new Uint8Array(BN*(BN+FR));for(let k=0;k<o.length;k++)o[k]=d[k*4];tex[m]=o;return true}catch{tl[m]=null;return false}})();
// Color de una casilla o del marco según la intensidad de la veta (0-255), en luz lineal
function tint(m,h,k=1){const c=rgb(h).map(v=>lin(v)*k),L=lum(h)*k>.2,o=[0,1,2].map(()=>new Float32Array(256));for(let i=0;i<256;i++){const p=i/255;for(let j=0;j<3;j++){const b=c[j];o[j][i]=m==='madera'?(L?b*(1.10-.50*p)-b*(1-b)*p*.16:b*(1.24-.85*p)):m==='marmol'?(L?b*(1.03-.60*p):b*(.95-.25*p)+(.62-b)*Math.min(1,p*1.05)**1.5*.75):b*(1.10-.20*p)}}return o}
const frame=o=>o.tab==='vinilo'?o.l:mix(o.d,'#000000',o.tab==='marmol'?.30:.42);
/** Pinta el tablero en un lienzo. n: casillas por lado (8, o 2 para las muestras); con marco si M */
function paint(cv,o,n,M){const t=tex[o.tab],m=o.tab,F=M?FR:0,I=n*SQ,W=I+2*F;cv.width=cv.height=W;const x=cv.getContext('2d'),im=x.createImageData(W,W),D=im.data,cl=tint(m,o.l),cd=tint(m,o.d),fc=frame(o),cf=tint(m,fc),ci=tint(m,m==='vinilo'?mix(o.d,'#000000',.35):mix(o.l,o.d,.25));
  const put=(k,c,p,g,s)=>{for(let j=0;j<3;j++){let v=c[j][p]*g+s;v=v<0?0:v;D[k+j]=enc[v>=1?4096:v*4096|0]}D[k+3]=255};
  const seam=m==='madera'?1.6:m==='marmol'?1.2:0,sheen=m==='marmol'?.055:m==='madera'?.022:.010;
  for(let y=0;y<W;y++)for(let i=0;i<W;i++){const k=(y*W+i)*4,q=(i+y)/(2*W),g0=1.07-.17*q,a=(i*.8+y-W*.62)/(W*.30),sh=sheen*Math.exp(-a*a),X=i-F,Y=y-F;
    if(X>=0&&Y>=0&&X<I&&Y<I){const cx=X/SQ|0,cy=Y/SQ|0,u=X-cx*SQ,v=Y-cy*SQ;let g=g0;if(seam){const e=Math.min(u,v,SQ-1-u,SQ-1-v);if(e<seam)g*=m==='madera'?.58:.70;else if(e<seam+2)g*=Math.min(u,v)===e?1.10:.90}
      if(M&&m!=='vinilo'){const e=Math.min(X,Y);if(e<12)g*=.62+.38*e/12;const r=Math.min(I-1-X,I-1-Y);if(r<5)g*=.86+.028*r}
      put(k,(cx+cy)%2?cd:cl,t[Y*BN+X],g,sh)}
    else{const dl=i,dt=y,dr=W-1-i,db=W-1-y,e=Math.min(dl,dt,dr,db),side=e===dt||e===db,al=side?i:y,ac=e,tp=t[(BN+Math.min(FR-1,ac))*BN+(al*(BN-1)/Math.max(BN,W-1)|0)];let g=g0,c=cf,lit=e===dl||e===dt;
      if(m!=='vinilo'){if(e<7)g*=lit?1.30-.03*e:.62+.05*e;else if(e>F-6)g*=lit?.72:1.18;const d1=Math.min(Math.abs(dl-dt),Math.abs(dr-dt),Math.abs(dl-db),Math.abs(dr-db));if(d1<1.6)g*=.70;const z=e/F;if(z>.84&&z<.895)c=ci}
      else if(e>F-7&&e<F-2)c=ci;
      put(k,c,tp,g,sh)}}
  x.putImageData(im,0,0)}
const minis=new Map();
/** Muestra de 2 × 2 casillas de un tablero con textura */
function swatch(o){if(!tex[o.tab]){texture(o.tab).then(ok=>ok&&PT.look.changed?.());return null}const k=o.tab+o.l+o.d;let u=minis.get(k);if(!u){const c=document.createElement('canvas'),s=document.createElement('canvas');paint(c,o,2,false);s.width=s.height=150;s.getContext('2d').drawImage(c,0,0,150,150);u=`url(${s.toDataURL('image/jpeg',.9)})`;if(minis.size>120)minis.clear();minis.set(k,u)}return u}
let shown='';
function boardLook(){const w=document.getElementById('bw'),cv=document.getElementById('bgc'),real=L.tab!=='liso'&&!!tex[L.tab],M=real&&L.marco;if(L.tab!=='liso'&&!tex[L.tab])texture(L.tab).then(ok=>{if(ok){boardLook();PT.look.changed?.()}});
  w.classList.toggle('real',real);w.classList.toggle('marco',M);cv.hidden=!real;const k=[L.tab,L.l,L.d,M]+'';if(real&&k!==shown){paint(cv,L,8,M);shown=k}
  if(M)document.documentElement.style.setProperty('--nf',num(frame(L),L.tab==='vinilo'?mix(L.d,'#000000',.25):mix(L.l,'#ffffff',.2)))}
let gid=0;const lib=new Map();
/** Dibujo de una pieza. t: tipo en minúscula; w: blanca; o: aspecto (si no se dice, el actual) */
function piece(t,w,o=L){const f=w?o.w:o.b,dark=on(f)==='#ffffff',edge=dark?'#ffffff':lum(o.b)<.2?o.b:INK,inn=dark?mix(f,'#ffffff',.8):edge;
  if(REAL[o.set]){if(raw)return`<img alt="" draggable="false" src="${relief(o.set,t,f)}">`;ready().then(ok=>ok&&PT.look.changed?.())}
  if(o.set==='letras'){const r=t==='p'?21:39,c=PT.pieceName?.(t)||t.toUpperCase();return`<svg viewBox="0 0 100 100"><circle cx="50" cy="${t==='p'?54:50}" r="${r}" fill="${f}" stroke="${edge}" stroke-width="${w?4:3}"/>${t==='p'?'':`<text x="50" y="68" text-anchor="middle" font-family="Rubik,system-ui,sans-serif" font-weight="700" font-size="50" fill="${dark?'#ffffff':edge}">${c}</text>`}</svg>`}
  if(o.set==='pixel'){const p=pixel(t),k=dark?mix(f,'#000000',.6):edge,q=[k,f,mix(f,dark?'#ffffff':k,dark?.22:.2),inn];return`<svg viewBox="-1.6 -2.2 19.2 19.2" shape-rendering="crispEdges">${p.map((d,i)=>`<path fill="${q[i]}" d="${d}"/>`).join('')}</svg>`}
  if(LIB[o.set]){const k=[o.set,t,w,f,o.b]+'';let u=lib.get(k);if(!u){const rh=o.set==='rhosgfx',deep=lum(f)<.045,K=dark?mix(f,'#000000',.62):edge,sh=(g,m)=>hex(rgb(f).map(v=>255*(v/255)**g*(1-m))),
      C=rh?{F:deep?mix(f,'#ffffff',.24):f,E:sh(2,.05),G:deep?mix(f,'#ffffff',.12):dark||lum(f)<.35?sh(1.25,.06):sh(3.6,.12),J:deep?f:dark||lum(f)<.35?sh(1.5,.18):sh(5,.2),K:'#1a1a1a'}:{F:f,K,D:dark?mix(f,'#ffffff',.9):edge,G:dark?mix(f,'#ffffff',.42):mix(f,K,.24)};
      u='data:image/svg+xml,'+encodeURIComponent(LIB[o.set][(w?'w':'b')+t].replace(/@([FEGJKD])/g,(m,c)=>C[c]));if(lib.size>400)lib.clear();lib.set(k,u)}return`<img alt="" draggable="false" src="${u}">`}
  const vol=o.set==='volumen',G=o.set==='geometricas'?GEO:CLA,id='pz'+(++gid),fill=vol?`url(#${id})`:f,st=vol&&!dark?mix(f,'#000000',.72):edge,sw=vol?(dark?2:2.6):w?4:3;
  const defs=vol?`<defs><linearGradient id="${id}" x1=".12" x2=".95" y1="0" y2=".25"><stop offset="0" stop-color="${mix(f,'#ffffff',dark?.5:.9)}"/><stop offset=".42" stop-color="${mix(f,'#ffffff',dark?.12:.2)}"/><stop offset="1" stop-color="${mix(f,'#000000',dark?.35:.3)}"/></linearGradient></defs>`:'';
  return`<svg viewBox="0 0 100 100" fill="${fill}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">${defs}${G[t].replace(/class="n"/g,`fill="none" stroke="${vol&&!dark?st:inn}"`).replace(/class="d"/g,`fill="${inn}" stroke="none"`).replace(/<path class="x" d="([^"]+)"\/>/,`<path d="$1" fill="none" stroke="${st}" stroke-width="${G===GEO?14:12}"/><path d="$1" fill="none" stroke="${f}" stroke-width="${G===GEO?7:5}"/>`)}</svg>`}
/* ---------- Aplicar ---------- */
const boardUrl=(l,d)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><path fill='${l}' d='M0 0h8v8H0z'/><path stroke='${d}' stroke-dasharray='1' d='M1 .5h8M0 1.5h8M1 2.5h8M0 3.5h8M1 4.5h8M0 5.5h8M1 6.5h8M0 7.5h8'/></svg>`)}")`;
const num=(s,o)=>ratio(s,o)>=3?o:on(s); // color de los números sobre una casilla
function apply(o){L={...DEF,...o};for(const k of'ldhwbpa')if(!/^#[0-9a-f]{6}$/i.test(L[k]))L[k]=DEF[k];if(!SETS.includes(L.set))L.set=DEF.set;if(!TEX.includes(L.tab))L.tab=DEF.tab;for(const k of['tam','tamO'])L[k]=Math.max(50,Math.min(200,+L[k]||DEF[k]));L.lw=Math.max(200,Math.min(460,+L.lw||300));
  const s=document.documentElement.style,set=(k,v)=>v===null?s.removeProperty(k):s.setProperty(k,v),t=tone(L.p),same=L.p===DEF.p;
  document.documentElement.classList.toggle('tinte',!same);set('--h',same?null:t.h.toFixed(1));set('--k',same?null:t.k.toFixed(3));set('--pri',L.p);
  set('--sun',L.a);set('--on',on(L.a));set('--mark',L.h);set('--cl',L.l);set('--cd',L.d);set('--pw',L.w);set('--pb',L.b);set('--nl',num(L.l,mix(L.d,'#000000',.3)));set('--nd',num(L.d,'#ffffff'));set('--board',boardUrl(L.l,L.d));
  PT.look?.arrange?.();boardLook();
  s.colorScheme=L.modo==='claro'?'light':L.modo==='oscuro'?'dark':'';document.getElementById('board').classList.toggle('sin',!L.coord);
  const dark=L.modo==='oscuro'||L.modo==='auto'&&(document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches);
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.fillStyle=getComputedStyle(document.body).backgroundColor;c.fillRect(0,0,1,1);const bg=hex([...c.getImageData(0,0,1,1).data].slice(0,3));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',bg);PT.native?.tone?.(dark,bg)}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>apply(L));
PT.look={get now(){return L},DEF,STY,SETS,REAL,NAT,TEX,TABS,swatch,framed:()=>L.tab!=='liso'&&L.marco&&!!tex[L.tab],ready:()=>Promise.all([REAL[L.set]&&ready(),L.tab!=='liso'&&texture(L.tab).then(boardLook)]),load:()=>{ready();TEX.slice(1).forEach(texture)},apply,piece,ratio,boardUrl,is:o=>Object.keys(o).every(k=>o[k]===L[k])};
})();
