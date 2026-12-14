import * as React from "react";import {createRoot} from "react-dom/client";import * as J from "react/jsx-runtime";
import src from "./snippet.txt";import obz from "./obz_about.txt";
const q=new URLSearchParams(location.search),lang=q.get("lang")||"en",mode=q.get("mode")||"std";
const B="http://127.0.0.1:55590";const post=(p,o)=>fetch(B+p,{method:"POST",body:JSON.stringify(o||{})}).then(r=>r.json());
window.__ctl=o=>post("/ctl",o);window.__seed=o=>post("/seed",o);window.__row=()=>post("/row");
const C={functions:{invoke:(name,o)=>post("/invoke",{name,body:o.body})},
 from:()=>({select:cols=>({eq:()=>({maybeSingle:()=>post("/select",{cols})})}),update:obj=>({eq:()=>post("/update",{obj})})})};
const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
const M=new Function("C","m","a","u",src+";return{owPCField,owPCApply,owPCPre,owPCSave,owPCMatch,owPCRead,owPCMsg}")(C,React,J,u);
const {owPCField,owPCApply,owPCPre,owPCSave,owPCMatch,owPCRead,owPCMsg}=M;
if(q.get("dark"))document.documentElement.classList.add("dark");
const UID="u1";
const lab=lang==="co"||lang==="es"?{l:"¿A qué se dedica?",p:"Escríbalo o elija de la lista",h:"Edite su perfil",s:"Guardar",c:"Continuar"}:{l:"What do you do?",p:"Type it or pick from the list",h:"Edit your profile",s:"Save",c:"Continue"};
function Std(){const[n,r]=React.useState({}),[msg,setMsg]=React.useState(""),[ready,setReady]=React.useState(false);
 React.useEffect(()=>{(async()=>{const{data:N}=await C.from().select("job_title").eq().maybeSingle();r({job_title:N.job_title||"",__jt0:N.job_title||""});setReady(true);
  owPCRead(UID).then(({data:d,error:e})=>{!e&&d&&r(h=>({...h,__catR:!0,...owPCApply(h,d,N.job_title,UID)}))},()=>{})})()},[]);
 const v=(w,y)=>r(x=>({...x,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:!0}:{})}));
 const save=async()=>{setMsg("");const obzN=await owPCPre(UID,n);const{error:N}=await C.from().update({job_title:n.job_title}).eq();if(N){setMsg("ERR "+N.message);return}
  const obzK=await owPCSave(UID,obzN,lang,(obzC,obzM)=>r(h=>({...h,__cat:obzC,__catM:!!obzC&&!!obzM,__catR:!0,__catT:!1,__catU:!1})));
  if(obzK!==!0){setMsg(owPCMsg(lang,obzK));return}setMsg(lang==="co"||lang==="es"?"Guardado":"Saved")};
 if(!ready)return React.createElement("div",{className:"wrap"},"…");
 return React.createElement("div",{className:"wrap"},React.createElement("h1",null,lab.h),
  React.createElement(owPCField,{f:{label:lab.l,placeholder:lab.p},value:n.job_title??"",onChange:y=>{v("job_title",y)},cat:n.__cat??null,man:!!n.__catM,onCat:(y,m,tt,uu)=>{v("__cat",y),v("__catM",!!m),tt&&v("__catT",!0),uu&&v("__catU",!0)},lang}),
  React.createElement("button",{id:"save",onClick:save,style:{marginTop:12,padding:"12px 20px",borderRadius:16,background:"#14b8a6",color:"#fff",fontWeight:700}},lab.s),
  React.createElement("p",{id:"msg",style:{fontSize:13,marginTop:10}},msg));}
// Guided "About you": runs the REAL obzAbout source extracted from the shipped entry
function Guided(){const[obzP,obzSPraw]=React.useState({ok:!1,bio:"I do good work for people in my city.",job:"",__jt0:""}),[msg,p]=React.useState(null),[,c]=React.useState(!1),[adv,setAdv]=React.useState(0);
 const ref=React.useRef(obzP);ref.current=obzP;const obzSP=f=>obzSPraw(x=>typeof f==="function"?f(x):f);const y=React.useRef(UID);
 React.useEffect(()=>{(async()=>{const{data:Oe}=await C.from().select("bio,job_title").eq().maybeSingle();
  obzSP(ze=>({...ze,ok:!0,job:ze.__tch?ze.job:Oe&&Oe.job_title||"",__jt0:Oe&&Oe.job_title||""}));
  owPCRead(UID,1).then(({data:qq,error:zz})=>{if(zz)return;obzSP(tt=>({...tt,__catR:!0,...(qq?owPCApply(tt,qq,qq.job_title,UID):null)}))},()=>{})})()},[]);
 const ht=async o=>{const r=await post("/update",{obj:o});return r.error?r.error.message:null};
 const tap=async()=>{const f=new Function("obzP","p","c","owPCPre","y","ht","owPCSave","n","obzSP","owPCMsg","obzGo","u","return "+obz)(ref.current,p,c,owPCPre,y,ht,owPCSave,lang,obzSP,owPCMsg,()=>setAdv(a=>a+1),u);await f()};
 if(!obzP.ok)return React.createElement("div",{className:"wrap"},"…");
 return React.createElement("div",{className:"wrap"},React.createElement("h1",null,lang==="co"?"Cuéntenos de usted":"About you"),
  React.createElement(owPCField,{f:{label:lab.l,placeholder:lab.p},value:obzP.job,onChange:ae=>obzSP(Oe=>({...Oe,job:String(ae).slice(0,80),__tch:!0,__xAck:!1})),cat:obzP.__cat??null,man:!!obzP.__catM,onCat:(ae,Oe,ze,uu)=>obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})})),lang}),
  React.createElement("button",{id:"cont",onClick:tap,style:{marginTop:12,padding:"12px 20px",borderRadius:16,background:"#14b8a6",color:"#fff",fontWeight:700}},lab.c),
  React.createElement("p",{id:"msg",style:{fontSize:13,marginTop:10}},msg||""),React.createElement("p",{id:"adv"},String(adv)));}
window.__mount=()=>{document.getElementById("r").innerHTML="";createRoot(document.getElementById("r")).render(React.createElement(mode==="guided"?Guided:Std))};window.__mount();
