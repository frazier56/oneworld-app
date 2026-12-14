// Hostile v17 tests on a REAL Postgres (scratch DB chain in env DB). Executes the REAL standalone/guided handlers extracted from the entry.
// usage: DB=t15a SNIP=... ENTRY=... node v16.test.mjs
//   ONLY=clock runs just Max's two clock-offset repros (they must PASS on v15 and FAIL on v14: EXPECT_FAIL=1 on the v14 build/DB t12).
import {makeC,sql} from "./pgc16.mjs";import {load,standalone,guided,mkLS} from "./lib16.mjs";
let DB=process.env.DB||"t15a",SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,UID="u1";let n=0,bad=0;const fails=[];
const chk=(ok,name,...x)=>{n++;if(!ok){bad++;fails.push(name);console.log("FAIL",name,...x)}else console.log("PASS",name)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const seed=async(t,c,man,ver)=>{await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,bio,profession_category,profession_category_manual) values($1,$2,'x',$3,$4)",[UID,t,c,!!man]);
  if(ver!=null&&process.env.V14!=="1")await sql(DB,"update public.profiles set profession_row_version=$2 where id=$1",[UID,ver])};
const row=async()=>(await sql(DB,"select job_title t,profession_category c,profession_category_manual m,to_jsonb(p)->>'profession_row_version' ver,to_jsonb(p)->>'profession_save_nonce' nonce from public.profiles p where id=$1",[UID]))[0];
const V=r=>r.ver==null?0:Number(r.ver);
const NEWER=/newer save|guardado más reciente/;
const names=lang=>lang==="en"?["Photographer","Accountant"]:["Odontólogo","Contador"];
const mk=(kind,C,M,lang)=>kind==="guided"?guided(ENTRY,M,C,UID,lang):standalone(ENTRY,M,C,UID,lang);
const act=(S,kind)=>kind==="guided"?S.tap():S.click();
const done=(S,kind)=>kind==="guided"?S.S.adv===1:S.S.saved;
const noDone=(S,kind)=>kind==="guided"?S.S.adv===0:!S.S.saved;

// ============ Max's CLOCK-OFFSET REPRO 1: a profile saved normally, then reopened on a device whose clock is two minutes BEHIND; its later save must apply
async function clock1(kind,lang,skewA,skewB){const tag=`clock1 ${kind} ${lang} A${skewA/1000}s B${skewB/1000}s`;const C=makeC(DB);const [t1,t2]=names(lang);await seed("Electrician","home",false);
  const MA=load(SNIP,C,mkLS(),{skew:skewA}),SA=mk(kind,C,MA,lang);await SA.open();SA.type(t1);await act(SA,kind);const rA=await row();
  chk(done(SA,kind)&&rA.t===t1,`${tag}: first device saved normally`,rA);
  const MB=load(SNIP,C,mkLS(),{skew:skewB}),SB=mk(kind,C,MB,lang);await SB.open();SB.type(t2);SB.pick("music");await act(SB,kind);const rB=await row();
  chk(rB.t===t2&&rB.c==="music"&&rB.m===true,`${tag}: second device (different clock) save applied title and Music`,rB);
  chk(done(SB,kind),`${tag}: second device shows Saved / advanced`,SB.S.msg);
  chk(!NEWER.test(String(SB.S.msg)),`${tag}: no false "newer save" warning on the current device`,SB.S.msg);
  await C._pool.end()}
// ============ Max's CLOCK-OFFSET REPRO 2: an older request is HELD on a FASTER-clock device; a different device saves a newer title + Music; the older request is then released
async function clock2(kind,lang,skewA,skewB,relMs){const tag=`clock2 ${kind} ${lang} A${skewA/1000}s B${skewB/1000}s rel${relMs}`;const C=makeC(DB);const [t1,t2]=names(lang);await seed("Electrician","home",false);
  let gate,first=null;const held=new Promise(r=>gate=r);
  C._st.hold=async op=>{if(first)return;if(op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])){first=op;await held}};
  const MA=load(SNIP,C,mkLS(),{skew:skewA}),SA=mk(kind,C,MA,lang);await SA.open();SA.type(t1);const pA=act(SA,kind);await sleep(300);chk(!!first,`${tag}: older request reached the server and is held`);
  const MB=load(SNIP,C,mkLS(),{skew:skewB}),SB=mk(kind,C,MB,lang);await SB.open();SB.type(t2);SB.pick("music");const t0=Date.now();await act(SB,kind);const rB=await row();
  chk(rB.t===t2&&rB.c==="music"&&rB.m===true&&done(SB,kind),`${tag}: newer save on the other device applied and shows Saved`,rB,SB.S.msg);
  await sleep(Math.max(0,relMs-(Date.now()-t0)));gate();await pA;await sleep(300);const rC=await row();
  chk(rC.t===t2&&rC.c==="music"&&rC.m===true,`${tag}: released older request did NOT overwrite title or category`,rC);
  chk(noDone(SA,kind)&&SA.S.cbs===0,`${tag}: older save never says Saved / advances, no success callbacks`,SA.S.cbs);
  chk(NEWER.test(String(SA.S.msg)),`${tag}: older save tells the member a newer save exists`,SA.S.msg);
  await C._pool.end()}

