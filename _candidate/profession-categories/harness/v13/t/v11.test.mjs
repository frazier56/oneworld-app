// v11: Max's three v10 holds (reproduced first against the v10 client, then fixed) + the UI-state invariant.
// SRV selects the server under test: t10 (v10 migration), t11 (v10 + v11 migration). The client must be correct on both.
import {makeC,sql} from "./pgc.mjs";import {load,mirror,u} from "./lib.mjs";import {guided} from "./guided.mjs";import fs from "fs";
const SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,DB=process.env.DB||"t11",VER="v10";
let bad=0,n=0;const chk=(ok,name,...x)=>{n++;if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+name,...(ok?[]:x.map(y=>JSON.stringify(y))))};
const U="u1",sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function seed(t,cat,man=false,stale=false,db=DB){await sql(db,"delete from public.profiles where id=$1",[U]);await sql(db,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,t,cat,man,stale])}
const row=async(db=DB)=>(await sql(db,"select job_title,profession_category as cat,profession_category_manual as man,profession_category_stale as stale from public.profiles where id=$1",[U]))[0];
const dev=(lang,o={},db=DB)=>{const C=makeC(db);Object.assign(C._st,o);const M=load(SNIP,C);return{C,M,E:mirror(M,C,U,lang,VER)}};const done=d=>d.C._pool.end();
const invokes=d=>d.C._st.calls.filter(c=>c[0]==="invoke").length;
const L=[["en","Photographer",/Category not confirmed/],["co","Fotógrafo",/Categoría sin confirmar/]];
const CLS={category:"photo",confidence:.95};
// ===== V1 (Max hold 1): explicit Other is a manual pick, never replaced by the classifier
for(const[lang]of L){
 for(const mode of ["read-pending","read-done","read-denied"]){
  await seed("Electrician","food",true);
  const A=dev(lang,{cls:CLS,...(mode==="read-pending"?{readDelay:300}:{}),...(mode==="read-denied"?{denyReadCat:true}:{})});
  if(mode==="read-pending")await A.E.loadStart();else await A.E.load();
  A.E.pick("other");A.E.type("Notary Public");const r=await A.E.save();if(mode==="read-pending")await A.E.S.loaded;const d=await row();
  chk(d.cat==="other"&&d.man===true&&d.stale===false,`V1a ${lang} ${mode}: explicit Other stored as a MANUAL pick`,d,A.E.S.msg);
  chk(invokes(A)===0,`V1b ${lang} ${mode}: the classifier is not called for an explicit Other`,invokes(A));
  if(mode!=="read-denied")chk(r.saved&&A.E.S.n.__cat==="other"&&A.E.S.n.__catM===true,`V1c ${lang} ${mode}: saved state shows the committed Other`,A.E.S.n.__cat,r.saved);
  done(A)}
 // guided
 await seed("Electrician","food",true);const A=dev(lang,{cls:CLS,readDelay:300});const G=guided(ENTRY,A.M,A.C,U,lang,u);const pl=G.load();G.pick("other");G.type("Notary Public");await G.tap();await pl;const d=await row();
 chk(d.cat==="other"&&d.man===true&&invokes(A)===0&&G.P.__cat==="other"&&G.advanced===1,`V1d ${lang} guided: Other picked while the marker read is pending is stored manual, shown, advances`,d,G.P.__cat,G.advanced);done(A);
 // a fresh device sees Other as manual; title-only edit keeps it; automatic recovery cannot overwrite it
 await seed("Notary Public","other",true);const B=dev(lang,{cls:CLS});await B.E.load();chk(B.E.S.n.__cat==="other"&&B.E.S.n.__catM===true,`V1e ${lang} fresh device shows manual Other`,B.E.S.n.__cat,B.E.S.n.__catM);
 B.E.type("Notary");await B.E.save();const d2=await row();chk(d2.cat==="other"&&d2.man===true&&invokes(B)===0,`V1f ${lang} title-only edit keeps manual Other, no classifier`,d2,invokes(B));done(B);
 // legacy NON-manual other (inferred) is still fillable by the classifier on a title edit
 await seed("Notary Public","other",false);const Cc=dev(lang,{cls:{category:"admin",confidence:.9}});await Cc.E.load();Cc.E.type("Notary Public Pro");await Cc.E.save();const d3=await row();
 chk(d3.cat==="admin"&&d3.man===false,`V1g ${lang} a legacy non-manual 'other' row can still be classified`,d3);done(Cc)}
