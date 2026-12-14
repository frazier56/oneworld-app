import {makeC,sql} from "./pgc.mjs";import {load,mirror,u} from "./lib.mjs";import {guided} from "./guided.mjs";import {execSync} from "child_process";
const SNIP=process.env.SNIP,VER=process.env.VER||"v10",DB=process.env.DB||"t10",ENTRY=process.env.ENTRY,MIG=process.env.MIG||"/tmp/p10/migration_profession_categories_v9_manual_intent.sql";
const CAT="/tmp/p10",PSQL=`psql -h 127.0.0.1 -p ${process.env.PGPORT||55489} -U postgres -v ON_ERROR_STOP=1 -q`;
let bad=0,n=0;const chk=(ok,name,...x)=>{n++;if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+name,...(ok?[]:x.map(y=>JSON.stringify(y))))};
const U="u1";
async function seed(t,cat,man=false,stale=false,db=DB){await sql(db,"delete from public.profiles where id=$1",[U]);await sql(db,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,t,cat,man,stale])}
const row=async(db=DB)=>(await sql(db,"select job_title,profession_category as cat,profession_category_manual as man,profession_category_stale as stale from public.profiles where id=$1",[U]))[0];
const dev=(lang,o={},db=DB)=>{const C=makeC(db);Object.assign(C._st,o);const M=load(SNIP,C);return{C,M,E:mirror(M,C,U,lang,VER)}};const done=d=>d.C._pool.end();
const L=[["en","Photographer","photo"],["co","Fotógrafo","photo"]];
// ---------- M1 backfill on existing base-schema rows
async function freshBase(name,mig){await sql("postgres",`drop database if exists ${name}`);await sql("postgres",`create database ${name}`);
  for(const f of [`${CAT}/stub.sql`,`${CAT}/migration_profession_categories.sql`])execSync(`${PSQL} -d ${name} -f ${f}`,{stdio:"pipe"});}
await freshBase("t10b");
const rows=[["b1","Electrician","food"],["b2","Electrician","home"],["b3","Photographer","photo"],["b4","Electrician",null],["b5","Electrician","other"],["b6","","food"],["b7","Fotógrafo","food"],["b8","Odontólogo","dental"],["b9","Plumber","transport"]];
for(const[i,t,c]of rows)await sql("t10b","insert into public.profiles(id,job_title,profession_category) values($1,$2,$3)",[i,t,c]);
if(VER==="v8"){execSync(`${PSQL} -d t10b -f ${CAT}/migration_profession_categories_v8_server_marker.sql`,{stdio:"pipe"})}else{execSync(`${PSQL} -d t10b -f ${CAT}/migration_profession_categories_v9_manual_intent.sql`,{stdio:"pipe"});if(VER!=="v9")execSync(`${PSQL} -d t10b -f ${CAT}/w/migration_profession_categories_v10_server_owned.sql`,{stdio:"pipe"})}
{const C0=makeC("t10b");const M0=load(SNIP,C0);
 const got=Object.fromEntries((await sql("t10b","select id,profession_category_manual m,profession_category_stale s,profession_category c from public.profiles")).map(r=>[r.id,r]));
 for(const[i,t,c]of rows){const want=!!c&&c!=="other"&&c!==M0.owPCMatch(t);chk(got[i].m===want,`M1 backfill ${i} (${t||"blank"}/${c}) manual==${want}`,got[i])}
 chk(got.b1.m===true,"M1 headline: existing Electrician+Food is manual after migration",got.b1);C0._pool.end()}
// M1b Electrician+Food survives partial title change + fresh device + ordinary save
{const lang="co";const db="t10b";await sql(db,"update public.profiles set job_title='Electrician',profession_category='food',profession_category_manual=profession_category_manual where id='b1'");
 // run flow for b1 using U="b1" via dedicated rows
 const run=async(id)=>{const C=makeC(db,{});Object.assign(C._st,{denyReadCat:true});const M=load(SNIP,C);const E=mirror(M,C,id,lang,VER);await E.load();E.type("Fotógrafo");const r=await E.save();C._pool.end();
   const C2=makeC(db);const M2=load(SNIP,C2);const E2=mirror(M2,C2,id,lang,VER);await E2.load();const shown=E2.S.n.__cat;const r2=await E2.save();C2._pool.end();
   const d=(await sql(db,"select profession_category c from public.profiles where id=$1",[id]))[0];return{shown,saved:r2.saved,persisted:d.c,first:r.k}};
 const o=await run("b1");chk(o.shown==="food"&&o.persisted==="food","M1b Electrician+Food stays Food after title-only partial save, fresh device, ordinary Save",o)}
