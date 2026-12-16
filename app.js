{
const LABELS=["À faire","Lu","Appris","Maîtrisé"];
const W=[0,1/3,2/3,1];
const KEY="revisions-bmed3-s1";          // statuts {id: 1|2|3} (inchangé depuis v1)
const KEYP=KEY+"-rev";                   // révisions {id: {l,r,n,h}}
const KEYB=KEY+"-bestof";                // best of faits {id: date}
const COLORS={B1:"var(--t1)",B2:"var(--t2)",B3:"var(--t3)",B7:"var(--t7)"};
const EXAMS=[{b:"B7",d:"2027-01-20"},{b:"B1",d:"2027-01-25"},{b:"B2",d:"2027-02-01"},{b:"B3",d:"2027-02-05"}];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const coll=new Intl.Collator("fr",{numeric:true,sensitivity:"base"});

// ---------- dates (toujours en heure locale) ----------
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const add=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const today=()=>ymd(new Date());
const fmtDay=s=>parse(s).toLocaleDateString("fr-CH",{weekday:"long",day:"numeric",month:"long"});
const fmtShort=s=>parse(s).toLocaleDateString("fr-CH",{weekday:"short",day:"numeric",month:"short"});

// ---------- données ----------
const sortTree=l=>{l.sort((a,b)=>(!!b.c-!!a.c)||coll.compare(a.n,b.n));l.forEach(x=>x.c&&sortTree(x.c))};
DATA.forEach(b=>sortTree(b.c));
let uid=0;const tag=n=>{if(n.c){n.k="f"+uid++;n.c.forEach(tag)}};DATA.forEach(tag);
DATA.forEach(b=>{const m=b.n.match(/^(B\d+)-\s*(.*)$/);b.code=m[1];b.title=m[2]});
const leaves=(n,o=[])=>{n.c?n.c.forEach(k=>leaves(k,o)):o.push(n);return o};
const BYID={};for(const b of DATA)for(const l of leaves(b)){BYID[l.id]={...l,b:b.code}}
const blocOf=c=>DATA.find(b=>b.code===c);
const at=(code,...path)=>{let n=blocOf(code);for(const p of path){n=n.c.find(x=>x.n===p);if(!n)throw new Error("introuvable : "+code+" / "+path.join(" / "))}return n};
const BO={};for(const x of BESTOF)BO[x.id]=x;

// ---------- le plan ----------
// Première passe mélangée : chaque jour du 16 au 31 décembre (sauf le 25), un peu de chaque bloc,
// discipline par discipline à l'intérieur de chaque bloc.
const II="Immunologie et immunopathologie";
const ORDER={
  B3:[[II,"Allergologie"],[II,"Hématologie"],[II,"Immunodéficience, auto-inflammatoire et auto-immunité"],[II,"Immunothérapie et vaccination"],[II,"Transplantation"],["Maladies infectieuses"],["Immunopathologie"],["Microbiologie"],["Pharmacologie"],["Raisonnement clinique intégré"]],
  B2:[["Chirurgie viscérale"],["Gastro-entérologie et hépatologie"],["Néphrologie"],["Pathologie"],["Urologie"],["Pharmacologie"],["Radiologie"],["Résolution de cas clinique"]],
  B1:[["Douleur thoracique"],["Palpitations et syncope"],["Dyspnée"],["Investigations"],["Toux, fièvre et hémoptysies"],["Raisonnement clinique intégré B3.1"]],
  B7:null
};
const SESS=["B3","B2","B1","B7"];
const START="2026-12-16",END="2027-02-05";
const PLAN={};
for(let d=START;d<=END;d=add(d,1))PLAN[d]={news:[],labels:[],note:"",kind:"work",bo:[]};
const WORK=[];for(let d=START;d<="2026-12-31";d=add(d,1))if(d!=="2026-12-25")WORK.push(d);
const DISC={};                                   // id -> nom de la discipline (pour les libellés)
for(const code of SESS){
  const ids=[];
  if(ORDER[code])for(const p of ORDER[code]){const n=at(code,...p);for(const l of leaves(n)){ids.push(l.id);DISC[l.id]=p[p.length-1].replace(/,.*$/,"")}}
  else for(const l of leaves(blocOf(code))){ids.push(l.id);DISC[l.id]="2 cours"}
  let i=0;const k=WORK.length;
  WORK.forEach((day,j)=>{const take=Math.ceil((ids.length-i)/(k-j));const part=ids.slice(i,i+take);i+=take;
    if(part.length){PLAN[day].news.push(...part);PLAN[day].labels.push(code==="B7"?`B7 · ${part.length} cours`:`${code} · ${[...new Set(part.map(id=>DISC[id]))].join(", ")}`)}});
}
const bo=(b,re)=>BESTOF.filter(x=>x.b===b&&re.test(x.n)).map(x=>x.id);
const NOTES={
  "2026-12-25":{kind:"off",note:"Jour off. Repos complet, c'est prévu dans le plan."},
  "2027-01-01":{kind:"off",note:"Jour off. Repos complet. Toute la première passe est faite !"},
  "2027-01-13":{kind:"buffer",note:"Marge : termine les cours en retard ou les Best of pas encore faits. Sinon, retravaille les cours encore jaunes."},
  "2027-01-14":{kind:"conso",note:"B7 · Best of, Best of Examen et Exercices en conditions d'examen. Plus 1 h de rappels B1.",bo:bo("B7",/./)},
  "2027-01-15":{kind:"conso",note:"B7 · Suite des Best of et des exercices. Note les cours où tu bloques. Plus 1 h de rappels B1.",bo:bo("B7",/./)},
  "2027-01-16":{kind:"conso",note:"B7 · Retravaille tous les cours qui ne sont pas verts. Plus 1 h de rappels B1."},
  "2027-01-17":{kind:"conso",note:"B7 · Retravaille tous les cours qui ne sont pas verts. Plus 1 h de rappels B1."},
  "2027-01-18":{kind:"buffer",note:"Marge : finis B1 si tu as du retard, sinon refais les exercices de B7."},
  "2027-01-19":{kind:"eve",note:"Veille d'examen B7 : journée légère. Relis tes questions, couche-toi tôt."},
  "2027-01-20":{kind:"exam",note:"Examen B7. Ce soir : repos.",x:"B7"},
  "2027-01-21":{kind:"conso",note:"B1 · Best of Examen en entier, chronométré, en conditions réelles. Plus 45 min de B2.",bo:bo("B1",/Examen/)},
  "2027-01-22":{kind:"conso",note:"B1 · Retravaille les cours où tu as raté des questions, puis les vignettes. Plus 45 min de B2.",bo:bo("B1",/^Best of$/)},
  "2027-01-23":{kind:"conso",note:"B1 · Suite des cours ratés et des cours pas encore verts. Plus 45 min de B2."},
  "2027-01-24":{kind:"eve",note:"Veille d'examen B1 : relecture légère, rien de nouveau. Couche-toi tôt."},
  "2027-01-25":{kind:"exam",note:"Examen B1. Ce soir : repos.",x:"B1"},
  "2027-01-26":{kind:"conso",note:"B2 · Best of Examen en entier, chronométré. Plus 45 min de B3.",bo:bo("B2",/Examen/)},
  "2027-01-27":{kind:"conso",note:"B2 · Retravaille les cours ratés. Plus 45 min de B3."},
  "2027-01-28":{kind:"conso",note:"B2 · Cours ratés et cours pas encore verts. Plus 45 min de B3."},
  "2027-01-29":{kind:"conso",note:"B2 · Cours pas encore verts. Plus 45 min de B3."},
  "2027-01-30":{kind:"conso",note:"B2 · Dernier tour des Best of sur les points faibles. Plus 45 min de B3.",bo:bo("B2",/^Best of$/)},
  "2027-01-31":{kind:"eve",note:"Veille d'examen B2 : relecture légère. Couche-toi tôt."},
  "2027-02-01":{kind:"exam",note:"Examen B2. Ce soir : repos.",x:"B2"},
  "2027-02-02":{kind:"conso",note:"B3 · Best of Examen (Immunologie, Immunopathologie, Maladies infectieuses, Microbio, Pharmaco), chronométré.",bo:bo("B3",/Examen/)},
  "2027-02-03":{kind:"conso",note:"B3 · Retravaille les cours ratés et ceux qui ne sont pas verts."},
  "2027-02-04":{kind:"eve",note:"Veille d'examen B3 : relecture légère. Couche-toi tôt."},
  "2027-02-05":{kind:"exam",note:"Examen B3. Dernier ! Ensuite : vacances.",x:"B3"}
};
// 2 → 12 janvier : consolidation de tous les blocs, avec les Best of (hors « Examen ») répartis en alternant les blocs
{const pool={B3:bo("B3",/^Best of$/),B2:bo("B2",/^Best of$/),B1:bo("B1",/^Best of$/)};const seq=[];
 while(pool.B3.length||pool.B2.length||pool.B1.length)for(const c of ["B3","B2","B1"])if(pool[c].length)seq.push(pool[c].shift());
 const days=[];for(let d="2027-01-02";d<="2027-01-12";d=add(d,1))days.push(d);
 let i=0;days.forEach((d,j)=>{const take=Math.ceil((seq.length-i)/(days.length-j));NOTES[d]={kind:"conso",note:"Consolidation, tous blocs : d'abord les révisions dues, puis le Best of du jour, puis retravaille les cours encore jaunes ou orange.",bo:seq.slice(i,i+take)};i+=take});}
for(const[d,v]of Object.entries(NOTES))Object.assign(PLAN[d],v,{bo:[...(PLAN[d].bo||[]),...(v.bo||[])]});
for(const d in PLAN)if(PLAN[d].kind==="work"&&!PLAN[d].note)PLAN[d].note="Par sessions : B3 le matin, B2 en fin de matinée, B1 en début d'après-midi, puis B7 et les révisions dues. Écris tes questions à la fin de chaque cours.";
for(const d in PLAN)if(PLAN[d].kind==="conso"&&d<"2027-01-14")PLAN[d].labels=["Consolidation · tous blocs"];

// ---------- état ----------
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
let S=load(KEY,{}),P=load(KEYP,{}),B=load(KEYB,{});
let openSet=new Set(load(KEY+"-open",[]));
const hash=()=>(location.hash.slice(1)||"jour").toLowerCase();
let tab=hash(),viewDay=null,filter="all",query="";
const hist=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(KEYP,JSON.stringify(P));localStorage.setItem(KEYB,JSON.stringify(B))}catch(e){}};
const storeOpen=()=>{try{localStorage.setItem(KEY+"-open",JSON.stringify([...openSet]))}catch(e){}};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
const T=()=>{const t=today();return t<START?START:t>END?END:t};