// ===== V2 (Max hold 2): write refused by the server (newer manual Food) + read-back unavailable => never show the guess
for(const[lang,title,rx]of L){
 for(const[label,t,cls]of [["typed match",title,{category:"wellness",confidence:.9}],["classifier guess","Notary Public",CLS]]){
  await seed("Electrician","home",false);const A=dev(lang,{cls}),B=dev(lang);await A.E.load();A.E.type(t);let fired=false;
  A.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!fired){fired=true;await B.E.load();B.E.pick("food");await B.E.save();A.C._st.readErr={code:"503",message:"service unavailable"}}};
  const r=await A.E.save();const d=await row();
  chk(fired&&d.cat==="food"&&d.man===true&&d.job_title===t,`V2a ${lang} ${label}: DB keeps the newer manual Food`,d,fired);
  chk(r.saved===false&&r.k==="x"&&rx.test(r.msg||""),`V2b ${lang} ${label}: not reported as saved; localized 'category not confirmed'`,r.k,r.msg);
  chk(A.E.S.n.__cat!=="wellness"&&(label==="typed match"||A.E.S.n.__cat!=="photo"),`V2c ${lang} ${label}: the classified guess is never put in the state`,A.E.S.n.__cat);
  done(A);done(B)}
 // a transient read-back failure recovers inside the save and shows the committed Food
 await seed("Electrician","home",false);const A=dev(lang),B=dev(lang);await A.E.load();A.E.type(title);let fired=false,k=0;
 A.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!fired){fired=true;await B.E.load();B.E.pick("food");await B.E.save();A.C._st.readErr={code:"503",message:"x"};k=0}
   else if(op[0]==="select"&&fired&&/profession_category/.test(op[1])){if(k++>=1)A.C._st.readErr=null}};
 const r=await A.E.save();chk(r.saved&&A.E.S.n.__cat==="food"&&A.E.S.n.__catM===true,`V2d ${lang} one failed read-back, one good: saved state is the committed Food`,A.E.S.n.__cat,r.saved);done(A);done(B);
 // guided: unconfirmed => message, no advance on the first tap
 await seed("Electrician","home",false);const A2=dev(lang),B2=dev(lang);const G=guided(ENTRY,A2.M,A2.C,U,lang,u);await G.load();G.type(title);fired=false;
 A2.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1]&&!fired){fired=true;await B2.E.load();B2.E.pick("food");await B2.E.save();A2.C._st.readErr={code:"503",message:"x"}}};
 await G.tap();const dg=await row();chk(dg.cat==="food"&&rx.test(G.msg||"")&&G.advanced===0,`V2e ${lang} guided: Food kept, message shown, stays on the step`,dg,G.msg,G.advanced);done(A2);done(B2)}
// ===== V3 (Max hold 3): title-only save pre-reads manual Food, a second device commits Music before the save returns
for(const[lang,title]of L){
 await seed("Odd Job","food",true);const A=dev(lang,{denyReadCat:true}),B=dev(lang);await A.E.load();A.E.type(title);A.C._st.denyReadCat=false;let fired=false;
 A.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!fired){fired=true;await B.E.load();B.E.pick("music");await B.E.save()}};
 const r=await A.E.save();const d=await row();
 chk(fired&&d.cat==="music"&&d.man===true&&d.job_title===title,`V3a ${lang} DB keeps the newer Music`,d,fired);
 chk(r.saved&&A.E.S.n.__cat==="music"&&A.E.S.n.__catM===true,`V3b ${lang} the shortcut save shows the committed Music, not the pre-read Food`,A.E.S.n.__cat,r.saved);
 await B.E.save();const F=dev(lang);await F.E.load();chk(F.E.S.n.__cat==="music","V3c fresh editor shows Music",F.E.S.n.__cat);done(A);done(B);done(F);
 // same through the guided About handler
 await seed("Odd Job","food",true);const A2=dev(lang,{denyReadCat:true}),B2=dev(lang);const G=guided(ENTRY,A2.M,A2.C,U,lang,u);await G.load();G.type(title);A2.C._st.denyReadCat=false;fired=false;
 A2.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!fired){fired=true;await B2.E.load();B2.E.pick("music");await B2.E.save()}};
 await G.tap();const dg=await row();chk(dg.cat==="music"&&G.P.__cat==="music"&&G.P.__catM===true&&G.advanced===1,`V3d ${lang} guided shortcut: committed Music shown, advances`,dg,G.P.__cat,G.advanced);done(A2);done(B2);
 // shortcut with the read-back unavailable: not reported as saved-with-a-value
 await seed("Odd Job","food",true);const A3=dev(lang,{denyReadCat:true});await A3.E.load();A3.E.type(title);A3.C._st.denyReadCat=false;let f3=false;
 A3.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!f3){f3=true;A3.C._st.denyReadCat=true}};
 const r3=await A3.E.save();chk(f3&&r3.saved===false&&r3.k==="x"&&A3.E.S.n.__cat!=="food","V3e "+lang+" shortcut + read-back down: unconfirmed message, no Food shown as saved",r3.k,A3.E.S.n.__cat);done(A3)}
