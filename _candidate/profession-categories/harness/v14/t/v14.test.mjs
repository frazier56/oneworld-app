// Hostile v14 tests on a REAL Postgres (scratch DB chain in env DB). Executes the REAL standalone/guided handlers extracted from the entry.
// usage: DB=t12 SNIP=... ENTRY=... node v14.test.mjs   (EXPECT_FAIL=1 on a server without the v12 migration: the Max repros must then FAIL)
import {makeC,sql} from "./pgc14.mjs";import {load,standalone,guided,mkLS} from "./lib14.mjs";
let DB=process.env.DB||"t12",SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,UID="u1";let n=0,bad=0;const fails=[];
const chk=(ok,name,...x)=>{n++;if(!ok){bad++;fails.push(name);console.log("FAIL",name,...x)}else console.log("PASS",name)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const seed=async(t,c,man)=>{await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,bio,profession_category,profession_category_manual) values($1,$2,'x',$3,$4)",[UID,t,c,!!man])};
const row=async()=>(await sql(DB,"select job_title t,profession_category c,profession_category_manual m,to_jsonb(p)->>'profession_save_token' tk from public.profiles p where id=$1",[UID]))[0];
// ---- Max repro, standalone: hold the first title PATCH, Done, reopen (NEW page load), save a different title + Music, release at releaseMs after the second tap
async function repro(kind,lang,relMs,mode="title"){const tag=`${kind} ${lang} ${relMs}ms hold-${mode}`;const C=makeC(DB),LS=mkLS();
  const [t1,t2]=lang==="en"?["Photographer","Accountant"]:["Odontólogo","Contador"];await seed("Electrician","home",false);
  let gate,first=null,wrote=false;const held=new Promise(r=>gate=r);let T1=null,M1;
  C._st.hold=async op=>{if(first)return;const upd=op[0]==="update";const hit=mode==="title"?(upd&&"job_title"in op[1]&&!("profession_category"in op[1])):mode==="cat"?(upd&&"profession_category"in op[1]):(op[0]==="select"&&wrote&&/profession_category/.test(op[1]));
    if(upd&&"profession_category"in op[1])wrote=true;if(hit){first=op;T1=Number(Object.values(M1.owPCs.tk)[0]);await held}};
  M1=load(SNIP,C,LS);let S1,p1;
  if(kind==="guided"){S1=guided(ENTRY,M1,C,UID,lang);await S1.open();S1.type(t1);mode==="cat"&&S1.pick("dental");p1=S1.tap()}else{S1=standalone(ENTRY,M1,C,UID,lang);await S1.open();S1.type(t1);mode==="cat"&&S1.pick("dental");p1=S1.click()}
  await sleep(400);chk(!!first,`${tag}: an older request reached the server and is held`);
  // Done -> new document: fresh module, same localStorage
  const M2=load(SNIP,C,LS);let S2,p2;const t0=Date.now();
  if(kind==="guided"){S2=guided(ENTRY,M2,C,UID,lang);await S2.open();S2.type(t2);S2.pick("music");p2=S2.tap()}else{S2=standalone(ENTRY,M2,C,UID,lang);await S2.open();S2.type(t2);S2.pick("music");p2=S2.click()}
  await p2;const r2=await row();
  chk(r2.t===t2&&r2.c==="music"&&r2.m===true,`${tag}: second save committed title and Music`,r2);
  chk(kind==="guided"?S2.S.adv===1:S2.S.saved,`${tag}: second save shows Saved / advanced`);
  await sleep(Math.max(0,relMs-(Date.now()-t0)));const nCalls=C._st.calls.length;gate();await p1;await sleep(300);const r3=await row();
  chk(r3.t===t2&&r3.c==="music"&&r3.m===true,`${tag}: late older write did NOT overwrite title or category (Music kept)`,r3);
  chk(kind==="guided"?S1.S.adv===0:!S1.S.saved,`${tag}: older save never says Saved / advances`,S1.S.saved,S1.S.adv);
  chk(S1.S.cbs===0,`${tag}: older save fired no success callbacks`,S1.S.cbs);
  chk(/newer save|guardado más reciente/.test(String(S1.S.msg)),`${tag}: older save tells the member a newer save exists (${lang})`,S1.S.msg);
  mode==="title"&&chk(C._st.calls.slice(nCalls).filter(c=>c[0]==="update").length===0,`${tag}: older save sends no further writes once superseded`,JSON.stringify(C._st.calls.slice(nCalls)));
  chk(r3.tk!==null&&BigInt(r3.tk)>BigInt(T1||0),`${tag}: stored token is the newer save`,r3.tk,T1);
  await C._pool.end()}
async function fail503(lang){const tag=`503 corrective ${lang}`;const C=makeC(DB),LS=mkLS();const [t1,t2]=lang==="en"?["Photographer","Accountant"]:["Odontólogo","Contador"];await seed("Electrician","home",false);
  const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,lang);await S.open();S.type(t2);S.pick("music");S.S.cbs=0;
  C._st.failWrite=o=>"profession_category"in o;await S.click();const r=await row();
  chk(!S.S.saved&&S.S.msg&&S.S.cbs===0,`${tag}: no Saved, an error message, no success callback`,S.S.saved,S.S.msg,S.S.cbs);
  chk(S.S.busy===false,`${tag}: Save released`);
  // a 503 on the initial PATCH of the guided step
  const G=guided(ENTRY,M,C,UID,lang);await G.open();G.type(t1);C._st.failWrite=o=>"bio"in o;await G.tap();chk(G.S.adv===0&&G.S.msg&&G.S.cbs===0,`${tag}: guided 503 on first write does not advance or call back`,G.S.adv,G.S.msg);
  await C._pool.end()}