// ---------- logique des statuts et révisions ----------
function snap(id){hist.push({id,s:S[id]||0,p:P[id]?{...P[id]}:null,b:B[id]||null});if(hist.length>100)hist.shift()}
function setS(id,v){if(v)S[id]=v;else delete S[id]}
function stamp(id){                       // toucher le tampon : couleur suivante
  snap(id);const next=((S[id]||0)+1)%4;setS(id,next);
  if(next===0)delete P[id];
  else if(!P[id])P[id]={l:today(),r:0,n:add(today(),1)};
  save();return next;
}
function review(id,ok){
  snap(id);const p=P[id]||(P[id]={l:today(),r:0,n:today()});const t=today();p.h=t;
  if(ok){p.r=Math.min(3,p.r+1);p.n=p.r===1?add(t,6):p.r===2?add(t,14):null;setS(id,Math.max(S[id]||0,p.r>=2?3:2))}
  else{p.n=add(t,1);setS(id,Math.max(1,(S[id]||1)-1))}
  save();
}
function toggleBO(id){snap(id);if(B[id])delete B[id];else B[id]=today();save()}
function undo(){
  const h=hist.pop();if(!h)return null;
  if(BO[h.id]){if(h.b)B[h.id]=h.b;else delete B[h.id]}
  else{setS(h.id,h.s);if(h.p)P[h.id]=h.p;else delete P[h.id]}
  save();return h;
}
const due=t=>Object.entries(P).filter(([id,p])=>BYID[id]&&p.n&&p.n<=t&&p.h!==t).map(([id])=>id).sort((a,b)=>P[a].n<P[b].n?-1:1);
const reviewedOn=t=>Object.entries(P).filter(([id,p])=>BYID[id]&&p.h===t).length;
const plannedUntil=t=>{const o=[];for(let d=START;d<=t&&d<=END;d=add(d,1))o.push(...PLAN[d].news);return o};
const late=t=>{const o=[];for(let d=START;d<t;d=add(d,1))for(const id of PLAN[d].news)if(!S[id])o.push(id);return o};

