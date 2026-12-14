// Hostile v18 tests on a REAL Postgres (scratch DB chain in env DB). Execute the REAL snippet functions and the REAL standalone/guided save handlers extracted from the entry.
// usage: DB=t18a SNIP=s18.js ENTRY=entry_v18.js node v18.test.mjs      (ONLY=hostile runs just the cases that must FAIL on v17; EXPECT_FAIL=1 inverts the exit code)
import {makeC,sql} from "./pgc18.mjs";import {load,standalone,guided,mkLS} from "./lib18.mjs";
const DB=process.env.DB||"t18a",SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,UID="u1",ONLY=process.env.ONLY||"";let n=0,bad=0;const fails=[];
const chk=(ok,name,...x)=>{n++;if(!ok){bad++;fails.push(name);console.log("FAIL",name,...x)}else console.log("PASS",name)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const BIO="I do good work for people in my city.";
const seed=async(o={})=>{const r={full_name:"Old Name",job_title:"Electrician",bio:BIO,cat:"home",man:false,ver:3,...o};await sql(DB,"delete from public.profiles where id=$1",[UID]);
  await sql(DB,"insert into public.profiles(id,full_name,job_title,bio,profession_category,profession_category_manual) values($1,$2,$3,$4,$5,$6)",[UID,r.full_name,r.job_title,r.bio,r.cat,!!r.man]);
  if(r.ver!=null&&!process.env.NOVER)await sql(DB,"update public.profiles set profession_row_version=$2 where id=$1",[UID,r.ver])};
const row=async()=>(await sql(DB,"select full_name fn,bio,job_title t,profession_category c,profession_category_manual m,to_jsonb(p)->>'profession_row_version' ver,to_jsonb(p)->>'profession_save_nonce' nonce from public.profiles p where id=$1",[UID]))[0];
const V=r=>r.ver==null?0:Number(r.ver);
const NEWER=/newer save|guardado más reciente/;
const names=lang=>lang==="en"?["Photographer","Accountant"]:["Odontólogo","Contador"];
const mk=(kind,C,M,lang)=>kind==="guided"?guided(ENTRY,M,C,UID,lang):standalone(ENTRY,M,C,UID,lang);
const act=(S,kind)=>kind==="guided"?S.tap():S.click();
const done=(S,kind)=>kind==="guided"?S.S.adv===1:S.S.saved;
const noDone=(S,kind)=>kind==="guided"?S.S.adv===0:!S.S.saved;
const nw=C=>C._st.calls.filter(c=>c[0]==="update");
const sel=C=>x=>/profession_row_version/.test(x);
const hostile=!ONLY||ONLY==="hostile"||ONLY==="core";

// ===== MAX'S SIXTH-HOLD REPRO (standalone, Full name). A's combined profile read is held; B saves a DIFFERENT Full name + Music with the SAME title; the read is released; A then edits the TITLE only and saves.
// v17: A's first general read showed the OLD name, the late read adopted version+1 with the same title, so A's title-only save re-sent the stale Full name and reverted B. v18: the form and the version come from ONE response.
async function maxRepro(lang,variant){const tag=`MAX-REPRO(${variant}) std ${lang}`;const CA=makeC(DB),CB=makeC(DB);const [t1]=names(lang);await seed();
  let gate,held=new Promise(r=>gate=r),nheld=0;const H=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1])){nheld++;await held}};
  if(variant==="late-exec")CA._st.hold=H;else CA._st.after=H;
  const MA=load(SNIP,CA,mkLS()),SA=standalone(ENTRY,MA,CA,UID,lang);await SA.open(true);await sleep(350);
  chk(nheld>=1,`${tag}: A's profile read is held`,nheld);
  const MB=load(SNIP,CB,mkLS()),SB=standalone(ENTRY,MB,CB,UID,lang);await SB.open();SB.typeName("New Name");SB.pick("music");await SB.click();const rB=await row();
  chk(rB.fn==="New Name"&&rB.c==="music"&&rB.m===true&&rB.t==="Electrician"&&SB.S.saved,`${tag}: B saved a different Full name + Music, same title`,rB);
  gate();await SA.S.ini;if(SA.S.ini2)await SA.S.ini2;await sleep(300);
  if(variant==="late-exec"){
    chk(SA.S.ready&&SA.S.n.full_name==="New Name"&&SA.S.n.__cat==="music","${tag}: A's form shows the Full name and Music of the SAME response that gave the version".replace("${tag}",tag),SA.S.n.full_name,SA.S.n.__cat)}
  SA.typeTitle(t1);await SA.click();await sleep(300);const rC=await row();
  if(variant==="late-exec"){
    chk(rC.fn==="New Name",`${tag}: A's title-only save did NOT revert B's Full name`,rC);
    chk(rC.t===t1&&rC.c==="music"&&rC.m===true,`${tag}: A's title saved and B's Music kept`,rC);
    const w=nw(CA).flatMap(c=>Object.keys(c[1]));chk(!w.includes("full_name"),`${tag}: A sent only the field it changed (no full_name)`,w)}
  else{
    chk(rC.fn==="New Name"&&rC.t==="Electrician"&&rC.c==="music"&&V(rC)===V(rB)&&rC.nonce===rB.nonce,`${tag}: stale page (old name, old version) wrote nothing`,rC);
    chk(NEWER.test(String(SA.S.msg))&&!SA.S.saved,`${tag}: stale page says a newer save exists, never Saved`,SA.S.msg)}
  await CA._pool.end();await CB._pool.end()}
