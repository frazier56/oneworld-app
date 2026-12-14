// Max's v9 holds + new v10 cases. Run against v9 (expect the HOLD cases to FAIL) and v10 (all PASS).
import {makeC,sql} from "./pgc.mjs";import {load,mirror,u} from "./lib.mjs";import {guided} from "./guided.mjs";import pg from "/tmp/p11/node/node_modules/pg/lib/index.js";
const SNIP=process.env.SNIP,VER=process.env.VER||"v10",DB=process.env.DB||"t10",ENTRY=process.env.ENTRY;
let bad=0,n=0;const chk=(ok,name,...x)=>{n++;if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+name,...(ok?[]:x.map(y=>JSON.stringify(y))))};
const U="u1",sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function seed(t,cat,man=false,stale=false,db=DB){await sql(db,"delete from public.profiles where id=$1",[U]);await sql(db,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,t,cat,man,stale])}
const row=async(db=DB)=>(await sql(db,"select job_title,profession_category as cat,profession_category_manual as man,profession_category_stale as stale"+(VER==="v9"?"":",profession_category_title as tok")+" from public.profiles where id=$1",[U]))[0];
const dev=(lang,o={},db=DB)=>{const C=makeC(db);Object.assign(C._st,o);const M=load(SNIP,C);return{C,M,E:mirror(M,C,U,lang,VER)}};const done=d=>d.C._pool.end();
const L=[["en","Photographer"],["co","Fotógrafo"]];
const isNew=VER!=="v9";
// ===== H1 A/B overlapping save: B commits an explicit Food between A's read and A's automatic category write
for(const[lang,title]of L){
 for(const point of ["before-pre-read","before-title-update","before-category-write","before-readback"]){
  await seed("Electrician","home",false);const A=dev(lang),B=dev(lang);await A.E.load();A.E.type(title);let fired=false;
  A.C._st.hook=async op=>{const hit=point==="before-pre-read"?(op[0]==="select"&&/job_title/.test(op[1])):point==="before-title-update"?(op[0]==="update"&&"job_title"in op[1]):point==="before-category-write"?(op[0]==="update"&&"profession_category"in op[1]):(op[0]==="select"&&/job_title/.test(op[1])&&A.C._st.calls.filter(c=>c[0]==="update"&&"profession_category"in c[1]).length>0);
    if(hit&&!fired){fired=true;await B.E.load();B.E.pick("food");const r=await B.E.save();if(!r.saved)throw new Error("B save failed")}};
  const r=await A.E.save();const d=await row();
  chk(fired&&d.cat==="food"&&d.man===true&&d.stale===false&&d.job_title===title,`H1 ${lang} A/B overlap ${point}: Food (manual) survives A's save, A's title kept`,d,fired);
  chk(A.E.S.n.__cat==="food"&&A.E.S.n.__catM===true,`H1 ${lang} ${point}: A's editor shows persisted Food`,A.E.S.n.__cat,A.E.S.n.__catM);
  const F=dev(lang);await F.E.load();chk(F.E.S.n.__cat==="food","H1 fresh editor shows Food after "+point,F.E.S.n.__cat);done(A);done(B);done(F)}}
// H1x two explicit commits from another device around A's pre-read: the newer one (Music) must win, A must not re-write the older Food it read
for(const[lang,title]of L){await seed("Electrician","home",false);const A=dev(lang),B=dev(lang);await A.E.load();A.E.type(title);let step=0;
  A.C._st.hook=async op=>{if(op[0]==="select"&&/job_title/.test(op[1])&&step===0){step=1;await B.E.load();B.E.pick("food");await B.E.save()}
    else if(op[0]==="update"&&"job_title"in op[1]&&step===1){step=2;await B.E.load();B.E.pick("music");await B.E.save()}};
  await A.E.save();const d=await row();chk(step===2&&d.cat==="music"&&d.man===true&&d.job_title===title,`H1x ${lang} newer explicit Music is not overwritten by A re-writing the Food it read`,d,step);done(A);done(B)}