// ---------- calculs ----------
function stats(n){const L=leaves(n),c=[0,0,0,0];let p=0;for(const l of L){const s=S[l.id]||0;c[s]++;p+=W[s]}return{c,t:L.length,p:L.length?p/L.length:0}}
const pc=s=>Math.round(s.p*100);
const bar=s=>{const w=i=>s.t?(s.c[i]/s.t*100).toFixed(2):0;return `<i class="b3" style="width:${w(3)}%"></i><i class="b2" style="width:${w(2)}%"></i><i class="b1" style="width:${w(1)}%"></i>`};
const show=l=>(filter==="all"||(S[l.id]||0)==+filter)&&(!query||norm(l.n).includes(query));
const searching=()=>query||filter!=="all";
const docUrl=id=>`https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const txtUrl=id=>`https://docs.google.com/document/d/${encodeURIComponent(id)}/edit?usp=drive_link&rtpof=true&sd=true`;

// ---------- éléments ----------
const stBtn=id=>{const s=S[id]||0;return `<button class="st st${s}" data-id="${esc(id)}" aria-label="${esc(LABELS[s])}. Toucher pour changer"><span>${LABELS[s]}</span></button>`};
const links=(id,name)=>`<a href="${docUrl(id)}" target="_blank" rel="noopener">${esc(name)}</a><a class="alt" href="${txtUrl(id)}" target="_blank" rel="noopener" aria-label="Version texte continue de ${esc(name)}">Texte</a>`;
const course=l=>`<li>${stBtn(l.id)}${links(l.id,l.n)}</li>`;
const where=id=>{const c=BYID[id];return c?c.b:""};
const courseT=id=>{const c=BYID[id];return `<li>${stBtn(id)}<span class="cw"><span class="tagb" style="--bc:${COLORS[c.b]}">${c.b}</span>${links(id,c.n)}</span></li>`};
const boItem=id=>{const x=BO[id],done=!!B[id];const url=x.pdf?docUrl(id):docUrl(id);
  return `<li class="boi"><button class="bo${done?" done":""}" data-bo="${esc(id)}" aria-pressed="${done}">${done?"Fait":"À faire"}</button><span class="cw"><span class="tagb" style="--bc:${COLORS[x.b]}">${x.b}</span><a href="${url}" target="_blank" rel="noopener">${esc(x.b==="B7"?x.n:x.f+" · "+x.n)}</a></span></li>`};

