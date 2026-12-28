// Biblioteca: importa archivos, los guarda en este dispositivo y sirve partidas una a una.
(function(){
const PT=window.PT;
/* ---- Almacén (IndexedDB); si el navegador no deja, en memoria ---- */
const mem=new Map();
// «partiteca» es el primer nombre que tuvo la app. No cambiarlo: se perderían las bases ya guardadas.
const dbp=new Promise(r=>{try{const q=indexedDB.open('partiteca',1);q.onupgradeneeded=()=>{for(const s of['kv','dbs','blobs','rows'])q.result.createObjectStore(s)};q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}});
const tx=async(s,mode,f)=>{const d=await dbp;if(!d)throw Error('nodb');return new Promise((r,j)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>r(q&&q.result);t.onerror=t.onabort=()=>j(t.error||Error('db'))})};
const S=PT.store={
  async get(s,k){try{return await tx(s,'readonly',o=>o.get(k))}catch{return mem.get(s+'|'+k)}},
  async set(s,k,v){try{await tx(s,'readwrite',o=>o.put(v,k));return true}catch(e){if(/quota/i.test(e?.name||'')||(await dbp)&&s!=='kv')throw e;mem.set(s+'|'+k,v);return false}},
  async del(s,k){mem.delete(s+'|'+k);try{await tx(s,'readwrite',o=>o.delete(k))}catch{}},
  async all(s){try{return await tx(s,'readonly',o=>o.getAll())}catch{return[...mem].filter(([k])=>k.startsWith(s+'|')).map(e=>e[1])}},
  async drop(s,prefix){for(const k of[...mem.keys()])if(k.startsWith(s+'|'+prefix))mem.delete(k);try{await tx(s,'readwrite',o=>o.delete(IDBKeyRange.bound(prefix,prefix+'\uffff')))}catch{}}
};
PT.kv={get:k=>S.get('kv',k),set:(k,v)=>S.set('kv',k,v).catch(()=>{}),del:k=>S.del('kv',k)};

const u8=new TextDecoder('utf-8',{fatal:true}),l1=new TextDecoder('windows-1252');
const text=b=>{try{return u8.decode(b)}catch{return l1.decode(b)}};
const known=PT.known=s=>s&&!/^[?.\s*-]*$/.test(s)?String(s).trim():'';
// Una fila por partida, separada por tabuladores.
const F=['w','b','res','date','event','eco','we','be','site','round','annot','x'];
const row=h=>F.map(k=>h[k]===undefined||h[k]===null?'':String(h[k]).replace(/[\t\n]/g,' ')).join('\t');
PT.unrow=r=>{const a=r.split('\t'),o={};F.forEach((k,i)=>o[k]=a[i]||'');return o};
const opening=h=>{let o=known(h.Opening);if(!o&&h.ECOUrl)o=h.ECOUrl.split('/').pop().replace(/-/g,' ').replace(/\s\d.*$/,'');return o};
const fromTags=h=>({w:known(h.White),b:known(h.Black),res:h.Result||'*',date:known((h.Date||h.UTCDate||'')),event:known(h.Event),eco:known(h.ECO),we:known(h.WhiteElo),be:known(h.BlackElo),site:known(h.Site),round:known(h.Round),annot:known(h.Annotator)});
const toTags=h=>{const t={Event:h.event||'?',Site:h.site||'?',Date:h.date||'????.??.??',Round:h.round||'?',White:h.w||'?',Black:h.b||'?',Result:h.res||'*'};if(h.we)t.WhiteElo=String(h.we);if(h.be)t.BlackElo=String(h.be);if(h.eco)t.ECO=h.eco;if(h.annot)t.Annotator=h.annot;return t};
const rest=()=>new Promise(r=>setTimeout(r));
const ext=n=>(n.match(/\.(\w+)$/)||[])[1]?.toLowerCase()||'',base=n=>n.split('/').pop().replace(/\.\w+$/,'');
// Carpeta de la que viene un archivo (al arrastrar una carpeta o dentro de un .zip)
const dirOf=x=>[x.dir,...x.name.split('/').slice(0,-1)].filter(Boolean).join('/');

/* ---- Índice de un PGN: dónde empieza y acaba cada partida ---- */
async function indexPgn(blob,tick){
  const rows=[],A=[],B=[],CH=1<<22;let left=new Uint8Array(0),at=0,start=-1,h={},body=false,br=false,has=false;
  const close=e=>{if(start>=0&&(has||body)){rows.push(row(fromTags(h)));A.push(start);B.push(e)}h={};body=false;br=false;has=false;start=-1};
  for(let p=0;p<blob.size;p+=CH){const c=await PT.bytes(blob,p,CH),b=new Uint8Array(left.length+c.length);b.set(left);b.set(c,left.length);let i=0;const end=p+CH>=blob.size;
    for(;;){let j=b.indexOf(10,i);if(j<0){if(!end)break;j=b.length;if(i>=j)break}
      let k=i;while(k<j&&(b[k]<=32||b[k]===0xef||b[k]===0xbb||b[k]===0xbf))k++;
      if(k<j){const tag=!br&&b[k]===91&&((b[k+1]|32)>=97&&(b[k+1]|32)<=122);
        if(tag){if(body)close(at+i);if(start<0)start=at+i;has=true;const m=/^\[(\w+)\s+"((?:\\.|[^"\\])*)"/.exec(text(b.subarray(k,Math.min(j,k+600))));if(m&&h[m[1]]===undefined)h[m[1]]=m[2].replace(/\\(.)/g,'$1')}
        else{if(start<0)start=at+i;body=true;let q=k;for(;;){const x=b.subarray(q,j).indexOf(br?125:123);if(x<0)break;br=!br;q+=x+1}}}
      i=j+1;if(i>=b.length)break}
    left=b.slice(Math.min(i,b.length));at+=Math.min(i,b.length);await tick(Math.min(1,(p+CH)/blob.size),rows.length)}
  close(blob.size);
  // Un texto cualquiera sin etiquetas ni jugadas no es un PGN.
  if(rows.length===1&&!has){const t=text(await PT.bytes(blob,0,Math.min(blob.size,20000)));if(!/\b1\s*\.\s*[a-hKQRBNO]/.test(t))return{rows:[],A,B}}
  return{rows,A,B}}

