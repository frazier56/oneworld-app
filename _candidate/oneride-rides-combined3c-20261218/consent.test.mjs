// Consent reset during a held position / reverse lookup (Max combined3b HOLD item 2): runs the REAL SavedPlaces chunk (OWSPLC) in jsdom. HDIR=<jsdom+react@18 dir>
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3c/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=process.env.REPO||path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/",pretendToBeVisual:true});const w=dom.window;for(const k of["window","document","localStorage"])globalThis[k]=w[k];globalThis.HTMLElement=w.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const dst=H+"/sp";fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});fs.writeFileSync(dst+"/package.json",'{"type":"module"}');
const rq=fs.readFileSync(repo+"/"+fs.readFileSync(repo+"/index-WguBc3sX.js","utf8").match(/Request-Rc[A-Za-z0-9_-]+\.js/)[0],"utf8"),spn=rq.match(/SavedPlaces-[A-Za-z0-9_-]+\.js/)[0],spSrc=fs.readFileSync(repo+"/"+spn,"utf8"),corn=spSrc.match(/SavedPlacesCore-[A-Za-z0-9_-]+\.js/)[0];
fs.copyFileSync(repo+"/"+spn,dst+"/"+spn);fs.copyFileSync(repo+"/"+corn,dst+"/"+corn);
fs.writeFileSync(dst+"/index-DpAwH6VP.js",`import React from"react";import*as jsx from"react/jsx-runtime";export const a=React,j=jsx,W=(e,en,es)=>e==="es"?es:en,s={from:()=>({})},bN=async()=>globalThis.__g;`);
const React=(await import(H+"/node_modules/react/index.js")).default,{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act}=React;const M=await import(dst+"/"+spn);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let perm="granted",geoDelay=10,geoDispatch=0,geoLatency=100,fills=[],hook=null;
const setNav=(o)=>Object.defineProperty(globalThis,"navigator",{value:o,configurable:true});
function nav(withPerm=true){setNav({permissions:withPerm?{query:async()=>({state:perm})}:undefined,geolocation:{getCurrentPosition:(ok_,er)=>setTimeout(()=>ok_({coords:{latitude:6.2,longitude:-75.5,accuracy:20}}),geoDelay)},language:"en-US"})}
globalThis.__g={maps:{Geocoder:function(){this.geocode=(r,cb)=>{geoDispatch++;setTimeout(()=>cb([{formatted_address:"Cra 43A #7-50, Medellín, Colombia",types:["street_address"],address_components:[{types:["country"],short_name:"CO",long_name:"Colombia"}]}],"OK"),geoLatency)}}}};
const h=React.createElement;
async function run({auto=true,flip=null,withPerm=true}){perm="granted";fills=[];geoDispatch=0;nav(withPerm);const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function C(){const tk=React.useRef(0),lr=React.useRef("");const x=M.OWSPLC(tk,lr,(l,c,ll)=>{fills.push({l,c,ll});return true},auto,"en");hook=x;return h("i",{"data-s":x.s})}
 await act(async()=>{root.render(h(C))});if(flip)setTimeout(flip.fn,flip.at);await act(async()=>{await sleep(900)});const s=hook.s;await act(async()=>{root.unmount()});host.remove();return{s,fills:fills.slice(),dispatch:geoDispatch}}
// A normal
let r=await run({});ok(r.fills.length===1&&r.fills[0].c==="CO"&&r.fills[0].ll&&r.fills[0].ll.lat===6.2,"fresh authorized result still fills the pickup with its exact coordinate (got "+JSON.stringify(r)+")");ok(r.s==="ok","state ok after a fresh authorized lookup ("+r.s+")");
// B granted -> prompt (consent reset) while the reverse lookup is held
r=await run({flip:{at:410,fn:()=>{perm="prompt"}}});ok(r.dispatch===1&&r.fills.length===0&&r.s==="idle","consent reset granted->prompt during the held reverse lookup discards the result (dispatch "+r.dispatch+", fills "+r.fills.length+", s "+r.s+")");
// C denied after the position arrived, before dispatch
geoDelay=120;r=await run({flip:{at:420,fn:()=>{perm="denied"}}});ok(r.dispatch===0&&r.fills.length===0,"denial after the held position: no reverse dispatch, no fill (dispatch "+r.dispatch+")");geoDelay=10;
// D denied during the lookup
r=await run({flip:{at:410,fn:()=>{perm="denied"}}});ok(r.fills.length===0,"denial during the reverse lookup discards the result");
// E no Permissions API: still works
r=await run({withPerm:false});ok(r.fills.length===1,"browsers without the Permissions API still fill");
// F manual re-run after a reset works again (fresh authorized result)
r=await run({});ok(r.fills.length===1,"a later fresh authorized lookup works after a discarded one");
console.log("consent tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
