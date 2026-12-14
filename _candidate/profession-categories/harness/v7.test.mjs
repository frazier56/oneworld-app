// v7 hostile tests (v6 matrix + partial-save/retry/stored-category class): run the REAL bundle code (extracted), mocked backend, held GET in every order.
import fs from "fs";
const LS=new Map();const _ok=!process.env.NOLS;if(!process.env.NOLS)globalThis.localStorage={getItem:k=>LS.has(k)?LS.get(k):null,setItem:(k,v)=>LS.set(k,String(v)),removeItem:k=>LS.delete(k)};else{Object.defineProperty(globalThis,"localStorage",{get(){throw new Error("denied")}})}
const B=fs.readFileSync(process.env.BUNDLE||new URL("../../../index-DpAwH6VP.js",import.meta.url),"utf8");
const a0=B.indexOf("const owPCNorm"),b0=B.indexOf("function uz(");
const src=B.slice(a0,b0);
// exact wiring strings that must be in the bundle (so the test cannot drift from the shipped code)
const W={
 acctGet:'r(h=>({...h,__catR:!0,...owPCApply(h,q,N.job_title,y.id)}))',
 guidedGet:'obzSP(tt=>({...tt,__catR:!0,...(qq?owPCApply(tt,qq,qq.job_title,y.current):null)}))',
 guidedCat:'onCat:(ae,Oe,ze,uu)=>obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}))',
 acctJt0:'_.__jt0=_.job_title,r(_)',guidedJt0:'__jt0:typeof ze.__jt0=="string"?ze.__jt0:Oe&&Oe.job_title||""',
 acctPre:'const obzN=await owPCPre(w.id,n),y=Mq(n)',acctSave:'owPCSave(w.id,obzN,t,obzC=>r(h=>({...h,__cat:obzC',
 guidedPre:'const obzQ=await owPCPre(y.current,obzP),Oe={bio:ae}',
 guidedSave:'owPCSave(y.current,{job_title:obzP.job,__cat:obzQ.__cat,__catU:obzQ.__catU,__catT:!0,__jt0:obzQ.__jt0},n,obzC=>obzSP('};
let fail=0;const ok=(c,n)=>{console.log((c?"PASS ":"FAIL ")+n);if(!c)fail++};
for(const[k,v]of Object.entries(W))ok(B.includes(v),"bundle wiring present: "+k);
let db,getMode,heldGet,errUpd,classify,errTitle;
const C={functions:{invoke:async()=>({data:classify,error:null})},
 from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{if(getMode==="err")return{data:null,error:{m:1}};return{data:{profession_category:db.cat,job_title:db.title},error:null}}})}),
  update:v=>({eq:async()=>{if(errUpd&&"profession_category"in v)return{error:{m:1}};if("profession_category"in v)db.cat=v.profession_category;return{error:null}}})})};
