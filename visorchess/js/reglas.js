// Reglas del ajedrez. Casillas 0-63: a1=0, a2=1 … a8=7, b1=8 … h8=63.
(function(){
const PT=window.PT=window.PT||{};
const sq=PT.sq=s=>(s.charCodeAt(0)-97)*8+(+s[1]-1), nm=PT.nm=q=>String.fromCharCode(97+(q>>3))+((q&7)+1);
const KN=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],BI=[[1,1],[1,-1],[-1,-1],[-1,1]],RO=[[0,1],[1,0],[0,-1],[-1,0]],QU=[...BI,...RO];
const START=PT.START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const white=PT.white=c=>c>='A'&&c<='Z';
class Pos{
  constructor(fen){if(fen)this.load(fen)}
  load(fen){
    const p=fen.trim().split(/\s+/);this.b=new Array(64).fill('');let x=0,y=7;
    for(const c of p[0]){if(c==='/'){y--;x=0}else if(c>='1'&&c<='8')x+=+c;else{if(!/[pnbrqk]/i.test(c)||x>7||y<0)throw Error('FEN');this.b[x*8+y]=c;x++}}
    this.t=p[1]==='b'?'b':'w';this.c={};this.k={w:this.b.indexOf('K'),b:this.b.indexOf('k')};
    if(this.k.w<0||this.k.b<0)throw Error('FEN');
    for(const c of p[2]&&p[2]!=='-'?p[2]:''){ // Enroques; admite Chess960 (KQkq o letras de columna).
      const w=white(c),r=w?0:7,kf=this.k[w?'w':'b'],R=w?'R':'r';if((kf&7)!==r)continue;const u=c.toUpperCase();let q=-1;
      if(u==='K'){for(let f=7;f>kf>>3;f--)if(this.b[f*8+r]===R){q=f*8+r;break}}
      else if(u==='Q'){for(let f=0;f<kf>>3;f++)if(this.b[f*8+r]===R){q=f*8+r;break}}
      else if(u>='A'&&u<='H'){q=(u.charCodeAt(0)-65)*8+r;if(this.b[q]!==R)q=-1}
      if(q>=0)this.c[(q>kf?'K':'Q')+(w?'w':'b')]=q}
    this.e=/^[a-h][36]$/.test(p[3]||'')?sq(p[3]):-1;this.h=+p[4]||0;this.n=+p[5]||1;return this}
  clone(){const p=new Pos();p.b=this.b.slice();p.t=this.t;p.c={...this.c};p.k={...this.k};p.e=this.e;p.h=this.h;p.n=this.n;return p}
  // En passant solo se escribe si de verdad se puede capturar.
  epReal(){if(this.e<0)return-1;const w=this.t==='w',f=this.e>>3,r=(this.e&7)+(w?-1:1);for(const d of[-1,1])if(f+d>=0&&f+d<8&&this.b[(f+d)*8+r]===(w?'P':'p')&&this.legal({f:(f+d)*8+r,t:this.e}))return this.e;return-1}
  fen(){let s='';for(let y=7;y>=0;y--){let n=0;for(let x=0;x<8;x++){const c=this.b[x*8+y];if(c){if(n){s+=n;n=0}s+=c}else n++}if(n)s+=n;if(y)s+='/'}
    const e=this.epReal();const c=(this.c.Kw!==undefined?'K':'')+(this.c.Qw!==undefined?'Q':'')+(this.c.Kb!==undefined?'k':'')+(this.c.Qb!==undefined?'q':'');
    return s+' '+this.t+' '+(c||'-')+' '+(e<0?'-':nm(e))+' '+this.h+' '+this.n}
  hit(q,by){ // ¿ataca el bando «by» la casilla q?
    const x=q>>3,y=q&7,b=this.b,w=by==='w',pd=w?-1:1;
    for(const d of[-1,1]){const f=x+d,r=y+pd;if(f>=0&&f<8&&r>=0&&r<8&&b[f*8+r]===(w?'P':'p'))return true}
    for(const[a,c]of KN){const f=x+a,r=y+c;if(f>=0&&f<8&&r>=0&&r<8&&b[f*8+r]===(w?'N':'n'))return true}
    for(let i=0;i<8;i++){const[a,c]=QU[i];let f=x+a,r=y+c,n=1;while(f>=0&&f<8&&r>=0&&r<8){const p=b[f*8+r];if(p){if(white(p)===w){const u=p.toUpperCase();if(u==='Q'||(u==='K'&&n===1)||(i<4?u==='B':u==='R'))return true}break}f+=a;r+=c;n++}}
    return false}
  check(c=this.t){return this.hit(this.k[c],c==='w'?'b':'w')}
  // Movimientos de una pieza sin mirar si dejan al rey en jaque.
  raw(q){const p=this.b[q],o=[];if(!p)return o;const w=white(p),u=p.toUpperCase(),x=q>>3,y=q&7,b=this.b;
    if(u==='P'){const d=w?1:-1,last=w?7:0,add=t=>{if((t&7)===last)for(const r of'qrbn')o.push({f:q,t,p:r});else o.push({f:q,t})};
      if(y+d<0||y+d>7)return o;
      if(!b[q+d]){add(q+d);if(y===(w?1:6)&&!b[q+2*d])o.push({f:q,t:q+2*d})}
      for(const s of[-1,1]){const f=x+s;if(f<0||f>7)continue;const t=f*8+y+d,c=b[t];if(c?white(c)!==w:t===this.e)add(t)}return o}
    const D=u==='N'?KN:u==='B'?BI:u==='R'?RO:QU,one=u==='N'||u==='K';
    for(const[a,c]of D){let f=x+a,r=y+c;while(f>=0&&f<8&&r>=0&&r<8){const t=f*8+r,z=b[t];if(z){if(white(z)!==w)o.push({f:q,t});break}o.push({f:q,t});if(one)break;f+=a;r+=c}}
    if(u==='K')for(const s of'KQ'){const m=this.castle(s,w?'w':'b');if(m)o.push(m)}
    return o}
  castle(s,c){const r=this.c[s+c];if(r===undefined)return null;const k=this.k[c],y=k&7,kt=(s==='K'?6:2)*8+y,rt=(s==='K'?5:3)*8+y,o=c==='w'?'b':'w';
    const lo=Math.min(k,r,kt,rt),hi=Math.max(k,r,kt,rt);for(let q=lo;q<=hi;q+=8)if(q!==k&&q!==r&&this.b[q])return null;
    for(let q=Math.min(k,kt);q<=Math.max(k,kt);q+=8)if(this.hit(q,o))return null;return{f:k,t:kt,c:s}}
  legal(m){if(m.z)return true;const p=this.b[m.f];if(!p||white(p)!==(this.t==='w'))return false;if(m.c)return!!this.castle(m.c,this.t);const n=this.clone();n.make(m);return!n.check(this.t)}
  moves(q){const o=[];for(let i=q??0;i<(q===undefined?64:q+1);i++){const p=this.b[i];if(p&&white(p)===(this.t==='w'))for(const m of this.raw(i))if(this.legal(m))o.push(m)}return o}
  any(){for(let i=0;i<64;i++){const p=this.b[i];if(p&&white(p)===(this.t==='w'))for(const m of this.raw(i))if(this.legal(m))return true}return false}
  make(m){ // Devuelve la pieza capturada.
    const b=this.b,w=this.t==='w';let cap='',ep=-1;this.h++;
    if(!m.z){const p=b[m.f],u=p.toUpperCase(),me=w?'w':'b',he=w?'b':'w';
      if(m.c){const r=this.c[m.c+me]??((m.c==='K'?7:0)*8+(w?0:7)),y=m.f&7,R=b[r];b[r]='';b[m.f]='';b[m.t]=p;b[(m.c==='K'?5:3)*8+y]=R||(w?'R':'r');this.k[me]=m.t;delete this.c['K'+me];delete this.c['Q'+me]}
      else{cap=b[m.t];if(u==='P'){this.h=0;if(m.t===this.e&&!cap&&(m.t>>3)!==(m.f>>3)){const q=m.t+(w?-1:1);cap=b[q];b[q]=''}if(Math.abs(m.t-m.f)===2)ep=(m.t+m.f)/2}
        if(cap)this.h=0;b[m.f]='';b[m.t]=m.p?(w?m.p.toUpperCase():m.p):p;
        if(u==='K'){this.k[me]=m.t;delete this.c['K'+me];delete this.c['Q'+me]}
        for(const s of'KQ'){if(this.c[s+me]===m.f)delete this.c[s+me];if(this.c[s+he]===m.t)delete this.c[s+he]}}}
    this.e=ep;if(!w)this.n++;this.t=w?'b':'w';return cap}
  san(m){if(m.z)return'--';let s;const p=this.b[m.f],u=(p||'P').toUpperCase(),x=this.b[m.t]||(u==='P'&&(m.f>>3)!==(m.t>>3));
    if(m.c)s=m.c==='K'?'O-O':'O-O-O';
    else if(u==='P')s=(x?nm(m.f)[0]+'x':'')+nm(m.t)+(m.p?'='+m.p.toUpperCase():'');
    else{let d='',F=false,R=false,any=false;if(u!=='K')for(let i=0;i<64;i++)if(i!==m.f&&this.b[i]===p&&this.raw(i).some(k=>k.t===m.t)&&this.legal({f:i,t:m.t})){any=true;if(i>>3===m.f>>3)F=true;if((i&7)===(m.f&7))R=true}
      if(any)d=!F?nm(m.f)[0]:!R?nm(m.f)[1]:nm(m.f);s=u+d+(x?'x':'')+nm(m.t)}
    const n=this.clone();n.make(m);if(n.check())s+=n.any()?'+':'#';return s}
  parse(t){ // Entiende SAN, también con letras de figurín, 0-0 y jugada nula.
    t=t.replace(/[♔♚]/g,'K').replace(/[♕♛]/g,'Q').replace(/[♖♜]/g,'R').replace(/[♗♝]/g,'B').replace(/[♘♞]/g,'N').replace(/[♙♟\uFE0E+#!?]/g,'').replace(/e\.?p\.?$/,'');
    if(/^(--|Z0|null|@@@@|0000)$/.test(t))return{z:1};
    if(/^[O0o]-?[O0o]-?[O0o]$/.test(t))return this.castle('Q',this.t);if(/^[O0o]-?[O0o]$/.test(t))return this.castle('K',this.t);
    const m=t.match(/^([KQRBNP])?([a-h])?([1-8])?[x:-]?([a-h][1-8])(?:=?\(?([QRBNqrbn])\)?)?$/);if(!m)return null;
    const to=sq(m[4]),u=m[1]||'P',p=this.t==='w'?u:u.toLowerCase();let pr=m[5]?.toLowerCase();if(u==='P'&&!pr&&((to&7)===7||(to&7)===0))pr='q';let r=null;
    for(let i=0;i<64;i++){if(this.b[i]!==p||(m[2]&&i>>3!==m[2].charCodeAt(0)-97)||(m[3]&&(i&7)!==m[3]-1))continue;
      for(const k of this.raw(i))if(k.t===to&&!k.c&&(!k.p||k.p===pr)&&this.legal(k)){if(r)return r;r=k}}
    return r}
  uci(m){return m.z?'0000':nm(m.f)+(m.c&&!this.std(m)?nm(this.c[m.c+this.t]):nm(m.t))+(m.p||'')}
  std(m){const r=this.c[m.c+this.t],y=this.t==='w'?0:7;return m.f===32+y&&r===(m.c==='K'?56:0)+y}
  fromUci(u){if(u==='0000')return{z:1};const f=sq(u),t=sq(u.slice(2)),p=u[4],k=this.b[f];
    if(k&&k.toUpperCase()==='K')for(const s of'KQ'){const m=this.castle(s,this.t);if(m&&(t===this.c[s+this.t]||(this.std(m)&&t===m.t)))return m}
    const m=this.raw(f).find(m=>m.t===t&&!m.c&&(m.p||undefined)===(p||undefined));return m&&this.legal(m)?m:null}
}
PT.Pos=Pos;
})();