// ---------- M2 explicit pick equal to inference is manual
for(const[lang]of L){await seed("Electrician","food");let A=dev(lang);await A.E.load();A.E.pick("home");let r=await A.E.save();let d=await row();
  chk(r.saved&&d.cat==="home"&&d.man===true,`M2a ${lang} explicit Home for Electrician saved manual=true`,d);
  done(A);A=dev(lang,{denyReadCat:true});await A.E.load();A.E.type(lang==="en"?"Photographer":"Fotógrafo");r=await A.E.save();d=await row();
  chk(d.cat==="home"&&d.man===true&&d.stale===false,`M2b ${lang} later partial title change leaves Home manual, not stale`,d);done(A);
  const B=dev(lang);await B.E.load();chk(B.E.S.n.__cat==="home"&&B.E.S.n.__catM===true,`M2c ${lang} fresh viewer shows Home (not re-inferred Photography)`,B.E.S.n);const r3=await B.E.save();d=await row();chk(d.cat==="home","M2d ordinary Save from fresh device keeps Home",d);done(B)}
// ---------- M3 choose Food and Save while the marker read is pending
for(const[lang,title]of L){await seed("Electrician","home");const A=dev(lang,{readDelay:300});await A.E.loadStart();
  A.E.pick("food");const r=await A.E.save();await A.E.S.loaded;const up=A.C._st.calls.filter(c=>c[0]==="update"&&"profession_category"in c[1]);
  let d=await row();chk(d.cat==="food"&&d.man===true,`M3a ${lang} Food saved with read pending => manual=true written`,d,up);
  chk(up.every(c=>"profession_category_manual"in c[1]),`M3b ${lang} every category write carried the manual flag`,up);done(A);
  const B=dev(lang,{denyReadCat:true});await B.E.load();B.E.type(title);await B.E.save();d=await row();chk(d.cat==="food"&&d.man===true&&d.stale===false,`M3c ${lang} later title-only save from another device keeps Food`,d);done(B);
  const Cc=dev(lang);await Cc.E.load();await Cc.E.save();d=await row();chk(d.cat==="food","M3d fresh device ordinary save keeps Food",d);done(Cc)}
// ---------- M4 guided About, stored manual Food that matches the title, title-only edit
for(const[lang,title]of[["en","Photographer"],["co","Fotógrafo"]]){
  await seed("Odd Job","food",true);const A=dev(lang);const G=guided(ENTRY,A.E.__m||A.M,A.C,U,lang,u);await G.load();
  chk(G.P.__cat==="food"&&G.P.__catM===true,`M4a ${lang} guided loads stored manual Food`,G.P);G.type(title);await G.tap();let d=await row();
  chk(d.cat==="food"&&d.man===true,`M4b ${lang} guided title-only edit to ${title} keeps Food (manual)`,d,G.msg);done(A);
  // matching variant: title where inference==Food
  await seed("Chef","food",true);const A2=dev(lang);const G2=guided(ENTRY,A2.M,A2.C,U,lang,u);await G2.load();G2.type(title);await G2.tap();d=await row();chk(d.cat==="food"&&d.man===true,`M4c ${lang} guided: manual Food whose title matches Food, edit to ${title}, still Food`,d);done(A2)}
// ---------- M5 originally blank category, partial first title save, fresh contexts
for(const[lang,title,want]of L){await seed("",null);let A=dev(lang,{denyReadCat:true});await A.E.load();A.E.type(title);let r=await A.E.save();let d=await row();
  chk(d.job_title===title&&d.stale===true,`M5a ${lang} blank category + title saved with reads denied => server marks stale`,d);done(A);
  const B=dev(lang);await B.E.load();chk(B.E.S.n.__cat===want,`M5b ${lang} fresh context re-infers ${want} for the blank category`,B.E.S.n);r=await B.E.save();d=await row();
  chk(r.saved&&d.cat===want&&d.stale===false,`M5c ${lang} ordinary Save repairs to ${want}`,d);done(B);
  const Cc=dev(lang);await Cc.E.load();chk(Cc.E.S.n.__cat===want&&!Cc.E.S.n.__catT,`M5d ${lang} reopen shows ${want}, nothing pending`,Cc.E.S.n);done(Cc)}
// explicit clear is respected (manual blank)
await seed("Electrician","home");{const A=dev("en");await A.E.load();A.E.pick(null);await A.E.save();let d=await row();chk(d.cat===null&&d.man===true,"M5e explicit clear stored as manual blank",d);done(A);const B=dev("en");await B.E.load();chk(B.E.S.n.__cat==null&&!B.E.S.n.__catT,"M5f fresh device respects explicit blank",B.E.S.n);done(B)}
// ---------- M6 guided partial-save message
for(const[lang,title,rx]of[["en","Photographer",/profile was saved/],["co","Fotógrafo",/se guard/]]){
  await seed("Electrician","home");const A=dev(lang,{denyReadCat:true});const G=guided(ENTRY,A.M,A.C,U,lang,u);await G.load();G.type(title);await G.tap();
  chk(rx.test(G.msg||"")&&G.advanced===0,`M6a ${lang} guided: unconfirmed read shows localized partial-save message, stays on step`,G.msg,G.advanced);
  let d=await row();chk(d.job_title===title&&d.stale===true&&d.cat==="home","M6b title saved, server stale",d);
  await G.tap();chk(G.advanced===1,`M6c ${lang} second Continue proceeds`,G.advanced);
  G.type(title+"x");await G.tap();chk(G.advanced===1&&!!G.msg,`M6d ${lang} editing the title re-arms the notice`,G.advanced,G.msg);done(A);
  await seed("Electrician","home");const A2=dev(lang,{denyWriteCat:true});const G2=guided(ENTRY,A2.M,A2.C,U,lang,u);await G2.load();G2.type(title);await G2.tap();
  chk(G2.advanced===0&&!!G2.msg,`M6e ${lang} guided: category write refused still blocks with message`,G2.msg);done(A2);
  await seed("Electrician","home");const A3=dev(lang);const G3=guided(ENTRY,A3.M,A3.C,U,lang,u);await G3.load();G3.type(title);await G3.tap();d=await row();
  chk(G3.advanced===1&&!G3.msg&&d.cat==="photo","M6f healthy guided: advances, writes photo",d,G3.msg);done(A3)}
