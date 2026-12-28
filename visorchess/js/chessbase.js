// Lectura (solo lectura) de bases .cbh y .2cbh y de archivos .cbv, por interoperabilidad.
// Código propio escrito a partir de documentación pública de los formatos:
//  - github.com/Yarin78/morphy (carpeta format)  - cbvault-format (MIT)  - github.com/asdfjkl/cbh2pgn (MIT)
(function(){
const PT=window.PT,{Pos,START}=PT;
const u8=new TextDecoder('utf-8',{fatal:true}),l1=new TextDecoder('windows-1252');
const text=b=>{try{return u8.decode(b)}catch{return l1.decode(b)}};
const cstr=b=>{let i=b.indexOf(0);return text(i<0?b:b.subarray(0,i)).trim()};
PT.bytes=async(f,a=0,n)=>new Uint8Array(await(n===undefined&&!a?f:f.slice(a,n===undefined?undefined:a+n)).arrayBuffer());

/* ---------- .cbv: varios archivos comprimidos en uno ---------- */
function huff(b,p){ // p: primer byte de la longitud
  const n=b[p]<<8|b[p+1];let bit=(p+2)*8;const rd=k=>{let v=0;while(k--){v=v<<1|(b[bit>>3]>>(7-(bit&7))&1);bit++}return v};
  const R=10,root=new Int32Array(1<<R),long=new Map();
  for(let s=0;s<256;s++){const l=rd(4);if(!l)continue;const c=rd(l);if(l<=R){const a=c<<(R-l);root.fill(l<<8|s,a,a+(1<<(R-l)))}else long.set(l<<16|c,s)}
  const out=new Uint8Array(n);
  for(let i=0;i<n;i++){const q=bit>>3,w=((b[q]||0)<<24|(b[q+1]||0)<<16|(b[q+2]||0)<<8|(b[q+3]||0))<<(bit&7)>>>0;const e=root[w>>>(32-R)];
    if(e){out[i]=e&255;bit+=e>>8;continue}
    let l=R+1,s;for(;l<=15;l++){s=long.get(l<<16|w>>>(32-l));if(s!==undefined)break}if(s===undefined)throw Error('cbv');out[i]=s;bit+=l}
  return out}
function lz(b,out,o){ // añade a out desde o; devuelve la nueva posición
  let i=0;const n=b.length;
  while(i<n){if(i+1>=n){out[o++]=b[i++];break}let c=b[i]|b[i+1]<<8;i+=2;
    for(let k=0;k<16&&i<n;k++,c<<=1){if(!(c&0x8000)){out[o++]=b[i++];continue}
      const t=b[i],hi=t>>4,lo=t&15;
      if(hi===0){out.fill(b[i+1],o,o+lo+3);o+=lo+3;i+=2}
      else if(hi===1){const s=lo+(b[i+1]<<4)+19;out.fill(b[i+2],o,o+s);o+=s;i+=3}
      else{const off=(b[i+1]<<4)+lo+3;let s=hi;if(hi===2){s=b[i+2]+16;i+=3}else i+=2;if(off>o)throw Error('cbv');for(let z=0;z<s;z++,o++)out[o]=out[o-off]}}}
  return o}
PT.openCbv=async(file,tick)=>{
  const h=await PT.bytes(file,0,8);if(h[0]!==8||h[1]!==0||h[4]<140)throw Error(/cbz$/i.test(file.name||'')?'cbz':'cbv');
  const n=h[2]|h[3]<<8,L=h[4],tb=await PT.bytes(file,8,n*L),dv=new DataView(tb.buffer);let at=8+n*L;const list=[];
  for(let i=0;i<n;i++){const r=i*L,name=cstr(tb.subarray(r,r+128)).replace(/\\/g,'/'),packed=dv.getUint32(r+132,true),size=dv.getUint32(r+136,true);list.push({name,at,packed,size});at+=packed}
  const out=[];
  for(const e of list){if(e.name.includes('/')||!/\.(2?cb\w|2l[icg]d|flags|pgn)$/i.test(e.name)||/\.(cbb|cbgi|cbm|cbj|cbl|cbe|2lcd|2lgd)$/i.test(e.name))continue;
    const b=await PT.bytes(file,e.at,e.packed),o=new Uint8Array(e.size+600);let i=0,p=0,k=0;
    while(i+4<=b.length){const z=b[i]|b[i+1]<<8;i+=4;const f=b[i];let q=(f&2)?huff(b,i+1):b.subarray(i+1,i+z);if(f&1)p=lz(q,o,p);else{o.set(q,p);p+=q.length}i+=z;if(!(++k%400)&&tick)await tick()}
    if(p!==e.size)throw Error('cbv');
    const f=new Blob([o.subarray(0,e.size)]);out.push({name:e.name,file:f})}
  return out};

/* ---------- Común ---------- */
const RES=['0-1','1/2-1/2','1-0','*','0-1','1/2-1/2','1-0','0-0'];
const date=v=>v?`${(v>>9&4095)||'????'}.${v>>5&15?String(v>>5&15).padStart(2,'0'):'??'}.${v&31?String(v&31).padStart(2,'0'):'??'}`:'';
const eco=v=>{if(!v||v>=64576)return'';const e=(v>>7)-1;return e<0||e>499?'':'ABCDE'[e/100|0]+String(e%100).padStart(2,'0')};
const NAT={0:'',42:'en',43:'es',49:'fr',53:'de',70:'it',103:'nl',117:'pt',116:'pl',121:'ru',55:'el',141:'tr',62:'hu'};
const LNG2=['en','de','fr','es','it','nl','pt',''];LNG2[12]='pl';LNG2[18]='el';
const FIG={'\uE024':'K','\uE025':'Q','\uE026':'N','\uE027':'B','\uE028':'R','\uE029':'P'};
const clean=t=>t.replace(/[\uE024-\uE029]/g,c=>c==='\uE029'?'':FIG[c]).replace(/\[#\]|\{#\}/g,'').replace(/[\x00-\x09\x0b-\x1f]/g,' ').replace(/ +/g,' ').trim();
const txt=b=>{let a=b;if(a.includes(0x9e)){try{u8.decode(a)}catch{a=a.filter(x=>x!==0x9e)}}let e=a.length;while(e&&!a[e-1])e--;return clean(text(a.subarray(0,e)))};
function html(s){ // de HTML a texto con párrafos
  s=s.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi,'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|h\d|li|tr|table)>/gi,'\n\n').replace(/<li[^>]*>/gi,'• ').replace(/<[^>]*>/g,'');
  const E={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',eacute:'é',aacute:'á',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',egrave:'è',agrave:'à',ccedil:'ç',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',iexcl:'¡',iquest:'¿'};
  return s.replace(/&#(\d+);/g,(a,n)=>String.fromCodePoint(Math.min(+n,0x10ffff))).replace(/&#x([0-9a-f]+);/gi,(a,n)=>String.fromCodePoint(Math.min(parseInt(n,16),0x10ffff))).replace(/&(\w+);/g,(a,k)=>E[k]??a).replace(/[ \t\r]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
const child=(n,p,m)=>{const san=p.san(m),u=p.uci(m),q=p.clone();q.make(m);const x=PT.node(n,m,san,u,q.fen());n.c.push(x);return[x,q]};
const okMove=(p,m)=>{if(!m)throw Error('mov');if(m.z)return m;const c=p.b[m.f];if(!c||PT.white(c)!==(p.t==='w'))throw Error('mov');return m};
// Una jugada del archivo (origen, destino, coronación) convertida en jugada nuestra.
const norm=(p,f,t,pr)=>{const c=p.b[f],u=c&&c.toUpperCase();if(u==='K'&&(Math.abs((f>>3)-(t>>3))>1||p.b[t]===(p.t==='w'?'R':'r'))){const s=(t>>3)>(f>>3)?'K':'Q';return{f,t:(s==='K'?48:16)+(f&7),c:s}}if(u==='P'&&((t&7)===7||(t&7)===0))return{f,t,p:'qrbn'[pr||0]};return{f,t}};
function markup(n,type,b,o,len,two){ // anotaciones con igual contenido en los dos formatos
  if(type===3){const g=[...b.subarray(o,o+Math.min(3,len))];if(g[0])n.nag.push(g[0]);if(g[1])n.nag.push(g[1]);if(g[2])n.nag.push(g[2])}
  else if(type===4)for(let i=o;i+1<o+len;i+=2)n.col.push([b[i],b[i+1]-1]);
  else if(type===5)for(let i=o;i+2<o+len;i+=3)n.arr.push([b[i],b[i+1]-1,b[i+2]-1])}
const tidy=n=>{n.col=n.col.filter(c=>c[1]>=0&&c[1]<64);n.arr=n.arr.filter(c=>c[1]>=0&&c[1]<64&&c[2]>=0&&c[2]<64)};

/* ---------- .cbh ---------- */
const T={};
T[0]='a29543f5c13d4a6c5383cc7cffae68add1928b8d35815e74268eabcafd9af3a0a515fcb11eed30ea22eba7cd4e6f2e243294418c6e588250bb028ad8fa60de52ba46ac299dd7df08210166a3f11927b591d5420eb44cd9185fbc25a69604566aaa331c2b73f0dda437d3c510bf5a2334755bb855d26b093a5712b37748859b0f9ec7c8a17f7ac0bd316df63ec31171ce7ddaa85490971f444016c9e32ccb84ec9f3f5ce6760b3c20b73600dce7f94ff7af0607e01a0aa94b0cd66387891d131be4700547677b2feee2e8980defcfc4f4fbb0179964f2d42a034d78c6fe65868879453be5498f2db9be629314e9d0389cb2c2595db67251f8287e6139e1db6980';
T[4]='58a3ee7247b91fa026fddc6df1e3cbc5e2d029e789e1ae7b3441354ba57cf6e5db8c5f3705bb32544cef5d2a7fd38186df18c34416f7850f4d30791445aaa26c1592a6624819e93c389428a8660903632 07d36d72e98ecda01132473cd9ecfd9d5688bd2ab5b69b027fc311b537e65765575af0accc7c4b2b522e8a7bef5005a21d1748ede9ce4422bb19b93c17870d6b6ad4e6a647a5749119d12c03a2fe684c607ce08820490b887ca6e1e401a50b410bc438a710b8d5c3b3f88baf4f3611df9fe25510debc8591746a4f256b7022d339fd883fbbfeaedac606739dd966ba9c2770c0e91fa999ae0a1f05ec9064fbd5280d4f897233e1c2c954a8f3d6fffb3'.replace(/\s/g,'');
T[5]='e01b9786a248f0230137faeb50765dcd801a315cffbc78dae5a375b371e1a10e56413fe30dc425e6888970dc99a60b9a142c579e697adf55ad737cc50372f545628eaf5fccc05ef31813b53809283cbd108be9dd8c94088 1a7fe2479442bc136327f67e4fd494b21a95b771f1cf640653df95af84726 53d420d2d84f27aefbb69b74b842fc166fd79fb97b60dec246069cd32ac705853eb10015d196ce909511338fc68284b739a0e8341e7da8d0eae2ef4cc3584e021db27e982d07d5ca68cb30b4ac8363ec87ee2ebecf6d4d8ad604b035c8c91217618d640fa55429 3a4a6bbb2fd93b936aaaa422f419436ef1f7db92ed66590abf6c51915 2f20c9dabbae7'.replace(/\s/g,'');
T[10]='385064cc9f566f734d4166a2c6b99647eecfb16d484f442015be82093499eb1a337cab59002224b0b4fa85dd57f3d9d28a8d70b56e43a70b2708eab3941c631b2bc50cd43f37e8dea623ef06fd3ec14032df2dc8d00ff1e27a95ec3cca4911e025d830fe2ebadcaa534cd15e678b0d9ea9bf057835c4b6a44bd60452a8762cbdae39b2e30381179a3d68c06592c9f77716fff5e11e36bb868ef99dd56bf474802f7b149729e54a02935ccba15879f85f26288f7ea5edd389c7889b54876 0daf0453ac2849021f6f25a2a5518610 1fbe68c6a12b8628398107 15be4addb420acd46d77207ce19b73b319c51c369a391e90e1ffc756c1d7de7af5da0bc137fac4e'.replace(/\s/g,'');
const table=m=>{let t=T[m];if(!t)return null;if(typeof t==='string'){t=T[m]=Uint8Array.from(t.match(/../g),x=>parseInt(x,16));if(t.length!==256||new Set(t).size!==256)throw Error('tabla '+m)}return t};
// Código -> [pieza, número, dx, dy]
const CODE=[];{const put=(i,k,no,l)=>l.forEach(([x,y],j)=>CODE[i+j]=[k,no,x,y]),R=[1,2,3,4,5,6,7],up=R.map(i=>[0,i]),rt=R.map(i=>[i,0]),ur=R.map(i=>[i,i]),dr=R.map(i=>[i,-i]),kn=[[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]];
  put(1,'K',0,[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]]);const q=[...up,...rt,...ur,...dr],r=[...up,...rt],b=[...ur,...dr];
  put(11,'Q',0,q);put(39,'R',0,r);put(53,'R',1,r);put(67,'B',0,b);put(81,'B',1,b);put(95,'N',0,kn);put(103,'N',1,kn);for(let i=0;i<8;i++)put(111+i*4,'P',i,[[0,1],[0,2],[1,1],[-1,1]]);put(143,'Q',1,q);put(171,'Q',2,q);put(199,'R',2,r);put(213,'B',2,b);put(227,'N',2,kn)}
function setup1(b,o){const ep=b[o+1]&15,t=b[o+1]&16?'b':'w',c=b[o+2],mv=b[o+3]||1;let bit=(o+4)*8;const rd=k=>{let v=0;while(k--){v=v<<1|(b[bit>>3]>>(7-(bit&7))&1);bit++}return v},bd=[];
  for(let q=0;q<64;q++){if(!rd(1)){bd.push('');continue}const bl=rd(1),p=' KQNBRP '[rd(3)];bd.push(bl?p.toLowerCase():p)}return fenOf(bd,t,c,ep,mv)}
function fenOf(bd,t,c,ep,mv){let s='';for(let y=7;y>=0;y--){let n=0;for(let x=0;x<8;x++){const p=bd[x*8+y];if(p){if(n){s+=n;n=0}s+=p}else n++}if(n)s+=n;if(y)s+='/'}
  return`${s} ${t} ${(c&2?'K':'')+(c&1?'Q':'')+(c&8?'k':'')+(c&4?'q':'')||'-'} ${ep>=1&&ep<=8?'abcdefgh'[ep-1]+(t==='w'?6:3):'-'} 0 ${mv}`}
function moves1(b){ // b: registro completo de .cbg
  const fl=b[0],mode=fl&63,set=!!(fl&64),tb=table(mode),c960=mode===10;if(!tb)throw Error('modo '+mode);
  const root=PT.newTree(set?setup1(b,4):START),order=[];let i=set?(c960?40:32):4;let pos=new Pos(root.fen);if(set&&c960)pos=new Pos(root.fen);
  if(mode===5||mode===1){let n=0,cur=root;const st=[];while(i+1<b.length){const g=k=>mode===5?(tb[b[k]]-n)&255:tb[(b[k]-n)&255],w=g(i)<<8|g(i+1);i+=2;n++;if(w&0x8000)st.push([cur,pos]);const f=w&63,t=w>>6&63;const m=f===0&&t===0?{z:1}:okMove(pos,norm(pos,f,t,w>>12&3));const from=pos;[cur,pos]=child(cur,from,m);order.push(cur);if(w&0x4000){if(!st.length)break;[cur,pos]=st.pop()}}return{root,order}}
  const list=p=>{const L={};for(let q=0;q<64;q++)if(p.b[q])(L[p.b[q]]??=[]).push(q);return L};
  let L=list(pos),cur=root,n=0;const st=[],copy=l=>{const o={};for(const k in l)o[k]=l[k].slice();return o};
  const post=mode>=4,rd=()=>{const x=b[i++];return post?(tb[x]-n)&255:tb[(x-n)&255]};
  while(i<b.length){const c=rd();if(c===236)continue;if(c===254){st.push([cur,pos,copy(L)]);continue}if(c===255){if(!st.length)break;[cur,pos,L]=st.pop();continue}
    let m;const w=pos.t==='w';
    if(c===0)m={z:1};else if(c===9||c===10)m={f:pos.k[pos.t],t:(c===9?48:16)+(w?0:7),c:c===9?'K':'Q'};
    else if(c===235){const v=rd()<<8|rd(),f=v&63,t=v>>6&63;m=f===t&&c960?{f:pos.k[pos.t],t,c:t>>3===6?'K':'Q'}:norm(pos,f,t,v>>12&3)}
    else{const e=CODE[c];if(!e)throw Error('cod '+c);const k=w?e[0]:e[0].toLowerCase(),f=L[k]?.[e[1]];if(f===undefined||f<0)throw Error('pieza');const s=e[0]==='P'&&!w?-1:1;const x=((f>>3)+s*e[2]+8)&7,y=((f&7)+s*e[3]+8)&7;m={f,t:x*8+y};if(e[0]==='P'&&((y===7)||(y===0)))m.p='q'}
    n++;okMove(pos,m);
    if(!m.z){const me=pos.b[m.f],cp=m.c?'':pos.b[m.t];if(m.c){const rk=w?'R':'r',r0=pos.c[m.c+pos.t]??((m.c==='K'?56:0)+(w?0:7)),j=L[rk]?.indexOf(r0);if(j>=0)L[rk][j]=(m.c==='K'?40:24)+(w?0:7)}
      if(cp){const l=L[cp],j=l.indexOf(m.t);if(j>=0){if(cp.toUpperCase()==='P')l[j]=-1;else l.splice(j,1)}}
      else if(me.toUpperCase()==='P'&&(m.f>>3)!==(m.t>>3)){const q=m.t+(w?-1:1),l=L[w?'p':'P'],j=l?.indexOf(q);if(j>=0)l[j]=-1}
      const l=L[me],j=l.indexOf(m.f);if(m.p){l[j]=-1;(L[w?m.p.toUpperCase():m.p]??=[]).push(m.t)}else l[j]=m.t}
    [cur,pos]=child(cur,pos,m);order.push(cur)}
  return{root,order}}
PT.openCbh=async F=>{ // F: {cbh,cbg,cba,cbp,cbt,cbc} como Blob
  const count=Math.floor(F.cbh.size/46)-1,ent=async f=>{if(!f||f.size<32)return null;const b=await PT.bytes(f),d=new DataView(b.buffer);return{b,h:28+(d.getInt32(24,true)===4?4:0),s:d.getInt32(12,true)+9}};
  const P=await ent(F.cbp),E=await ent(F.cbt),C=await ent(F.cbc),fld=(e,i,o,n)=>{if(!e)return'';const a=e.h+i*e.s+9+o;return a+n>e.b.length?'':cstr(e.b.subarray(a,a+n))};
  const pl=i=>{const l=fld(P,i,0,30),f=fld(P,i,30,20);return f?(l?l+', '+f:f):l},r3=(b,o)=>b[o]<<16|b[o+1]<<8|b[o+2],r4=(b,o)=>r3(b,o)*256+b[o+3];
  const head=(b,o)=>{const ty=b[o];if(!(ty&1)||ty&128)return null;
    if(ty&2){return{x:1,event:fld(E,r3(b,o+7),0,40),annot:fld(C,r3(b,o+13),0,45),at:r4(b,o+1)}}
    const we=b[o+31]<<8|b[o+32],be=b[o+33]<<8|b[o+34],rd=b[o+29],sr=b[o+30],t=r3(b,o+15);
    return{w:pl(r3(b,o+9)),b:pl(r3(b,o+12)),event:fld(E,t,0,40),site:fld(E,t,40,30),date:date(r3(b,o+24)),res:RES[b[o+27]]||'*',round:rd?rd+(sr?'.'+sr:''):'',we:we||'',be:be||'',eco:eco(b[o+35]<<8|b[o+36]),annot:fld(C,r3(b,o+18),0,45),at:r4(b,o+1),an:r4(b,o+5)}};
  const rec=async(f,o)=>{const h=await PT.bytes(f,o,4);return PT.bytes(f,o,r3(h,1))};
  return{count,
    async heads(a,n){const b=await PT.bytes(F.cbh,a*46+46,n*46),o=[];for(let i=0;i+46<=b.length;i+=46)o.push(head(b,i));return o},
    async titles(h){try{return text1(await rec(F.cbg,h.at)).t}catch{return''}},
    async game(id){const h=head(await PT.bytes(F.cbh,id*46+46,46),0);const b=await rec(F.cbg,h.at);if(h.x){const t=text1(b);return{h,text:t.c,title:t.t}}
      const g=moves1(b);if(h.an&&F.cba){const hd=await PT.bytes(F.cba,h.an,14);if(r3(hd,0)===id+1){const a=await PT.bytes(F.cba,h.an,r4(hd,10));let i=14;while(i+6<=a.length){let p=r3(a,i);if(p&0x800000)p-=0x1000000;const ty=a[i+3],s=a[i+4]<<8|a[i+5];if(s<6)break;const n=p<0?g.root:g.order[p];if(n)note1(n,ty,a.subarray(i+6,i+s));i+=s}}}
      PT.walk(g.root,tidy);return{h,root:g.root}}}};
function note1(n,ty,d){if(ty===2||ty===0x82){const t=txt(d.subarray(2));if(t)(ty===2?n.post:n.pre).push({t,l:NAT[d[1]]||''})}else if(ty===7)n.clk0=`${d[0]}:${d[1]}:${d[2]}`;else markup(n,ty,d,0,d.length)}
function text1(b){const d=new DataView(b.buffer,b.byteOffset,b.length),v=d.getUint16(4,true);let o=8,t='';const c=[];for(let k=d.getUint16(6,true);k--;){const n=d.getUint16(o+2,true),s=cstr(b.subarray(o+4,o+4+n));if(s&&!t)t=s;o+=4+n}o++;let k=d.getUint16(o,true);o+=2;
  while(k--&&o<b.length){const l=LNG2[d.getUint16(o,true)]||'';let n,s;if(v===1){n=d.getUint16(o+2,true);s=txt(b.subarray(o+4,o+4+n));o+=4+n;o+=2+d.getUint16(o,true)}else{n=d.getUint32(o+2,true);const q=b.subarray(o+6,o+6+n);s=v===2?txt(q):html(text(q));o+=6+n;o+=v===2?4+d.getUint32(o,true):4}if(s)c.push({t:s,l})}
  return{t,c}}

/* ---------- .2cbh ---------- */
let W=null;function words(){if(W)return W;W=new Int32Array(0xc02d);let i=1;const put=(f,t,p,c)=>{W[i++]=f|t<<6|(p||0)<<12|(c||0)<<16};
  const D={b:[[-1,-1],[1,-1],[1,1],[-1,1]],r:[[-1,0],[0,-1],[1,0],[0,1]],n:[[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2]],k:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]};D.q=[...D.b,...D.r];
  for(let s=0;s<2;s++)for(const k of'kqnbr')for(let f=0;f<64;f++)for(const[a,b]of D[k]){let x=(f>>3)+a,y=(f&7)+b;while(x>=0&&x<8&&y>=0&&y<8){for(let j=0;j<6;j++)put(f,x*8+y);if(k==='k'||k==='n')break;x+=a;y+=b}}
  for(let s=0;s<2;s++){const d=s?-1:1;for(let x=0;x<8;x++)for(let y=1;y<7;y++){const f=x*8+y,pro=y===(s?1:6),st=y===(s?6:1);if(st)put(f,f+2*d);if(pro)for(let p=1;p<5;p++)put(f,f+d,p);else put(f,f+d);
    for(const a of[-1,1]){if(x+a<0||x+a>7)continue;const t=f+a*8+d;if(pro){for(let c=0;c<4;c++)for(let p=1;p<5;p++)put(f,t,p)}else for(let c=0;c<(y===(s?3:4)?6:5);c++)put(f,t)}}}
  if(i!==0xb129)throw Error('palabras '+i);for(let c=1;c<5;c++)put(0,0,0,c);while(i<=0xc02c)put(0,0,0,1+(i-0xb12d)%4);return W}
const PRO=['','q','n','b','r'];
function moves2(c){const d=new DataView(c.buffer,c.byteOffset,c.length),n=c.length>>1,g=i=>d.getUint16(i*2,true),M=words();let i=0,fen=START;
  if(g(0)===0xfffb){i=1;const s=[];while(i<n&&g(i)!==0xfffc)s.push(g(i++));if(s.length===1){fen=pos960(s[0])}else{if(s[0]===1000&&s.length>4)s.shift();const bd=new Array(64).fill('');for(const w of s.slice(3)){let k=w-0xc02d;if(k<640){const p='KQNBRkqnbr'[k>>6];bd[k&63]=p}else{k-=640;const bl=k>=48;if(bl)k-=48;bd[(k/6|0)*8+k%6+1]=bl?'p':'P'}}fen=fenOf(bd,s[1]&255?'b':'w',s[2],s[1]>>8,Math.max(1,s[0]))}}
  if(g(i)===0xfffc)i++;const root=PT.newTree(fen);let cur=root,pos=new Pos(root.fen);const st=[];
  for(;i<n;i++){const w=g(i);if(w===0xffff){if(!st.length)break;[cur,pos]=st.pop();continue}if(w===0xfffd)continue;
    let m;if(w===0xfffa)m={z:1};else{const v=M[w];if(v===undefined||!w)throw Error('palabra '+w);const cs=v>>16;m=cs?{f:pos.k[pos.t],t:((cs&1)?16:48)+(pos.t==='w'?0:7),c:cs&1?'Q':'K'}:{f:v&63,t:v>>6&63,...(v>>12&7?{p:PRO[v>>12&7]}:{})}}
    if(i+1<n&&g(i+1)===0xfffd)st.push([cur,pos]);okMove(pos,m);[cur,pos]=child(cur,pos,m)}
  return root}
function pos960(n){const r=new Array(8).fill('');r[2*(n%4)+1]='b';n=n/4|0;r[2*(n%4)]='b';n=n/4|0;const free=()=>r.map((c,i)=>c?-1:i).filter(i=>i>=0);r[free()[n%6]]='q';n=n/6|0;const N=[[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]][n],f=free();r[f[N[0]]]='n';r[f[N[1]]]='n';const l=free();r[l[0]]='r';r[l[1]]='k';r[l[2]]='r';const s=r.join('');return`${s}/pppppppp/8/8/8/8/PPPPPPPP/${s.toUpperCase()} w KQkq - 0 1`}
const pgnOrder=r=>{const o=[];const f=n=>{while(n.c.length){const[a,...v]=n.c;o.push(a);for(const x of v){o.push(x);f(x)}n=a}};f(r);return o};
PT.open2cbh=async F=>{ // F: {2cbh,2cbg,2cba,2lid}
  const count=Math.floor(F['2cbh'].size/192)-1,L=F['2lid'],lh=new DataView((await PT.bytes(L,0,184)).buffer),hs=lh.getInt32(0),nt=lh.getInt32(4),sz=[];for(let i=0;i<nt;i++)sz.push(lh.getInt32(8+20*i));const bs=sz.reduce((a,b)=>a+b,0),off=sz.map((_,i)=>sz.slice(0,i).reduce((a,b)=>a+b,0));
  const cache=new Map(),small=L.size<400e6?await PT.bytes(L):null;
  const ent=async(t,id)=>{if(id<0)return[];const k=t+':'+id;let r=cache.get(k);if(r)return r;const a=hs+id*bs+off[t],b=small?small.subarray(a,a+sz[t]):await PT.bytes(L,a,sz[t]);r=[];if(b.length>8){const d=new DataView(b.buffer,b.byteOffset,b.length),n=d.getInt32(0,true);if(n>0&&n<=sz[t]-4){let o=4;const s=()=>{const l=d.getInt32(o,true);o+=4;if(l<0||o+l>n+4)return'';const v=text(b.subarray(o,o+l)).trim();o+=l;return v};if(t===5){const c=d.getInt32(o,true);o+=4;for(let i=0;i<c&&i<20;i++){o+=4;const v=s();if(v)r.push(v)}}else r=[s(),s()]}}if(cache.size>60000)cache.clear();cache.set(k,r);return r};
  const pl=async i=>{const[l='',f='']=await ent(0,i);return f?(l?l+', '+f:f):l};
  const head=async(b,o)=>{const d=new DataView(b.buffer,b.byteOffset+o,192),q=k=>Number(d.getBigInt64(k,true)),ty=b[o],kind=b[o+2];if(!(ty&1)||ty&128)return null;
    if(kind===2||ty&2){const x=ty&2?1:0,ti=(await ent(5,q(x?0x28:0x18)))[0]||'';return{x,w:x?'':ti,b:'',title:ti,event:x?(await ent(1,q(0x10)))[1]||'':'',annot:await pl(q(x?0x20:0x28)),res:'*',at:q(8),an:x?0:q(16)}}
    const[place='',ev='']=await ent(1,q(0x28)),rd=d.getInt16(0x5a,true),sr=d.getInt16(0x5c,true);
    return{w:await pl(q(0x18)),b:await pl(q(0x20)),event:ev,site:place,date:date(d.getInt32(0xbc,true)),res:RES[b[o+0x58]]||'*',round:rd?rd+(sr?'.'+sr:''):'',we:d.getInt16(0x60,true)||'',be:d.getInt16(0x70,true)||'',eco:eco(d.getUint16(0x80,true)),annot:await pl(q(0x30)),at:q(8),an:q(16)}};
  const rec=async(f,o)=>{const h=await PT.bytes(f,o,26);if(h[0]!==0x88||h[7]!==0x11)throw Error('registro');return PT.bytes(f,o+26,new DataView(h.buffer).getInt32(8,true))};
  return{count,async heads(a,n){const b=await PT.bytes(F['2cbh'],a*192+192,n*192),o=[];for(let i=0;i+192<=b.length;i+=192)o.push(await head(b,i));return o},
    async titles(h){return h.title},
    async game(id){const h=await head(await PT.bytes(F['2cbh'],id*192+192,192),0),b=await rec(F['2cbg'],h.at);if(h.x)return{h,text:text2(b),title:h.title};const root=moves2(b);
      if(F['2cba']&&h.an)try{notes2(root,await rec(F['2cba'],h.an))}catch(e){PT.last=e}PT.walk(root,tidy);return{h,root}}}};
function text2(b){const d=new DataView(b.buffer,b.byteOffset,b.length),c=[];let o=6,k=d.getInt32(o,true);o+=4;while(k-->0&&o+8<=b.length){const l=NAT[d.getInt32(o,true)]||'',n=d.getInt32(o+4,true);o+=8;const s=html(text(b.subarray(o,o+n)));if(s)c.push({t:s,l});o+=n}return c}
function notes2(root,b){const ord=pgnOrder(root),d=new DataView(b.buffer,b.byteOffset,b.length);let o=0;const i32=()=>{const v=d.getInt32(o,true);o+=4;return v},i16=()=>{const v=d.getInt16(o,true);o+=2;return v},str=()=>{const l=i32();o+=l};
  while(o+8<=b.length){const p=i32();if(p===0x7fffffff)return;let k=i32();const n=(p<0?root:ord[p])||{pre:[],post:[],nag:[],col:[],arr:[]};
    while(k-->0){const ty=i16()&255;
      if(ty===2||ty===0x82){o+=2;const l=LNG2[i16()]||'',s=i32(),t=txt(b.subarray(o,o+s));o+=s;if(t)(ty===2?n.post:n.pre).push({t,l})}
      else if(ty===3){markup(n,3,b,o,3);o+=3}else if(ty===4||ty===5){const s=i32();markup(n,ty,b,o,s);o+=s}
      else if(ty===7||ty===8||ty===0x16||ty===0x17||ty===0x22||ty===0x23||ty===0x25)o+=4;else if(ty===0x14||ty===0x18)o++;else if(ty===0x15)str();else if(ty===0x1c){o++;str();str()}else if(ty===0x21)o+=6;else if(ty===0x24)o+=38;
      else if(ty===0x26){o++;str()}
      else if(ty===0x13){o+=10;for(let j=0;j<6;j++)o+=1+b[o];o+=35+44;for(let j=0;j<2;j++){o+=5;str()}o+=29;const c=i32();o+=5*c+4}
      else if(ty===9){o+=6;o+=6;for(let j=0;j<4;j++){let c=i16();while(c-->0){o+=2;str()}}let s=b[o++];while(s-->0){o+=4;let c=i16();while(c-->0){o+=2;str()}}}
      else throw Error('anot '+ty)}}}
})();