// ---------- vues blocs ----------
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
  const bos=BESTOF.filter(x=>x.b===b.code&&(!query||norm(x.f+" "+x.n).includes(query))&&filter==="all");
  if(!inner&&!loose&&!bos.length)return "";
  const s=stats(b),ex=EXAMS.find(e=>e.b===b.code),j=diff(today(),ex.d);
  const bdone=BESTOF.filter(x=>x.b===b.code&&B[x.id]).length,btot=BESTOF.filter(x=>x.b===b.code).length;
  const bosH=bos.length?`<details class="lv1 bosec" data-k="bo-${b.code}"${searching()||openSet.has("bo-"+b.code)?" open":""}><summary><span class="t">Best of et exercices<small>${bdone}/${btot} faits</small></span><span class="p"></span></summary><div class="kids"><ul>${bos.map(x=>boItem(x.id)).join("")}</ul></div></details>`:"";
  return `<section class="bloc" style="--bc:${COLORS[b.code]}" data-b="${b.code}"><div class="bhead"><h2><b>${b.code}</b> · ${esc(b.title)}</h2><span class="p">${pc(s)} %</span><div class="bar">${bar(s)}</div><span class="n">Examen ${fmtShort(ex.d)}${j>=0?` · J-${j}`:""} · ${s.c[3]} maîtrisés · ${s.c[2]} appris · ${s.c[1]} lus · ${s.c[0]} à faire, sur ${s.t}</span></div>${inner}${loose?`<div class="loose">${loose}</div>`:""}${bosH}</section>`;
}