// ============ v16 HOSTILE CASE 1: the member's page starts its save, but its INITIAL version read is still on the wire. Another device saves a newer title + Music. The read then returns.
// v15 fetched the version at SAVE time, so the late read returned the newer version and the older save committed (versions +2). v16 carries the version captured at load: that read shows a different title than the form loaded -> the form is older -> nothing is written.
async function initRead(kind,lang,withB){const tag=`init-read-delayed ${kind} ${lang} ${withB?"newer save by B":"no other save"}`;const CA=makeC(DB),CB=makeC(DB);const [t1,t2]=names(lang);await seed("Electrician","home",false,3);const r0=await row();
  let gate,held=new Promise(r=>gate=r),n=0;CA._st.hold=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1])){n++;await held}};
  const MA=load(SNIP,CA,mkLS()),SA=mk(kind,CA,MA,lang);await SA.open(true);SA.type(t1);const pA=act(SA,kind);await sleep(400);
  chk(n>=1,`${tag}: a version read of the older page is held on the wire`,n);chk(noDone(SA,kind),`${tag}: older save waits, does not say Saved yet`);
  const w0=CA._st.calls.filter(c=>c[0]==="update").length;chk(w0===0,`${tag}: older page has written nothing while its version is unknown`,w0);
  if(withB){const MB=load(SNIP,CB,mkLS()),SB=mk(kind,CB,MB,lang);await SB.open();SB.type(t2);SB.pick("music");await act(SB,kind);const rB=await row();
    chk(rB.t===t2&&rB.c==="music"&&rB.m===true&&done(SB,kind),`${tag}: other device saved newer title and Music`,rB);
    gate();await pA;await sleep(400);const rC=await row();
    chk(rC.t===t2&&rC.c==="music"&&rC.m===true,`${tag}: older save did NOT overwrite title or category`,rC);
    chk(V(rC)===V(rB)&&rC.nonce===rB.nonce,`${tag}: stored version and nonce unchanged by the older save`,rB.ver,rC.ver);
    chk(noDone(SA,kind)&&SA.S.busy===false,`${tag}: older save never says Saved / advances, Save released`,SA.S.msg);
    chk(NEWER.test(String(SA.S.msg)),`${tag}: older save tells the member a newer save exists (${lang})`,SA.S.msg);
    chk(CA._st.calls.filter(c=>c[0]==="update").length===0,`${tag}: no write at all left the older page`)}
  else{gate();await pA;await sleep(300);const rC=await row();
    // v17: the member edited BEFORE the version read returned and nothing proves the form matches the stored profile (the same read could hide a category-only save by someone else): nothing is written, the member is told to reload
    chk(rC.t==="Electrician"&&!done(SA,kind)&&NEWER.test(String(SA.S.msg))&&CA._st.calls.filter(c=>c[0]==="update").length===0,`${tag}: edited before the read returned: nothing written, member told to reload (safe side)`,rC,SA.S.msg);
    chk(V(rC)===V(r0),`${tag}: version unchanged`,r0.ver,rC.ver)}
  await CA._pool.end();await CB._pool.end()}
