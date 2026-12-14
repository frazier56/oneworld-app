import fs from "fs";
export const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
export const mkLS=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
const NAMES="owPCApply,owPCPre,owPCSave,owPCMatch,owPCNorm,owPCRead,owPCMsg,owPCBeg,owPCEnd,owPCLv,owPCcfg,owPCs,owPCUpd,owPCWait,owPCST,owPCPrev,owPCLoad,owPCForm,owPCGForm,owPCTk,owPCInit,owPCAdopt,owPCVer".split(",");
export function load(snipPath,C,LS,opt){const src=fs.readFileSync(snipPath,"utf8"),skew=(opt&&opt.skew)||0;
  const FD=function(...a){return new Date(...a)};FD.now=()=>Date.now()+skew;
  const ret="return{"+NAMES.map(n=>n+":(typeof "+n+'!=="undefined"?'+n+":void 0)").join(",")+"}";
  return new Function("C","m","a","u","localStorage","Date",src+";"+ret)(C,{useState:()=>[0,()=>{}]},{},u,LS,FD)}
const sl=(src,a,b,from)=>{const i=src.indexOf(a,from||0),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("not found "+a);return[i,j]};
export const ebOf=src=>JSON.parse(/Eb=(\["full_name"[^\]]*\])/.exec(src)[1]);
// REAL standalone save handler k() from the entry (v17 and v18 shapes)
export function standalone(entryPath,M,C,UID,lang){
  const src=fs.readFileSync(entryPath,"utf8"),F=ebOf(src),FS=new Set(F),isV18=typeof M.owPCLoad==="function";
  const a=src.indexOf("owPCPre(w.id,n"),i=src.lastIndexOf("k=async()=>{",a);let j=src.indexOf('};return a.jsxs("div",{"data-ow-ed":"1",className:"mx-auto w-full max-w-md space-y-4"',a);if(j<0)j=src.indexOf('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);const code=src.slice(i+2,j+1);
  const S={n:{},pub:false,ready:false,lf:false,msg:null,busy:false,saved:false,hist:[],cbs:0,owB:{current:{n:{},s:false}}};
  const Cx=Object.create(C);Cx.auth={getUser:async()=>({data:{user:{id:UID}}})};
  const st={p:m=>{S.msg=m;S.hist.push(["msg",m])},d:b=>{S.busy=b;S.hist.push(["busy",b])},f:b=>{S.saved=b;S.hist.push(["saved",b])},r:fn=>{S.cbs++;S.n=typeof fn==="function"?fn(S.n):fn}};
  const need=()=>{if(!S.ready)throw new Error("NOT_RENDERED: the editor shows no controls until the read returns")};
  const v=(w,y)=>{need();S.n={...S.n,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:true}:{})};S.saved=false;M.owPCs.e++};
  const Mq=e=>{const o={};for(const k of Object.keys(e))FS.has(k)&&(o[k]=e[k]);return o};
  const api={S,isV18,EB:F,
   async open(lazy){S.ready=false;
     const ini=isV18?(async()=>{const{data:N,error}=await M.owPCLoad(UID,[...F,"is_public"].join(", "));if(error){S.lf=true;S.loadErr=error;return}S.lf=false;if(N){const _=M.owPCForm(N,F,UID);S.n=_;S.pub=!!N.is_public;S.owB={current:{n:{..._},s:S.pub}}}S.ready=true})()
     :(async()=>{const{data:N}=await C.from("profiles").select([...F,"is_public"].join(", ")).eq("id",UID).maybeSingle();const _={};for(const k of F){const E=N[k];_[k]=E==null?"":String(E)}_.__jt0=_.job_title;S.n=_;S.pub=!!N.is_public;S.ready=true;
        S.ini2=M.owPCInit(UID,0,_.__jt0).then(r=>{!r.error&&r.data&&st.r(h=>({...h,__catR:true,...M.owPCApply(h,r.data,N.job_title,UID)}))},()=>{})})();
     S.ini=ini;if(!lazy){await ini;if(S.ini2)await S.ini2;S.cbs=0}},
   typeTitle(t){v("job_title",t);const b=M.owPCMatch(t);S.n.__catM||(b?api.onCat(b,false,true):api.onCat(null,false,true))},
   type(t){api.typeTitle(t)},
   typeName(t){v("full_name",t)},
   onCat(y,m,tt,uu){v("__cat",y);v("__catM",!!m);tt&&v("__catT",true);uu&&v("__catU",true)},
   pick(c){api.onCat(c||null,!!c,true,true)},
   click(){const n={...S.n};const f=new Function("p","d","f","r","C","u","t","n","Mq","s","g2","owPCBeg","owPCLv","owPCs","owPCPre","owPCSave","owPCMsg","owPCUpd","owPCEnd","owB","window","return "+code)(st.p,st.d,st.f,st.r,Cx,u,lang,n,Mq,S.pub,e=>"PROFILE_ERR:"+e.message,M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,M.owPCSave,M.owPCMsg,M.owPCUpd,M.owPCEnd,S.owB,{});return f()}};
  return api}
