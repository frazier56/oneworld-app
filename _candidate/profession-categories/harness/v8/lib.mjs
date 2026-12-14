import fs from "fs";
export const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
export function load(snipPath,C){const src=fs.readFileSync(snipPath,"utf8");
  const mod=new Function("C","m","a","u",src+";return{owPCApply,owPCPre,owPCSave,owPCMatch,owPCRead:typeof owPCRead=='function'?owPCRead:null,owPCMsg:typeof owPCMsg=='function'?owPCMsg:null,owPCats}")(C,{useState:()=>[0,()=>{}]},{},u);return mod}
// ---- mirrors of the call sites in the bundle (drift-checked against the real entry in drift.test.mjs) ----
export function mirror(M,C,UID,lang){
  const S={n:{},m:null};
  const v=(w,y)=>{S.n={...S.n,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:true}:{})}};
  const onCat=(y,mm,tt,uu)=>{v("__cat",y);v("__catM",!!mm);tt&&v("__catT",true);uu&&v("__catU",true)};
  return{S,
   async load(){const{data:N}=await C.from("profiles").select("job_title").eq("id",UID).maybeSingle();const _={job_title:N.job_title||"",__jt0:N.job_title||""};S.n=_;
     const p=(M.owPCRead||(id=>C.from("profiles").select("profession_category").eq("id",id).maybeSingle()))(UID).then(({data:q,error:z})=>{!z&&q&&(S.n={...S.n,__catR:true,...M.owPCApply(S.n,q,N.job_title,UID)})},()=>{});S.loaded=p;await p},
   type(t){v("job_title",t);const b=M.owPCMatch(t);S.n.__catM||(b?onCat(b,false,true):onCat(null,false,true))},
   pick(c){onCat(c||null,!!c,true,true)},
   async save(bioOnly){S.msg=null;S.saved=false;const obzN=await M.owPCPre(UID,S.n);
     const{error:N}=await C.from("profiles").update({job_title:S.n.job_title}).eq("id",UID);if(N){S.msg="PROFILE_ERR:"+N.message;return S}
     const obzK=await M.owPCSave(UID,obzN,lang,obzC=>{S.n={...S.n,__cat:obzC,__catM:!!obzC&&obzC!=="other"&&obzC!==M.owPCMatch(S.n.job_title||""),__catR:true}});
     if(obzK!==true){S.msg=M.owPCMsg?M.owPCMsg(lang,obzK):(obzK===false?"legacy-fail":"legacy-x");S.k=obzK;return S}S.saved=true;return S}}}
