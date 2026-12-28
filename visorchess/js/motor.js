// Stockfish en un proceso aparte: análisis en vivo, análisis de la partida entera y actualización automática.
(function(){
const PT=window.PT;
const cmp=(a,b)=>{a=a.split('.').map(Number);b=b.split('.').map(Number);for(let i=0;i<3;i++)if((a[i]||0)!==(b[i]||0))return(a[i]||0)-(b[i]||0);return 0};
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
function spawn(js,wasm){return new Promise((res,rej)=>{let w,u;const out=[];
  const src='const __w=new Promise(r=>self.addEventListener("message",function f(e){if(e.data&&e.data.wasm){e.stopImmediatePropagation();self.removeEventListener("message",f);r(e.data.wasm)}}));'
    +'for(const k of["XMLHttpRequest","WebSocket","EventSource","indexedDB","caches","importScripts","WebTransport","BroadcastChannel"])try{Object.defineProperty(self,k,{value:undefined,configurable:true})}catch(_){}'
    +'self.fetch=()=>__w.then(b=>new Response(b,{headers:{"Content-Type":"application/wasm"}}));\n'+js;
  try{u=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));w=new Worker(u)}catch(e){return rej(e)}
  const t=setTimeout(()=>{w.terminate();rej(Error('timeout'))},20000);
  w.onerror=e=>{clearTimeout(t);w.terminate();rej(e)};
  w.onmessage=e=>{const s=String(e.data);if(s.startsWith('id name'))w.id=s.slice(8);if(s==='uciok'){clearTimeout(t);w.onerror=null;res(w)}};
  w.postMessage({wasm});w.postMessage('uci')})}
