{
const LABELS=["À faire","Lu","Appris","Maîtrisé"];
const W=[0,1/3,2/3,1];
const KEY="revisions-bmed3-s1";
const COLORS={B1:"var(--t1)",B2:"var(--t2)",B3:"var(--t3)",B7:"var(--t7)"};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const coll=new Intl.Collator("fr",{numeric:true,sensitivity:"base"});

// tri : dossiers d'abord, puis cours dans l'ordre numérique (1, 2, … 10)
const sortTree=l=>{l.sort((a,b)=>(!!b.c-!!a.c)||coll.compare(a.n,b.n));l.forEach(x=>x.c&&sortTree(x.c))};
DATA.forEach(b=>sortTree(b.c));
let uid=0;const tag=n=>{if(n.c){n.k="f"+uid++;n.c.forEach(tag)}};DATA.forEach(tag);
DATA.forEach(b=>{const m=b.n.match(/^(B\d+)-\s*(.*)$/);b.code=m[1];b.title=m[2]});

// --- état ---
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
let S=load(KEY,{});
let openSet=new Set(load(KEY+"-open",[]));
let tab=(location.hash.slice(1)||"tout").toLowerCase();
let filter="all",query="";
const hist=[];
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const storeOpen=()=>{try{localStorage.setItem(KEY+"-open",JSON.stringify([...openSet]))}catch(e){}};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

// --- calculs ---
const leaves=(n,o=[])=>{n.c?n.c.forEach(k=>leaves(k,o)):o.push(n);return o};
function stats(n){const L=leaves(n),c=[0,0,0,0];let p=0;for(const l of L){const s=S[l.id]||0;c[s]++;p+=W[s]}return{c,t:L.length,p:L.length?p/L.length:0}}
const pc=s=>Math.round(s.p*100);
const bar=s=>{const w=i=>s.t?(s.c[i]/s.t*100).toFixed(2):0;return `<i class="b3" style="width:${w(3)}%"></i><i class="b2" style="width:${w(2)}%"></i><i class="b1" style="width:${w(1)}%"></i>`};
const show=l=>(filter==="all"||(S[l.id]||0)==+filter)&&(!query||norm(l.n).includes(query));
const searching=()=>query||filter!=="all";

// --- rendu ---
function course(l){
  const s=S[l.id]||0;
  return `<li><button class="st st${s}" data-id="${esc(l.id)}" aria-label="${esc(LABELS[s])}. Toucher pour changer"><span>${LABELS[s]}</span></button><a href="https://drive.google.com/file/d/${encodeURIComponent(l.id)}/view" target="_blank" rel="noopener">${esc(l.n)}</a><a class="alt" href="https://docs.google.com/document/d/${encodeURIComponent(l.id)}/edit?usp=drive_link&rtpof=true&sd=true" target="_blank" rel="noopener" aria-label="Version texte continue de ${esc(l.n)}">Texte</a></li>`;
}
function list(items){const h=items.filter(x=>!x.c&&show(x)).map(course).join("");return h?`<ul>${h}</ul>`:""}
function folder(n,lv){
  const inner=n.c.filter(x=>x.c).map(x=>folder(x,lv+1)).join("")+list(n.c);
  if(!inner)return "";
  const s=stats(n),open=searching()||openSet.has(n.k);
  return `<details class="lv${lv}" data-k="${n.k}"${open?" open":""}><summary><span class="t">${esc(n.n)}<small>${s.t} cours</small></span><span class="p">${pc(s)} %</span><div class="bar">${bar(s)}</div></summary><div class="kids">${inner}</div></details>`;
}
function bloc(b){
  const inner=b.c.filter(x=>x.c).map(x=>folder(x,1)).join("");
  const loose=list(b.c);
  if(!inner&&!loose)return "";
  const s=stats(b);
  return `<section class="bloc" style="--bc:${COLORS[b.code]}" data-b="${b.code}"><div class="bhead"><h2><b>${b.code}</b> · ${esc(b.title)}</h2><span class="p">${pc(s)} %</span><div class="bar">${bar(s)}</div><span class="n">${s.c[3]} maîtrisés · ${s.c[2]} appris · ${s.c[1]} lus · ${s.c[0]} à faire, sur ${s.t}</span></div>${inner}${loose?`<div class="loose">${loose}</div>`:""}</section>`;
}
function renderTabs(){
  const all={c:DATA};
  const items=[{id:"tout",code:"Tout",sub:pc(stats(all))+" %",col:"var(--red)"}].concat(DATA.map(b=>({id:b.code.toLowerCase(),code:b.code,sub:pc(stats(b))+" %",col:COLORS[b.code]})));
  $("tabs").innerHTML=items.map(t=>`<button role="tab" data-t="${t.id}" aria-selected="${t.id===tab}" style="--tc:${t.col}">${t.code}<small>${t.sub}</small></button>`).join("");
}
function renderHead(){
  const s=stats({c:DATA});
  $("gpct").textContent=pc(s);
  $("gbar").innerHTML=bar(s);
  const cols=["var(--s0)","var(--s1)","var(--s2)","var(--s3)"];
  $("glegend").innerHTML=[3,2,1,0].map(i=>`<span><span class="dot" style="background:${cols[i]}"></span>${LABELS[i]} <b>${s.c[i]}</b></span>`).join("")+`<span>sur <b>${s.t}</b></span>`;
}
function render(){
  if(tab!=="tout"&&!DATA.some(b=>b.code.toLowerCase()===tab))tab="tout";
  const blocs=tab==="tout"?DATA:DATA.filter(b=>b.code.toLowerCase()===tab);
  const h=blocs.map(bloc).join("");
  $("main").innerHTML=`<div class="pane">${h||'<p class="empty">Aucun cours ne correspond.</p>'}</div>`;
  renderTabs();renderHead();
}
// après un tampon : on met à jour la ligne et les barres parentes sans tout reconstruire
function refresh(id,btn){
  if(filter!=="all"){render();return}
  const s=S[id]||0;
  btn.className="st st"+s;btn.innerHTML=`<span>${LABELS[s]}</span>`;btn.setAttribute("aria-label",`${LABELS[s]}. Toucher pour changer`);
  let d=btn.closest("details");
  while(d){const n=find(d.dataset.k);if(n){const st=stats(n),sm=d.firstElementChild;sm.querySelector(".bar").innerHTML=bar(st);sm.querySelector(".p").textContent=pc(st)+" %"}d=d.parentElement.closest("details")}
  const sec=btn.closest(".bloc");
  if(sec){const b=DATA.find(x=>x.code===sec.dataset.b),st=stats(b),hd=sec.querySelector(".bhead");hd.querySelector(".p").textContent=pc(st)+" %";hd.querySelector(".bar").innerHTML=bar(st);hd.querySelector(".n").textContent=`${st.c[3]} maîtrisés · ${st.c[2]} appris · ${st.c[1]} lus · ${st.c[0]} à faire, sur ${st.t}`}
  renderTabs();renderHead();
}
const find=(k,l=DATA)=>{for(const n of l){if(!n.c)continue;if(n.k===k)return n;const r=find(k,n.c);if(r)return r}return null};
const nameOf=id=>{for(const b of DATA)for(const l of leaves(b))if(l.id===id)return l.n;return""};

// --- toast ---
let tt;
function toast(msg){$("tmsg").textContent=msg;$("toast").hidden=false;clearTimeout(tt);tt=setTimeout(()=>{$("toast").hidden=true},4000)}

// --- événements ---
$("main").addEventListener("click",e=>{
  const b=e.target.closest("button.st");if(!b)return;
  const id=b.dataset.id,prev=S[id]||0,next=(prev+1)%4;
  hist.push([id,prev]);if(hist.length>100)hist.shift();
  if(next)S[id]=next;else delete S[id];
  store();refresh(id,b);
  if(navigator.vibrate)navigator.vibrate(8);
  toast(`${LABELS[next]} · ${nameOf(id)}`);
});
$("undo").addEventListener("click",()=>{
  const h=hist.pop();if(!h){$("toast").hidden=true;return}
  if(h[1])S[h[0]]=h[1];else delete S[h[0]];
  store();render();
  hist.length?toast(`Rétabli : ${LABELS[h[1]]} · ${nameOf(h[0])}`):($("toast").hidden=true);
});
$("main").addEventListener("toggle",e=>{
  const d=e.target;if(!d.dataset||!d.dataset.k||searching())return;
  d.open?openSet.add(d.dataset.k):openSet.delete(d.dataset.k);storeOpen();
},true);
$("tabs").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  tab=b.dataset.t;history.replaceState(null,"",tab==="tout"?location.pathname:"#"+tab);
  render();
  const top=$("tabs").getBoundingClientRect().top+scrollY-8;if(scrollY>top)scrollTo({top});
});
addEventListener("hashchange",()=>{tab=(location.hash.slice(1)||"tout").toLowerCase();render()});
$("filt").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  filter=b.dataset.f;for(const x of e.currentTarget.children)x.setAttribute("aria-pressed",x===b);render();
});
let qt;$("q").addEventListener("input",e=>{clearTimeout(qt);qt=setTimeout(()=>{query=norm(e.target.value.trim());render()},120)});