// ---------- stale second device must not overwrite another device's explicit manual choice (Pre-save re-read)
for(const[lang,title]of L){await seed("Chef","food",false);const A=dev(lang);await A.E.load();A.E.type(title);
  const B=dev(lang);await B.E.load();B.E.pick("home");await B.E.save();let d=await row();chk(d.cat==="home"&&d.man===true,"X0 other device saved explicit Home",d);
  const r=await A.E.save();d=await row();chk(d.cat==="home"&&d.man===true&&A.E.S.n.__cat==="home",`X1 ${lang} stale device with an unsaved title edit saves: Home (manual) stays, shown==persisted`,d,A.E.S.n.__cat);done(A);done(B)}
// ---------- trigger direct
{const T=q=>sql(DB,q,[]);await seed("Electrician","home",false);await T("update public.profiles set job_title='Plumber' where id='u1'");chk((await row()).stale===true,"T1 auto row: title change => stale");
 await seed("Electrician","food",true);await T("update public.profiles set job_title='Plumber' where id='u1'");chk((await row()).stale===false,"T2 manual row: title change never stale");
 await seed("",null,false);await T("update public.profiles set job_title='Photographer' where id='u1'");chk((await row()).stale===true,"T4 null category: title change => stale");
 await seed("Electrician","home",false,true);await T("update public.profiles set job_title='Plumber', profession_category_manual=true where id='u1'");chk((await row()).stale===false,"T6 stale auto row becoming manual is cleared by the trigger");
 await seed("Electrician","home",false);await T("update public.profiles set job_title='Plumber', profession_category='transport' where id='u1'");chk((await row()).stale===false,"T5 title + new category in one statement => fresh");}
// ---------- legacy / older DB degrade safely
{const db="t10l";await sql(db,"delete from public.profiles");await sql(db,"insert into public.profiles(id,job_title,profession_category) values($1,'Electrician','home')",[U]);
 const A=dev("en",{},db);await A.E.load();A.E.type("Photographer");const r=await A.E.save();const d=(await sql(db,"select profession_category c from public.profiles where id=$1",[U]))[0];
 chk(r.saved&&d.c==="photo","L1 legacy DB (no marker columns): save works via fallback",r,d);
 const ups=A.C._st.calls.filter(c=>c[0]==="update"&&"profession_category"in c[1]);
 chk(VER==="v9"?(ups.length===2&&ups[0][1].profession_category_manual!==undefined&&ups[1][1].profession_category_manual===undefined):(ups.length===3&&ups[0][1].profession_category_title!==undefined&&ups[1][1].profession_category_title===undefined&&ups[1][1].profession_category_manual!==undefined&&ups[2][1].profession_category_manual===undefined),"L2 first write with title+flags errors, retries without title, then without flags",ups);
 A.E.pick("food");const before=A.C._st.calls.length;await A.E.save();const ups2=A.C._st.calls.slice(before).filter(c=>c[0]==="update"&&"profession_category"in c[1]);chk(ups2.length===1&&ups2[0][1].profession_category_manual===undefined&&ups2[0][1].profession_category_title===undefined,"L3 second save in same session skips flags and title (cached unavailable)",ups2);done(A)}
// v9 database (flags, no title column): v10 client degrades to the v9 write
if(VER!=="v9"){const db="t10v9";await sql(db,"delete from public.profiles");await sql(db,"insert into public.profiles(id,job_title,profession_category) values($1,'Electrician','home')",[U]);
 const A=dev("en",{},db);await A.E.load();A.E.type("Photographer");const r=await A.E.save();const d=(await sql(db,"select profession_category c,profession_category_manual m,profession_category_stale s from public.profiles where id=$1",[U]))[0];
 chk(r.saved&&d.c==="photo"&&d.m===false&&d.s===false,"L4 v9 database (no title column): save works via the v9 write",r,d);
 const ups=A.C._st.calls.filter(c=>c[0]==="update"&&"profession_category"in c[1]);chk(ups.length===2&&ups[1][1].profession_category_title===undefined&&ups[1][1].profession_category_manual!==undefined,"L5 title dropped, flags kept",ups);
 chk(A.E.S.n.__cat==="photo","L6 editor shows photo after fallback",A.E.S.n);done(A)}
console.log(`\nRESULT ${n-bad}/${n} pass, ${bad} fail`);process.exit(bad?1:0);
