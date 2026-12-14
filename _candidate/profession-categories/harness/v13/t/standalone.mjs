// Executes the REAL standalone editor save handler k() extracted from the entry (same mechanism as guided.mjs), with a React-like state.
import fs from "fs";
export function standalone(entryPath,M,C,UID,lang,u){
  const src=fs.readFileSync(entryPath,"utf8");
  const a=src.indexOf("owPCPre(w.id,n"),i=src.lastIndexOf("k=async()=>{",a),j=src.indexOf('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);
  if(a<0||i<0||j<0)throw new Error("standalone k not found");const code=src.slice(i+2,j+1);
  const S={n:{},msg:null,busy:false,saved:false,hist:[],loads:0};
  const Cx=Object.create(C);Cx.from=t=>{const q=C.from(t);return{select:(...a)=>q.select(...a),update:o=>{const{is_public,...r}=o;return q.update(r)}}};Cx.auth={getUser:async()=>{if(S.userDelay)await S.userDelay();return{data:{user:{id:UID}}}}};
  const v=(w,y)=>{S.n={...S.n,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:true}:{})};S.saved=false;M.owPCs&&M.owPCs.e++};
  const st={p:m=>{S.msg=m;S.hist.push(["msg",m])},d:b=>{S.busy=b;S.hist.push(["busy",b])},f:b=>{S.saved=b;S.hist.push(["saved",b])},r:fn=>{S.n=typeof fn==="function"?fn(S.n):fn}};
  const api={S,
   async open(){S.loads++;const{data:N}=await C.from("profiles").select("job_title").eq("id",UID).maybeSingle();S.n={job_title:N.job_title||"",__jt0:N.job_title||""};
     const L=S.loads;S.loaded=(M.owPCInit||M.owPCRead)(UID).then(({data:q,error:z})=>{if(L!==S.loads)return;!z&&q&&st.r(h=>({...h,__catR:true,...M.owPCApply(h,q,N.job_title,UID)}))},()=>{});await S.loaded},
   type(t){v("job_title",t);const b=M.owPCMatch(t);S.n.__catM||(b?api.onCat(b,false,true):api.onCat(null,false,true))},
   onCat(y,m,tt,uu){v("__cat",y);v("__catM",!!m);tt&&v("__catT",true);uu&&v("__catU",true)},
   pick(c){api.onCat(c||null,!!c,true,true)},
   // click Save. force=true ignores the disabled state (double tap / stale handler)
   click(force){if(S.busy&&!force)return Promise.resolve("disabled");const n={...S.n};
     const f=new Function("p","d","f","r","C","u","t","n","Mq","s","g2","owPCBeg","owPCLv","owPCs","owPCPre","owPCSave","owPCMsg","owPCAcq","owPCRec","return "+code)(st.p,st.d,st.f,st.r,Cx,u,lang,n,nn=>({job_title:n.job_title}),true,(e)=>"PROFILE_ERR:"+e.message,M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,M.owPCSave,M.owPCMsg,M.owPCAcq,M.owPCRec);
     return f()}};
  return api}
