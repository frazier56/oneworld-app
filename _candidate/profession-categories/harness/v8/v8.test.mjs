import {makeC,sql} from "./pgc.mjs";import {load,mirror} from "./lib.mjs";
const SNIP=process.env.SNIP||"/tmp/p8/snippet_v8.js";const MUT=process.env.MUT||"";
let bad=0,n=0;const chk=(ok,name,...x)=>{n++;if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+name,...(ok?[]:x.map(y=>JSON.stringify(y))))};
const U="u1";
async function seed(db,t,cat,manual=false,stale=false,ext=true){const C=makeC(db);await sql(db,"delete from public.profiles where id=$1",[U]);
  if(ext)await sql(db,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,t,cat,manual,stale]);
  else await sql(db,"insert into public.profiles(id,job_title,profession_category) values($1,$2,$3)",[U,t,cat]);C._pool.end();}
const row=async(db)=>(await sql(db,`select job_title,profession_category as cat${db==="t8"?",profession_category_manual as man,profession_category_stale as stale":""} from public.profiles where id=$1`,[U]))[0];
const dev=(db,lang,o={})=>{const C=makeC(db);Object.assign(C._st,o);const M=load(SNIP,C);return{C,M,E:mirror(M,C,U,lang)}};
const done=d=>d.C._pool.end();
const cases=[["en","Photographer","photo"],["co","Odontólogo","dental"]];
for(const[lang,title,want]of cases){
  // S1 Max repro: Electrician/Home, reads denied, title -> new, save; restore reads; fresh device
  await seed("t8","Electrician","home");
  let A=dev("t8",lang,{denyReadCat:true});await A.E.load();A.E.type(title);let r=await A.E.save();
  chk(r.k==="x"&&/profile was saved|se guardó/.test(r.msg)&&!r.saved,`S1a ${lang} first save under denied reads shows partial-save message, not Saved`,r.k,r.msg);
  let db=await row("t8");chk(db.job_title===title&&db.cat==="home"&&db.stale===true,`S1b ${lang} server marks category stale with the title change`,db);done(A);
  let B=dev("t8",lang);await B.E.load();chk(B.E.S.n.__cat===want&&B.E.S.n.__catM===false,`S1c ${lang} FRESH device shows ${want} (not Home as manual)`,B.E.S.n);
  r=await B.E.save();db=await row("t8");chk(r.saved&&db.cat===want&&db.stale===false&&db.man===false&&B.E.S.n.__cat===want,`S1d ${lang} fresh-device ordinary Save repairs: persisted=${want}, shown=${want}`,db,B.E.S.n.__cat);done(B);
  let Cx=dev("t8",lang);await Cx.E.load();chk(Cx.E.S.n.__cat===want&&!Cx.E.S.n.__catT,`S1e ${lang} reopen shows ${want}, nothing pending`,Cx.E.S.n);done(Cx);
  // S3 genuinely manual Food survives across devices
  await seed("t8","Odd Job","food",true);
  A=dev("t8",lang,{denyReadCat:true});await A.E.load();A.E.type(title);r=await A.E.save();db=await row("t8");
  chk(r.k==="x"&&db.cat==="food"&&db.man===true&&db.stale===false,`S3a ${lang} manual Food not marked stale by title change`,db,r.k);done(A);
  B=dev("t8",lang);await B.E.load();chk(B.E.S.n.__cat==="food"&&B.E.S.n.__catM===true,`S3b ${lang} fresh device shows manual Food`,B.E.S.n);
  r=await B.E.save();db=await row("t8");chk(db.cat==="food"&&db.man===true&&B.E.S.n.__cat==="food",`S3c ${lang} save keeps Food; persisted==shown`,db);done(B);
  // S4 category write fails after title saved (reads fine)
  await seed("t8","Electrician","home");
  A=dev("t8",lang,{denyWriteCat:true});await A.E.load();A.E.type(title);r=await A.E.save();db=await row("t8");
  chk(r.k===false&&/could not save the category|no pudimos guardar/.test(r.msg)&&db.stale===true&&db.cat==="home",`S4a ${lang} write failure after title: honest error + server stale`,r.k,db);done(A);
  B=dev("t8",lang);await B.E.load();chk(B.E.S.n.__cat===want,`S4b ${lang} other device recovers ${want}`,B.E.S.n);done(B);
}
// S5 bio-only save: no category traffic, no message
await seed("t8","Electrician","home");let A=dev("t8","en",{denyReadCat:true});await A.E.load();let r=await A.E.save();
chk(r.saved&&!A.C._st.calls.some(c=>c[0]==="update"&&"profession_category"in c[1]),"S5 no title change + denied reads => plain Saved, no category write",r);done(A);
// S6 happy path: title change with healthy reads; written in order, trigger not stale after
await seed("t8","Electrician","home");A=dev("t8","en");await A.E.load();A.E.type("Photographer");r=await A.E.save();let db=await row("t8");
chk(r.saved&&db.cat==="photo"&&db.stale===false&&db.man===false,"S6 healthy save: photo, fresh, auto",db);done(A);
// S7 explicit pick differing from match => manual; same as match => auto
A=dev("t8","en");await A.E.load();A.E.pick("food");r=await A.E.save();db=await row("t8");chk(db.cat==="food"&&db.man===true,"S7a explicit Food (differs from title) is manual",db);
A.E.pick("photo");r=await A.E.save();db=await row("t8");chk(db.cat==="photo"&&db.man===false,"S7b explicit pick equal to title match is stored auto",db);
A.E.pick(null);r=await A.E.save();db=await row("t8");chk(db.cat===null,"S7c explicit clear writes null",db);done(A);
// S8 Other -> classifier replaces; auto flag; shown==persisted
await seed("t8","Plumber","transport");A=dev("t8","en");await A.E.load();A.E.pick("other");A.E.type("Therapist");r=await A.E.save();db=await row("t8");
chk(db.cat==="wellness"&&db.man===false&&A.E.S.n.__cat==="wellness","S8 Other replaced by classifier result, stored auto, shown",db,A.E.S.n.__cat);
A.C._st.clsFail=true;A.E.pick("other");A.E.type("Zzz");r=await A.E.save();db=await row("t8");chk(db.cat==="other"&&r.saved,"S8b classifier down: Other kept, no crash",db);
A.C._st.clsFail=false;A.C._st.cls={category:"nonsense",confidence:.99};A.E.pick("other");A.E.type("Yyy");r=await A.E.save();db=await row("t8");chk(db.cat==="other","S8c classifier returns unknown category: ignored",db);done(A);
// S9 stale + user typed during slow load
await seed("t8","Electrician","home");
await sql("t8","update public.profiles set job_title='Photographer' where id=$1",[U]);
A=dev("t8","en");await A.E.load();chk((await row("t8")).stale===true&&A.E.S.n.__cat==="photo"&&A.E.S.n.__catT===true,"S9a stale loaded as re-inferred + flagged to write",A.E.S.n);
// S10 error classes: network error on first select must NOT flip to legacy select
await seed("t8","Electrician","home");A=dev("t8","en",{readErr:{code:"NETWORK",message:"fetch failed"}});await A.E.load();
chk(A.C._st.calls.filter(c=>c[0]==="select"&&/profession_category/.test(c[1])).length===1&&A.E.S.n.__cat===undefined,"S10 transient read error: one attempt, no mode flip",A.C._st.calls);done(A);
// S11 trigger direct
const T=async(q,a)=>sql("t8",q,a);
await seed("t8","Electrician","home");await T("update public.profiles set job_title='Plumber' where id=$1",[U]);chk((await row("t8")).stale===true,"S11a title change, category untouched, auto => stale");
await T("update public.profiles set profession_category='food' where id=$1",[U]);chk((await row("t8")).stale===false,"S11b different category written => fresh");
await T("update public.profiles set job_title='Painter' where id=$1",[U]);await T("update public.profiles set profession_category='food',profession_category_stale=false where id=$1",[U]);chk((await row("t8")).stale===false,"S11b2 client-style write (same category, stale=false explicit) => fresh");
await T("update public.profiles set profession_category_manual=true,profession_category='food' where id=$1",[U]);await T("update public.profiles set job_title='Odd' where id=$1",[U]);chk((await row("t8")).stale===false,"S11c manual category never stale");
await seed("t8","Electrician",null);await T("update public.profiles set job_title='Plumber' where id=$1",[U]);chk((await row("t8")).stale===false,"S11d null category never stale");
await seed("t8","Electrician","home");await T("update public.profiles set bio='x' where id=$1",[U]);chk((await row("t8")).stale===false,"S11e unrelated update does nothing");
await T("update public.profiles set job_title='Electrician', bio='y' where id=$1",[U]);chk((await row("t8")).stale===false,"S11f same title written again is not a change");
await T("update public.profiles set job_title='Painter', profession_category='food' where id=$1",[U]);chk((await row("t8")).stale===false,"S11g title+DIFFERENT category together stays fresh");
await seed("t8","Electrician","home");await T("update public.profiles set job_title='Painter', profession_category='home' where id=$1",[U]);chk((await row("t8")).stale===true,"S11h known harmless limitation: title + IDENTICAL category in one statement is treated as untouched (client re-infers)");
// S12 legacy DB (v6 only): reads fall back, no errors, same shape as v7
await seed("t8l","Electrician","home",false,false,false);A=dev("t8l","en");await A.E.load();chk(A.E.S.n.__cat==="home"&&!A.E.S.n.__catS,"S12a legacy DB: loads via fallback select, no server mode",A.E.S.n);
A.E.type("Photographer");r=await A.E.save();db=await row("t8l");chk(r.saved&&db.cat==="photo","S12b legacy DB: save works, only profession_category written",db,A.C._st.calls.filter(c=>c[0]==="update"));
chk(A.C._st.calls.filter(c=>c[0]==="update"&&"profession_category"in c[1]).every(c=>!("profession_category_manual"in c[1])),"S12c legacy DB: never sends v8 columns");done(A);
// S13 neither column: reads error, title save still goes through, partial message
await sql("t8n","delete from public.profiles");await sql("t8n","insert into public.profiles(id,job_title) values($1,'Electrician')",[U]);A=dev("t8n","en");await A.E.load();A.E.type("Photographer");r=await A.E.save();
chk(r.k==="x"&&(await sql("t8n","select job_title from public.profiles where id=$1",[U]))[0].job_title==="Photographer","S13 no category column at all: title saved, honest partial message",r.k);done(A);
// S14 two devices race
await seed("t8","Electrician","home");let D1=dev("t8","en"),D2=dev("t8","en");await D1.E.load();await D2.E.load();D1.E.type("Photographer");D2.E.type("Photographer");await Promise.all([D1.E.save(),D2.E.save()]);db=await row("t8");chk(db.cat==="photo"&&db.stale===false,"S14 two devices save same title concurrently: photo, fresh",db);done(D1);done(D2);
// S15 offline mid-save
await seed("t8","Electrician","home");A=dev("t8","en");await A.E.load();A.E.type("Photographer");A.C._st.offline=true;try{r=await A.E.save();chk(false,"S15 offline throws?",r)}catch(e){chk(true,"S15 offline: profile write throws before category (caller handles)")}done(A);
// S16 migration idempotent
const {execSync}=await import("child_process");try{execSync("psql -h 127.0.0.1 -p 55488 -U postgres -d t8 -v ON_ERROR_STOP=1 -q -f /tmp/p8/files/migration_profession_categories_v8_server_marker.sql",{stdio:"pipe"});chk(true,"S16 migration v8 re-runs cleanly (idempotent)")}catch(e){chk(false,"S16",String(e.stderr))}

