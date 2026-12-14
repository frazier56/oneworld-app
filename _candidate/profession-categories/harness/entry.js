import * as React from "react";import {createRoot} from "react-dom/client";import * as J from "react/jsx-runtime";
import src from "./snippet.txt";
const C={functions:{invoke:async()=>({data:{category:"events",confidence:.9}})},from:()=>({})};
const u=(l,e,s)=>l==="es"?s:e;
const {owPCField}=new Function("C","m","a","u",src+";return{owPCField}")(C,React,J,u);
const q=new URLSearchParams(location.search),lang=q.get("lang")||"en";
if(q.get("dark"))document.documentElement.classList.add("dark");
function App(){const[t,setT]=React.useState(q.get("t")||""),[c,setC]=React.useState(q.get("c")||null);
return React.createElement("div",{className:"wrap"},
 React.createElement("h1",null,lang==="es"?"Edite su perfil":"Edit your profile"),
 React.createElement(owPCField,{f:{label:lang==="es"?"¿A qué se dedica?":"What do you do?",placeholder:lang==="es"?"Escríbalo o elija de la lista":"Type it or pick from the list"},value:t,onChange:setT,cat:c,onCat:setC,lang}));}
createRoot(document.getElementById("r")).render(React.createElement(App));