// H1g same overlap through the real guided About handler (B commits Food between A's pre-read and A's writes)
for(const[lang,title]of L){await seed("Electrician","home",false);const A=dev(lang),B=dev(lang);const G=guided(ENTRY,A.M,A.C,U,lang,u);await G.load();G.type(title);let fired=false;
  A.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!fired){fired=true;await B.E.load();B.E.pick("food");await B.E.save()}};
  await G.tap();const d=await row();chk(fired&&d.cat==="food"&&d.man===true&&d.job_title===title,`H1g ${lang} guided A/B overlap: Food stays`,d,G.P.__cat);chk(G.P.__cat==="food"&&G.advanced===1,`H1g ${lang} guided shows persisted Food and advances`,G.P.__cat,G.advanced);done(A);done(B)}
// ===== H2 explicit blank survives title-only edits across fresh sessions
for(const[lang,title]of L){await seed("Electrician","home",false);let A=dev(lang);await A.E.load();A.E.pick(null);await A.E.save();let d=await row();
  chk(d.cat===null&&d.man===true,`H2a ${lang} explicit clear stored null+manual`,d);chk(A.E.S.n.__cat==null&&A.E.S.n.__catM===true,`H2a2 ${lang} same session keeps the blank as manual`,A.E.S.n.__cat,A.E.S.n.__catM);
  A.E.type(title);await A.E.save();d=await row();chk(d.cat===null&&d.man===true&&d.job_title===title,`H2a3 ${lang} same session: typing a title then Save keeps the blank`,d);done(A);
  await seed("Electrician",null,true);A=dev(lang);await A.E.load();chk(A.E.S.n.__cat==null&&A.E.S.n.__catM===true,`H2b ${lang} fresh client reads the manual blank marker`,A.E.S.n.__cat,A.E.S.n.__catM);
  A.E.type(title);chk(A.E.S.n.__cat==null,`H2c ${lang} typing does not infer a category into a manual blank`,A.E.S.n.__cat);const r=await A.E.save();d=await row();
  chk(r.saved&&d.cat===null&&d.man===true&&d.stale===false&&d.job_title===title,`H2d ${lang} title-only edit from a fresh session keeps the explicit blank`,d);done(A);
  const B=dev(lang,{denyReadCat:true});await B.E.load();B.E.type(title+" Pro");await B.E.save();d=await row();chk(d.cat===null&&d.man===true&&d.stale===false,`H2e ${lang} unconfirmed read: server still keeps the blank`,d);done(B);
  const C3=dev(lang);await C3.E.load();await C3.E.save();d=await row();chk(d.cat===null&&d.man===true,`H2f ${lang} later ordinary Save from another fresh session keeps the blank`,d);done(C3);
  await seed("Electrician",null,true);const A4=dev(lang);const G=guided(ENTRY,A4.M,A4.C,U,lang,u);await G.load();G.type(title);await G.tap();d=await row();
  chk(d.cat===null&&d.man===true&&d.job_title===title&&G.advanced===1,`H2g ${lang} guided About: title-only edit keeps the explicit blank and advances`,d,G.advanced,G.msg);done(A4);
  // recovery still works for non-manual stale/originally-null rows
  await seed("",null,false);const R1=dev(lang,{denyReadCat:true});await R1.E.load();R1.E.type(title);await R1.E.save();d=await row();chk(d.stale===true&&d.cat===null,`H2h ${lang} originally-null non-manual row: title edit marks stale`,d);done(R1);
  const R2=dev(lang);await R2.E.load();await R2.E.save();d=await row();chk(d.cat==="photo"&&d.stale===false&&d.man===false,`H2i ${lang} ... and a fresh session recovers it`,d);done(R2)}
