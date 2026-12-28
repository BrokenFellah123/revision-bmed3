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
const DAY_START_H=5;                                   // la journée commence à 5 h du matin, pas à minuit
const today=()=>ymd(new Date(Date.now()-DAY_START_H*3600e3));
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
// Première passe mélangée (B3, B2, B1, B7 chaque jour) jusqu'au 1er janvier (décalée après la pause du 28), recalculée chaque jour
// selon ce qui est vraiment fait. Révisions rapprochées : J+1, puis +3 jours (au plus tard le 1er janvier),
// puis +6, puis entretien. Objectif : le 1er janvier, tout lu et révisé 2 fois.
const II="Immunologie et immunopathologie";
const ORDER={
  B3:[[II,"Allergologie"],[II,"Hématologie"],[II,"Immunodéficience, auto-inflammatoire et auto-immunité"],[II,"Immunothérapie et vaccination"],[II,"Transplantation"],["Maladies infectieuses"],["Immunopathologie"],["Microbiologie"],["Pharmacologie"],["Raisonnement clinique intégré"]],
  B2:[["Chirurgie viscérale"],["Gastro-entérologie et hépatologie"],["Néphrologie"],["Pathologie"],["Urologie"],["Pharmacologie"],["Radiologie"],["Résolution de cas clinique"]],
  B1:[["Douleur thoracique"],["Palpitations et syncope"],["Dyspnée"],["Investigations"],["Toux, fièvre et hémoptysies"],["Raisonnement clinique intégré B3.1"]],
  B7:null
};
const SESS=["B3","B2","B1","B7"];
const START="2026-12-16",END="2027-02-05",READ_END="2027-01-01",GOAL="2027-01-01";
const MIN_READ=30,MIN_REV=6;                     // minutes estimées par lecture et par révision
const OFF=new Set();                              // plus aucun jour de pause complet
const LIGHT={"2026-12-25":0.5,"2026-12-28":0};                    // jours allégés : part des lectures (1 = journée normale)
const WD=d=>LIGHT[d]??1;
const RDAYS=[];for(let d=START;d<=READ_END;d=add(d,1))if(!OFF.has(d))RDAYS.push(d);
const ODAYS=["2027-01-02","2027-01-03","2027-01-04"];   // débordement si la première passe n'est pas finie
const DISC={},SEQ={};
for(const code of SESS){
  const ids=[];
  if(ORDER[code])for(const p of ORDER[code]){const n=at(code,...p);for(const l of leaves(n)){ids.push(l.id);DISC[l.id]=p[p.length-1].replace(/,.*$/,"")}}
  else for(const l of leaves(blocOf(code))){ids.push(l.id);DISC[l.id]=""}
  SEQ[code]=ids;
}
const bo=(b,re)=>BESTOF.filter(x=>x.b===b&&re.test(x.n)).map(x=>x.id);
const NOTES={
  "2026-12-25":{kind:"light",note:"Demi-journée : environ moitié moins de cours à lire que d'habitude, plus les révisions dues. Le reste de la journée est libre."},
  "2026-12-28":{kind:"off",note:"Pause. Aucun cours à lire aujourd'hui : ceux qui étaient prévus sont répartis jusqu'au 1er janvier. Ce soir, quelques révisions faciles seulement si tu en as envie, sinon rien. Couche-toi avant minuit."},
  "2026-12-31":{kind:"work",note:"Première passe : les cours du jour (mêmes sessions B3, B2, B1, B7), puis les révisions dues."},
  "2027-01-01":{kind:"work",note:"Dernier jour de la première passe : les derniers cours, puis les révisions dues. Ce soir, chaque cours devrait être lu."},
  "2027-01-13":{kind:"buffer",note:"Marge : termine ce qui est en retard ou les Best of pas encore faits. Sinon, retravaille les cours encore jaunes ou orange."},
  "2027-01-14":{kind:"conso",note:"B7 · Best of, Best of Examen et Exercices en conditions d'examen. Plus les révisions dues.",bo:bo("B7",/./)},
  "2027-01-15":{kind:"conso",note:"B7 · Suite des Best of et des exercices. Note les cours où tu bloques. Plus les révisions dues.",bo:bo("B7",/./)},
  "2027-01-16":{kind:"conso",note:"B7 · Retravaille tous les cours qui ne sont pas verts. Plus les révisions dues."},
  "2027-01-17":{kind:"conso",note:"B7 · Retravaille tous les cours qui ne sont pas verts. Plus les révisions dues."},
  "2027-01-18":{kind:"buffer",note:"Marge : B1 si tu as du retard, sinon refais les exercices de B7."},
  "2027-01-19":{kind:"eve",note:"Veille d'examen B7 : journée légère. Relis tes questions, couche-toi tôt."},
  "2027-01-20":{kind:"exam",note:"Examen B7. Ce soir : repos.",x:"B7"},
  "2027-01-21":{kind:"conso",note:"B1 · Best of Examen en entier, chronométré, en conditions réelles. Plus 45 min de B2.",bo:bo("B1",/Examen/)},
  "2027-01-22":{kind:"conso",note:"B1 · Retravaille les cours où tu as raté des questions, puis les vignettes. Plus 45 min de B2."},
  "2027-01-23":{kind:"conso",note:"B1 · Suite des cours ratés et des cours pas encore verts. Plus 45 min de B2."},
  "2027-01-24":{kind:"eve",note:"Veille d'examen B1 : relecture légère, rien de nouveau. Couche-toi tôt."},
  "2027-01-25":{kind:"exam",note:"Examen B1. Ce soir : repos.",x:"B1"},
  "2027-01-26":{kind:"conso",note:"B2 · Best of Examen en entier, chronométré. Plus 45 min de B3.",bo:bo("B2",/Examen/)},
  "2027-01-27":{kind:"conso",note:"B2 · Retravaille les cours ratés. Plus 45 min de B3."},
  "2027-01-28":{kind:"conso",note:"B2 · Cours ratés et cours pas encore verts. Plus 45 min de B3."},
  "2027-01-29":{kind:"conso",note:"B2 · Cours pas encore verts. Plus 45 min de B3."},
  "2027-01-30":{kind:"conso",note:"B2 · Dernier tour sur les points faibles. Plus 45 min de B3."},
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
const DAY={};
for(let d=START;d<=END;d=add(d,1))DAY[d]=Object.assign({kind:"work",note:"Par sessions : B3 le matin, B2 en fin de matinée, B1 en début d'après-midi, puis B7. Révisions dues en fin de journée. Écris tes questions à la fin de chaque cours.",bo:[]},NOTES[d]||{});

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
// prochaine révision après une révision réussie (r = nombre de révisions réussies)
function nextAfter(r,t){
  let n;
  if(r<=1){n=add(t,3);if(t<GOAL&&n>GOAL)n=GOAL;if(n<=t)n=add(t,1)}
  else n=add(t,r===2?14:21);  // 3e révision 14 jours après la 2e (donc en janvier), puis tous les 21 jours
  return OFF.has(n)?add(n,1):n;            // jamais de révision un jour off
}
const offSkip=n=>OFF.has(n)?add(n,1):n;
function snap(id){hist.push({id,s:S[id]||0,p:P[id]?{...P[id]}:null,b:B[id]||null});if(hist.length>100)hist.shift()}
function setS(id,v){if(v)S[id]=v;else delete S[id]}
// toucher le tampon : couleur suivante. C'est toi qui décides de la couleur.
// Une fois un cours lu, le tampon tourne Lu → Appris → Maîtrisé → Lu, sans effacer son calendrier de révisions ;
// il ne repasse à « À faire » que le jour même de la lecture (pour corriger un mauvais clic).
function stamp(id){
  snap(id);const t=today(),p=P[id],cur=S[id]||0;
  let next=(cur+1)%4;
  if(next===0&&p&&!(p.l===t&&p.r===0))next=1;
  setS(id,next);
  if(next===0)delete P[id];
  else if(!P[id])P[id]={l:t,r:0,n:offSkip(add(t,1))};
  save();return next;
}
// révision faite : on la valide, la suivante est programmée. Le test est facultatif :
// « réussi » monte la couleur d'un cran, « raté » est seulement noté, sans rien baisser.
function review(id,test){
  snap(id);const t=today(),p=P[id]||(P[id]={l:t,r:0,n:t});
  p.h=t;p.r=Math.min(6,p.r+1);p.n=nextAfter(p.r,t);
  if(test)p.t=test;else delete p.t;
  if(test==="ok")setS(id,Math.min(3,(S[id]||1)+1));
  else if(!S[id])setS(id,1);
  save();
}
const TESTSEL={};          // test choisi (facultatif) pour chaque révision avant de valider
function toggleBO(id){snap(id);if(B[id])delete B[id];else B[id]=today();save()}
function undo(){
  const h=hist.pop();if(!h)return null;
  if(BO[h.id]){if(h.b)B[h.id]=h.b;else delete B[h.id]}
  else{setS(h.id,h.s);if(h.p)P[h.id]=h.p;else delete P[h.id]}
  save();return h;
}
const due=t=>Object.entries(P).filter(([id,p])=>BYID[id]&&p.n&&p.n<=t&&p.h!==t).map(([id])=>id).sort((a,b)=>P[a].n<P[b].n?-1:1);
const reviewedOn=t=>Object.entries(P).filter(([id,p])=>BYID[id]&&p.h===t).length;
// limite de révisions par jour : priorité à l'examen le plus proche, puis aux couleurs les plus faibles, puis au plus ancien
const CAP=15;
const EXORD=Object.fromEntries(EXAMS.map((e,i)=>[e.b,i]));
const byOld=(a,b)=>(P[a].n<P[b].n?-1:P[a].n>P[b].n?1:0)||(P[a].l<P[b].l?-1:P[a].l>P[b].l?1:0);
// jusqu'au 1er janvier : la plus ancienne d'abord ; ensuite : examen le plus proche, puis couleur, puis la plus ancienne
const prio=(a,b)=>today()<=GOAL?byOld(a,b):(EXORD[BYID[a].b]-EXORD[BYID[b].b])||((S[a]||1)-(S[b]||1))||byOld(a,b);
function dueToday(t){const all=due(t).sort(prio),room=Math.max(0,CAP-reviewedOn(t)),k=Math.min(room,all.length);return {shown:all.slice(0,k),extra:all.slice(k),later:all.length-k}}
let extraOpen=false;
document.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("extra"))extraOpen=e.target.open},true);
const revItem=id=>{const t=today();const c=BYID[id],q=P[id];const lbl=q.r===0?"1re révision":q.r===1?"2e révision":q.r===2?"3e révision":"Entretien";return `<li class="rev"><span class="cw"><span class="tagb" style="--bc:${COLORS[c.b]}">${c.b}</span>${links(id,c.n)}<small class="rl">${lbl}${q.n<t?" · en retard":""}</small></span><span class="rb"><span class="tst" role="group" aria-label="Test (facultatif)"><span class="tl">Test</span><button class="tb${TESTSEL[id]==="ok"?" on":""}" data-test="ok" data-id="${esc(id)}" aria-pressed="${TESTSEL[id]==="ok"}">Réussi</button><button class="tb${TESTSEL[id]==="ko"?" on ko":""}" data-test="ko" data-id="${esc(id)}" aria-pressed="${TESTSEL[id]==="ko"}">Raté</button></span><button class="ok" data-rv="${esc(id)}">Révision faite</button></span></li>`};