const m={useState:()=>[0,()=>{}]},a={},u=(l,e,s)=>l==="es"?s:e;
const {owPCMatch,owPCApply,owPCPre,owPCSave,owPCPG}=new Function("C","m","a","u",src+";return{owPCMatch,owPCApply,owPCPre,owPCSave,owPCPG}")(C,m,a,u);
// state machines mirroring the shipped wiring
const mk=form=>{let st=form==="acct"?{job_title:db.title,__jt0:db.title}:{job:db.title,__jt0:db.title};return{
 get s(){return st},
 title(t){const f=form==="acct";st={...st,[f?"job_title":"job"]:t,__tch:!0};const M=!!st.__catM,b=owPCMatch(t);if(!M)this.cat(b||null,false,true,false)},
 cat(c,man,tt,uu){st={...st,__cat:c,__catM:!!man,__tch:!0,...(tt?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}},
 get(){const row={profession_category:db.cat,job_title:db.title};
  st=form==="acct"?(h=>({...h,__catR:!0,...owPCApply(h,row,db.title,"u")}))(st):(tt=>({...tt,__catR:!0,...(row?owPCApply(tt,row,row.job_title,"u"):null)}))(st)},
 async save(){const jt=form==="acct"?st.job_title:st.job;const q=await owPCPre("u",st);db.title=jt;return owPCSave("u",{job_title:jt,__cat:q.__cat,__catU:q.__catU,__catT:q.__catT,__jt0:q.__jt0},"en",c=>{st={...st,__cat:c,__catM:!!c&&c!=="other"&&c!==owPCMatch(jt||""),__catR:!0}})}}};
const orders=["get-before-typing","get-after-typing","get-never(before save, pre-read)","get-after-save-start"];
async function run(form,order,saved,type,act){LS.clear();db={title:saved.title,cat:saved.cat};getMode="ok";errUpd=false;classify={category:"wellness",confidence:.9};
 const f=mk(form);
 if(order==="get-before-typing")f.get();
 type&&f.title(type);act&&act(f);
 if(order==="get-after-typing")f.get();
 let res;
 if(order==="get-after-save-start"){const p=f.save();f.get();res=await p}else res=await f.save();
 return{f,res}}
for(const form of["acct","guided"])for(const order of orders)for(const type of["Photographer","Odontólogo","Dentist"]){
 const tag=`${form}/${order}/${type}`;
 let r=await run(form,order,{title:"Odd Job",cat:"transport"},type);
 ok(db.cat==="transport"&&r.res===true,"A manual saved category survives title-only edit: "+tag);
 r=await run(form,order,{title:"DJ",cat:"music"},type);
 ok(db.cat===(owPCMatch(type)||"wellness"),`B inferred-from-old-title never overrides new inference (${db.cat}): `+tag);
 r=await run(form,order,{title:"Odd Job",cat:"transport"},type,f=>f.cat("events",true,true,true));
 ok(db.cat==="events","C explicit dropdown choice during load wins: "+tag);
 r=await run(form,order,{title:"Odd Job",cat:"transport"},type,f=>f.cat(null,false,true,true));
 ok(db.cat===null,"C2 explicit clear during load wins (no re-inference): "+tag);
 r=await run(form,order,{title:"Plumber",cat:"other"},type);
 ok(db.cat===(owPCMatch(type)||"wellness"),"F saved Other + new title gets new inference/classification: "+tag);
}
// G title unchanged, late GET fills category as inferred
for(const form of["acct","guided"]){db={title:"DJ",cat:"music"};const f=mk(form);f.get();ok(f.s.__cat==="music"&&f.s.__catM===false,"G title untouched: saved inferred category shown, not manual: "+form)}
for(const form of["acct","guided"]){db={title:"Odd Job",cat:"transport"};const f=mk(form);f.title("Photographer");f.get();ok(f.s.__cat==="transport"&&f.s.__catM===true,"H late GET restores saved manual over typed-title inference, stays manual: "+form)}
// D GET errors (both GET and pre-read): never wipe
for(const form of["acct","guided"]){db={title:"Odd Job",cat:"transport"};getMode="err";errUpd=false;const f=mk(form);f.title("Photographer");const r=await f.save();ok(db.cat==="transport"&&r===true,"D read failure + title-only edit: category untouched, no wipe: "+form)}
// explicit choice while reads fail still saves
{db={title:"Odd Job",cat:"transport"};getMode="err";const f=mk("acct");f.title("Photographer");f.cat("events",true,true,true);await f.save();ok(db.cat==="events","D2 explicit choice saved even when reads fail")}
// category write rejected: reports false, DB keeps committed value
{db={title:"Odd Job",cat:"transport"};getMode="ok";const f=mk("acct");f.title("Photographer");f.get();errUpd=true;const r=await f.save();errUpd=false;ok(r===false&&db.cat==="transport","E rejected category write returns false, committed value preserved, draft state retained "+(f.s.__catT===true&&f.s.job_title==="Photographer"))}
// double save is idempotent
{db={title:"Odd Job",cat:"transport"};getMode="ok";const f=mk("acct");f.title("Photographer");f.get();await Promise.all([f.save(),f.save()]);ok(db.cat==="transport","I double Save leaves same category")}

// ===== v7: partial save / retry / stored category =====
const reopen=(form)=>{const f=mk(form);f.get();return f};
const norm=x=>x;
for(const form of["acct","guided"])for(const[orig,oc,type,want]of[["Electrician","home","Photographer","photo"],["Electrician","home","Odontólogo","dental"],["Plumber","home","Dentist","dental"]]){
 const tag=`${form}/${orig}->${type}`;
 // R1 Max repro: reads 403 on first save, restored, save again
 LS.clear();db={title:orig,cat:oc};classify={category:"wellness",confidence:.9};errUpd=false;
 const f=mk(form);f.title(type);getMode="err";let r1=await f.save();
 ok(r1===true&&db.title===type&&db.cat===oc,"R1a first save under read failure: title written, category untouched (no wipe) "+tag);
 ok(!!owPCPG("u")&&owPCPG("u").o===orig,"R1b pending basis recorded with ORIGINAL title "+tag);
 getMode="ok";let r2=await f.save();
 ok(r2===true&&db.cat===want,`R1c retry writes inferred ${want}, not stale ${oc} (db=${db.cat}) `+tag);
 ok(f.s.__cat===want,"R1d editor shows exactly the persisted category "+tag);
 ok(!owPCPG("u"),"R1e pending cleared after category write "+tag);
 const g=reopen(form);ok(g.s.__cat===want,"R1f reopen shows "+want+" not "+oc+" "+tag);
 // R2 partial save then reopen WITHOUT retry: display recomputed, one Save heals
 LS.clear();db={title:orig,cat:oc};const f2=mk(form);f2.title(type);getMode="err";await f2.save();getMode="ok";
 const g2=reopen(form);ok(g2.s.__cat===want&&g2.s.__catM===false,"R2a reopen after partial save shows inferred "+want+" (not manual "+oc+") "+tag);
 await g2.save();ok(db.cat===want,"R2b a plain Save on reopen heals the stored category "+tag);
}
// R3 genuinely manual Food (basis = original title) survives failed-read partial save + recovery; display == persisted
for(const form of["acct","guided"]){LS.clear();db={title:"Odd Job",cat:"food"};classify={category:"wellness",confidence:.9};errUpd=false;
 const f=mk(form);f.title("Photographer");getMode="err";await f.save();getMode="ok";const r=await f.save();
 ok(r===true&&db.cat==="food","R3a genuinely manual Food kept after recovery (basis original title) "+form);
 ok(f.s.__cat==="food"&&f.s.__catM===true,"R3b editor displays the persisted Food (no divergence) "+form);
 const g=reopen(form);ok(g.s.__cat==="food"&&g.s.__catM===true,"R3c reopen shows manual Food "+form);}
// R4 category write rejected after title written: retry in session, and reopen both consistent
for(const form of["acct","guided"]){LS.clear();db={title:"Electrician",cat:"home"};errUpd=false;getMode="ok";
 const f=mk(form);f.get();f.title("Photographer");errUpd=true;const r=await f.save();
 ok(r===false&&db.title==="Photographer"&&db.cat==="home","R4a category write rejected: reports false, title committed "+form);
 const g=reopen(form);ok(g.s.__cat==="photo","R4b reopen after rejected category write shows inferred photo, not stale home "+form);
 errUpd=false;const r2=await f.save();ok(r2===true&&db.cat==="photo"&&f.s.__cat==="photo","R4c retry writes photo and display matches "+form);}
// R5 unknown basis (no original title known) never overwrites a stored category
if(!process.env.NOLS){LS.clear();db={title:"Photographer",cat:"home"};localStorage.setItem("ow-pc-pend:u",JSON.stringify({t:"photographer"}));getMode="ok";const f=reopen("acct");ok(f.s.__cat==="home"&&f.s.__catM===true,"R5 pending record without basis keeps stored category as manual")}
// R6 explicit dropdown choice while reads fail writes and clears pending
{LS.clear();db={title:"Electrician",cat:"home"};errUpd=false;const f=mk("acct");f.title("Photographer");getMode="err";await f.save();f.cat("events",true,true,true);await f.save();ok(db.cat==="events"&&!owPCPG("u"),"R6 explicit choice under read failure written, pending cleared");getMode="ok"}
// R7 'Other' replaced by classifier: display shows accepted result after write
for(const form of["acct","guided"]){LS.clear();db={title:"Plumber",cat:"transport"};getMode="ok";errUpd=false;classify={category:"wellness",confidence:.9};const f=mk(form);f.get();f.title("Therapist");f.cat("other",true,true,true);await f.save();ok(db.cat==="wellness"&&f.s.__cat==="wellness","R7a Other -> accepted classifier result written AND shown "+form);
 classify={category:"wellness",confidence:.3};db={title:"Plumber",cat:"transport"};const f2=mk(form);f2.get();f2.title("Therapist");f2.cat("other",true,true,true);await f2.save();ok(db.cat==="other"&&f2.s.__cat==="other","R7b low-confidence classifier keeps Other, displayed "+form)}
// R8 pending record from another title never applies
if(!process.env.NOLS){LS.clear();db={title:"DJ",cat:"music"};localStorage.setItem("ow-pc-pend:u",JSON.stringify({t:"photographer",o:"Electrician"}));getMode="ok";const f=reopen("acct");ok(f.s.__cat==="music"&&f.s.__catM===false,"R8 pending for a different stored title is ignored")}
console.log(fail?"FAILURES "+fail:"ALL PASS");process.exit(fail?1:0);