/* ---- .zip ---- */
async function unzip(f){
  const n=Math.min(f.size,66000),t=await PT.bytes(f,f.size-n,n),d=new DataView(t.buffer);let e=n-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  const cnt=d.getUint16(e+10,true),sz=d.getUint32(e+12,true),o=d.getUint32(e+16,true),c=await PT.bytes(f,o,sz),v=new DataView(c.buffer),out=[];let i=0;
  for(let k=0;k<cnt&&i+46<=c.length;k++){const m=v.getUint16(i+10,true),cs=v.getUint32(i+20,true),nl=v.getUint16(i+28,true),xl=v.getUint16(i+30,true),cl=v.getUint16(i+32,true),lo=v.getUint32(i+42,true),name=text(c.subarray(i+46,i+46+nl));i+=46+nl+xl+cl;
    if(name.endsWith('/')||/__MACOSX|\/\./.test(name))continue;const l=new DataView((await PT.bytes(f,lo,30)).buffer),s=lo+30+l.getUint16(26,true)+l.getUint16(28,true),raw=f.slice(s,s+cs);
    if(m===0)out.push({name,file:raw});else if(m===8)out.push({name,file:await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()})}
  return out}

/* ---- Importar ---- */
const NEED={cbh:['cbh','cbg','cbp','cbt'],'2cbh':['2cbh','2cbg','2lid']},USE={cbh:['cbh','cbg','cba','cbp','cbt','cbc'],'2cbh':['2cbh','2cbg','2cba','2lid']};
const readers=async(kind,f)=>kind==='cbh'?PT.openCbh(f):PT.open2cbh(f);
// files: [{name,file,dir}]. on(fase, 0..1, partidas). Devuelve {made:[meta], dirs:[carpeta de origen], bad:[{name,why,miss}]}.
PT.importFiles=async(files,on=()=>{})=>{
  const made=[],dirs=[],bad=[],list=[];const tick=async(a,b,c)=>{on(a,b,c);await rest()};
  for(const x of files){const n=x.name,e=ext(n);try{
    if(e==='zip'){await tick('unpack',0,0);for(const y of await unzip(x.file))list.push({...y,dir:x.dir})}
    else if(e==='gz'){list.push({dir:x.dir,name:n.replace(/\.gz$/i,''),file:await new Response(x.file.stream().pipeThrough(new DecompressionStream('gzip'))).blob()})}
    else list.push(x)}catch{bad.push({name:n,why:'broken'})}}
  for(let i=0;i<list.length;i++){const x=list[i],e=ext(x.name);if(e!=='cbv'&&e!=='cbz')continue;list.splice(i--,1);try{const f=x.file;const out=await PT.openCbv(Object.assign(f,{}),()=>tick('unpack',0,0));list.push(...out.map(y=>({name:y.name,file:y.file,dir:dirOf(x)})))}catch(er){bad.push({name:x.name,why:e==='cbz'||er.message==='cbz'?'locked':'broken'})}}
  const by={};for(const x of list)(by[(dirOf(x)+'/'+base(x.name)).toLowerCase()]??={n:base(x.name),d:dirOf(x),f:{}}).f[ext(x.name)]=x.file;
  for(const g of Object.values(by))for(const kind of['2cbh','cbh']){const part=USE[kind].some(e=>g.f[e])||(kind==='cbh'&&['cbs','cbe','cbj','cbb'].some(e=>g.f[e]));if(!part)continue;
    const miss=NEED[kind].filter(e=>!g.f[e]);if(miss.length){if(kind==='cbh'||g.f['2cbh']||g.f['2cbg']||g.f['2lid'])bad.push({name:g.n+'.'+kind,why:'miss',miss:miss.map(m=>g.n+'.'+m)});continue}
    try{const src={};for(const e of USE[kind])if(g.f[e])src[e]=g.f[e];const r=await readers(kind,src),rows=[],ids=[];for(let i=0;i<r.count;i+=2000){const hs=await r.heads(i,2000);for(let j=0;j<hs.length;j++){const h=hs[j];if(!h)continue;if(h.x){h.w=await r.titles(h);h.res=''}rows.push(row(h));ids.push(i+j)}await tick('index',Math.min(1,(i+2000)/r.count),rows.length)}
      if(!rows.length){bad.push({name:g.n+'.'+kind,why:'empty'});continue}made.push(await keep(g.n,kind,src,rows,ids,null,tick));dirs.push(g.d)}
    catch(er){bad.push({name:g.n+'.'+kind,why:/quota/i.test(er?.name||'')?'full':'broken',er})}}
  for(const x of list){const e=ext(x.name);if(/^(2?cb\w|2l[icg]d|cbtt|cbgi|ini|flags|ck[no123]|cp[no123]|ci[tb]2?|html?|jpe?g|png|gif|ico|css|bmp|txt~)$/.test(e))continue;
    if(/^(si4|sg4|sn4|si5|sg5|sn5|cbf|cbi|ctg|bin|pdf|docx?|epub)$/.test(e)){if(!/^(sg|sn|cbi)/.test(e))bad.push({name:x.name,why:'other'});continue}
    try{let blob=x.file;if(e==='epd'||e==='fen'){const t=text(await PT.bytes(blob)).split(/\r?\n/).map(s=>s.trim()).filter(Boolean),o=[];for(const s of t){const p=s.replace(/;.*$/,'').split(/\s+/),f=[p[0],p[1]||'w',p[2]||'-',p[3]||'-',/^\d+$/.test(p[4])?p[4]:0,/^\d+$/.test(p[5])?p[5]:1].join(' ');try{new PT.Pos(f)}catch{continue}const id=(s.match(/id\s+"([^"]+)"/)||[])[1]||'FEN '+(o.length+1);o.push(`[Event "${id}"]\n[White "${id}"]\n[SetUp "1"]\n[FEN "${f}"]\n[Result "*"]\n\n*\n`)}blob=new Blob([o.join('\n')])}
      const r=await indexPgn(blob,(a,n)=>tick('index',a,n));if(!r.rows.length){bad.push({name:x.name,why:'empty'});continue}made.push(await keep(base(x.name),'pgn',{pgn:blob},r.rows,r.A,r.B,tick));dirs.push(dirOf(x))}
    catch(er){bad.push({name:x.name,why:/quota/i.test(er?.name||'')?'full':'broken',er})}}
  if(made.length)try{navigator.storage?.persist?.()}catch{}
  return{made,dirs,bad}};
const PART=20000;
async function keep(name,kind,src,rows,A,B,tick){
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6),meta={id,name,kind,count:rows.length,size:Object.values(src).reduce((a,b)=>a+b.size,0),added:Date.now(),exts:Object.keys(src)};
  try{for(const e in src)await S.set('blobs',id+'/'+e,src[e]);
    for(let i=0;i<rows.length;i+=PART){await S.set('rows',id+'/'+String(i/PART).padStart(5,'0'),{r:rows.slice(i,i+PART),a:Float64Array.from(A.slice(i,i+PART)),b:B?Float64Array.from(B.slice(i,i+PART)):null});await tick('save',i/rows.length,rows.length)}
    await S.set('dbs',id,meta)}catch(e){await PT.dropDb(id);throw e}
  return meta}
PT.dropDb=async id=>{await S.del('dbs',id);await S.drop('blobs',id+'/');await S.drop('rows',id+'/');await S.drop('kv','mine:'+id+':')};
PT.listDbs=async()=>(await S.all('dbs')).sort((a,b)=>b.added-a.added);
PT.saveDb=m=>S.set('dbs',m.id,m);

/* ---- Abrir una base ---- */
const wrap=(meta,rows,get)=>({meta,rows,async game(i){const g=await get(i);g.tags||={};g.info=PT.unrow(rows[i]);g.opening=opening(g.tags);PT.walkClk(g.root);return g}});
PT.walkClk=r=>r&&PT.walk(r,n=>{if(n.clk0){n.spent=n.clk0;delete n.clk0}});
const pgnGame=t=>{const p=PT.readPgn(t);return{tags:p.h,root:p.root,err:p.err}};
PT.openText=async(meta,pgn)=>{const b=new Blob([pgn]),r=await indexPgn(b,async()=>{});return wrap(meta,r.rows,async i=>pgnGame(text(await PT.bytes(b,r.A[i],r.B[i]-r.A[i]))))};
PT.openDb=async meta=>{const rows=[],A=[],B=[];for(let i=0;i*PART<meta.count;i++){const p=await S.get('rows',meta.id+'/'+String(i).padStart(5,'0'));if(!p)break;for(const x of p.r)rows.push(x);for(const x of p.a)A.push(x);if(p.b)for(const x of p.b)B.push(x)}
  const src={};for(const e of meta.exts)src[e]=await S.get('blobs',meta.id+'/'+e);
  if(meta.kind==='pgn')return wrap(meta,rows,async i=>pgnGame(text(await PT.bytes(src.pgn,A[i],B[i]-A[i]))));
  const r=await readers(meta.kind,src);return wrap(meta,rows,async i=>{const g=await r.game(A[i]);return g.text?{text:g.text,title:g.title,tags:toTags(g.h),root:PT.newTree()}:{root:g.root,tags:toTags(g.h)}})};
// Toda la base en PGN.
PT.exportDb=async(db,on)=>{const o=[];let bad=0;for(let i=0;i<db.rows.length;i++){try{const g=await db.game(i);o.push(g.text?PT.writePgn({...g.tags,White:g.title||'?',Black:'?'},Object.assign(PT.newTree(),{post:g.text.slice(0,1)})):PT.writePgn(g.tags,g.root))}catch{bad++}if(i%200===0){on?.(i/db.rows.length);await rest()}}return{blob:new Blob([o.join('\n')],{type:'application/x-chess-pgn'}),bad}};
})();
