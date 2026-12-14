// v12: Max's v11 holds (same-device save overlap, standalone + guided). Runs the REAL k() and obzAbout handlers extracted from ENTRY against real Postgres.
// Run against the v11 build (SNIP/ENTRY = v11) to reproduce the holds; against v12 to verify the fix.
import {makeC,sql} from "./pgc.mjs";import {load,u} from "./lib.mjs";import {guided} from "./guided.mjs";import {standalone} from "./standalone.mjs";
const SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,DB=process.env.DB||"t11";
let bad=0,n=0;const chk=(ok,name,...x)=>{n++;if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+name,...(ok?[]:x.map(y=>JSON.stringify(y))))};
const U="u1",sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function seed(t,cat,man=false){await sql(DB,"delete from public.profiles where id=$1",[U]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,false)",[U,t,cat,man])}
const row=async()=>(await sql(DB,"select job_title,profession_category as cat,profession_category_manual as man from public.profiles where id=$1",[U]))[0];
const mk=lang=>{const C=makeC(DB);const M=load(SNIP,C);return{C,M,lang,E:standalone(ENTRY,M,C,U,lang,u),G:guided(ENTRY,M,C,U,lang,u)}};
const gate=()=>{let rel;const p=new Promise(r=>rel=r);return{p,rel}};
const ERR={en:/could not save the category/,co:/no pudimos guardar la categoría/};
const CASES=[["en","Photographer","photo","Photography"],["co","Odontólogo","dental","Dental"]];
const tickAfter=(S,from)=>S.hist.slice(from).some(h=>h[0]==="saved"&&h[1]===true);
// hold the first category read-back that follows A's category write
function holdReadback(C,H){let w=false,held=false;C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1])w=true;else if(op[0]==="select"&&w&&!held&&/profession_category/.test(op[1])){held=true;C._st.heldAt=Date.now();await H.p}}}
for(const[lang,title,slug]of CASES){
 // ---- T1a: B's category write is rejected while A is still held (Max symptom 1+2)
 await seed("Electrician","home");let d=mk(lang);let dd;await d.E.open();d.E.type(title);
 const H=gate();holdReadback(d.C,H);const A=d.E.click();await sleep(250);
 chk(d.E.S.busy===true,`T1a ${lang}: Save stays pending while A's category confirmation is held`,d.E.S.busy);
 d.E.pick("music");d.C._st.denyWriteCat=true;const h0=d.E.S.hist.length;const B=d.E.click(true);await sleep(250);
 chk(!tickAfter(d.E.S,h0),`T1a ${lang}: no Saved tick after B started`,d.E.S.hist.slice(h0));
 H.rel();await A;await B;dd=await row();
 chk(dd.cat===slug,`T1a ${lang}: DB keeps A's committed category (B rejected)`,dd);
 chk(!tickAfter(d.E.S,h0)&&d.E.S.saved===false,`T1a ${lang}: Saved tick never shown with Music`,d.E.S.saved,d.E.S.hist.slice(h0));
 chk(ERR[lang].test(d.E.S.msg||""),`T1a ${lang}: localized category error is shown`,d.E.S.msg);
 chk(d.E.S.busy===false,`T1a ${lang}: Save is released at the end`,d.E.S.busy);
 chk(d.E.S.n.__cat!==slug||d.E.S.n.__cat==="music","T1a: A's superseded result did not overwrite the user's Music pick",d.E.S.n.__cat);d.C._pool.end();
 // ---- T1b: A resolves FIRST while B's category write is still pending, then B fails
 await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);
 const H2=gate(),HB=gate();let seenB=false;
 d.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]){if(seenB)await HB.p;else{seenB=true}}else if(op[0]==="select"&&seenB&&!d.C._st.rbHeld&&/profession_category/.test(op[1])){d.C._st.rbHeld=1;await H2.p}};
 const A2=d.E.click();await sleep(250);d.E.pick("music");d.C._st.denyWriteCat=true;const g0=d.E.S.hist.length;const B2=d.E.click(true);await sleep(250);
 H2.rel();await A2;await sleep(100);
 chk(!tickAfter(d.E.S,g0)&&d.E.S.busy===true,`T1b ${lang}: A resolving while B pending: no tick, Save still pending`,d.E.S.busy,d.E.S.hist.slice(g0));
 HB.rel();await B2;chk(!tickAfter(d.E.S,g0)&&ERR[lang].test(d.E.S.msg||"")&&d.E.S.busy===false,`T1b ${lang}: B's rejection shown, no tick, released`,d.E.S.msg,d.E.S.saved,d.E.S.busy);d.C._pool.end();
 // ---- T3: B succeeds. A resolving while B pending must not tick / release; A after B must not change anything
 for(const order of ["A-while-B-pending","A-after-B-done"]){
  await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);
  const HA=gate(),HB2=gate();let first=true,bw=false;
  d.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]){if(first){first=false;d.C._st.stage="A"}else bw=true}
    else if(op[0]==="select"&&/profession_category/.test(op[1])&&d.C._st.stage==="A"){d.C._st.stage="x";await HA.p}
    else if(op[0]==="select"&&bw&&order==="A-while-B-pending"&&!d.C._st.bh&&/profession_category/.test(op[1])){d.C._st.bh=1;await HB2.p}};
  d.C._st.stage=null;const Ap=d.E.click();await sleep(250);
  d.E.pick("music");const g=d.E.S.hist.length;const Bp=d.E.click(true);await sleep(300);
  if(order==="A-while-B-pending"){HA.rel();await Ap;await sleep(80);chk(!tickAfter(d.E.S,g)&&d.E.S.busy===true,`T3 ${lang} ${order}: A resolving does not tick or release Save`,d.E.S.hist.slice(g));HB2.rel();await Bp}
  else{await Bp;const snap=JSON.stringify([d.E.S.n,d.E.S.saved,d.E.S.msg,d.E.S.busy]);HA.rel();await Ap;await sleep(80);chk(JSON.stringify([d.E.S.n,d.E.S.saved,d.E.S.msg,d.E.S.busy])===snap,`T3 ${lang} ${order}: A resolving after B changes nothing`,snap)}
  dd=await row();chk(dd.cat==="music"&&dd.man===true&&d.E.S.n.__cat==="music"&&d.E.S.saved===true&&d.E.S.busy===false&&!d.E.S.msg,`T3 ${lang} ${order}: final = B's committed Music, Saved, released`,dd,d.E.S.n.__cat,d.E.S.saved,d.E.S.msg);d.C._pool.end()}
 // ---- T5: B starts while A is in getUser / in the main profile update: A must write nothing
 for(const stage of ["getUser","profile-update"]){
  await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);const HU=gate();
  if(stage==="getUser")d.E.S.userDelay=()=>{d.E.S.userDelay=null;return HU.p};
  else d.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])&&!d.C._st.once){d.C._st.once=1;await HU.p}};
  const Ap=d.E.click();await sleep(200);d.E.pick("music");d.E.S.n.job_title="DJ Pro";const Bp=d.E.click(true);await Bp;HU.rel();await Ap;await sleep(100);dd=await row();
  chk(dd.cat==="music"&&(stage==="profile-update"||dd.job_title==="DJ Pro")&&d.E.S.saved===true&&d.E.S.busy===false,`T5 ${lang} ${stage}: B's result stands, older attempt silent`,dd,d.E.S.saved,d.E.S.busy);d.C._pool.end()}
 // ---- T6: re-open the editor while A is pending: the new editor shows the committed row
 await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);const H6=gate();holdReadback(d.C,H6);const A6=d.E.click();await sleep(250);
 const E2=standalone(ENTRY,d.M,d.C,U,lang,u);const o2=E2.open();await sleep(200);H6.rel();await A6;await o2;
 chk(E2.S.n.__cat===slug,`T6 ${lang}: re-opened editor shows the committed category`,E2.S.n.__cat);d.C._pool.end();
 // ---- T9: user edits while A pending: finished A must not tick or overwrite
 await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);const H9=gate();holdReadback(d.C,H9);const A9=d.E.click();await sleep(250);
 d.E.pick("music");H9.rel();await A9;chk(d.E.S.saved===false&&d.E.S.n.__cat==="music"&&d.E.S.busy===false,`T9 ${lang}: edit during pending: no tick, pick kept, Save released`,d.E.S.saved,d.E.S.n.__cat,d.E.S.busy);d.C._pool.end();
 // ---- T10: starting a new save clears an older success immediately
 await seed("Electrician","home");d=mk(lang);await d.E.open();d.E.type(title);await d.E.click();chk(d.E.S.saved===true,`T10 ${lang}: A saved ticks`,d.E.S.saved);
 const HH=gate();d.C._st.hook=async op=>{if(op[0]==="select"&&/profession_category/.test(op[1]))await HH.p};const Bq=d.E.click();await sleep(30);chk(d.E.S.saved===false,`T10 ${lang}: new save clears the tick immediately`,d.E.S.saved);HH.rel();await Bq;d.C._pool.end();
 // ---- GUIDED (Max evidence 2): Continue A commits Food, held read-back; pick Music; Continue B, category PATCH 503
 for(const bmode of ["B-fails","B-ok"]){
  await seed("Electrician","home");d=mk(lang);const G=d.G;await G.load();G.type("Chef");const HG=gate();holdReadback(d.C,HG);const Ag=G.tap();await sleep(250);
  G.pick("music");if(bmode==="B-fails")d.C._st.denyWriteCat=true;const Bg=G.tap();await sleep(250);HG.rel();await Ag;await Bg;await sleep(100);dd=await row();
  if(bmode==="B-fails")chk(G.advanced===0&&ERR[lang].test(G.msg||"")&&dd.cat==="food",`G1 ${lang}: superseded Continue neither dismisses nor advances; B's failure shown; Food stored`,G.advanced,G.msg,dd);
  else chk(G.advanced===1&&dd.cat==="music",`G2 ${lang}: only the latest Continue advances, once, after its own confirmation`,G.advanced,dd);
  d.C._pool.end()}
 // guided: edit during the pending Continue: no navigation, pick not overwritten, control released
 await seed("Electrician","home");d=mk(lang);{const G=d.G;await G.load();G.type("Chef");const HG=gate();holdReadback(d.C,HG);const Ag=G.tap();await sleep(250);G.pick("music");HG.rel();await Ag;await sleep(100);
  chk(G.advanced===0&&G.P.__cat==="music"&&G.busy===false,`G4 ${lang}: edit during pending Continue: no advance, pick kept, control released`,G.advanced,G.P.__cat,G.busy);d.C._pool.end()}
 // guided: A resolves after B completed -> no second advance
 await seed("Electrician","home");d=mk(lang);{const G=d.G;await G.load();G.type("Chef");const HG=gate();let first=true;d.C._st.hook=async op=>{if(op[0]==="select"&&/profession_category/.test(op[1])&&d.C._st.arm&&first){first=false;await HG.p}else if(op[0]==="update"&&"profession_category"in op[1])d.C._st.arm=true};
  const Ag=G.tap();await sleep(250);G.pick("music");await G.tap();HG.rel();await Ag;await sleep(100);chk(G.advanced===1,`G3 ${lang}: A resolving after B advanced does not advance again`,G.advanced);d.C._pool.end()}
}