// ===== H3 late read after a confirmed save
for(const[lang,title]of L){await seed("Electrician","food",true);const A=dev(lang,{lateDelay:700});await A.E.loadStart();await sleep(150);A.C._st.lateDelay=0;
  A.E.pick("home");const r=await A.E.save();let d=await row();chk(r.saved&&d.cat==="home"&&d.man===true,`H3a ${lang} Home saved while the first (Food) read is still in flight`,d);
  chk(A.E.S.n.__cat==="home","H3b editor shows Home right after Save",A.E.S.n.__cat);await A.E.S.loaded;await sleep(50);
  chk(A.E.S.n.__cat==="home"&&A.E.S.n.__catM===true,`H3c ${lang} the old Food read arrives afterwards: editor still Home`,A.E.S.n.__cat);
  const F=dev(lang);await F.E.load();chk(F.E.S.n.__cat==="home","H3d fresh editor shows Home",F.E.S.n.__cat);done(A);done(F);
  // guided
  await seed("Electrician","food",true);const A2=dev(lang,{lateDelay:700});const G=guided(ENTRY,A2.M,A2.C,U,lang,u);const pl=G.load();await sleep(250);A2.C._st.lateDelay=0;
  G.pick("home");await G.tap();d=await row();chk(d.cat==="home"&&d.man===true&&G.advanced===1,`H3e ${lang} guided: Home saved while the Food read is in flight`,d,G.advanced);await pl;await sleep(50);
  chk(G.P.__cat==="home"&&G.P.__catM===true,`H3f ${lang} guided: the old Food read arrives afterwards: still Home`,G.P.__cat);done(A2)}
// H3h a read issued while the category write is in flight (answer delivered late) must be discarded too
for(const[lang,title]of L){await seed("Electrician","food",true);const A=dev(lang);await A.E.load();A.E.pick("home");let rp=null;
  A.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!rp){A.C._st.lateDelay=300;rp=A.M.owPCRead(U);await sleep(30);A.C._st.lateDelay=0}};
  const r=await A.E.save();const rr=await rp;chk(r.saved&&rr&&rr.error&&rr.error.code==="LATE"&&A.E.S.n.__cat==="home",`H3h ${lang} read started during the write and answered after it is discarded`,rr&&rr.error,A.E.S.n.__cat);done(A)}