// ---------- lectures du jour : figées à la première ouverture de la journée ----------
let FROZEN=load(KEY+"-days",{});
const storeFrozen=()=>{try{localStorage.setItem(KEY+"-days",JSON.stringify(FROZEN))}catch(e){}};
const readDaysFrom=d=>{const r=RDAYS.filter(x=>x>=d);return r.length?r:ODAYS.filter(x=>x>=d)};
// répartit les cours restants de chaque bloc sur les jours restants ; renvoie la part du premier jour
function share(rem,days){const tw=days.reduce((a,d)=>a+WD(d),0),f=WD(days[0])/tw,o=[];for(const c of SESS){const k=Math.ceil(rem[c].length*f);o.push(...rem[c].slice(0,k))}return o}
const remaining=(excl=new Set())=>{const r={};for(const c of SESS)r[c]=SEQ[c].filter(id=>!S[id]&&!excl.has(id));return r};
const readOn=d=>Object.entries(P).filter(([id,p])=>BYID[id]&&p.l===d).map(([id])=>id);
function listFor(d){
  const t=today();
  if(d<t)return FROZEN[d]?[...new Set([...FROZEN[d],...readOn(d)])]:readOn(d);
  if(d===t){
    if(!FROZEN[d]){const days=readDaysFrom(d);FROZEN[d]=days[0]===d?[...readOn(d),...share(remaining(),days)]:readOn(d);storeFrozen()}
    return [...new Set([...FROZEN[d],...readOn(d)])];
  }
  return projection().reads[d]||[];
}
// projection des jours à venir : lectures restantes réparties + révisions prévues si tout est réussi
let projCache=null;
function projection(){
  if(projCache)return projCache;
  const t=today(),todayL=listFor(t),excl=new Set(todayL);
  const rem=remaining(excl),reads={},revs={};
  for(const d of [...RDAYS,...ODAYS].filter(x=>x>t)){
    if(ODAYS.includes(d)&&!SESS.some(c=>rem[c].length))break;
    const days=readDaysFrom(d);if(days[0]!==d)continue;
    const part=share(rem,days);reads[d]=part;for(const c of SESS)rem[c]=rem[c].filter(id=>!part.includes(id));
  }
  const sim=(n,r)=>{for(let i=0;i<8&&n&&n<=END;i++){if(n>t)revs[n]=(revs[n]||0)+1;r++;n=nextAfter(r,n)}};
  for(const[id,p]of Object.entries(P))if(BYID[id]&&p.n)sim(p.h===t&&p.n>t?p.n:(p.n<=t?add(t,0):p.n),p.r);
  for(const id of todayL)if(!S[id])sim(offSkip(add(t,1)),0);
  for(const[d,ids]of Object.entries(reads))for(const id of ids)sim(offSkip(add(d,1)),0);
  // limite quotidienne : le surplus glisse au jour suivant
  let carry=Math.max(0,due(t).length+reviewedOn(t)-CAP);const capped={};
  for(const d of Object.keys(revs).sort()){const load=carry+revs[d];capped[d]=Math.min(CAP,load);carry=load-capped[d]}
  return projCache={reads,revs:capped,rawRevs:revs};
}
const est=(r,v)=>{const m=r*MIN_READ+v*MIN_REV;return `${Math.floor(m/60)} h ${pad(m%60)}`};

