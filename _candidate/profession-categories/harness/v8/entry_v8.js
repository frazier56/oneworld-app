import * as React from "react";import {createRoot} from "react-dom/client";import * as J from "react/jsx-runtime";
import src from "./snippet.txt";
const q=new URLSearchParams(location.search),lang=q.get("lang")||"en";
const B="http://127.0.0.1:55500";const post=(p,o)=>fetch(B+p,{method:"POST",body:JSON.stringify(o||{})}).then(r=>r.json());
window.__ctl=o=>post("/ctl",o);window.__seed=o=>post("/seed",o);window.__row=()=>post("/row");
const C={functions:{invoke:(name,o)=>post("/invoke",{name,body:o.body})},
 from:()=>({select:cols=>({eq:()=>({maybeSingle:()=>post("/select",{cols})})}),update:obj=>({eq:()=>post("/update",{obj})})})};
const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
const {owPCField,owPCApply,owPCPre,owPCSave,owPCMatch,owPCRead,owPCMsg}=new Function("C","m","a","u",src+";return{owPCField,owPCApply,owPCPre,owPCSave,owPCMatch,owPCRead,owPCMsg}")(C,React,J,u);
if(q.get("dark"))document.documentElement.classList.add("dark");
const UID="u1";
function App(){const[n,r]=React.useState({}),[msg,setMsg]=React.useState(""),[ready,setReady]=React.useState(false);
 React.useEffect(()=>{(async()=>{const{data:N}=await C.from().select("job_title").eq().maybeSingle();r({job_title:N.job_title||"",__jt0:N.job_title||""});setReady(true);
  owPCRead(UID).then(({data:d,error:e})=>{!e&&d&&r(h=>({...h,__catR:!0,...owPCApply(h,d,N.job_title,UID)}))},()=>{})})()},[]);
 const v=(w,y)=>r(x=>({...x,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:!0}:{})}));
 const save=async()=>{setMsg("");const obzN=await owPCPre(UID,n);const{error:N}=await C.from().update({job_title:n.job_title}).eq();if(N){setMsg("ERR "+N.message);return}
  const obzK=await owPCSave(UID,obzN,lang,obzC=>r(h=>({...h,__cat:obzC,__catM:!!obzC&&obzC!=="other"&&obzC!==owPCMatch(h.job_title||""),__catR:!0})));
  if(obzK!==!0){setMsg(owPCMsg(lang,obzK));return}setMsg(lang==="es"?"Guardado":"Saved")};
 if(!ready)return React.createElement("div",{className:"wrap"},"…");
 return React.createElement("div",{className:"wrap"},React.createElement("h1",null,lang==="es"?"Edite su perfil":"Edit your profile"),
  React.createElement(owPCField,{f:{label:lang==="es"?"¿A qué se dedica?":"What do you do?",placeholder:lang==="es"?"Escríbalo o elija de la lista":"Type it or pick from the list"},value:n.job_title??"",onChange:y=>{v("job_title",y)},cat:n.__cat??null,man:!!n.__catM,onCat:(y,m,tt,uu)=>{v("__cat",y),v("__catM",!!m),tt&&v("__catT",!0),uu&&v("__catU",!0)},lang}),
  React.createElement("button",{id:"save",onClick:save,style:{marginTop:12,padding:"12px 20px",borderRadius:16,background:"#14b8a6",color:"#fff",fontWeight:700}},lang==="es"?"Guardar":"Save"),
  React.createElement("p",{id:"msg",style:{fontSize:13,marginTop:10}},msg));}
window.__mount=()=>{document.getElementById("r").innerHTML="";createRoot(document.getElementById("r")).render(React.createElement(App))};window.__mount();