// ---------- vue jour ----------
function dayView(d){
  const p=PLAN[d],t=today(),isToday=d===T();
  const news=p.news,doneN=news.filter(id=>S[id]).length;
  const dueL=isToday?due(t):[],revDone=isToday?reviewedOn(t):0,revTot=dueL.length+revDone;
  const lateL=isToday?late(d):[];
  // avance / retard : on compare à ce qui était prévu AVANT aujourd'hui (la journée en cours ne compte pas encore)
  const plan=plannedUntil(add(d,-1)),okPlan=plan.filter(id=>S[id]).length;
  const ahead=Object.keys(S).filter(id=>BYID[id]).length-plan.length;
  const boL=[...p.bo];
  const kindLbl={off:"Jour off",buffer:"Rattrapage",conso:"Consolidation",eve:"Veille d'examen",exam:"Examen",work:"Première passe"}[p.kind];
  const ring=(v,tot,l)=>{const r=tot?v/tot:1;return `<div class="goal"><div class="ring" style="--r:${(r*100).toFixed(1)}"><span>${v}<small>/${tot}</small></span></div><div class="gl">${l}</div></div>`};
  const nav=`<div class="daynav"><button class="dn" data-go="${add(d,-1)}" ${d<=START?"disabled":""} aria-label="Jour précédent">‹</button><div class="dt"><div class="kind k-${p.kind}">${kindLbl}${isToday?" · aujourd'hui":""}</div><h2>${fmtDay(d)}</h2></div><button class="dn" data-go="${add(d,1)}" ${d>=END?"disabled":""} aria-label="Jour suivant">›</button></div>`;
  let h=`<div class="pane day">${nav}`;
  if(!isToday&&d!==T())h+=`<button class="back" data-go="${T()}">Revenir à aujourd'hui</button>`;
  h+=`<p class="dnote">${esc(p.note)}</p>`;
  if(p.labels.length)h+=`<p class="dlbl">${p.labels.map(esc).join(" · ")}</p>`;
  if(p.kind!=="off"&&p.kind!=="exam"){
    h+=`<div class="goals">${news.length?ring(doneN,news.length,"Nouveaux cours"):""}${isToday?ring(revDone,revTot,"Révisions"):""}${boL.length?ring(boL.filter(id=>B[id]).length,boL.length,"Best of"):""}</div>`;
  }
  if(isToday){
    const msg=!plan.length?"Premier jour du plan.":ahead>=0?(ahead===0?"Pile dans le plan.":`En avance de ${ahead} cours sur le plan.`):`En retard de ${-ahead} cours sur le plan.`;
    h+=`<p class="pace ${ahead<0?"bad":"good"}">${msg} <span>${plan.length?`${okPlan}/${plan.length} cours prévus avant aujourd'hui sont commencés.`:"L'avance ou le retard s'affichera ici à partir de demain."}</span></p>`;
  }
  if(lateL.length)h+=`<details class="dsec late"${openSet.has("late")?" open":""} data-k="late"><summary><span class="t">En retard<small>${lateL.length} cours</small></span><span class="p"></span></summary><ul>${lateL.map(courseT).join("")}</ul></details>`;
  if(news.length){
    h+=`<section class="dsec"><h3>Nouveaux cours <small>${doneN}/${news.length}</small></h3><p class="hint">Lis, écris tes questions, puis touche le tampon : Lu.</p>`;
    for(const c of SESS){const ids=news.filter(id=>BYID[id].b===c);if(!ids.length)continue;
      const dn=ids.filter(id=>S[id]).length,disc=[...new Set(ids.map(id=>DISC[id]))].filter(x=>x!=="2 cours").join(", ");
      h+=`<div class="sess" style="--bc:${COLORS[c]}"><h4><b>Session ${c}</b>${disc?` · ${esc(disc)}`:""}<small>${dn}/${ids.length}</small></h4><ul>${ids.map(courseT).join("")}</ul></div>`}
    h+=`</section>`;
  }
  if(isToday&&revTot)h+=`<section class="dsec"><h3>Révisions dues <small>${revDone}/${revTot}</small></h3><p class="hint">Réponds à tes questions, cours fermé, puis vérifie.</p>${dueL.length?`<ul>${dueL.map(id=>{const c=BYID[id],p=P[id];const lbl=["1er rappel (J+1)","2e rappel (J+7)","3e rappel (J+21)","Rappel"][Math.min(p.r,3)];return `<li class="rev"><span class="cw"><span class="tagb" style="--bc:${COLORS[c.b]}">${c.b}</span>${links(id,c.n)}<small class="rl">${lbl}${p.n<t?" · en retard":""}</small></span><span class="rb"><button class="ko" data-rv="${esc(id)}" data-ok="0">Raté</button><button class="ok" data-rv="${esc(id)}" data-ok="1">Réussi</button></span></li>`}).join("")}</ul>`:`<p class="empty">Toutes les révisions du jour sont faites.</p>`}</section>`;
  if(boL.length)h+=`<section class="dsec"><h3>Best of <small>${boL.filter(id=>B[id]).length}/${boL.length}</small></h3><ul>${boL.map(boItem).join("")}</ul></section>`;
  if(p.kind==="off")h+=`<p class="empty big">Repos.</p>`;
  if(p.kind==="exam")h+=`<p class="empty big">Bon courage pour ${p.x} !</p>`;
  return h+`</div>`;
}