// guided twin of the repro (About step: bio + title)
async function maxReproG(lang,variant){const tag=`MAX-REPRO(${variant}) guided ${lang}`;const CA=makeC(DB),CB=makeC(DB);const [t1]=names(lang);await seed();
  let gate,held=new Promise(r=>gate=r),nheld=0;const H=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1])){nheld++;await held}};
  if(variant==="late-exec")CA._st.hold=H;else CA._st.after=H;
  const MA=load(SNIP,CA,mkLS()),SA=guided(ENTRY,MA,CA,UID,lang);await SA.open(true);await sleep(350);
  const MB=load(SNIP,CB,mkLS()),SB=guided(ENTRY,MB,CB,UID,lang);await SB.open();SB.typeBio("Bio written by device B for this member.");SB.pick("music");await SB.tap();const rB=await row();
  chk(rB.bio==="Bio written by device B for this member."&&rB.c==="music"&&SB.S.adv===1,`${tag}: B saved a new bio + Music`,rB);
  gate();await SA.S.ini;if(SA.S.ini2)await SA.S.ini2;await sleep(300);
  if(variant==="late-exec")chk(SA.S.P.bio==="Bio written by device B for this member.","${tag}: A's About step shows B's bio (same response as the version)".replace("${tag}",tag),SA.S.P.bio);
  SA.type(t1);await SA.tap();await sleep(300);const rC=await row();
  if(variant==="late-exec"){chk(rC.bio==="Bio written by device B for this member.","${tag}: A's title-only save did NOT revert B's bio".replace("${tag}",tag),rC);chk(rC.t===t1&&rC.c==="music","${tag}: title saved, Music kept".replace("${tag}",tag),rC)}
  else{chk(rC.bio===rB.bio&&rC.t==="Electrician"&&V(rC)===V(rB)&&NEWER.test(String(SA.S.msg))&&SA.S.adv===0,`${tag}: stale page wrote nothing and says a newer save exists`,rC,SA.S.msg)}
  await CA._pool.end();await CB._pool.end()}
// ===== EARLY INPUT: nothing is rendered/editable until the ONE read returns (no input to lose, no defaults to save)
async function earlyInput(kind,lang){const tag=`early-input ${kind} ${lang}`;const C=makeC(DB);await seed();let gate,held=new Promise(r=>gate=r);C._st.hold=async op=>{if(op[0]==="select"&&/profession_row_version/.test(op[1]))await held};
  const M=load(SNIP,C,mkLS()),S=mk(kind,C,M,lang);await S.open(true);await sleep(300);
  chk(kind==="guided"?!S.ready:!S.S.ready,`${tag}: no controls while the read is on the wire`);
  let thrown=false;try{kind==="guided"?S.typeBio("hello hello hello hello hello"):S.typeName("X")}catch(e){thrown=/NOT_RENDERED/.test(e.message)}
  chk(thrown,`${tag}: typing is impossible before the read returns`);gate();await S.S.ini;await sleep(200);
  chk(kind==="guided"?S.ready:S.S.ready,`${tag}: controls appear when the read returns`);await C._pool.end()}