// --- sauvegarde par code ---
const note=m=>{$("bnote").textContent=m};
$("copy").addEventListener("click",async()=>{
  const code="BMED3:"+btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  try{await navigator.clipboard.writeText(code);note(`Code copié (${Object.keys(S).length} cours notés). Colle-le dans tes notes.`)}
  catch(e){$("imp").hidden=false;$("impt").value=code;$("impt").select();note("Copie automatique refusée : le code est dans le champ ci-dessus, copie-le à la main.")}
});
$("showimp").addEventListener("click",()=>{$("imp").hidden=!$("imp").hidden;if(!$("imp").hidden)$("impt").focus()});
$("doimp").addEventListener("click",()=>{
  const v=$("impt").value.trim().replace(/^BMED3:/,"");
  try{
    const o=JSON.parse(decodeURIComponent(escape(atob(v))));
    if(typeof o!=="object"||Array.isArray(o))throw 0;
    const clean={};for(const[k,x]of Object.entries(o))if([1,2,3].includes(x))clean[k]=x;
    S=clean;store();render();$("impt").value="";$("imp").hidden=true;
    note(`Progression restaurée : ${Object.keys(S).length} cours notés.`);
  }catch(e){note("Ce code n'est pas valide.")}
});

render();

// pas de zoom au pincement (Safari iOS ignore user-scalable=no) ; le double tap est coupé par touch-action:manipulation
for(const ev of ["gesturestart","gesturechange","gestureend"])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchmove",e=>{if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false});

if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
}