// ===== S: server-side rule, raw statements (any client shape)
{const T=(q,a=[])=>sql(DB,q,a);const T9=VER==="v9";let d;
 await seed("Electrician","food",true);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false where id='u1'");d=await row();
 chk(d.cat==="food"&&d.man===true&&d.stale===false,"S1 v9-shaped automatic write on a manual row is a no-op",d);
 await seed("Electrician",null,true);await T("update public.profiles set job_title='Photographer',profession_category='photo',profession_category_manual=false,profession_category_stale=false where id='u1'");d=await row();
 chk(d.cat===null&&d.man===true&&d.stale===false&&d.job_title==="Photographer","S2 automatic write on an explicit blank is a no-op; the title still changes",d);
 await seed("Electrician","food",true);await T("update public.profiles set profession_category='other',profession_category_manual=false,profession_category_stale=false where id='u1'");d=await row();
 chk(DB.startsWith("t11")?(d.cat==="food"&&d.man===true):(d.cat==="other"&&d.man===false),DB.startsWith("t11")?"S3 (v11 server) an automatic 'other' write can no longer demote a manual Food":"S3 (v10 server) the v10 explicit-Other exception still behaves as shipped",d);
 if(DB.startsWith("t11")){await seed("Electrician","other",true);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false where id='u1'");d=await row();chk(d.cat==="other"&&d.man===true,"S3b (v11 server) a manual Other is never replaced by an automatic write",d);
  await seed("Electrician","other",false);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false where id='u1'");d=await row();chk(d.cat==="photo"&&d.man===false,"S3c (v11 server) a legacy non-manual other can still be filled",d)}
 if(!T9){
 await seed("Photographer","home",false,true);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false,profession_category_title='photographer' where id='u1'");d=await row();
 chk(d.cat==="photo"&&d.stale===false&&d.tok===null,"S4 token matches current title: written fresh, token consumed (null at rest)",d);
 await seed("Plumber","home",false,true);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false,profession_category_title='photographer' where id='u1'");d=await row();
 chk(d.cat==="home"&&d.stale===true,"S5 token for another title: write discarded, row stays stale",d);
 await seed("Plumber","home",false,false);await T("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false,profession_category_title='photographer' where id='u1'");d=await row();
 chk(d.cat==="home"&&d.stale===false,"S6 outdated write on a fresh consistent row changes nothing",d);
 await seed("Photographer","home",false,true);await T("update public.profiles set profession_category='home',profession_category_stale=false,profession_category_title='electrician' where id='u1'");d=await row();
 chk(d.cat==="home"&&d.stale===true,"S7 outdated re-write of the same category cannot clear stale",d);
 await seed("Électricien  ","home",false,true);await T("update public.profiles set profession_category='home',profession_category_stale=false,profession_category_title='ELECTRICIEN' where id='u1'");d=await row();
 chk(d.stale===false,"S8 token compared after normalisation (case, accents, spaces)",d);
 await seed("Electrician","home",false);await T("update public.profiles set profession_category='food',profession_category_manual=true where id='u1'");d=await row();chk(d.cat==="food"&&d.man===true&&d.stale===false,"S9 explicit manual write over an automatic row lands",d);
 await seed("Electrician","food",true);await T("update public.profiles set profession_category='music',profession_category_manual=true where id='u1'");d=await row();chk(d.cat==="music"&&d.man===true,"S10 explicit manual write over a manual row lands (last explicit wins)",d);
 await seed("Electrician","food",true);await T("update public.profiles set profession_category=null,profession_category_manual=true where id='u1'");d=await row();chk(d.cat===null&&d.man===true&&d.stale===false,"S11 explicit blank over a manual row lands",d);
 await seed("Electrician","food",true);await T("update public.profiles set job_title='Plumber' where id='u1'");d=await row();chk(d.cat==="food"&&d.man===true&&d.stale===false,"S12 title-only update never touches a manual row",d);
 }
 // S13 real row-lock concurrency: the automatic statement waits for the explicit writer, then sees the committed row
 const mk=async()=>{const c=new pg.Client({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:DB});await c.connect();await c.query("set role authenticated");return c};
 for(const order of ["explicit-first","auto-first"]){await seed("Electrician","home",false);const c1=await mk(),c2=await mk();let p2;
  if(order==="explicit-first"){await c1.query("begin");await c1.query("update public.profiles set profession_category='food',profession_category_manual=true where id='u1'");
   p2=c2.query("update public.profiles set job_title='Photographer' where id='u1'").then(()=>c2.query("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false"+(T9?"":",profession_category_title='photographer'")+" where id='u1'"));
   await sleep(200);await c1.query("commit");await p2;d=await row();chk(d.cat==="food"&&d.man===true,"S13a automatic statement queued behind an uncommitted explicit pick: Food wins",d)}
  else{await c1.query("begin");await c1.query("update public.profiles set job_title='Photographer' where id='u1'");await c1.query("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false"+(T9?"":",profession_category_title='photographer'")+" where id='u1'");
   p2=c2.query("update public.profiles set profession_category='food',profession_category_manual=true where id='u1'");await sleep(200);await c1.query("commit");await p2;d=await row();chk(d.cat==="food"&&d.man===true&&d.stale===false,"S13b explicit pick queued behind an uncommitted automatic write: Food wins",d)}
  await c1.end();await c2.end()}
 if(!T9){await seed("Electrician","home",false);const c1=await mk(),c2=await mk();await c1.query("begin");await c1.query("update public.profiles set job_title='Plumber' where id='u1'");
  const p2=c2.query("update public.profiles set profession_category='photo',profession_category_manual=false,profession_category_stale=false,profession_category_title='photographer' where id='u1'");await sleep(200);await c1.query("commit");await p2;d=await row();
  chk(d.job_title==="Plumber"&&d.cat!=="photo","S13c automatic write derived for Photographer queued behind a title change to Plumber is discarded",d);await c1.end();await c2.end()}
}
// ===== O (v11): an explicit Other pick over a manual row is a MANUAL choice; the classifier is not involved
for(const[lang]of L){await seed("Electrician","food",true);const A=dev(lang,{cls:{category:"admin",confidence:.9}});await A.E.load();A.E.pick("other");A.E.type("Notary Public");const r=await A.E.save();const d=await row();
  chk(r.saved&&d.cat==="other"&&d.man===true&&!A.C._st.calls.some(c=>c[0]==="invoke"),`O1 ${lang} explicit Other replaces a manual Food and stays Other (manual), no classifier call`,d);done(A);
  await seed("Electrician","food",true);const B=dev(lang,{clsFail:true});await B.E.load();B.E.pick("other");B.E.type("Notary Public");await B.E.save();const d2=await row();chk(d2.cat==="other"&&d2.man===true,`O2 ${lang} classifier down: Other is stored manual`,d2);done(B)}
console.log(`\nRESULT ${n-bad}/${n} pass, ${bad} fail`);process.exit(bad?1:0);