// ============ v17 HOSTILE CASE (Max, 5th hold): A's INITIAL combined read is held on the wire, A edits, B saves a newer CATEGORY only (title unchanged). The late read returns version+1 with the SAME title.
// v16 only compared the title, so A adopted the newer version and overwrote B's category. v17: any edit made before the adopted read returned => the page is stale, nothing is written.
async function initReadDirty(kind,lang,variant){const tag=`init-read-dirty ${variant} ${kind} ${lang}`;const CA=makeC(DB),CB=makeC(DB);const [t1,t2]=names(lang);await seed("Electrician","home",false,3);const r0=await row();
  let gate,held=new Promise(r=>gate=r),n=0;CA._st.hold=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1])){n++;await held}};
  const MA=load(SNIP,CA,mkLS()),SA=mk(kind,CA,MA,lang);await SA.open(true);
  if(variant==="titleCat"){SA.type(t1);SA.pick("food")}else if(variant==="catOnly"){SA.pick("food")}else if(variant==="titleOnly"){SA.type(t1)}else if(variant==="bTitleOnly"){SA.pick("food")}
  const pA=act(SA,kind);await sleep(400);chk(n>=1,`${tag}: A's initial version read is held on the wire`,n);
  const MB=load(SNIP,CB,mkLS()),SB=mk(kind,CB,MB,lang);await SB.open();
  if(variant==="bTitleOnly"){SB.type(t2)}else{SB.pick("music")}
  await act(SB,kind);const rB=await row();
  chk(done(SB,kind)&&(variant==="bTitleOnly"?rB.t===t2:rB.c==="music"&&rB.m===true&&rB.t==="Electrician"),`${tag}: B saved ${variant==="bTitleOnly"?"a newer title":"a newer category, title unchanged"}`,rB);
  gate();await pA;await sleep(400);const rC=await row();
  chk(rC.t===rB.t&&rC.c===rB.c&&rC.m===rB.m,`${tag}: A did NOT overwrite title or category`,rB,rC);
  chk(V(rC)===V(rB)&&rC.nonce===rB.nonce,`${tag}: stored version and nonce unchanged by A`,rB.ver,rC.ver);
  chk(noDone(SA,kind)&&SA.S.busy===false,`${tag}: A never says Saved / advances, Save released`,SA.S.msg);
  chk(NEWER.test(String(SA.S.msg)),`${tag}: A tells the member a newer save exists (${lang})`,SA.S.msg);
  chk(CA._st.calls.filter(c=>c[0]==="update").length===0,`${tag}: no write at all left A`);
  // a second tap on the stale page must not sneak through either
  SA.S.msg=null;await act(SA,kind);const rD=await row();chk(rD.t===rB.t&&rD.c===rB.c&&V(rD)===V(rB)&&CA._st.calls.filter(c=>c[0]==="update").length===0,`${tag}: a second tap on the stale page still writes nothing`,rD);
  await CA._pool.end();await CB._pool.end()}
// clean page (no edit before the read returned): B saved a category only; A adopts the version AND the category from the same read, A's own later save is legitimate and applies
async function initReadClean(kind,lang,withB=true){const tag=`init-read-clean ${kind} ${lang} ${withB?'B saved a category':'no other save'}`;const CA=makeC(DB),CB=makeC(DB);const [t1]=names(lang);await seed("Electrician","home",false,3);
  let gate,held=new Promise(r=>gate=r),n=0;CA._st.hold=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1])){n++;await held}};
  const MA=load(SNIP,CA,mkLS()),SA=mk(kind,CA,MA,lang);await SA.open(true);await sleep(300);
  const MB=load(SNIP,CB,mkLS()),SB=mk(kind,CB,MB,lang);await SB.open();if(withB){SB.pick("music");await act(SB,kind)}const rB=await row();
  gate();await SA.S.ini;await sleep(200);SA.type(t1);await act(SA,kind);const rC=await row();
  chk(done(SA,kind)&&!NEWER.test(String(SA.S.msg))&&rC.t===t1,`${tag}: a page that was clean when the read returned saves normally`,SA.S.msg,rC);
  chk(V(rC)>V(rB),`${tag}: version moved forward`,rB.ver,rC.ver);
  await CA._pool.end();await CB._pool.end()}
