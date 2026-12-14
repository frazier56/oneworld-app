// Executes the REAL guided "About you" handler (obzAbout) extracted from the entry bundle, against a real database client.
import fs from "fs";
export function guided(entryPath,M,C,UID,lang,u){
  const src=fs.readFileSync(entryPath,"utf8");
  const i=src.indexOf("obzAbout=async()=>"),j=src.indexOf(",$e=async()=>{if(!Re.trim())",i);if(i<0||j<0)throw new Error("obzAbout not found in entry");
  const code=src.slice(i+"obzAbout=".length,j);
  const G={P:{bio:"I do good work for people in my city.",job:"",__jt0:"",ok:false},msg:null,advanced:0,htCalls:0,busy:false};
  const SP=f=>{G.P=typeof f==="function"?f(G.P):f};
  const onCat=(ae,Oe,ze,uu)=>SP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}));
  G.load=async()=>{const{data:Oe}=await C.from("profiles").select("bio,job_title").eq("id",UID).maybeSingle();
    SP(ze=>({...ze,ok:!0,bio:ze.__bT?ze.bio:Oe&&Oe.bio||"I do good work for people in my city.",job:ze.__tch?ze.job:Oe&&Oe.job_title||"",__jt0:typeof ze.__jt0=="string"&&ze.__jt0?ze.__jt0:Oe&&Oe.job_title||""}));
    await (M.owPCInit||M.owPCRead)(UID,1).then(({data:qq,error:zz})=>{if(zz)return;SP(tt=>({...tt,__catR:!0,...(qq?M.owPCApply(tt,qq,qq.job_title,UID):null)}))},()=>{})};
  // real handlers (drift-checked: same text exists in the entry)
  G.type=t=>{M.owPCs&&M.owPCs.e++;SP(Oe=>({...Oe,job:String(t).slice(0,80),__tch:!0,__xAck:!1}));const b=M.owPCMatch(t);G.P.__catM||(b?onCat(b,!1,!0):onCat(null,!1,!0))};
  G.pick=c=>{M.owPCs&&M.owPCs.e++;onCat(c||null,!!c,!0,!0)};
  G.tap=async()=>{G.msg=null;const f=new Function("obzP","p","c","owPCBeg","owPCLv","owPCs","owPCPre","y","ht","owPCSave","n","obzSP","owPCMsg","obzGo","u","owPCAcq","owPCRec","return "+code)(G.P,m=>{G.msg=m},b=>{G.busy=b},M.owPCBeg,M.owPCLv,M.owPCs,M.owPCPre,{current:UID},async o=>{G.htCalls++;const{error}=await C.from("profiles").update(o).eq("id",UID);return error?error.message:null},M.owPCSave,lang,SP,M.owPCMsg,()=>{G.advanced++},u,M.owPCAcq,M.owPCRec);await f()};
  return G}
