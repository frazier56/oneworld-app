import React from "react";import {createRoot} from "react-dom/client";
const q=new URLSearchParams(location.search),LANG=q.get("lang")||"en",MODE=q.get("mode")||"std";if(q.get("dark"))document.documentElement.classList.add("dark");
const PID=q.get("pid")||"";const post=async(p,o)=>{const r=await fetch("http://127.0.0.1:56318"+p,{method:"POST",body:JSON.stringify({...(o||{}),pid:PID})});return r.json()};
const C={auth:{getUser:async()=>({data:{user:{id:"u1"}}})},functions:{invoke:(n,o)=>post("/invoke",{name:n,body:o.body})},from:t=>({select:cols=>({eq:(k,v)=>({maybeSingle:()=>post("/select",{cols})})}),update:obj=>({eq:(k,v)=>{let ret=null;const o={select:c=>{ret=c;return o},then:(a,b)=>post("/update",{obj,ret}).then(a,b)};return o}})})};
const m=React,a={Fragment:React.Fragment,jsx:(t,p,k)=>React.createElement(t,k!=null?{...p,key:k}:p),jsxs:(t,p,k)=>React.createElement(t,k!=null?{...p,key:k}:p)};
const u=(l,e,s)=>(l==="es"||l==="co")?s:e;
const te=()=>({lang:LANG});
const PC=(function(C,m,a,u){/*SNIP*/;return{owPCField,owPCApply,owPCPre,owPCSave,owPCRead,owPCMsg,owPCMatch,owPCLoad,owPCForm,owPCGForm,owPCBeg,owPCLv,owPCs,owPCUpd,owPCEnd,owPCWait,owPCcfg}})(C,m,a,u);
const {owPCField,owPCApply,owPCPre,owPCSave,owPCRead,owPCMsg,owPCMatch,owPCLoad,owPCForm,owPCGForm,owPCBeg,owPCLv,owPCs,owPCUpd,owPCEnd,owPCWait,owPCcfg}=PC;window.__cfg=owPCcfg;
// stand-ins ONLY for components that are not part of this change (VAIA bio writer, step header, buttons)
const M3=({value,onChange,placeholder})=><textarea id="bio" data-ow="setup-bio" rows={4} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)} className="card w-full rounded-2xl px-4 py-3"/>;
const REAL=(function(C,m,a,u,te,M3){const {owPCField,owPCLoad,owPCForm,owPCPre,owPCSave,owPCMsg,owPCBeg,owPCLv,owPCs,owPCUpd,owPCEnd,owPCWait}=PC;const Eb=/*EB*/,Lq=new Set(Eb);
/*DZG2*/
/*MQ*/
/*UZ*/
/*PZ*/
return{pz}})(C,m,a,u,te,M3);
const OBZ=/*OBZ*/;
function Guided(){const [obzP,obzSP]=m.useState({ok:!1,photo:"",bio:"",job:""});const o="setupAbout",y={current:"u1"},n=LANG;const [l,c]=m.useState(!1),[h,p]=m.useState(null),[adv,setAdv]=m.useState(0);
 const obzIs=()=>!0,obzDraft=(i,k)=>{try{return sessionStorage.getItem("ow-ob-"+k+":"+i)||""}catch{return""}},obzDraftSet=(i,k,v)=>{try{v?sessionStorage.setItem("ow-ob-"+k+":"+i,v):sessionStorage.removeItem("ow-ob-"+k+":"+i)}catch{}},obzGo=()=>setAdv(x=>x+1),Fe=e=>"profile: "+e.message,s=k=>u(LANG,"Continue","Continuar");
 const za=({title,sub})=><div><h1>{title}</h1><p>{sub}</p></div>,gt=({onClick,children,disabled})=><button id="cont" className="card w-full rounded-2xl px-4 py-3" disabled={disabled||l} onClick={onClick}>{children}</button>,Md=({onClick,children,disabled})=><button className="skip" disabled={disabled} onClick={onClick}>{children}</button>,Lt=()=>null;
 /*GEFF*/;
 const obzAbout=async()=>{const f=new Function("obzP","p","c","owPCBeg","owPCLv","owPCs","owPCPre","y","owPCUpd","Fe","owPCSave","n","obzSP","owPCMsg","obzGo","u","owPCEnd","obzDraftSet","return "+OBZ)(obzP,p,c,owPCBeg,owPCLv,owPCs,owPCPre,y,owPCUpd,Fe,owPCSave,n,obzSP,owPCMsg,obzGo,u,owPCEnd,obzDraftSet);await f()};
 return <div className="wrap" data-ob="1">{/*ABLK*/}<div id="msg" style={{wordBreak:"break-word"}}>{h||""}</div><div id="adv">{adv}</div><div id="ready">{obzP.ok&&obzP.__catR?"1":""}</div></div>};
const Std=()=>{const P=REAL.pz;return <div className="wrap"><P next="yourworld.html"/></div>};
function App(){return MODE==="guided"?<Guided/>:<Std/>}
createRoot(document.getElementById("r")).render(<App/>);