// ---------- vue plan ----------
function planView(){
  const t=T();let h=`<div class="pane plan"><div class="phead"><h2>Le plan</h2><p>${fmtShort(START)} → ${fmtShort(END)} · touche un jour pour l'ouvrir</p></div><ol class="days">`;
  let lastMonth="";
  for(let d=START;d<=END;d=add(d,1)){
    const p=PLAN[d],m=parse(d).toLocaleDateString("fr-CH",{month:"long"});
    if(m!==lastMonth){h+=`<li class="month">${m}</li>`;lastMonth=m}
    const n=p.news.length,done=p.news.filter(id=>S[id]).length;
    const lbl=(p.kind==="buffer"?"Rattrapage · ":"")+(p.labels.length?p.labels.join(" · "):p.note.split(/[.:]/)[0]);
    const st=n?(done===n?"full":done?"part":d<t?"miss":""):"";
    h+=`<li><button class="pd k-${p.kind}${d===t?" now":""} ${st}" data-go="${d}"><span class="pdd">${fmtShort(d)}</span><span class="pdl">${esc(lbl)}</span><span class="pdn">${n?`${done}/${n}`:""}</span></button></li>`;
  }
  return h+`</ol></div>`;
}

// ---------- rendu ----------
function renderTabs(){
  const t=T(),p=PLAN[t];
  const items=[{id:"jour",code:"Aujourd'hui",sub:p.news.length?`${p.news.filter(id=>S[id]).length}/${p.news.length}`:"·",col:"var(--ink)"},{id:"plan",code:"Plan",sub:`J-${Math.max(0,diff(today(),EXAMS[0].d))}`,col:"var(--mute)"},{id:"tout",code:"Tout",sub:pc(stats({c:DATA}))+" %",col:"var(--red)"}]
    .concat(DATA.map(b=>({id:b.code.toLowerCase(),code:b.code,sub:pc(stats(b))+" %",col:COLORS[b.code]})));
  $("tabs").innerHTML=items.map(x=>`<button role="tab" data-t="${x.id}" aria-selected="${x.id===tab}" style="--tc:${x.col}">${x.code}<small>${x.sub}</small></button>`).join("");
}
function renderHead(){
  const s=stats({c:DATA});
  $("gpct").textContent=pc(s);
  $("gbar").innerHTML=bar(s);
  const cols=["var(--s0)","var(--s1)","var(--s2)","var(--s3)"];
  $("glegend").innerHTML=[3,2,1,0].map(i=>`<span><span class="dot" style="background:${cols[i]}"></span>${LABELS[i]} <b>${s.c[i]}</b></span>`).join("")+`<span>sur <b>${s.t}</b></span>`;
  const t=today();
  $("exams").innerHTML=EXAMS.map(e=>{const j=diff(t,e.d);return `<div class="ex${j<0?" past":""}" style="--bc:${COLORS[e.b]}"><b>${e.b}</b><span>${parse(e.d).toLocaleDateString("fr-CH",{day:"numeric",month:"short"})}</span><em>${j>0?"J-"+j:j===0?"Aujourd'hui":"Passé"}</em></div>`}).join("");
}
function render(){
  const valid=["jour","plan","tout",...DATA.map(b=>b.code.toLowerCase())];
  if(!valid.includes(tab))tab="jour";
  const courseView=!["jour","plan"].includes(tab);
  $("tools").hidden=!courseView;
  let h;
  if(tab==="jour")h=dayView(viewDay||T());
  else if(tab==="plan")h=planView();
  else{const blocs=tab==="tout"?DATA:DATA.filter(b=>b.code.toLowerCase()===tab);const x=blocs.map(bloc).join("");h=`<div class="pane">${x||'<p class="empty">Aucun cours ne correspond.</p>'}</div>`}
  $("main").innerHTML=h;
  renderTabs();renderHead();
  if(tab==="plan"){const n=$("main").querySelector(".pd.now");if(n&&!render.scrolled){render.scrolled=1;n.scrollIntoView({block:"center"})}}
}
// mise à jour légère dans les vues blocs (évite de refermer les dossiers)
function refresh(id,btn){
  if(tab==="jour"||tab==="plan"||filter!=="all"){render();return}
  const s=S[id]||0;
  btn.className="st st"+s;btn.innerHTML=`<span>${LABELS[s]}</span>`;btn.setAttribute("aria-label",`${LABELS[s]}. Toucher pour changer`);
  let d=btn.closest("details");
  while(d){const n=find(d.dataset.k);if(n){const st=stats(n),sm=d.firstElementChild;sm.querySelector(".bar").innerHTML=bar(st);sm.querySelector(".p").textContent=pc(st)+" %"}d=d.parentElement.closest("details")}
  const sec=btn.closest(".bloc");
  if(sec){const b=blocOf(sec.dataset.b),st=stats(b),hd=sec.querySelector(".bhead");hd.querySelector(".p").textContent=pc(st)+" %";hd.querySelector(".bar").innerHTML=bar(st)}
  renderTabs();renderHead();
}
const find=(k,l=DATA)=>{for(const n of l){if(!n.c)continue;if(n.k===k)return n;const r=find(k,n.c);if(r)return r}return null};