// REAL guided About handler obzAbout from the entry (v17 and v18 shapes)
export function guided(entryPath,M,C,UID,lang,bio){
  const src=fs.readFileSync(entryPath,"utf8"),isV18=typeof M.owPCLoad==="function";let i=src.indexOf("obzAbout=async()=>"),j=src.indexOf(",$e=async()=>{if(obzDn)",i);if(j<0)j=src.indexOf(",$e=async()=>{if(!Re.trim())",i);const code=src.slice(i+"obzAbout=".length,j);
  const S={P:{bio:"",job:"",ok:false},msg:null,busy:false,adv:0,cbs:0,drafts:{}};const BIO=bio||"I do good work for people in my city.";
  const SP=f=>{S.cbs++;S.P=typeof f==="function"?f(S.P):f};
  const need=()=>{if(!(S.P.ok&&S.P.__catR))throw new Error("NOT_RENDERED: the About step shows no controls until the read returns")};
  const api={S,isV18,
   async open(lazy){const ini=isV18?(async()=>{const{data:D,error}=await M.owPCLoad(UID,"photo_url,bio,job_title");if(error){S.P={...S.P,__le:true};return}S.P=M.owPCGForm(S.P,D,UID,"","")})()
     :(async()=>{const{data:O}=await C.from("profiles").select("bio,job_title").eq("id",UID).maybeSingle();S.P={...S.P,ok:true,bio:S.P.__bT?S.P.bio:O.bio||"",job:O.job_title||"",__jt0:O.job_title||""};S.ini2=M.owPCInit(UID,1,S.P.__jt0).then(r=>{!r.error&&r.data&&SP(t=>({...t,__catR:true,...M.owPCApply(t,r.data,r.data.job_title,UID)}))})})();
     S.ini=ini;if(!lazy){await ini;if(S.ini2)await S.ini2;S.cbs=0}},
   get ready(){return S.P.ok&&(isV18?S.P.__catR:true)},
   typeBio(t){if(isV18)need();M.owPCs.e++;S.P={...S.P,bio:t,__bT:true}},
   type(t){if(isV18)need();M.owPCs.e++;const b=M.owPCMatch(t);S.P={...S.P,job:t,__tch:true,__xAck:false};S.P.__catM||(b?(S.P={...S.P,__cat:b,__catM:false,__catT:true}):(S.P={...S.P,__cat:null,__catM:false,__catT:true}))},
   pick(c){if(isV18)need();M.owPCs.e++;S.P={...S.P,__cat:c||null,__catM:!!c,__tch:true,__catT:true,__catU:true}},
   tap(){const f=new Function("obzP","p","c","owPCBeg","owPCLv","owPCs","owPCPre","y","owPCUpd","Fe","owPCSave","n","obzSP","owPCMsg","obzGo","u","owPCEnd","obzDraftSet","return "+code)(S.P,m=>{S.msg=m},b=>{S.busy=b},M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,{current:UID},M.owPCUpd,e=>"PROFILE_ERR:"+e.message,M.owPCSave,lang,SP,M.owPCMsg,()=>{S.adv++},u,M.owPCEnd,(a,b,c)=>{S.drafts[b]=c});return f()}};
  return api}