// ---- V6' (replaces v11 V6): a superseded attempt is dropped entirely: no success, no callback, no write, no marker
if(load(SNIP,makeC(DB)).owPCBeg){
 const lsKey="ow-pc-pend:"+U;globalThis.localStorage={_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=String(v)},removeItem(k){delete this._d[k]}};
 for(const[lang]of CASES){
  globalThis.localStorage.removeItem(lsKey);
  // (a) A held at its category write, superseded, then the write fails: A returns "S", no marker, no callback
  await seed("Electrician","home");{const C=makeC(DB),M=load(SNIP,C);const H=gate();let cbs=0;let held=false;C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!held){held=true;await H.p}};C._st.denyWriteCat=true;
   const A=M.owPCBeg();const pa=M.owPCSave(U,{job_title:"Photographer",__catT:true,__cat:"photo",__catM:false},lang,()=>cbs++,A);await sleep(150);M.owPCBeg();H.rel();const r=await pa;
   chk(r==="S"&&cbs===0&&globalThis.localStorage.getItem(lsKey)===null,`V6a ${lang}: superseded attempt whose write fails returns S, leaves no marker, fires no callback`,r,cbs,globalThis.localStorage.getItem(lsKey));C._pool.end()}
  // (b) A superseded before it writes: no category write at all
  await seed("Electrician","home");{const C=makeC(DB),M=load(SNIP,C);const A=M.owPCBeg();M.owPCBeg();const r=await M.owPCSave(U,{job_title:"Photographer",__catT:true,__cat:"photo"},lang,()=>{},A);const d=await row();
   chk(r==="S"&&d.cat==="home"&&!C._st.calls.some(c=>c[0]==="update"),`V6b ${lang}: attempt superseded before its write issues no write`,r,d);C._pool.end()}
  // (b2) A superseded while the classifier runs: no write after the classifier returns
  await seed("Electrician","home");{const C=makeC(DB),M=load(SNIP,C);C._st.clsDelay=300;C._st.cls={category:"photo",confidence:.95};const A=M.owPCBeg();const pa=M.owPCSave(U,{job_title:"Notary Public",__catT:true},lang,()=>{},A);await sleep(100);M.owPCBeg();const r=await pa;const d=await row();
   chk(r==="S"&&d.cat==="home"&&!C._st.calls.some(c=>c[0]==="update"),`V6e ${lang}: attempt superseded during classification writes nothing`,r,d);C._pool.end()}
  // (c) A's read-back resolves after B began: A is "S", callback never fires (v11 returned true here)
  await seed("Electrician","home");{const C=makeC(DB),M=load(SNIP,C);const H=gate();let w=false,cbs=0;C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1])w=true;else if(op[0]==="select"&&w&&/profession_category/.test(op[1])&&!C._st.h){C._st.h=1;await H.p}};
   const A=M.owPCBeg();const pa=M.owPCSave(U,{job_title:"Photographer",__catT:true,__cat:"photo"},lang,()=>cbs++,A);await sleep(200);M.owPCBeg();H.rel();const r=await pa;
   chk(r==="S"&&cbs===0,`V6c ${lang}: read-back superseded by a newer attempt returns S and fires no callback`,r,cbs);C._pool.end()}
  // (d) stale pre-read failure leaves no pending marker; the live one does
  await seed("Electrician","home");{const C=makeC(DB),M=load(SNIP,C);C._st.denyReadAll=true;const A=M.owPCBeg();M.owPCBeg();globalThis.localStorage.removeItem(lsKey);await M.owPCPre(U,{job_title:"x",__catT:true},A);
   const stale=globalThis.localStorage.getItem(lsKey);const A2=M.owPCBeg();await M.owPCPre(U,{job_title:"x",__catT:true},A2);const live=globalThis.localStorage.getItem(lsKey);
   chk(stale===null&&live!==null,`V6d ${lang}: only the live attempt may leave a pending marker`,stale,live);C._pool.end()}
 }}
