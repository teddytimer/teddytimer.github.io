// Árbol de una partida (variantes, comentarios, símbolos) y lectura y escritura de PGN.
(function(){
const PT=window.PT,{Pos,START,sq,nm}=PT;
// Nodo: m jugada, san, uci, fen, up, c hijos, pre/post comentarios [{t,l}], nag, col casillas, arr flechas, clk
const node=PT.node=(up,m,san,uci,fen)=>({m,san,uci,fen,up,c:[],pre:[],post:[],nag:[],col:[],arr:[]});
PT.newTree=(fen=START)=>node(null,null,'','',new Pos(fen).fen());
PT.add=(n,m,pos)=>{const p=pos||new Pos(n.fen),san=p.san(m),u=p.uci(m);const k=n.c.find(x=>x.uci===u);if(k)return k;if(!pos||pos)p.make(m);const x=node(n,m,san,u,p.fen());n.c.push(x);return x};
PT.main=r=>{const o=[r];while(r.c[0]){r=r.c[0];o.push(r)}return o};
PT.path=n=>{const o=[];for(;n.up;n=n.up)o.unshift(n);return o};
PT.walk=(r,f)=>{const s=[r];while(s.length){const n=s.pop();f(n);for(let i=n.c.length-1;i>=0;i--)s.push(n.c[i])}};
PT.isMain=n=>{for(;n.up;n=n.up)if(n.up.c[0]!==n)return false;return true};

/* ---- PGN ---- */
const un=s=>s.replace(/\\(.)/g,'$1');
PT.tags=g=>{const h={};for(const m of g.matchAll(/^\s*\[(\w+)\s+"((?:\\.|[^"\\])*)"\s*\]/gm)){if(h[m[1]]===undefined)h[m[1]]=un(m[2])}return h};
const NAG={'!':1,'?':2,'!!':3,'??':4,'!?':5,'?!':6,'=':10,'+=':14,'=+':15,'+/=':14,'=/+':15,'±':16,'∓':17,'+-':18,'-+':19,'∞':13,'N':146,'□':7};
const COL={G:2,Y:3,R:4,B:5},COLR={2:'G',3:'Y',4:'R'};
function marks(n,t){ // Anotaciones entre corchetes: reloj, flechas y casillas.
  t=t.replace(/\[%(\w+)\s*([^\]]*)\]/g,(a,k,v)=>{v=v.trim();
    if(k==='clk')n.clk=v.replace(/\.\d+$/,'').replace(/^0:(?=\d\d:)/,'');
    else if(k==='csl')v.split(',').forEach(s=>{s=s.trim();if(/^[GYRB][a-h][1-8]$/.test(s))n.col.push([COL[s[0]],sq(s.slice(1))])});
    else if(k==='cal')v.split(',').forEach(s=>{s=s.trim();if(/^[GYRB]([a-h][1-8]){2}$/.test(s))n.arr.push([COL[s[0]],sq(s.slice(1)),sq(s.slice(3))])});
    return''});
  return t.replace(/\s+/g,' ').trim()}
PT.readPgn=raw=>{
  const h=PT.tags(raw);let err='',root;try{root=PT.newTree(h.FEN||START)}catch{root=PT.newTree();err='FEN'}
  let i=0,body=raw.replace(/^\uFEFF/,'').replace(/^\s*\[\w+\s+"(?:\\.|[^"\\])*"\s*\][^\S\n]*$/gm,'');
  let cur=root,pos=new Pos(root.fen),pend=[],dead=0;const st=[];const n=body.length;
  const com=t=>{if(dead)return;const start=cur===root&&!root.c.length&&!st.length;if(st.length&&st[st.length-1].fresh){const q={col:[],arr:[]};t=marks(q,t);if(t)pend.push({t})}else{t=marks(cur,t);if(t)(start?root:cur).post.push({t})}};
  while(i<n){const c=body[i];
    if(c<=' '){i++;continue}
    if(c==='{'){let j=body.indexOf('}',i);if(j<0)j=n;com(body.slice(i+1,j));i=j+1;continue}
    if(c===';'||(c==='%'&&(i===0||body[i-1]==='\n'))){let j=body.indexOf('\n',i);if(j<0)j=n;if(c===';')com(body.slice(i+1,j));i=j;continue}
    if(c==='('){st.push({cur,pos,pend,dead,fresh:true});pend=[];if(cur===root)dead=1;else if(!dead){pos=new Pos(cur.up.fen);cur=cur.up}i++;continue}
    if(c===')'){const s=st.pop();if(s){cur=s.cur;pos=s.pos;pend=s.pend;dead=s.dead}i++;continue}
    if(c==='$'){const m=/^\$(\d+)/.exec(body.slice(i,i+5));if(m&&!dead&&cur.up)cur.nag.push(+m[1]);i+=m?m[0].length:1;continue}
    let j=i;while(j<n&&!/[\s{}();$]/.test(body[j]))j++;if(j===i){i++;continue}
    let t=body.slice(i,j);i=j;
    if(/^(1-0|0-1|1\/2-1\/2|½-½|\*)$/.test(t)){continue}
    t=t.replace(/^\d+\.*(?=\D|$)/,'').replace(/^[.…]+/,'');if(!t)continue;
    if(NAG[t]&&!/^[a-hKQRBNO]/.test(t)){if(!dead&&cur.up)cur.nag.push(NAG[t]);continue}
    if(dead)continue;const suf=/([!?]+)$/.exec(t);if(suf)t=t.slice(0,-suf[1].length);if(t==='N'){cur.nag.push(146);continue}
    let m=null;try{m=pos.parse(t)}catch{}
    if(!m){dead=1;err=err||t;continue}
    const own=st.length&&st[st.length-1].fresh;const p2=pos.clone(),san=p2.san(m),u=p2.uci(m);let x=cur.c.find(k=>k.uci===u);p2.make(m);if(!x){x=node(cur,m,san,u,p2.fen());cur.c.push(x)}
    if(pend.length){x.pre.push(...pend);pend=[]}if(own)st[st.length-1].fresh=false;
    if(suf&&NAG[suf[1]])x.nag.push(NAG[suf[1]]);cur=x;pos=p2}
  return{h,root,err}};
const esc=s=>String(s).replace(/["\\]/g,'\\$&').replace(/[\r\n]+/g,' ');
PT.writePgn=(h,root,note)=>{ // note(n) puede añadir texto propio detrás de una jugada
  const T={Event:'?',Site:'?',Date:'????.??.??',Round:'?',White:'?',Black:'?',Result:'*',...h};if(root.fen!==START){T.SetUp='1';T.FEN=root.fen}else{delete T.FEN;delete T.SetUp}
  const out=[],cm=(t)=>out.push('{ '+t.replace(/[{}]/g,m=>m==='{'?'(':')').trim()+' }');
  const extra=n=>{let s='';if(n.col.length)s+='[%csl '+n.col.map(c=>(COLR[c[0]]||'B')+nm(c[1])).join(',')+']';if(n.arr.length)s+='[%cal '+n.arr.map(c=>(COLR[c[0]]||'B')+nm(c[1])+nm(c[2])).join(',')+']';if(n.clk)s+=`[%clk ${/^\d+:\d+$/.test(n.clk)?'0:':''}${n.clk}]`;return s};
  const post=n=>{const e=extra(n),t=[...n.post.map(c=>c.t),note?.(n)].filter(Boolean).join(' ');if(e||t)cm(e+(e&&t?' ':'')+t);return!!(e||t)};
  const mv=(n,force)=>{const p=n.up.fen.split(' ');n.pre.forEach(c=>cm(c.t));if(p[1]==='w')out.push(p[5]+'.');else if(force||n.pre.length)out.push(p[5]+'...');out.push(n.san);[...new Set(n.nag)].forEach(g=>g&&out.push('$'+g));return post(n)};
  const line=(n,force)=>{ // iterativo en la línea, recursivo en las variantes
    while(n.c.length){const[a,...v]=n.c;let f=mv(a,force);for(const x of v){out.push('(');const g=mv(x,true);line(x,g);out.push(')');f=true}force=f;n=a}};
  const g=post(root);line(root,true||g);
  let s='',l='';for(const w of[...out,T.Result])for(const k of w.split(' ')){if(l.length+k.length+1>79){s+=l+'\n';l=k}else l=l?l+' '+k:k}
  s=(s+l).replace(/\( /g,'(').replace(/ \)/g,')');
  return Object.entries(T).map(([k,v])=>`[${k} "${esc(v)}"]`).join('\n')+'\n\n'+s+'\n'};
})();