// ---------- annuler tout aujourd'hui : photo de l'état au début de la journée ----------
const KEYSNAP=KEY+"-matin";
function takeSnap(){
  const t=today(),old=load(KEYSNAP,null);if(old&&old.date===t)return;
  const cS=JSON.parse(JSON.stringify(S)),cP=JSON.parse(JSON.stringify(P)),cB=JSON.parse(JSON.stringify(B));
  if(t==="2026-12-17"){
    // ce soir-là, la photo est prise après coup : on la remet dans l'état du matin
    // (révisions du jour annulées, cours remis à zéro par le tampon redevenus « lus hier »)
    for(const[id,p]of Object.entries(cP)){if(!BYID[id])continue;
      if(p.h===t){
        if(p.u){p.r=p.u.r;p.n=p.u.n;cS[id]=p.u.s;if(p.u.h)p.h=p.u.h;else delete p.h;delete p.u}
        else{p.r=Math.max(0,p.r-1);p.n=t;cS[id]=p.r>=2?3:p.r>=1?2:1;delete p.h}
        if(p.n>t)p.n=t;
      }else if(p.l===t&&p.r===0&&!(FROZEN[t]||[]).includes(id)){p.l=add(t,-1);p.n=t;cS[id]=1}
      delete p.u;
    }
  }
  try{localStorage.setItem(KEYSNAP,JSON.stringify({date:t,S:cS,P:cP,B:cB}))}catch(e){}
}
function fix143(PP){for(const p of Object.values(PP)){if(p&&p.r===2&&p.n&&p.h){const n2=nextAfter(2,p.h);if(n2>p.n)p.n=n2}}}
function restoreSnap(){
  const sn=load(KEYSNAP,null);if(!sn||sn.date!==today())return false;
  S=sn.S;P=sn.P;B=sn.B;fix143(P);hist.length=0;save();return true;
}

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
  const p=DAY[d],t=today(),isToday=d===T();
  const news=listFor(d),doneN=news.filter(id=>S[id]).length;
  const DT=isToday?dueToday(t):{shown:[],later:0},dueL=DT.shown,revDone=isToday?reviewedOn(t):0,revTot=dueL.length+revDone;
  const projRev=!isToday&&d>t?(projection().revs[d]||0):0;
  const boL=p.bo||[];
  const kindLbl={off:"Jour off",light:"Demi-journée",buffer:"Marge",conso:"Consolidation",eve:"Veille d'examen",exam:"Examen",work:"Première passe",rev:"Révisions"}[p.kind];
  const ring=(v,tot,l)=>{const r=tot?v/tot:1;return `<div class="goal"><div class="ring" style="--r:${(r*100).toFixed(1)}"><span>${v}<small>/${tot}</small></span></div><div class="gl">${l}</div></div>`};
  let h=`<div class="pane day"><div class="daynav"><button class="dn" data-go="${add(d,-1)}" ${d<=START?"disabled":""} aria-label="Jour précédent">‹</button><div class="dt"><div class="kind k-${p.kind}">${kindLbl}${isToday?" · aujourd'hui":d<t?" · passé":" · prévision"}</div><h2>${fmtDay(d)}</h2></div><button class="dn" data-go="${add(d,1)}" ${d>=END?"disabled":""} aria-label="Jour suivant">›</button></div>`;
  if(d!==T())h+=`<button class="back" data-go="${T()}">Revenir à aujourd'hui</button>`;
  h+=`<p class="dnote">${esc(p.note)}</p>`;
  if(p.kind!=="off"&&p.kind!=="exam"){
    h+=`<div class="goals">${news.length?ring(doneN,news.length,"Lectures"):""}${isToday&&revTot?ring(revDone,revTot,"Révisions"):""}${boL.length?ring(boL.filter(id=>B[id]).length,boL.length,"Best of"):""}</div>`;
    const nr=isToday?news.length:news.length,nv=isToday?revTot:projRev;
    if(d>=t&&(nr||nv))h+=`<p class="load">Charge ${isToday?"du jour":"prévue"} : ≈ ${est(nr,nv)} <span>${nr} lecture${nr>1?"s":""} × ${MIN_READ} min + ${nv} révision${nv>1?"s":""} × ${MIN_REV} min</span></p>`;
    if(isToday&&nr*MIN_READ+nv*MIN_REV>660)h+=`<p class="pace bad">Plus de 11 h prévues aujourd'hui. Si ça dure 2 jours, on décale l'objectif vers le 3 janvier.</p>`;
  }
  if(isToday&&d<=GOAL)h+=goalBox(d);
  if(news.length){
    h+=`<section class="dsec"><h3>Lectures <small>${doneN}/${news.length}</small></h3><p class="hint">${d<t?"Cours lus ce jour-là.":d>t?"Prévision : la liste se fixe le matin du jour même, selon ce que tu auras fait.":"Lis, écris tes questions, puis touche le tampon : Lu."}</p>`;
    for(const c of SESS){const ids=news.filter(id=>BYID[id].b===c);if(!ids.length)continue;
      const dn=ids.filter(id=>S[id]).length,disc=[...new Set(ids.map(id=>DISC[id]))].filter(Boolean).join(", ");
      h+=`<div class="sess" style="--bc:${COLORS[c]}"><h4><b>Session ${c}</b>${disc?` · ${esc(disc)}`:""}<small>${dn}/${ids.length}</small></h4><ul>${ids.map(courseT).join("")}</ul></div>`}
    h+=`</section>`;
  }
  if(isToday&&revTot)h+=`<section class="dsec"><h3>Révisions <small>${revDone}/${revTot}</small></h3><p class="hint">${DT.later?`<b>${DT.later} révision${DT.later>1?"s":""} reportée${DT.later>1?"s":""}</b>, à retrouver dans « À rattraper » en bas (limite de ${CAP} par jour, ${t<=GOAL?"les plus anciennes d'abord":"examen le plus proche d'abord, puis les cours en jaune"}). `:""}Révise le cours de mémoire puis vérifie, 5 minutes, puis touche « Révision faite ». Si tu t'es testé avant, indique le résultat : un test réussi fait monter la couleur d'un cran. La couleur, tu peux aussi la changer toi-même avec le tampon.</p>${dueL.length?`<ul>${dueL.map(revItem).join("")}</ul>`:`<p class="empty">Les ${CAP} révisions du jour sont faites.${DT.extra.length?" Si tu as encore de l'énergie, pioche dans « À rattraper » ci-dessous.":""}</p>`}${DT.extra.length?`<details class="extra" ${extraOpen?"open":""}><summary><span class="t">À rattraper</span><span class="p">${DT.extra.length}</span></summary><p class="hint">Révisions en retard ou reportées, les plus anciennes en premier. En bonus, une fois les ${CAP} du jour faites : chaque révision faite ici sort de la liste.</p><ul>${DT.extra.map(revItem).join("")}</ul></details>`:""}</section>`;
  if(!isToday&&d>t&&projRev)h+=`<section class="dsec"><h3>Révisions <small>≈ ${projRev}</small></h3><p class="hint">Estimation si tes révisions d'ici là sont réussies.</p></section>`;
  if(boL.length)h+=`<section class="dsec"><h3>Best of <small>${boL.filter(id=>B[id]).length}/${boL.length}</small></h3><ul>${boL.map(boItem).join("")}</ul></section>`;
  if(isToday)h+=`<button class="resetbtn" id="resetday">Annuler tout ce que j'ai fait aujourd'hui</button>`;
  if(p.kind==="off")h+=`<p class="empty big">Repos.</p>`;
  if(p.kind==="exam")h+=`<p class="empty big">Bon courage pour ${p.x} !</p>`;
  return h+`</div>`;
}
function goalBox(d){
  const ids=Object.keys(BYID),tot=ids.length;
  const lus=ids.filter(id=>S[id]).length,r1=ids.filter(id=>P[id]&&P[id].r>=1).length,r2=ids.filter(id=>P[id]&&P[id].r>=2).length;
  const left=tot-lus,todayLeft=listFor(d).filter(id=>!S[id]).length,after=left-todayLeft,days=RDAYS.filter(x=>x>d).length;
  const per=days?Math.ceil(after/days):after;
  const w=v=>(v/tot*100).toFixed(1);
  return `<div class="goalbox"><h3>Objectif 1er janvier</h3><p class="gsub">Chaque cours lu. Les derniers lus seront révisés 2 fois dans les premiers jours de janvier.</p>
  <div class="gb"><span>Lus</span><div class="bar"><i class="b1" style="width:${w(lus)}%"></i></div><b>${lus}/${tot}</b></div>
  <div class="gb"><span>Révisés 1 fois</span><div class="bar"><i class="b2" style="width:${w(r1)}%"></i></div><b>${r1}/${tot}</b></div>
  <div class="gb"><span>Révisés 2 fois</span><div class="bar"><i class="b3" style="width:${w(r2)}%"></i></div><b>${r2}/${tot}</b></div>
  <p class="gsub">${!left?"Tous les cours sont lus !":`Il reste ${left} cours à lire${todayLeft?`, dont ${todayLeft} aujourd'hui`:""}.${after?(days?` Ensuite : ${after} cours en ${days} jour${days>1?"s":""}, soit ${per} par jour.`:` ${after} débordent sur le 2 au 4 janvier.`):""}`}${per>18&&days?" Rythme très élevé : parles-en pour décaler l'objectif.":""}</p></div>`;
}