// ---- v16: the version is CARRIED. Two saves in a row on one page (no reload) both apply, and no pure "profession_row_version" fetch is ever issued
async function twoSaves(kind,lang){const tag=`two saves in a row ${kind} ${lang}`;const C=makeC(DB),LS=mkLS();const [t1,t2]=names(lang);await seed("Electrician","home",false,5);
  const M=load(SNIP,C,LS),S=mk(kind,C,M,lang);await S.open();S.type(t1);await act(S,kind);const r1=await row();chk(done(S,kind)&&r1.t===t1,`${tag}: first save applied and Saved`,S.S.msg,r1);
  S.S.msg=null;kind==="guided"?(S.S.adv=0):(S.S.saved=false);S.type(t2);S.pick("music");await act(S,kind);const r2=await row();
  chk(done(S,kind)&&r2.t===t2&&r2.c==="music"&&!NEWER.test(String(S.S.msg)),`${tag}: second save on the same page applies with the carried version, no false newer-save warning`,S.S.msg,r2);
  chk(V(r2)>V(r1)&&V(r1)>5,`${tag}: server counter moved on both saves`,r1.ver,r2.ver);
  chk(C._st.calls.filter(c=>c[0]==="select"&&c[1]==="profession_row_version").length===0,`${tag}: no save-time fetch of the version was ever issued`);
  await C._pool.end()}
const SK=[[0,-120000],[0,120000],[120000,-120000],[-120000,0],[300000,0]];
if(!/^hostile/.test(process.env.ONLY||""))for(const lang of["en","co"])for(const kind of["std","guided"]){for(const [a,b] of SK)await clock1(kind,lang,a,b);for(const [a,b] of[[120000,0],[0,-120000],[0,0],[-120000,120000]])await clock2(kind,lang,a,b,1650)}
if(process.env.ONLY!=="clock"){
if(process.env.ONLY==="hostile"||process.env.ONLY!=="clock"){for(const lang of["en","co"])for(const k of["std","guided"]){await initRead(k,lang,true);await initRead(k,lang,false);for(const v of["titleCat","catOnly","titleOnly","bTitleOnly"])await initReadDirty(k,lang,v);await initReadClean(k,lang);await initReadClean(k,lang,false)}}
// ---- Max repro (v14 shape): hold the first title PATCH, Done, reopen (NEW page load), save a different title + Music, release at releaseMs after the second tap
async function repro(kind,lang,relMs,mode="title"){const tag=`${kind} ${lang} ${relMs}ms hold-${mode}`;const C=makeC(DB),LS=mkLS();
  const [t1,t2]=names(lang);await seed("Electrician","home",false);
  let gate,first=null,wrote=false;const held=new Promise(r=>gate=r);
  C._st.hold=async op=>{if(first)return;const upd=op[0]==="update";const hit=mode==="title"?(upd&&"job_title"in op[1]&&!("profession_category"in op[1])):mode==="cat"?(upd&&"profession_category"in op[1]):(op[0]==="select"&&wrote&&/profession_category/.test(op[1]));
    if(upd&&"profession_category"in op[1])wrote=true;if(hit){first=op;await held}};
  const M1=load(SNIP,C,LS);let S1,p1;
  S1=mk(kind,C,M1,lang);await S1.open();S1.type(t1);mode==="cat"&&S1.pick("dental");p1=act(S1,kind);
  await sleep(400);chk(!!first,`${tag}: an older request reached the server and is held`);
  const M2=load(SNIP,C,LS);const t0=Date.now();const S2=mk(kind,C,M2,lang);await S2.open();S2.type(t2);S2.pick("music");const p2=act(S2,kind);
  await p2;const r2=await row();
  chk(r2.t===t2&&r2.c==="music"&&r2.m===true,`${tag}: second save committed title and Music`,r2);
  chk(done(S2,kind),`${tag}: second save shows Saved / advanced`);
  await sleep(Math.max(0,relMs-(Date.now()-t0)));const nCalls=C._st.calls.length;gate();await p1;await sleep(300);const r3=await row();
  chk(r3.t===t2&&r3.c==="music"&&r3.m===true,`${tag}: late older write did NOT overwrite title or category (Music kept)`,r3);
  chk(noDone(S1,kind),`${tag}: older save never says Saved / advances`,S1.S.saved,S1.S.adv);
  chk(S1.S.cbs===0,`${tag}: older save fired no success callbacks`,S1.S.cbs);
  chk(NEWER.test(String(S1.S.msg)),`${tag}: older save tells the member a newer save exists (${lang})`,S1.S.msg);
  mode==="title"&&chk(C._st.calls.slice(nCalls).filter(c=>c[0]==="update").length===0,`${tag}: older save sends no further writes once superseded`,JSON.stringify(C._st.calls.slice(nCalls)));
  chk(V(r3)===V(r2)&&r3.nonce===r2.nonce,`${tag}: the late write changed neither the stored version nor the stored nonce`,r2.ver,r3.ver);
  await C._pool.end()}
// ---- one save = every write accepted: version goes up by exactly the number of accepted guarded writes (standalone title+Music = 2), start versions null / 0 / 7
async function chain(kind,startVer){const tag=`chain ${kind} start=${startVer}`;const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false,startVer);const r0=await row();
  const M=load(SNIP,C,LS),S=mk(kind,C,M,"en");await S.open();S.type("Accountant");S.pick("music");await act(S,kind);const r=await row();
  chk(done(S,kind)&&r.t==="Accountant"&&r.c==="music"&&r.m===true,`${tag}: one save, all writes of the save accepted (a save never rejects itself)`,S.S.msg,r);
  chk(V(r)===V(r0)+2,`${tag}: version counted by the server, +2 for two accepted writes`,r0.ver,r.ver);
  chk(r.nonce&&r.nonce.split(".").length===3,`${tag}: stored nonce is the last write's random id (page.save.n)`,r.nonce);
  await C._pool.end()}