async function nocol(){const tag="no token column on server (migration not applied): client still saves";const D0=DB;DB=process.env.DB2||"t11";const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,"en");await S.open();S.type("Accountant");S.pick("music");await S.click();const r=await row();chk(S.S.saved&&r.t==="Accountant"&&r.c==="music",tag,S.S.msg,r);await C._pool.end();DB=D0}
async function tokens(){const C=makeC(DB),LS=mkLS();const M=load(SNIP,C,LS);const a=M.owPCBeg(),b=M.owPCBeg();chk(M.owPCs.tk[b]>M.owPCs.tk[a],"token strictly increases within a page");
  const M2=load(SNIP,C,LS);const c=M2.owPCBeg();chk(M2.owPCs.tk[c]>M.owPCs.tk[b],"token increases across a new page load (persisted max)");
  const LS2=mkLS();LS2.setItem("ow-pc-tok",String(Date.now()*1000+5e9));const M3=load(SNIP,C,LS2);const d=M3.owPCBeg();chk(M3.owPCs.tk[d]>Date.now()*1000+5e9,"token beats a persisted max from a clock that ran ahead (other tab)");
  const bad={getItem(){throw new Error("x")},setItem(){throw new Error("x")}};const M4=load(SNIP,C,bad);const e=M4.owPCBeg(),f=M4.owPCBeg();chk(M4.owPCs.tk[f]>M4.owPCs.tk[e],"token works with localStorage blocked");await C._pool.end()}
async function doneWait(){const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS);M.owPCcfg.wd=1500;const A=M.owPCBeg();let t=Date.now();let w=M.owPCWait();await w;chk(Date.now()-t>=1400&&Date.now()-t<2500,"Done waits for an unsettled save, then leaves (cap)",Date.now()-t);M.owPCEnd(A);t=Date.now();await M.owPCWait();chk(Date.now()-t<300,"Done leaves at once when nothing is saving");await C._pool.end()}
const rels=[1650,6190];
if(process.env.QUICK)rels.length=1;
for(const lang of["en","co"])for(const rel of rels){await repro("std",lang,rel);await repro("guided",lang,rel)}
for(const lang of["en","co"])for(const k of["std","guided"])for(const md of["cat","read"])await repro(k,lang,rels[0],md);
await fail503("en");await fail503("co");await tokens();await doneWait();await nocol();
console.log(`RESULT ${DB}: ${n-bad}/${n} passed`+(bad?` FAILS: ${fails.join(" | ")}`:""));process.exit(process.env.EXPECT_FAIL?(bad?0:1):(bad?1:0));