// ---------- toast ----------
let tt;
function toast(msg){$("tmsg").textContent=msg;$("toast").hidden=false;clearTimeout(tt);tt=setTimeout(()=>{$("toast").hidden=true},4000)}

// ---------- événements ----------
$("main").addEventListener("click",e=>{
  const st=e.target.closest("button.st");
  if(st){const id=st.dataset.id,next=stamp(id);refresh(id,st);if(navigator.vibrate)navigator.vibrate(8);toast(`${LABELS[next]} · ${BYID[id].n}`);return}
  const rv=e.target.closest("button[data-rv]");
  if(rv){const id=rv.dataset.rv,ok=rv.dataset.ok==="1";review(id,ok);render();toast(ok?`Réussi · ${BYID[id].n} → ${LABELS[S[id]]}`:`Raté · à revoir demain : ${BYID[id].n}`);return}
  const b=e.target.closest("button[data-bo]");
  if(b){const id=b.dataset.bo;toggleBO(id);render();toast(`${B[id]?"Fait":"À faire"} · ${BO[id].b} ${BO[id].f!==BO[id].b?BO[id].f+" · ":""}${BO[id].n}`);return}
  const g=e.target.closest("[data-go]");
  if(g){viewDay=g.dataset.go===T()?null:g.dataset.go;if(tab!=="jour"){tab="jour";history.replaceState(null,"",location.pathname)}render();window.scrollTo({top:$("tabs").offsetTop-4});return}
});
$("undo").addEventListener("click",()=>{
  const h=undo();if(!h){$("toast").hidden=true;return}
  render();
  hist.length?toast("Annulé"):($("toast").hidden=true);
});
$("main").addEventListener("toggle",e=>{
  const d=e.target;if(!d.dataset||!d.dataset.k||searching())return;
  d.open?openSet.add(d.dataset.k):openSet.delete(d.dataset.k);storeOpen();
},true);
$("tabs").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  tab=b.dataset.t;viewDay=null;render.scrolled=0;history.replaceState(null,"",tab==="jour"?location.pathname:"#"+tab);
  render();
  const top=$("tabs").offsetTop-4;if(scrollY>top)scrollTo({top});
});
addEventListener("hashchange",()=>{tab=hash();render()});
$("filt").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  filter=b.dataset.f;for(const x of e.currentTarget.children)x.setAttribute("aria-pressed",x===b);render();
});
let qt;$("q").addEventListener("input",e=>{clearTimeout(qt);qt=setTimeout(()=>{query=norm(e.target.value.trim());render()},120)});
// au retour dans l'app (le lendemain par ex.), on recalcule la journée
document.addEventListener("visibilitychange",()=>{if(!document.hidden)render()});