// ===== READ FAILURE: retry state, never editable defaults; transient errors retried quietly
async function readFail(kind,lang,mode){const tag=`read-failure(${mode}) ${kind} ${lang}`;const C=makeC(DB);await seed();let k=0;C._st.failRead=cols=>{if(!/profession_row_version|profession_category/.test(cols))return false;k++;return mode==="always"||k<=2};
  const M=load(SNIP,C,mkLS()),S=mk(kind,C,M,lang);await S.open(false);const rd=kind==="guided"?S.ready:S.S.ready;
  if(mode==="always"){chk(!rd&&(kind==="guided"?S.S.P.__le===true:S.S.lf===true),`${tag}: retry state shown, no editable defaults`);C._st.failRead=null;await S.open(false);chk(kind==="guided"?S.ready:S.S.ready,`${tag}: Try again loads the form`)}
  else chk(rd&&k>=3,`${tag}: two transient errors retried quietly, form shown`,k,rd);await C._pool.end()}
// ===== ONLY CHANGED FIELDS ARE SENT (standalone)
async function onlyChanged(lang){const tag=`only-changed std ${lang}`;const C=makeC(DB);await seed();const M=load(SNIP,C,mkLS()),S=standalone(ENTRY,M,C,UID,lang);await S.open();
  await S.click();chk(nw(C).length===0&&S.S.saved,`${tag}: nothing changed -> no write, Saved`,nw(C).length);
  S.typeName("Name Two");await S.click();let ks=nw(C).flatMap(c=>Object.keys(c[1]));chk(ks.includes("full_name")&&!ks.includes("job_title")&&!ks.includes("bio")&&!ks.includes("location"),`${tag}: name-only edit sends only full_name`,ks);
  const c0=nw(C).length;S.typeTitle("Barber");await S.click();const lastKeys=nw(C).slice(c0).flatMap(c=>Object.keys(c[1]));chk(!lastKeys.includes("full_name"),`${tag}: second save does not re-send the already-saved name`,lastKeys);
  const r=await row();chk(r.fn==="Name Two"&&r.t==="Barber"&&!NEWER.test(String(S.S.msg)),`${tag}: both own saves applied, no false newer-save warning`,r,S.S.msg);await C._pool.end()}
// ===== older PATCH held on the wire (earlier cases, still must hold): T = title PATCH, C = category PATCH
async function patchHeld(kind,lang,which){const tag=`${which==="T"?"title":"category"}-PATCH-held ${kind} ${lang}`;const CA=makeC(DB),CB=makeC(DB);const [t1,t2]=names(lang);await seed();let gate,first=null;const held=new Promise(r=>gate=r);
  CA._st.hold=async op=>{if(first)return;if(op[0]==="update"&&(which==="T"?!("profession_category"in op[1]):("profession_category"in op[1]))){first=op;await held}};
  const MA=load(SNIP,CA,mkLS()),SA=mk(kind,CA,MA,lang);await SA.open();SA.type(t1);if(which==="C")SA.pick("dental");const pA=act(SA,kind);await sleep(350);chk(!!first,`${tag}: older request reached the server and is held`);
  const MB=load(SNIP,CB,mkLS()),SB=mk(kind,CB,MB,lang);await SB.open();SB.type(t2);SB.pick("music");await act(SB,kind);const rB=await row();
  chk(rB.t===t2&&rB.c==="music"&&rB.m===true&&done(SB,kind),`${tag}: newer save on the other device applied`,rB);gate();await pA;await sleep(300);const rC=await row();
  chk(rC.t===t2&&rC.c==="music"&&rC.m===true,`${tag}: released older request did NOT overwrite title or category`,rC);
  chk(noDone(SA,kind),`${tag}: older save never says Saved / advances`);chk(NEWER.test(String(SA.S.msg)),`${tag}: older save tells the member a newer save exists`,SA.S.msg);await CA._pool.end();await CB._pool.end()}
// ===== category-only newer save by B after A loaded; A edits the title and saves
async function catOnly(kind,lang){const tag=`category-only-newer ${kind} ${lang}`;const CA=makeC(DB),CB=makeC(DB);const [t1]=names(lang);await seed();
  const MA=load(SNIP,CA,mkLS()),SA=mk(kind,CA,MA,lang);await SA.open();const MB=load(SNIP,CB,mkLS()),SB=mk(kind,CB,MB,lang);await SB.open();SB.pick("music");await act(SB,kind);const rB=await row();
  chk(rB.c==="music"&&rB.t==="Electrician",`${tag}: B saved Music only`,rB);SA.type(t1);SA.pick("food");await act(SA,kind);await sleep(300);const rC=await row();
  chk(rC.c==="music"&&rC.t==="Electrician"&&V(rC)===V(rB),`${tag}: A did not overwrite B`,rC);chk(NEWER.test(String(SA.S.msg))&&noDone(SA,kind),`${tag}: A told a newer save exists`,SA.S.msg);await CA._pool.end();await CB._pool.end()}