// S17 onboarding "About you" call site (obzAbout): continues even when category unconfirmed; writes when healthy
async function obzSave(A,lang){const M=A.M,C=A.C,n=A.E.S.n,obzP={...n,job:n.job_title};const obzQ=await M.owPCPre(U,obzP);
  await C.from("profiles").update({job_title:obzP.job}).eq("id",U);let blocked=false,k=true;
  if(obzQ.__catT||obzQ.__catX){k=await M.owPCSave(U,{job_title:obzP.job,__cat:obzQ.__cat,__catU:obzQ.__catU,__catM:obzQ.__catM,__catS:obzQ.__catS,__catX:obzQ.__catX,__catT:!!obzQ.__catT,__jt0:obzQ.__jt0},lang,()=>{});if(k===false)blocked=true}return{blocked,k}}
for(const[lang,title,want]of cases){
  await seed("t8","Electrician","home");A=dev("t8",lang,{denyReadCat:true});await A.E.load();A.E.type(title);let o=await obzSave(A,lang);db=await row("t8");
  chk(!o.blocked&&o.k==="x"&&db.job_title===title&&db.stale===true,`S17a ${lang} onboarding About: reads denied => not blocked, title saved, server stale`,o,db);done(A);
  await seed("t8","Electrician","home");A=dev("t8",lang);await A.E.load();A.E.type(title);o=await obzSave(A,lang);db=await row("t8");
  chk(!o.blocked&&db.cat===want&&db.stale===false,`S17b ${lang} onboarding About healthy: ${want} written fresh`,o,db);done(A);
  await seed("t8","Electrician","home");A=dev("t8",lang,{denyWriteCat:true});await A.E.load();A.E.type(title);o=await obzSave(A,lang);
  chk(o.blocked,`S17c ${lang} onboarding About: category write refused => blocked with retry message (as before)`,o);done(A);
}
console.log(`\nRESULT ${n-bad}/${n} pass, ${bad} fail`);process.exit(bad?1:0);