// ---------- vue plan ----------
function planView(){
  const t=T(),pr=projection();let h=`<div class="pane plan"><div class="phead"><h2>Le plan</h2><p>Recalculé chaque jour selon ce que tu as fait · touche un jour pour l'ouvrir</p></div><ol class="days">`;
  let lastMonth="";
  for(let d=START;d<=END;d=add(d,1)){
    const p=DAY[d],m=parse(d).toLocaleDateString("fr-CH",{month:"long"});
    if(m!==lastMonth){h+=`<li class="month">${m}</li>`;lastMonth=m}
    const L=listFor(d),n=L.length,done=L.filter(id=>S[id]).length;
    const v=d>t?(pr.revs[d]||0):d===t?Math.min(CAP,due(t).length+reviewedOn(t)):0;
    const by=SESS.map(c=>{const k=L.filter(id=>BYID[id].b===c).length;return k?`${c} ${k}`:""}).filter(Boolean).join(" · ");
    const lbl=by||p.note.split(/[.:]/)[0];
    const st=d<t?(n?"full":p.kind==="work"?"miss":""):d===t&&n?(done===n?"full":done?"part":""):"";
    const nums=d>=t&&(n||v)?`${n?`${d===t?done+"/":""}${n} lect.`:""}${n&&v?" · ":""}${v?`${v} rév.`:""}<br><em>≈ ${est(n,v)}</em>`:d<t&&n?`${n} lus`:"";
    h+=`<li><button class="pd k-${p.kind}${d===t?" now":""} ${st}" data-go="${d}"><span class="pdd">${fmtShort(d)}</span><span class="pdl">${esc(lbl)}</span><span class="pdn">${nums}</span></button></li>`;
  }
  return h+`</ol></div>`;
}