// ===== plain saves (title only / category only / both) and clock skew
async function plain(kind,lang,variant,skewA,skewB){const tag=`plain-${variant} ${kind} ${lang} skew${skewA/1000}/${skewB/1000}`;const C=makeC(DB);const [t1,t2]=names(lang);await seed();
  const M=load(SNIP,C,mkLS(),{skew:skewA}),S=mk(kind,C,M,lang);await S.open();
  if(variant==="title")S.type(t1);else if(variant==="cat")S.pick("food");else{S.type(t1);S.pick("food")}
  await act(S,kind);await sleep(200);const r=await row();const ok=variant==="title"?r.t===t1:variant==="cat"?r.c==="food"&&r.m===true&&r.t==="Electrician":r.t===t1&&r.c==="food"&&r.m===true;
  chk(ok&&done(S,kind)&&!NEWER.test(String(S.S.msg)),`${tag}: applied, Saved, no false warning`,r,S.S.msg);
  const M2=load(SNIP,C,mkLS(),{skew:skewB}),S2=mk(kind,C,M2,lang);await S2.open();S2.type(t2);S2.pick("music");await act(S2,kind);const r2=await row();
  chk(r2.t===t2&&r2.c==="music"&&done(S2,kind)&&!NEWER.test(String(S2.S.msg)),`${tag}: second device (different clock) saves, no false warning`,r2,S2.S.msg);await C._pool.end()}
// ===== guided draft restore: a draft title that differs from the stored one is a member edit (category follows the title)
async function draft(lang){const tag=`guided-draft ${lang}`;const C=makeC(DB);await seed();const M=load(SNIP,C,mkLS()),S=guided(ENTRY,M,C,UID,lang);
  const{data:D}=await M.owPCLoad(UID,"photo_url,bio,job_title");const P=M.owPCGForm({ok:false,photo:"",bio:"",job:""},D,UID,"A drafted bio about my work in town","Plumber");
  chk(P.bio==="A drafted bio about my work in town"&&P.job==="Plumber"&&P.__tch===true&&P.__catT===true&&P.__cat==="home"&&P.__b.bio===BIO&&P.__b.job==="Electrician",`${tag}: draft restored as an edit over the stored baseline`,P);
  const Q=M.owPCGForm({ok:false,photo:"",bio:"",job:""},D,UID,"","Electrician");chk(!Q.__tch&&Q.job==="Electrician",`${tag}: draft equal to the stored title is not an edit`);await C._pool.end()}

async function onlyChangedG(lang){const tag=`only-changed guided ${lang}`;const C=makeC(DB);await seed();const M=load(SNIP,C,mkLS()),S=guided(ENTRY,M,C,UID,lang);await S.open();
  S.typeBio("A new bio text for this member here.");await S.tap();let ks=nw(C).flatMap(c=>Object.keys(c[1]));chk(ks.includes("bio")&&!ks.includes("job_title"),`${tag}: bio-only edit sends only bio`,ks);
  const c0=nw(C).length;S.type("Barber");await S.tap();const k2=nw(C).slice(c0).flatMap(c=>Object.keys(c[1]));chk(k2.includes("job_title")&&!k2.includes("bio"),`${tag}: title-only edit does not re-send the saved bio`,k2);
  const r=await row();chk(r.bio==="A new bio text for this member here."&&r.t==="Barber"&&!NEWER.test(String(S.S.msg)),`${tag}: both own saves applied`,r,S.S.msg);await C._pool.end()}
async function loadWaits(lang){const tag=`load-waits-for-own-save ${lang}`;const C=makeC(DB);const [t1]=names(lang);await seed();let gate,first=null;const held=new Promise(r=>gate=r);C._st.hold=async op=>{if(first)return;if(op[0]==="update"){first=op;await held}};
  const M=load(SNIP,C,mkLS()),S=standalone(ENTRY,M,C,UID,lang);await S.open();S.typeTitle(t1);const pA=S.click();await sleep(300);let res=false;const L=M.owPCLoad(UID,"job_title").then(r=>{res=true;return r});await sleep(500);
  chk(!res,`${tag}: a new editor load does not return while the member's own save is in flight`);gate();await pA;const r=await L;chk(r.data&&r.data.job_title===t1,`${tag}: the load returns the post-save row`,r.data);await C._pool.end()}
