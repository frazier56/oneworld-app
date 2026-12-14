import * as React from "react";import {createRoot} from "react-dom/client";import * as J from "react/jsx-runtime";
import src from "./snippet.txt";
const q=new URLSearchParams(location.search),lang=q.get("lang")||"en";
const db={title:q.get("st")||"Odd Job",cat:q.get("sc")||"transport"};let held=null;
const rel=[];window.__db=db;window.__release=()=>{rel.splice(0).forEach(f=>f())};
const C={functions:{invoke:async()=>({data:{category:"health",confidence:.9},error:null})},
 from:()=>({select:()=>({eq:()=>({maybeSingle:()=>new Promise(r=>{const go=()=>r({data:{profession_category:db.cat,job_title:db.title},error:null});q.get("hold")?rel.push(go):go()})})}),
  update:v=>({eq:async()=>{if("profession_category"in v)db.cat=v.profession_category;if("job_title"in v)db.title=v.job_title;return{error:null}}})})};
const u=(l,e,s)=>l==="es"?s:e;
const {owPCField,owPCApply,owPCPre,owPCSave}=new Function("C","m","a","u",src+";return{owPCField,owPCApply,owPCPre,owPCSave}")(C,React,J,u);
if(q.get("dark"))document.documentElement.classList.add("dark");
function App(){const[n,r]=React.useState({job_title:db.title}),[msg,setMsg]=React.useState("");
 React.useEffect(()=>{C.from().select().eq().maybeSingle().then(({data:d})=>{r(h=>({...h,__catR:!0,...owPCApply(h,d,db.title)}))})},[]);
 const v=(w,y)=>r(x=>({...x,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:!0}:{})}));
 const save=async()=>{const o=await owPCPre("u",n);db.title=n.job_title;const ok=await owPCSave("u",o,lang);setMsg(ok?"saved":"failed")};
 return React.createElement("div",{className:"wrap"},React.createElement("h1",null,lang==="es"?"Edite su perfil":"Edit your profile"),
  React.createElement(owPCField,{f:{label:lang==="es"?"¿A qué se dedica?":"What do you do?",placeholder:lang==="es"?"Escríbalo o elija de la lista":"Type it or pick from the list"},value:n.job_title??"",onChange:y=>v("job_title",y),cat:n.__cat??null,man:!!n.__catM,onCat:(y,m,tt,uu)=>{v("__cat",y),v("__catM",!!m),tt&&v("__catT",!0),uu&&v("__catU",!0)},lang}),
  React.createElement("button",{id:"save",onClick:save,style:{marginTop:12,padding:"12px 20px",borderRadius:16,background:"#14b8a6",color:"#fff",fontWeight:700}},lang==="es"?"Guardar":"Save"),
  React.createElement("p",{id:"msg"},msg));}
createRoot(document.getElementById("r")).render(React.createElement(App));