// ---- T8: a read-back that never returns must not leave Save pending forever
{await seed("Electrician","home");const d=mk("en");if(d.M.owPCcfg){d.M.owPCcfg.to=300;await d.E.open();d.E.type("Photographer");const H=gate();{let w=false;d.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1])w=true;else if(op[0]==="select"&&w&&/profession_category/.test(op[1]))await H.p}}const t0=Date.now();await d.E.click();chk(d.E.S.busy===false&&/not confirmed/.test(d.E.S.msg||"")&&Date.now()-t0<4000,"T8: hung read-back ends as 'not confirmed', Save released",d.E.S.busy,d.E.S.msg,Date.now()-t0);H.rel()}else chk(false,"T8: no timeout config (v11)");d.C._pool.end()}

// ======================= v13: every profile write is queued at module level; Done / re-open must not lose the newest save =======================
// Max's v12 hold: A's initial title/profile PATCH is received by the server and held before commit; Done; re-open in the same tab; save B + Music; A completes late.
const isInit=op=>op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])&&!("bio"in op[1]);
const isGInit=op=>op[0]==="update"&&"bio"in op[1];
const TT={en:["Photographer","Wedding DJ"],co:["Fotógrafo","DJ de bodas"]};
const waitFor=async(f,ms=6000)=>{const t=Date.now();while(!f()&&Date.now()-t<ms)await sleep(25);return f()};
let dd;
for(const lang of ["en","co"]){const[tA,tB]=TT[lang];
 // R1: default queue wait (B waits for A to settle). A's PATCH is released while B is still waiting: B is SENT only after A settled; final = B
 for(const mode of ["wait-then-A-settles","forced-then-A-late"]){
  await seed("Electrician","home");const d=mk(lang);if(d.M.owPCcfg)d.M.owPCcfg.wq=mode==="forced-then-A-late"?350:5000;
  await d.E.open();d.E.type(tA);const HA=gate();let aHeld=false,aDone=0;const bSent=[];d.C._st.hook=async op=>{if(isInit(op)&&op[1].job_title===tA&&!aHeld){aHeld=true;await HA.p;aDone=Date.now()}else if(isInit(op)&&op[1].job_title===tB)bSent.push(Date.now())};
  const Ap=d.E.click();await waitFor(()=>aHeld);
  chk(aHeld,`R1 ${lang} ${mode}: server received and holds A's initial title PATCH`);
  // Done (ordinary button while Saving): the first editor is abandoned, a new one is opened in the same tab (same module state)
  const E2=standalone(ENTRY,d.M,d.C,U,lang,u);await E2.open();E2.type(tB);E2.pick("music");const Bp=E2.click();
  if(mode==="wait-then-A-settles"){await sleep(600);chk(bSent.length===0,`R1 ${lang} ${mode}: B is not SENT while A's write is unsettled`,bSent.length);HA.rel();await Ap;await Bp;
    chk(bSent.length>=1&&bSent[0]>=aDone,`R1 ${lang} ${mode}: B's first write goes out only after A settled`,bSent,aDone)}
  else{await waitFor(()=>E2.S.saved===true);chk(E2.S.saved===true&&aDone===0,`R1 ${lang} ${mode}: B reaches Saved while A still held (cap passed)`,E2.S.saved,aDone);
    HA.rel();await Ap;await Bp;await sleep(900)}
  dd=await row();chk(dd.job_title===tB&&dd.cat==="music"&&dd.man===true,`R1 ${lang} ${mode}: DB keeps B's title and Music after A completes late`,dd);
  chk(E2.S.saved===true&&E2.S.busy===false&&!E2.S.msg&&E2.S.n.job_title===tB&&E2.S.n.__cat==="music",`R1 ${lang} ${mode}: open editor shows B + Music, Saved`,E2.S.saved,E2.S.msg,E2.S.n.job_title,E2.S.n.__cat);
  chk(d.E.S.saved===false,`R1 ${lang} ${mode}: abandoned editor Saved stays false`,d.E.S.saved);
  const E3=standalone(ENTRY,d.M,d.C,U,lang,u);await E3.open();chk(E3.S.n.job_title===tB&&E3.S.n.__cat==="music",`R1 ${lang} ${mode}: re-opening again shows B + Music`,E3.S.n.job_title,E3.S.n.__cat);d.C._pool.end()}
 // R2: A's CATEGORY PATCH is the held write (A got past the initial PATCH), Done, reopen, B + Music
 await seed("Electrician","home");{const d=mk(lang);d.M.owPCcfg.wq=5000;await d.E.open();d.E.type(tA);const HA=gate();let held=false;d.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!held){held=true;await HA.p}};
  const Ap=d.E.click();await waitFor(()=>held);const E2=standalone(ENTRY,d.M,d.C,U,lang,u);const o2=E2.open();await sleep(150);E2.type(tB);E2.pick("music");const Bp=E2.click();await sleep(400);HA.rel();await Ap;await Bp;await o2;dd=await row();
  chk(dd.job_title===tB&&dd.cat==="music"&&E2.S.saved===true,`R2 ${lang}: held category PATCH of A, Done, reopen: B's title + Music win`,dd,E2.S.saved);d.C._pool.end()}
 // R3: A's read-back is held (A fully written), Done, reopen, B + Music
 await seed("Electrician","home");{const d=mk(lang);d.M.owPCcfg.wq=5000;await d.E.open();d.E.type(tA);const HA=gate();holdReadback(d.C,HA);const Ap=d.E.click();await sleep(400);
  const E2=standalone(ENTRY,d.M,d.C,U,lang,u);const o2=E2.open();await sleep(150);E2.type(tB);E2.pick("music");d.C._st.hook=null;const Bp=E2.click();await sleep(300);HA.rel();await Ap;await Bp;await o2;dd=await row();
  chk(dd.job_title===tB&&dd.cat==="music"&&E2.S.saved===true,`R3 ${lang}: held read-back of A, Done, reopen: B wins`,dd,E2.S.saved);d.C._pool.end()}
 // R4: A's PATCH FAILS (503) after being held; B must still save
 await seed("Electrician","home");{const d=mk(lang);d.M.owPCcfg.wq=5000;await d.E.open();d.E.type(tA);const HA=gate();let held=false;d.C._st.hook=async op=>{if(isInit(op)&&!held){held=true;await HA.p;throw new Error("offline")}};
  const Ap=d.E.click();await waitFor(()=>held);const E2=standalone(ENTRY,d.M,d.C,U,lang,u);await E2.open();E2.type(tB);E2.pick("music");const Bp=E2.click();await sleep(300);HA.rel();await Ap.catch(()=>{});await Bp;dd=await row();
  chk(dd.job_title===tB&&dd.cat==="music"&&E2.S.saved===true&&E2.S.busy===false,`R4 ${lang}: A's held write errors out, queue is released, B saves`,dd,E2.S.saved,E2.S.busy);d.C._pool.end()}
 // R5: three saves A, B, C (each reopened): the newest wins and the older two never write after it
 await seed("Electrician","home");{const d=mk(lang);d.M.owPCcfg.wq=5000;await d.E.open();d.E.type(tA);const HA=gate();let held=false;d.C._st.hook=async op=>{if(isInit(op)&&op[1].job_title===tA&&!held){held=true;await HA.p}};
  const Ap=d.E.click();await waitFor(()=>held);const E2=standalone(ENTRY,d.M,d.C,U,lang,u);await E2.open();E2.type("Chef");const Bp=E2.click();await sleep(150);const E3=standalone(ENTRY,d.M,d.C,U,lang,u);await E3.open();E3.type(tB);E3.pick("music");const Cp=E3.click();await sleep(150);const tR=Date.now();HA.rel();await Ap;await Bp;await Cp;const tC=Date.now()-tR;dd=await row();chk(tC<2500,`R5 ${lang}: a superseded waiter hands the lock on at once (newest save done ${tC}ms after A settled)`,tC);
  chk(dd.job_title===tB&&dd.cat==="music"&&E3.S.saved===true,`R5 ${lang}: A, B, C across two reopens: C's title + Music stand`,dd,E3.S.saved);
  chk(!d.C._st.calls.some(c=>c[0]==="update"&&c[1].job_title==="Chef"),`R5 ${lang}: the superseded middle save never wrote`,d.C._st.calls.filter(c=>c[0]==="update").map(c=>c[1].job_title));d.C._pool.end()}
 // R6: hung A never completes within the cap: B is forced through, then A's late completion is re-asserted over (already covered by R1 forced); a 503 on the re-assert read does not wipe B's tick

 // R6: A's CATEGORY PATCH is held at the server; B is forced through after the cap and saves another title + category; A's category lands late: B's category is re-asserted
 await seed("Electrician","home");{const d=mk(lang);d.M.owPCcfg.wq=350;await d.E.open();d.E.type(tA);d.E.pick("food");const HA=gate();let held=false;d.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!held){held=true;await HA.p}};
  const Ap=d.E.click();await waitFor(()=>held);const E2=standalone(ENTRY,d.M,d.C,U,lang,u);const o2=E2.open();await sleep(100);E2.type(tB);E2.pick("music");const Bp=E2.click();await waitFor(()=>E2.S.saved===true);
  HA.rel();await Ap;await Bp;await o2;await sleep(900);dd=await row();
  chk(dd.job_title===tB&&dd.cat==="music"&&dd.man===true&&E2.S.saved===true,`R6 ${lang}: A's category PATCH lands late after B was forced through: B's title and Music re-asserted`,dd,E2.S.saved);d.C._pool.end()}
 // G: the same race in the guided About flow (A: Continue held at its PATCH; Done/reopen; B: new guided screen, Music; A completes late)
 for(const gm of ["g-then-g","s-then-g","g-then-s"]){
  await seed("Electrician","home");const d=mk(lang);d.M.owPCcfg.wq=gm==="s-then-g"?350:5000;const HG=gate();let held=false;
  const first=gm==="g-then-s"?"g":"s";let A1,Bk;
  if(first==="g"){const G=d.G;await G.load();G.type(tA);d.C._st.hook=async op=>{if(isGInit(op)&&!held){held=true;await HG.p}};A1=G.tap()}
  else{await d.E.open();d.E.type(tA);d.C._st.hook=async op=>{if(isInit(op)&&!held){held=true;await HG.p}};A1=d.E.click()}
  await waitFor(()=>held);let B1,Gb,Eb;
  if(gm==="g-then-s"){Eb=standalone(ENTRY,d.M,d.C,U,lang,u);await Eb.open();Eb.type(tB);Eb.pick("music");B1=Eb.click()}
  else{Gb=guided(ENTRY,d.M,d.C,U,lang,u);await Gb.load();Gb.type(tB);Gb.pick("music");B1=Gb.tap()}
  if(gm==="s-then-g"){await waitFor(()=>Gb.advanced===1)}else await sleep(500);HG.rel();await A1;await B1;await sleep(900);dd=await row();
  chk(dd.job_title===tB&&dd.cat==="music",`G-R ${lang} ${gm}: B's title + Music survive A's late PATCH`,dd);
  if(Gb)chk(Gb.advanced===1&&!Gb.msg&&(!d.G||d.G===Gb||d.G.advanced===0),`G-R ${lang} ${gm}: only B advanced`,Gb.advanced,Gb.msg,d.G.advanced);else chk(Eb.S.saved===true,`G-R ${lang} ${gm}: standalone B Saved`,Eb.S.saved);
  {d.M.owPCcfg.wq=5000;const E4=standalone(ENTRY,d.M,d.C,U,lang,u);await E4.open();E4.type(tA);const t4=Date.now();await E4.click();chk(Date.now()-t4<2500&&E4.S.saved===true,`G-R ${lang} ${gm}: no section is left holding the queue (next save is not delayed)`,Date.now()-t4)}
  d.C._pool.end()}
}
console.log(`${n-bad}/${n} passed`);process.exit(bad?1:0);