// ===== V3f/g: nothing to write for the category (manual Food loaded, title-only edit); another device commits Music during the save
for(const[lang,title,rx]of L){
 await seed("Odd Job","food",true);const A=dev(lang),B=dev(lang);await A.E.load();A.E.type(title);let fired=false;
 A.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!fired){fired=true;await B.E.load();B.E.pick("music");await B.E.save()}};
 const r=await A.E.save();const d=await row();
 chk(fired&&d.cat==="music"&&r.saved&&A.E.S.n.__cat==="music"&&A.E.S.n.__catM===true,`V3f ${lang} no-category-write save shows the committed Music (not the loaded Food)`,d,A.E.S.n.__cat,r.saved);done(A);done(B);
 await seed("Odd Job","food",true);const A2=dev(lang),B2=dev(lang);const G=guided(ENTRY,A2.M,A2.C,U,lang,u);await G.load();G.type(title);fired=false;
 A2.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!fired){fired=true;await B2.E.load();B2.E.pick("music");await B2.E.save()}};
 await G.tap();chk(G.P.__cat==="music"&&G.advanced===1,`V3g ${lang} guided no-category-write step shows the committed Music`,G.P.__cat,G.advanced);done(A2);done(B2);
 await seed("Odd Job","food",true);const A3=dev(lang);await A3.E.load();A3.E.type(title);let f3=false;
 A3.C._st.hook=async op=>{if(op[0]==="update"&&"job_title"in op[1]&&!f3){f3=true;A3.C._st.denyReadCat=true}};
 const r3=await A3.E.save();chk(f3&&r3.saved===false&&r3.k==="x"&&rx.test(r3.msg||""),`V3h ${lang} no-category-write save + read-back down: unconfirmed, localized message`,r3.k,r3.msg);done(A3)}
// ===== V4 UI-state invariant on plain saves: after any save that reports saved, shown == committed row
for(const[lang,title]of L){
 for(const[t0,c0,m0]of [["Electrician","home",false],["Electrician","food",true],["Electrician",null,true],["",null,false],["Notary","other",true]]){
  for(const act of ["type","pick-music","pick-null","pick-other","none"]){
   await seed(t0,c0,m0);const A=dev(lang);await A.E.load();if(act==="type")A.E.type(title);else if(act==="pick-music")A.E.pick("music");else if(act==="pick-null")A.E.pick(null);else if(act==="pick-other")A.E.pick("other");
   const r=await A.E.save();const d=await row();
   chk(r.saved&&(A.E.S.n.__cat||null)===(d.cat||null),`V4 ${lang} ${t0}/${c0}/${m0} ${act}: shown == committed`,A.E.S.n.__cat,d,r.k);done(A)}}}
// ===== V6 a read-back superseded by a newer save on the same device is dropped, not reported as unconfirmed
for(const[lang,title]of L){await seed("Electrician","home",false);const A=dev(lang);await A.E.load();A.E.pick("food");let p2=null,seenUpd=false;
 A.C._st.hook=async op=>{if(op[0]==="update"&&"profession_category"in op[1])seenUpd=true;else if(op[0]==="select"&&seenUpd&&!p2){A.C._st.hook=null;p2=A.E.save("B");await sleep(200)}};
 await A.E.save("A");const r2=await p2;const h=A.E.S.hist||[],bi=h.findIndex(x=>x[2]==="B");chk(r2&&r2.saved===true&&A.E.S.n.__cat==="food"&&bi>=0&&!h.slice(bi).some(x=>x[2]==="A"),"V6 "+lang+" superseded read-back (v12): the older attempt is silent; the newer one shows the committed Food",r2&&r2.k,A.E.S.n.__cat,h);done(A)}
// ===== V5 copy: no promise that Other is re-filed; localized unconfirmed text
{const e=fs.readFileSync(ENTRY,"utf8");chk(!/best-fit category when you save/.test(e)&&/Your profile stays in Other until you pick a better-fit category\./.test(e)&&/queda en Otro hasta que elija/.test(e),"V5a hint copy: Other is not re-filed (EN+ES)");
 chk(/Category not confirmed yet/.test(e)&&/Categoría sin confirmar/.test(e),"V5b unconfirmed copy present EN+ES")}
console.log(`\nRESULT ${n-bad}/${n} pass, ${bad} fail`);process.exit(bad?1:0);