// ---- same page, two taps with an edit in between: the second tap is the member's own newer save and must win, never "newer save exists"
async function doubleTap(kind,lang){const tag=`double tap ${kind} ${lang}`;const C=makeC(DB),LS=mkLS();const [t1,t2]=names(lang);await seed("Electrician","home",false);
  let gate,first=null;const held=new Promise(r=>gate=r);C._st.hold=async op=>{if(first)return;if(op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])){first=op;await held}};
  const M=load(SNIP,C,LS),S=mk(kind,C,M,lang);await S.open();S.type(t1);const p1=act(S,kind);await sleep(300);S.type(t2);S.pick("music");const p2=act(S,kind);await sleep(500);gate();await p1;await p2;await sleep(200);const r=await row();
  chk(r.t===t2&&r.c==="music"&&r.m===true,`${tag}: the member's second tap (newer) wins`,r);
  chk(done(S,kind)&&!NEWER.test(String(S.S.msg)),`${tag}: second tap shows Saved, no false newer-save warning`,S.S.msg);
  await C._pool.end()}
async function doubleTapSame(kind){const tag=`double tap same text ${kind}`;const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS),S=mk(kind,C,M,"en");await S.open();S.type("Accountant");S.pick("music");
  const p1=act(S,kind),p2=act(S,kind);await p1;await p2;const r=await row();chk(r.t==="Accountant"&&r.c==="music"&&r.m===true,`${tag}: two quick taps leave one consistent result`,r);await C._pool.end()}
async function fail503(lang){const tag=`503 corrective ${lang}`;const C=makeC(DB),LS=mkLS();const [t1,t2]=names(lang);await seed("Electrician","home",false);
  const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,lang);await S.open();S.type(t2);S.pick("music");S.S.cbs=0;
  C._st.failWrite=o=>"profession_category"in o;await S.click();const r=await row();
  chk(!S.S.saved&&S.S.msg&&S.S.cbs===0,`${tag}: no Saved, an error message, no success callback`,S.S.saved,S.S.msg,S.S.cbs);
  chk(S.S.busy===false,`${tag}: Save released`);
  // retry after the outage: the first write of the failed save WAS accepted (version moved); a fresh save reads the new version and applies, no false conflict
  C._st.failWrite=null;S.S.msg=null;await S.click();const r2=await row();
  chk(S.S.saved&&r2.t===t2&&r2.c==="music"&&!NEWER.test(String(S.S.msg)),`${tag}: retry after the outage saves, no false newer-save warning`,S.S.msg,r2);
  chk(V(r2)>V(r),`${tag}: retry moved the server counter`,r.ver,r2.ver);
  const G=guided(ENTRY,M,C,UID,lang);await G.open();G.type(t1);C._st.failWrite=o=>"bio"in o;await G.tap();chk(G.S.adv===0&&G.S.msg&&G.S.cbs===0,`${tag}: guided 503 on first write does not advance or call back`,G.S.adv,G.S.msg);
  await C._pool.end()}