// ---------- sauvegarde par code ----------
const note=m=>{$("bnote").textContent=m};
$("copy").addEventListener("click",async()=>{
  const code="BMED3:"+btoa(unescape(encodeURIComponent(JSON.stringify({v:2,S,P,B}))));
  try{await navigator.clipboard.writeText(code);note(`Code copié (${Object.keys(S).length} cours notés). Colle-le dans tes notes.`)}
  catch(e){$("imp").hidden=false;$("impt").value=code;$("impt").select();note("Copie automatique refusée : le code est dans le champ ci-dessus, copie-le à la main.")}
});
$("showimp").addEventListener("click",()=>{$("imp").hidden=!$("imp").hidden;if(!$("imp").hidden)$("impt").focus()});
$("doimp").addEventListener("click",()=>{
  const v=$("impt").value.trim().replace(/^BMED3:/,"");
  try{
    let o=JSON.parse(decodeURIComponent(escape(atob(v))));
    if(typeof o!=="object"||!o||Array.isArray(o))throw 0;
    if(o.v!==2)o={S:o,P:{},B:{}};          // ancien code : statuts seuls
    const cS={};for(const[k,x]of Object.entries(o.S||{}))if([1,2,3].includes(x))cS[k]=x;
    const cP={};for(const[k,x]of Object.entries(o.P||{}))if(x&&typeof x==="object")cP[k]={l:String(x.l||today()),r:Math.max(0,Math.min(3,+x.r||0)),n:x.n?String(x.n):null,h:x.h?String(x.h):undefined};
    const cB={};for(const[k,x]of Object.entries(o.B||{}))if(BO[k])cB[k]=String(x);
    S=cS;P=cP;B=cB;save();render();$("impt").value="";$("imp").hidden=true;
    note(`Progression restaurée : ${Object.keys(S).length} cours notés.`);
  }catch(e){note("Ce code n'est pas valide.")}
});

// cours déjà notés avant la v1.1 : on leur donne un calendrier de révision à partir d'aujourd'hui
for(const id of Object.keys(S))if(BYID[id]&&!P[id])P[id]={l:today(),r:S[id]>=3?2:S[id]>=2?1:0,n:add(today(),S[id]>=3?14:S[id]>=2?6:1)};
save();
render();

// pas de zoom au pincement (Safari iOS ignore user-scalable=no) ; le double tap est coupé par touch-action:manipulation
for(const ev of ["gesturestart","gesturechange","gestureend"])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchmove",e=>{if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false});

if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
}
