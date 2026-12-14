import fs from "fs";
export const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
export function load(snipPath,C){const src=fs.readFileSync(snipPath,"utf8");
  const mod=new Function("C","m","a","u",src+";return{owPCApply,owPCPre,owPCSave,owPCMatch,owPCNorm,owPCRead:typeof owPCRead=='function'?owPCRead:null,owPCMsg:typeof owPCMsg=='function'?owPCMsg:null,owPCats,owPCBeg:typeof owPCBeg=='function'?owPCBeg:null,owPCLv:typeof owPCLv=='function'?owPCLv:null,owPCcfg:typeof owPCcfg=='object'?owPCcfg:null,owPCs:typeof owPCs=='object'?owPCs:null,owPCInit:typeof owPCInit=='function'?owPCInit:null,owPCAcq:typeof owPCAcq=='function'?owPCAcq:null,owPCRec:typeof owPCRec=='function'?owPCRec:null}")(C,{useState:()=>[0,()=>{}]},{},u);return mod}
// Mirrors of the STANDALONE editor call sites (the guided About step is executed from the real entry, see guided.mjs).
// VER=v8 reproduces the v8 callbacks (for the reproduction run); v9 is the shipped one. Drift-checked against the real entry in drift.test.mjs.
export function mirror(M,C,UID,lang,ver="v10"){
  const S={n:{},m:null};
  const v=(w,y)=>{S.n={...S.n,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:true}:{})};M.owPCs&&M.owPCs.e++};
  const onCat=(y,mm,tt,uu)=>{v("__cat",y);v("__catM",!!mm);tt&&v("__catT",true);uu&&v("__catU",true)};
  const cb=ver==="v9"?((obzC,obzM)=>{S.n={...S.n,__cat:obzC,__catM:!!obzC&&!!obzM,__catR:true,__catT:false,__catU:false}}):(obzPt=>{S.n={...S.n,...obzPt}});
  const api={S,
   async loadStart(){const{data:N}=await C.from("profiles").select("job_title").eq("id",UID).maybeSingle();const _={job_title:N.job_title||"",__jt0:N.job_title||""};S.n=_;
     S.loaded=(M.owPCRead||(id=>C.from("profiles").select("profession_category").eq("id",id).maybeSingle()))(UID).then(({data:q,error:z})=>{!z&&q&&(S.n={...S.n,__catR:true,...M.owPCApply(S.n,q,N.job_title,UID)})},()=>{})},
   async load(){await api.loadStart();await S.loaded},
   type(t){v("job_title",t);const b=M.owPCMatch(t);S.n.__catM||(b?onCat(b,false,true):onCat(null,false,true))},
   pick(c){onCat(c||null,!!c,true,true)},
   async save(tag){if(M.owPCBeg)return api.save12(tag);S.msg=null;S.saved=false;const obzN=await M.owPCPre(UID,S.n);
     const{error:N}=await C.from("profiles").update({job_title:S.n.job_title}).eq("id",UID);if(N){S.msg="PROFILE_ERR:"+N.message;return S}
     const obzK=await M.owPCSave(UID,obzN,lang,cb);
     if(obzK!==true){S.msg=M.owPCMsg?M.owPCMsg(lang,obzK):(obzK===false?"legacy-fail":"legacy-x");S.k=obzK;return S}S.k=true;S.saved=true;return S},
   // v12 mirror of the standalone k() (the real handler is executed in standalone.mjs; drift-checked)
   async save12(tag){const A=M.owPCBeg(),live=()=>M.owPCLv(A),E0=M.owPCs.e;S.hist=S.hist||[];const H=(k,v)=>S.hist.push([k,v,tag||"?"]);
     S.msg=null;S.saved=false;S.busy=true;H("msg",null);H("saved",false);H("busy",true);
     const obzR=M.owPCAcq?await M.owPCAcq(A):()=>{};try{if(!live())return S;
     const obzN=await M.owPCPre(UID,S.n,A);if(!live())return S;
     const W=()=>C.from("profiles").update({job_title:S.n.job_title}).eq("id",UID);M.owPCRec&&M.owPCRec(A,"p",W,UID);const{error:N}=await W();if(!live())return S;
     if(N){S.busy=false;S.msg="PROFILE_ERR:"+N.message;H("busy",false);H("msg",S.msg);return S}
     const obzK=await M.owPCSave(UID,obzN,lang,o=>{M.owPCs.e===E0&&(S.n={...S.n,...o})},A);if(obzK==="S"||!live())return S;
     S.busy=false;H("busy",false);if(obzK!==true){S.msg=M.owPCMsg(lang,obzK);S.k=obzK;H("msg",S.msg);return S}S.k=true;if(M.owPCs.e===E0){S.saved=true;H("saved",true)}return S}finally{obzR()}}};
  return api}