async function failRead(lang){const tag=`503 on the load version read ${lang}`;const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);
  const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,lang);C._st.failRead=cols=>/profession_row_version/.test(cols);await S.open();S.type("Accountant");S.pick("music");S.S.cbs=0;const w0=C._st.calls.filter(c=>c[0]==="update").length;
  await S.click();const r=await row();
  chk(!S.S.saved&&S.S.msg&&S.S.cbs===0&&r.t==="Electrician",`${tag}: no Saved, an error message, nothing written`,S.S.msg,r);
  chk(C._st.calls.filter(c=>c[0]==="update").length===w0,`${tag}: no write was sent without a confirmed version`);
  C._st.failRead=null;S.S.msg=null;await S.click();const r2=await row();chk(!S.S.saved&&r2.t==="Electrician"&&C._st.calls.filter(c=>c[0]==="update").length===w0,`${tag}: after the outage the edited page cannot prove its form is current: nothing written, member told`,S.S.msg,r2);
  const M2=load(SNIP,C,mkLS()),S2=standalone(ENTRY,M2,C,UID,lang);await S2.open();S2.type("Accountant");S2.pick("music");await S2.click();const r3=await row();chk(S2.S.saved&&r3.t==="Accountant"&&r3.c==="music",`${tag}: a fresh page load (read succeeds) saves`,S2.S.msg,r3);await C._pool.end()}
async function offline(){const tag="offline then online";const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,"en");await S.open();S.type("Accountant");S.pick("music");
  C._st.failWrite=()=>true;C._st.failRead=c=>/profession_row_version/.test(c)&&!/profession_category/.test(c);await S.click();chk(!S.S.saved&&!!S.S.msg,`${tag}: offline save says an error, not Saved`,S.S.msg);
  C._st.failWrite=null;C._st.failRead=null;await S.click();const r=await row();chk(S.S.saved&&r.t==="Accountant"&&r.c==="music",`${tag}: back online the same tap saves`,S.S.msg,r);await C._pool.end()}
// ---- the counter belongs to the server: concurrent writers, legacy writers, no stored version
async function concurrent(){const C=makeC(DB);let okOnce=0,tr=0;for(let i=0;i<30;i++){await seed("Electrician","home",false,i%3===0?null:i);const r0=await row(),v0=V(r0);
  const mkw=k=>C.from("profiles").update({job_title:"W"+k,profession_expected_version:v0,profession_save_nonce:"n"+i+k}).eq("id",UID).select("id,profession_row_version,profession_save_nonce");
  const [x,y]=await Promise.all([mkw("a"),mkw("b")]);const acc=[x,y].filter(r=>!r.error&&r.data&&r.data[0]&&r.data[0].profession_save_nonce===(r===x?"n"+i+"a":"n"+i+"b")).length;tr++;if(acc===1)okOnce++;const rr=await row();if(V(rr)!==v0+1)console.log("version",v0,rr.ver)}
  chk(okOnce===tr,`concurrent writers: exactly one of two same-version writes is accepted, ${tr} of ${tr} trials`,okOnce);await C._pool.end()}
async function legacy(){const C=makeC(DB);await seed("Electrician","home",false,4);await sql(DB,"update public.profiles set job_title='Legacy' where id=$1",[UID]);const r=await row();chk(r.t==="Legacy"&&V(r)===4&&r.nonce==null,"a write with no expected version applies and leaves version and nonce alone",r);
  const w=await C.from("profiles").update({job_title:"G",profession_expected_version:4,profession_save_nonce:"zz"}).eq("id",UID).select("id,profession_row_version,profession_save_nonce");chk(w.data&&w.data[0].profession_save_nonce==="zz"&&Number(w.data[0].profession_row_version)===5,"guarded write after a legacy write still applies",w);
  const bad=await C.from("profiles").update({job_title:"H",profession_expected_version:4,profession_save_nonce:"yy"}).eq("id",UID).select("id,profession_row_version,profession_save_nonce");chk(bad.data&&bad.data[0].profession_save_nonce==="zz"&&(await row()).t==="G","a stale expected version leaves the row exactly as it was",bad.data);
  const ex=await row();const sl=await sql(DB,"select profession_expected_version e from public.profiles where id=$1",[UID]);chk(sl[0].e===null,"profession_expected_version never persists (consumed)");
  await sql(DB,"update public.profiles set profession_row_version=null where id=$1",[UID]);const nl=await C.from("profiles").update({job_title:"N",profession_expected_version:0,profession_save_nonce:"nn"}).eq("id",UID).select("id,profession_row_version,profession_save_nonce");chk(nl.data&&nl.data[0].profession_save_nonce==="nn"&&Number(nl.data[0].profession_row_version)===1,"a member with NO stored version (null) is version 0 and saves",nl.data);
  await C._pool.end()}