const script=src=>new Promise((r,j)=>{const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=()=>j(Error('script'));document.head.append(s)});
const LV=[[13,600],[17,2200],[22,9000]];
const E=PT.engine={w:null,ver:'',name:'',cur:null,q:[],live:null,ok:null,onver:()=>{},
  async bundled(){const n=PT.conf.motorWeb;if(n){const g=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return r};const[j,w]=await Promise.all([g('lib/stockfish.js').then(r=>r.text()),g('lib/stockfish.wasm').then(r=>r.arrayBuffer())]);return{v:n,js:j,wasm:new Uint8Array(w)}}
    if(!window.MOTOR)await script('lib/motor.js');const m=window.MOTOR;return{v:m.v,js:m.js,wasm:b64(m.wasm)}},
  boot(){return this.ok??=(async()=>{const s=await PT.kv.get('motor');let m=null;
      if(s?.v&&s.js){let b='0';try{b=(window.MOTOR||await this.bundled()).v}catch{}if(cmp(s.v,b)>0)try{this.w=await spawn(s.js,s.wasm);m=s}catch{await PT.kv.del('motor')}else await PT.kv.del('motor')}
      if(!m){m=await this.bundled();this.w=await spawn(m.js,m.wasm)}
      this.use(m.v)})().catch(e=>{this.ok=null;throw e})},
  use(v){this.ver=v;this.name=(this.w.id||'Stockfish '+v.split('.')[0]).replace(/ by .*$/,'').replace(/ Lite.*$/i,'').replace(/(Stockfish \d+(\.\d+)?).*/,'$1');this.w.onmessage=e=>this.line(String(e.data));this.multi=0;this.w.postMessage('setoption name UCI_AnalyseMode value true');this.onver()},
  // Análisis en vivo de una posición: cb({depth,nps,lines:[{c|m,pv}]})
  watch(fen,n,cb,c960){this.live=fen?{fen,n,cb,c960,live:true,lines:[]}:null;if(this.cur?.live)this.w?.postMessage('stop');else this.pump();if(fen)this.boot().then(()=>this.pump()).catch(()=>cb({fail:true}))},
  ask(fen,lv,c960){return new Promise((res,rej)=>{this.q.push({fen,lv,res,c960});this.boot().then(()=>{if(this.cur?.live)this.w.postMessage('stop');else this.pump()}).catch(rej)})},
  clear(){this.q=[];if(this.cur&&!this.cur.live)this.w.postMessage('stop')},
  pump(){if(this.cur||!this.w)return;let j=this.q.shift();if(!j){j=this.live;if(!j||j.done)return;j.lines=[]}this.cur=j;const w=this.w,n=j.live?j.n:1;if(this.multi!==n){w.postMessage('setoption name MultiPV value '+n);this.multi=n}if(this.c960!==!!j.c960){this.c960=!!j.c960;w.postMessage('setoption name UCI_Chess960 value '+this.c960)}
    w.postMessage('position fen '+j.fen);w.postMessage(j.live?'go depth 30':`go depth ${LV[j.lv][0]} movetime ${LV[j.lv][1]}`)},
  line(s){const j=this.cur;if(!j)return;
    if(s.startsWith('bestmove')){this.cur=null;if(j.live){if(this.live===j&&!this.q.length)j.done=true}else j.res(j.best);this.pump();return}
    const m=s.match(/ depth (\d+) .*? multipv (\d+) score (cp|mate) (-?\d+)(.*?) nodes.*? pv (.+)$/);if(!m||/bound/.test(m[5]))return;const g=j.fen.split(' ')[1]==='w'?1:-1,v=m[4]*g,b={d:+m[1],pv:m[6].trim().split(' ').slice(0,14),...(m[3]==='cp'?{c:v}:{m:v})};
    if(!j.live){if(+m[2]===1)j.best=b;return}
    j.lines[m[2]-1]=b;if(this.live===j){const k=s.match(/ nps (\d+)/);j.cb({depth:b.d,nps:k?+k[1]:0,lines:j.lines.filter(Boolean)})}},
  /* ---- Actualización automática: mira si hay un Stockfish más nuevo publicado, lo comprueba, lo prueba y lo guarda ---- */
  async update(force){const feed=PT.conf.motor;if(!feed||this.upd)return'off';const last=await PT.kv.get('motor-visto');if(!force&&last&&Date.now()-last<864e5)return'wait';this.upd=true;
    try{await this.boot();const pk=await(await fetch(feed+'@latest/package.json',{cache:'no-store'})).json(),v=pk.version;await PT.kv.set('motor-visto',Date.now());if(pk.name!=='stockfish'||!/^\d+(\.\d+){1,2}$/.test(v)||cmp(v,this.ver)<=0)return'same';
      const meta=await(await fetch(`${feed}@${v}/?meta`)).json(),files=[];(function f(x){for(const y of x||[]){if(y.files)f(y.files);else files.push(y)}})(meta.files);
      const js=files.find(f=>/lite-single[^/]*\.js$/.test(f.path)),wa=files.find(f=>/lite-single[^/]*\.wasm$/.test(f.path)&&!/part-/.test(f.path));if(!js||!wa||(wa.size||0)>3e7)return'same';
      const get=async f=>{const r=await fetch(`${feed}@${v}${f.path[0]==='/'?'':'/'}${f.path}`);if(!r.ok)throw Error('red');const b=new Uint8Array(await r.arrayBuffer());const h=(f.integrity||'').match(/^sha(256|384|512)-(.+)$/);if(!h)throw Error('firma');const d=new Uint8Array(await crypto.subtle.digest('SHA-'+h[1],b));if(btoa(String.fromCharCode(...d))!==h[2])throw Error('firma');return b};
      const J=new TextDecoder().decode(await get(js)),W=await get(wa),w=await spawn(J,W);
      const good=await new Promise(r=>{const t=setTimeout(()=>r(false),15000);w.onmessage=e=>{const m=/^bestmove ([a-h][1-8][a-h][1-8])/.exec(String(e.data));if(m){clearTimeout(t);r(true)}};w.postMessage('position startpos');w.postMessage('go depth 8')});
      if(!good){w.terminate();return'same'}
      await PT.kv.set('motor',{v,js:J,wasm:W,at:Date.now()});
      const swap=()=>{const o=this.w;this.w=w;this.cur=null;this.c960=undefined;this.use(v);o.terminate();if(this.live)this.live.done=false;this.pump()};
      if(this.cur&&!this.cur.live){this.w.postMessage('stop');const j=this.cur;this.q.unshift({...j});j.res=()=>{}}swap();return'new'}
    catch(e){PT.last=e;return'fail'}finally{this.upd=false}}
};
})();