// ---------- rendu ----------
function renderTabs(){
  const t=T(),L=listFor(t);
  const items=[{id:"jour",code:"Aujourd'hui",sub:L.length?`${L.filter(id=>S[id]).length}/${L.length}`:"·",col:"var(--ink)"},{id:"plan",code:"Plan",sub:`J-${Math.max(0,diff(today(),EXAMS[0].d))}`,col:"var(--mute)"},{id:"tout",code:"Tout",sub:pc(stats({c:DATA}))+" %",col:"var(--red)"}]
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
  projCache=null;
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
  const tb=e.target.closest("button[data-test]");
  if(tb){const id=tb.dataset.id,v=tb.dataset.test;TESTSEL[id]=TESTSEL[id]===v?null:v;render();return}
  if(rv){const id=rv.dataset.rv,test=TESTSEL[id]||null;delete TESTSEL[id];review(id,test);render();
    const nx=P[id].n?fmtShort(P[id].n):"";
    toast(`Révision faite${test==="ok"?" · test réussi → "+LABELS[S[id]]:test==="ko"?" · test raté":""}${nx?" · prochaine "+nx:""}`);return}
  const b=e.target.closest("button[data-bo]");
  if(b){const id=b.dataset.bo;toggleBO(id);render();toast(`${B[id]?"Fait":"À faire"} · ${BO[id].b} ${BO[id].f!==BO[id].b?BO[id].f+" · ":""}${BO[id].n}`);return}
  const rs=e.target.closest("#resetday");
  if(rs){if(!rs.dataset.sure){rs.dataset.sure="1";rs.classList.add("sure");rs.textContent="Sûr ? Touche encore pour tout remettre comme ce matin";return}
    const ok=restoreSnap();render();toast(ok?"Journée remise comme ce matin":"Rien à annuler");return}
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
let lastDay=today();
document.addEventListener("visibilitychange",()=>{if(!document.hidden){takeSnap();render();lastDay=today()}});
setInterval(()=>{if(today()!==lastDay){lastDay=today();takeSnap();render()}},60000);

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
    const cP={};for(const[k,x]of Object.entries(o.P||{}))if(x&&typeof x==="object")cP[k]={l:String(x.l||today()),r:Math.max(0,Math.min(6,+x.r||0)),n:x.n?String(x.n):null,h:x.h?String(x.h):undefined};
    const cB={};for(const[k,x]of Object.entries(o.B||{}))if(BO[k])cB[k]=String(x);
    S=cS;P=cP;B=cB;save();render();$("impt").value="";$("imp").hidden=true;
    note(`Progression restaurée : ${Object.keys(S).length} cours notés.`);
  }catch(e){note("Ce code n'est pas valide.")}
});