async function nonces(){const C=makeC(DB);const a=load(SNIP,C,mkLS()),b=load(SNIP,C,mkLS());chk(a.owPCs.pg&&b.owPCs.pg&&a.owPCs.pg!==b.owPCs.pg,"page ids (nonce prefix) are random per page load, never a clock",a.owPCs.pg,b.owPCs.pg);
  chk(!/Date\.now\(\)\*1e3|ow-pc-tok|profession_save_token/.test(await (await import("fs")).promises.readFile(SNIP,"utf8")),"snippet has no clock-based token and no token column");await C._pool.end()}
async function nocol(){const tag="no version columns on server (migration not applied): client still saves";const D0=DB;DB=process.env.DB2||"t11";const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS);const S=standalone(ENTRY,M,C,UID,"en");await S.open();S.type("Accountant");S.pick("music");await S.click();const r=await row();chk(S.S.saved&&r.t==="Accountant"&&r.c==="music",tag,S.S.msg,r);await C._pool.end();DB=D0}
async function doneWait(){const C=makeC(DB),LS=mkLS();await seed("Electrician","home",false);const M=load(SNIP,C,LS);M.owPCcfg.wd=1500;const A=M.owPCBeg();let t=Date.now();let w=M.owPCWait();await w;chk(Date.now()-t>=1400&&Date.now()-t<2500,"Done waits for an unsettled save, then leaves (cap)",Date.now()-t);M.owPCEnd(A);t=Date.now();await M.owPCWait();chk(Date.now()-t<300,"Done leaves at once when nothing is saving");
  // a later save on the same page waits for an earlier unsettled one, with the same cap
  M.owPCcfg.wd=1200;const A1=M.owPCBeg(),A2=M.owPCBeg();t=Date.now();await M.owPCPrev(A2);chk(Date.now()-t>=1100&&Date.now()-t<2200,"a later save waits for an earlier unsettled save, then goes (cap)",Date.now()-t);M.owPCEnd(A1);t=Date.now();await M.owPCPrev(A2);chk(Date.now()-t<300,"a later save goes at once when earlier saves settled");await C._pool.end()}
const rels=[1650,6190];if(process.env.QUICK)rels.length=1;
if(process.env.ONLY==="hostile2"){for(const k of["std","guided"]){await twoSaves(k,"en");await twoSaves(k,"co")}await failRead("en");await chain("std",null);await repro("std","en",rels[0],"title");await repro("guided","co",rels[0],"cat");console.log(`RESULT ${DB}: ${n-bad}/${n} passed`+(bad?` FAILS: ${fails.join(" | ")}`:""));process.exit(process.env.EXPECT_FAIL?(bad?0:1):(bad?1:0))}
if(process.env.ONLY==="hostile"){for(const lang of["en","co"])for(const k of["std","guided"])for(const md of["title","cat"])await repro(k,lang,rels[0],md);console.log(`RESULT ${DB}: ${n-bad}/${n} passed`+(bad?` FAILS: ${fails.join(" | ")}`:""));process.exit(process.env.EXPECT_FAIL?(bad?0:1):(bad?1:0))}
for(const lang of["en","co"])for(const rel of rels){await repro("std",lang,rel);await repro("guided",lang,rel)}
for(const lang of["en","co"])for(const k of["std","guided"])for(const md of["cat","read"])await repro(k,lang,rels[0],md);
for(const k of["std","guided"])for(const v of[null,0,7])await chain(k,v);
for(const k of["std","guided"]){await twoSaves(k,"en");await twoSaves(k,"co")}
for(const lang of["en","co"])for(const k of["std","guided"])await doubleTap(k,lang);
await doubleTapSame("std");await doubleTapSame("guided");
await fail503("en");await fail503("co");await failRead("en");await failRead("co");await offline();
await concurrent();await legacy();await nonces();await doneWait();await nocol();
}
console.log(`RESULT ${DB}: ${n-bad}/${n} passed`+(bad?` FAILS: ${fails.join(" | ")}`:""));process.exit(process.env.EXPECT_FAIL?(bad?0:1):(bad?1:0));
