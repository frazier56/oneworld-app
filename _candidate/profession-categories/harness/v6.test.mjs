// v6 hostile tests: run the REAL bundle code (extracted), mocked backend, held GET in every order.
import fs from "fs";
const B=fs.readFileSync(process.env.BUNDLE||new URL("../../../index-DpAwH6VP.js",import.meta.url),"utf8");
const a0=B.indexOf("const owPCNorm"),b0=B.indexOf("function uz(");
const src=B.slice(a0,b0);
// exact wiring strings that must be in the bundle (so the test cannot drift from the shipped code)
const W={
 acctGet:'r(h=>({...h,__catR:!0,...owPCApply(h,q,N.job_title)}))',
 guidedGet:'obzSP(tt=>({...tt,__catR:!0,...(qq?owPCApply(tt,qq,qq.job_title):null)}))',
 guidedCat:'onCat:(ae,Oe,ze,uu)=>obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}))',
 acctPre:'const obzN=await owPCPre(w.id,n),y=Mq(n)',acctSave:'owPCSave(w.id,obzN,t)',
 guidedPre:'const obzQ=await owPCPre(y.current,obzP),Oe={bio:ae}',
 guidedSave:'owPCSave(y.current,{job_title:obzP.job,__cat:obzQ.__cat,__catU:obzQ.__catU,__catT:!0},n)'};
let fail=0;const ok=(c,n)=>{console.log((c?"PASS ":"FAIL ")+n);if(!c)fail++};
for(const[k,v]of Object.entries(W))ok(B.includes(v),"bundle wiring present: "+k);
let db,getMode,heldGet,errUpd,classify;
const C={functions:{invoke:async()=>({data:classify,error:null})},
 from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{if(getMode==="err")return{data:null,error:{m:1}};return{data:{profession_category:db.cat,job_title:db.title},error:null}}})}),
  update:v=>({eq:async()=>{if(errUpd)return{error:{m:1}};if("profession_category"in v)db.cat=v.profession_category;return{error:null}}})})};
const m={useState:()=>[0,()=>{}]},a={},u=(l,e,s)=>l==="es"?s:e;
const {owPCMatch,owPCApply,owPCPre,owPCSave}=new Function("C","m","a","u",src+";return{owPCMatch,owPCApply,owPCPre,owPCSave}")(C,m,a,u);
// state machines mirroring the shipped wiring
const mk=form=>{let st=form==="acct"?{job_title:db.title}:{job:db.title};return{
 get s(){return st},
 title(t){const f=form==="acct";st={...st,[f?"job_title":"job"]:t,__tch:!0};const M=!!st.__catM,b=owPCMatch(t);if(!M)this.cat(b||null,false,true,false)},
 cat(c,man,tt,uu){st={...st,__cat:c,__catM:!!man,__tch:!0,...(tt?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}},
 get(){const row={profession_category:db.cat,job_title:db.title};
  st=form==="acct"?(h=>({...h,__catR:!0,...owPCApply(h,row,db.title)}))(st):(tt=>({...tt,__catR:!0,...(row?owPCApply(tt,row,row.job_title):null)}))(st)},
 async save(){const jt=form==="acct"?st.job_title:st.job;const q=await owPCPre("u",st);db.title=jt;return owPCSave("u",{job_title:jt,__cat:q.__cat,__catU:q.__catU,__catT:q.__catT},"en")}}};
const orders=["get-before-typing","get-after-typing","get-never(before save, pre-read)","get-after-save-start"];
async function run(form,order,saved,type,act){db={title:saved.title,cat:saved.cat};getMode="ok";errUpd=false;classify={category:"health",confidence:.9};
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
 ok(db.cat===(owPCMatch(type)||"health"),`B inferred-from-old-title never overrides new inference (${db.cat}): `+tag);
 r=await run(form,order,{title:"Odd Job",cat:"transport"},type,f=>f.cat("events",true,true,true));
 ok(db.cat==="events","C explicit dropdown choice during load wins: "+tag);
 r=await run(form,order,{title:"Odd Job",cat:"transport"},type,f=>f.cat(null,false,true,true));
 ok(db.cat===null,"C2 explicit clear during load wins (no re-inference): "+tag);
 r=await run(form,order,{title:"Plumber",cat:"other"},type);
 ok(db.cat===(owPCMatch(type)||"health"),"F saved Other + new title gets new inference/classification: "+tag);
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
console.log(fail?"FAILURES "+fail:"ALL PASS");process.exit(fail?1:0);