// v1.3 : rapprocher les révisions déjà programmées selon le nouveau rythme
if(!load(KEY+"-v13",false)){if(!FROZEN[today()]){FROZEN[today()]=readOn(today());storeFrozen()}  // jour de la mise à jour : on n'ajoute pas de cours en fin de journée
  for(const p of Object.values(P)){if(!p||!p.n)continue;const base=p.h||p.l;const n2=p.r===0?add(p.l,1):nextAfter(p.r,base);if(n2<p.n)p.n=n2}try{localStorage.setItem(KEY+"-v13","true")}catch(e){}}
// cours notés sans calendrier de révision (avant la v1.1) : on leur en donne un à partir d'aujourd'hui
for(const id of Object.keys(S))if(BYID[id]&&!P[id])P[id]={l:today(),r:S[id]>=3?2:S[id]>=2?1:0,n:S[id]>=2?nextAfter(S[id]>=3?2:1,today()):add(today(),1)};
{const t=today();let ch=false;
 for(const p of Object.values(P)){if(!p)continue;if(p.l>t){p.l=t;ch=true}if(p.h&&p.h>t){p.h=t;ch=true}}
 for(const k of Object.keys(FROZEN))if(k>t){delete FROZEN[k];ch=true}
 if(ch)storeFrozen();
 const sn=load(KEYSNAP,null);if(sn&&sn.date>t)try{localStorage.removeItem(KEYSNAP)}catch(e){}}