async function writeFail(kind,lang){const tag=`write-503 ${kind} ${lang}`;const C=makeC(DB);const [t1]=names(lang);await seed();const M=load(SNIP,C,mkLS()),S=mk(kind,C,M,lang);await S.open();C._st.failWrite=()=>true;S.type(t1);await act(S,kind);const r=await row();
  chk(noDone(S,kind)&&S.S.msg&&r.t==="Electrician",`${tag}: failed write never says Saved, message shown, nothing stored`,S.S.msg,r);await C._pool.end()}

const langs=["en","es"];const l0=()=>"en";
if(hostile){for(const l of langs){for(const v of["late-exec","late-resp"]){await maxRepro(l,v);await maxReproG(l,v)}for(const k of["std","guided"])await earlyInput(k,l)}}
if(ONLY==="legacy"){for(const l of langs)for(const k of["std","guided"]){await readFail(k,l,"transient");for(const v of["title","cat","both"])await plain(k,l,v,0,0)}await onlyChanged(l0())}
if(ONLY==="core"){for(const k of["std","guided"]){await readFail(k,"en","transient");await readFail(k,"en","always");await patchHeld(k,"en","T");await patchHeld(k,"en","C");await catOnly(k,"en");await plain(k,"en","both",0,0)}await onlyChanged("en");await onlyChangedG("en");await loadWaits("en");for(const k of["std","guided"])await writeFail(k,"en");await draft("en")}
if(!ONLY){
 for(const l of langs){for(const k of["std","guided"]){await readFail(k,l,"transient");await readFail(k,l,"always");await patchHeld(k,l,"T");await patchHeld(k,l,"C");await catOnly(k,l);
   for(const v of["title","cat","both"])await plain(k,l,v,0,0);await plain(k,l,"both",-120000,60000);await plain(k,l,"title",90000,-30000)}
  await onlyChanged(l);await onlyChangedG(l);await loadWaits(l);for(const k of["std","guided"])await writeFail(k,l);await draft(l)}
}

// ---- v19: owPCGForm with a guided category draft (explicit choice wins over inferred; invalid drafts ignored; in-memory explicit wins over the draft)
{const M=load(SNIP,{},mkLS()),D={job_title:"Electrician",profession_category:"home",profession_category_manual:false,profession_category_stale:false,bio:"b",photo_url:""};
 const G=(P,dcr,dj="Photographer")=>M.owPCGForm(P,D,"u1","",dj,dcr);
 let o=G({},JSON.stringify({c:"food",m:1}));chk(o.__cat==="food"&&o.__catM===true&&o.__catU===true&&o.__catT===true&&o.job==="Photographer","v19 unit: explicit Food draft wins over the inferred Photography",o.__cat,o.__catM);
 o=G({},JSON.stringify({c:"food",m:0}));chk(o.__cat==="food"&&o.__catM===false&&o.__catU===true,"v19 unit: explicit pick without the manual flag keeps its flag");
 o=G({},JSON.stringify({c:null,m:0}));chk(o.__cat===null&&o.__catM===false&&o.__catU===true,"v19 unit: explicit blank pick is kept (not re-inferred)",o.__cat);
 o=G({},JSON.stringify({c:"other",m:1}));chk(o.__cat==="other"&&o.__catM===true,"v19 unit: explicit Other is kept");
 for(const bad of ["","{bad",'{"c":"zzz"}',"null","[]",'{"m":1}']){o=G({},bad);chk(o.__cat==="photo"&&o.__catM===false&&!o.__catU,"v19 unit: invalid category draft ignored -> normal inference ("+bad+")",o.__cat,o.__catU)}
 o=G({__catU:!0,__cat:"music",__catM:!0,__tch:!0,job:"Photographer"},JSON.stringify({c:"food",m:1}));chk(o.__cat==="music"&&o.__catM===true,"v19 unit: an explicit pick already in memory wins over the draft",o.__cat);
 o=G({},JSON.stringify({c:"food",m:1}),"");chk(o.__cat==="food"&&o.job==="Electrician","v19 unit: explicit pick with no title draft still applies; title is the stored one",o.__cat,o.job)}
console.log(`RESULT ${n-bad}/${n} passed`);if(bad)console.log("FAILED:",fails.join(" | "));process.exit(process.env.EXPECT_FAIL?(bad?0:1):(bad?1:0));
