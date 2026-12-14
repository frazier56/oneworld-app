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
console.log(`${n-bad}/${n} passed`);process.exit(bad?1:0);