// v1.4.6 : pause du 28 décembre — on vide la liste de lectures déjà figée ce jour-là (on garde les cours déjà notés)
if(!load(KEY+"-v146",false)){if(today()==="2026-12-28"&&FROZEN["2026-12-28"]){FROZEN["2026-12-28"]=readOn("2026-12-28");storeFrozen()}try{localStorage.setItem(KEY+"-v146","true")}catch(e){}}
// v1.4.3 : la 3e révision repasse à 14 jours après la 2e ; on repousse celles déjà programmées à 5 jours
if(!load(KEY+"-v143",false)){fix143(P);try{localStorage.setItem(KEY+"-v143","true");localStorage.setItem(KEY+"-v141","true")}catch(e){}}
if(!load(KEY+"-v141",false)){for(const p of Object.values(P)){if(p&&p.r===2&&p.n&&p.h){const n2=nextAfter(2,p.h);if(n2<p.n)p.n=n2}}try{localStorage.setItem(KEY+"-v141","true")}catch(e){}}
save();
takeSnap();
render();

// pas de zoom au pincement (Safari iOS ignore user-scalable=no) ; le double tap est coupé par touch-action:manipulation
for(const ev of ["gesturestart","gesturechange","gestureend"])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchmove",e=>{if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false});

if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
}
