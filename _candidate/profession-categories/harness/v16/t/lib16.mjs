import fs from "fs";
export const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
export const mkLS=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
const NAMES="owPCApply,owPCPre,owPCSave,owPCMatch,owPCNorm,owPCRead,owPCMsg,owPCBeg,owPCEnd,owPCLv,owPCcfg,owPCs,owPCInit,owPCUpd,owPCWait,owPCST,owPCPrev,owPCTok,owPCAdopt,owPCVer".split(",");
// one call = one PAGE LOAD (fresh module state). The localStorage object is shared between loads of the same browser profile.
// opt.skew = milliseconds this DEVICE'S CLOCK is off (negative = behind): the snippet sees a shifted Date.now. v15 never reads a clock for ordering, so skew must not matter; v14 did.
export function load(snipPath,C,LS,opt){const src=fs.readFileSync(snipPath,"utf8"),skew=(opt&&opt.skew)||0;
  const FD=function(...a){return new Date(...a)};FD.now=()=>Date.now()+skew;
  const ret="return{"+NAMES.map(n=>n+":(typeof "+n+'!=="undefined"?'+n+":void 0)").join(",")+"}";
  return new Function("C","m","a","u","localStorage","Date",src+";"+ret)(C,{useState:()=>[0,()=>{}]},{},u,LS,FD)}
const sl=(src,a,b,from)=>{const i=src.indexOf(a,from||0),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("not found "+a);return[i,j]};
// REAL standalone save handler k() from the entry; real Done handler is exercised in the browser tests
export function standalone(entryPath,M,C,UID,lang){
  const src=fs.readFileSync(entryPath,"utf8");const a=src.indexOf("owPCPre(w.id,n"),i=src.lastIndexOf("k=async()=>{",a),j=src.indexOf('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);const code=src.slice(i+2,j+1);
  const S={n:{},msg:null,busy:false,saved:false,hist:[],cbs:0};
  const Cx=Object.create(C);Cx.from=t=>{const q=C.from(t);return{select:(...x)=>q.select(...x),update:o=>{const{is_public,...r}=o;return q.update(r)}}};Cx.auth={getUser:async()=>({data:{user:{id:UID}}})};
  const st={p:m=>{S.msg=m;S.hist.push(["msg",m])},d:b=>{S.busy=b;S.hist.push(["busy",b])},f:b=>{S.saved=b;S.hist.push(["saved",b])},r:fn=>{S.cbs++;S.n=typeof fn==="function"?fn(S.n):fn}};
  const v=(w,y)=>{S.n={...S.n,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:true}:{})};S.saved=false;M.owPCs.e++};
  const api={S,
   async open(lazy){const{data:N}=await C.from("profiles").select("job_title").eq("id",UID).maybeSingle();S.n={job_title:N.job_title||"",__jt0:N.job_title||""};
     const ini=M.owPCInit(UID,0,N.job_title).then(r=>{!r.error&&r.data&&st.r(h=>({...h,__catR:true,...M.owPCApply(h,r.data,N.job_title,UID)}))});if(!lazy){await ini;S.cbs=0}else{S.ini=ini}},
   type(t){v("job_title",t);const b=M.owPCMatch(t);S.n.__catM||(b?api.onCat(b,false,true):api.onCat(null,false,true))},
   onCat(y,m,tt,uu){v("__cat",y);v("__catM",!!m);tt&&v("__catT",true);uu&&v("__catU",true)},
   pick(c){api.onCat(c||null,!!c,true,true)},
   click(){const n={...S.n};const f=new Function("p","d","f","r","C","u","t","n","Mq","s","g2","owPCBeg","owPCLv","owPCs","owPCPre","owPCSave","owPCMsg","owPCUpd","owPCEnd","return "+code)(st.p,st.d,st.f,st.r,Cx,u,lang,n,()=>({job_title:n.job_title}),true,e=>"PROFILE_ERR:"+e.message,M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,M.owPCSave,M.owPCMsg,M.owPCUpd,M.owPCEnd);return f()}};
  return api}
// REAL guided About handler obzAbout from the entry
export function guided(entryPath,M,C,UID,lang,bio){
  const src=fs.readFileSync(entryPath,"utf8");const[i,j]=sl(src,"obzAbout=async()=>",",$e=async()=>{if(!Re.trim())");const code=src.slice(i+"obzAbout=".length,j);
  const S={P:{bio:bio||"I do good work for people in my city.",job:"",__jt0:"",ok:true},msg:null,busy:false,adv:0,cbs:0};
  const SP=f=>{S.cbs++;S.P=typeof f==="function"?f(S.P):f};
  const api={S,
   async open(lazy){const{data:O}=await C.from("profiles").select("bio,job_title").eq("id",UID).maybeSingle();S.P={...S.P,job:O.job_title||"",__jt0:O.job_title||""};const ini=M.owPCInit(UID,1,S.P.__jt0).then(r=>{!r.error&&r.data&&SP(t=>({...t,__catR:true,...M.owPCApply(t,r.data,r.data.job_title,UID)}))});if(!lazy){await ini;S.cbs=0}else{S.ini=ini}},
   type(t){M.owPCs.e++;const b=M.owPCMatch(t);S.P={...S.P,job:t,__tch:true,__xAck:false};S.P.__catM||(b?(S.P={...S.P,__cat:b,__catM:false,__catT:true}):(S.P={...S.P,__cat:null,__catM:false,__catT:true}))},
   pick(c){M.owPCs.e++;S.P={...S.P,__cat:c||null,__catM:!!c,__tch:true,__catT:true,__catU:true}},
   tap(){const f=new Function("obzP","p","c","owPCBeg","owPCLv","owPCs","owPCPre","y","owPCUpd","Fe","owPCSave","n","obzSP","owPCMsg","obzGo","u","owPCEnd","return "+code)(S.P,m=>{S.msg=m},b=>{S.busy=b},M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,{current:UID},M.owPCUpd,e=>"PROFILE_ERR:"+e.message,M.owPCSave,lang,SP,M.owPCMsg,()=>{S.adv++},u,M.owPCEnd);return f()}};
  return api}
