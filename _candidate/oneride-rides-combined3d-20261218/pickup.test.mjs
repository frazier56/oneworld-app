// Pickup keep: runs the REAL injected /*OWPK*/ block from the built Request chunk inside a jsdom React harness. HDIR=<dir with jsdom, react@18, react-dom@18>
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3d/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/",pretendToBeVisual:true});const w=dom.window;
for(const k of["window","document","localStorage","sessionStorage"])globalThis[k]=w[k];globalThis.HTMLElement=w.HTMLElement;Object.defineProperty(globalThis,"navigator",{value:w.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=(await import(H+"/node_modules/react/index.js")).default,{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act}=React;
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),rn=idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)[0],R=fs.readFileSync(repo+"/"+rn,"utf8");
const a=R.indexOf("/*OWPK*/"),b=R.indexOf("/*OWPKend*/");let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
ok(a>0&&b>a,"OWPK block present in the built Request chunk");const block=R.slice(a+8,b);
const h=React.createElement;let state={};
// harness component: same variable names as the Request component (r,i,U,PV,setPV,P,OWLR,OWT) around the real block
let OWDGg=null;function App({P="uid1",initial=""}){const r=React,[i,U]=r.useState(initial),[PV,setPV]=r.useState(null),[OWGT,setOWGT]=r.useState(0),OWT=r.useRef(0),OWLR=r.useRef(""),OWDG=r.useRef({});OWDGg=OWDG;OWLR.current=i.trim();const OWGL=(l,f)=>{const k=String(l||"").trim(),g=k&&f&&OWDG.current[f];return g&&g._l===k&&g.id&&Number.isFinite(g.lat)&&Number.isFinite(g.lng)&&/^[A-Z]{2}$/.test(g.country||"")&&g.scope===P?g:null};state={i,PV,U,setPV,OWDG,setOWGT,OWGL};
 new Function("r","i","U","PV","setPV","P","OWLR","OWT","OWGL","OWDG","OWGT","setOWGT",`${block};`)(r,i,U,PV,setPV,P,OWLR,OWT,OWGL,OWDG,OWGT,setOWGT);return h("input",{value:i,readOnly:true})}
// the block starts with "const ..." declarations that must run inside the component: evaluate with a wrapper that exposes nothing; hooks run via r.useEffect inside the Function
async function mount(props){const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);await act(async()=>{root.render(h(App,props))});return{root,host}}
const setPickup=async(label,guard)=>{await act(async()=>{if(guard)state.OWDG.current.pu={...guard,_l:label};state.U(label);state.setPV({c:guard?guard.country:"CO",l:label,s:"geocode"});state.setOWGT(x=>x+1)});await act(async()=>{await sleep(30)})};
const G1={id:"gps",scope:"uid1",country:"CO",lat:6.2,lng:-75.5,cont:null};
const unmount=async m=>{await act(async()=>{m.root.unmount()});m.host.remove()};
const val=()=>state.i;const fire=async(t)=>{await act(async()=>{document.dispatchEvent(new w.Event(t));await sleep(120)})};
// 1 first pickup (GPS fill or pick) is remembered, then a remount (app switch / reload) restores it
localStorage.clear();sessionStorage.clear();
let m=await mount({});await setPickup("Cra 43A #7-50, Medellín, Colombia",G1);
ok(JSON.parse(localStorage.getItem("ow_ride_lastpu_uid1")).l.startsWith("Cra 43A"),"pickup stored when set");await unmount(m);
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="Cra 43A #7-50, Medellín, Colombia","remount (state lost) restores the pickup");ok(state.PV&&state.PV.c==="CO","restored pickup keeps its verified country");ok(state.OWGL(val(),"pu")&&state.OWGL(val(),"pu").lat===6.2&&state.OWGL(val(),"pu").id==="gps","restored pickup carries its VERIFIED coordinate guard (same label, same user)");
await act(async()=>{state.U("Another place 1")});ok(!state.OWGL("Another place 1","pu"),"the guard never applies to a different label");await act(async()=>{state.U("Cra 43A #7-50, Medellín, Colombia")});
// 2 user clears it: stays empty across remount
await act(async()=>{state.U("")});await act(async()=>{await sleep(30)});await unmount(m);m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","user-cleared pickup is not refilled");
// 2b explicit clear removes the remembered pickup: a new tab / lost session must not bring it back, same-tab reload stays cleared
ok(localStorage.getItem("ow_ride_lastpu_uid1")===null,"clearing the pickup removes the remembered pickup");sessionStorage.clear();await unmount(m);m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","new tab / lost session after a clear does not bring the pickup back");
// 3 typing again lifts the cleared state
await setPickup("Parque Lleras",{...G1,lat:6.21});await unmount(m);m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="Parque Lleras","a newly typed pickup is remembered again");
// 4 app switch: tab hidden then visible with the field wiped -> restored without a remount
const seed=()=>{localStorage.setItem("ow_ride_lastpu_uid1",JSON.stringify({l:"Parque Lleras",c:"CO",s:"geocode",g:{...G1,lat:6.21},t:Date.now()}));sessionStorage.clear()};
await act(async()=>{state.U("")});seed();
Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});await fire("visibilitychange");Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});await fire("visibilitychange");
ok(val()==="Parque Lleras","visibility return restores a wiped pickup");await act(async()=>{state.U("");await sleep(30)});seed();await act(async()=>{window.dispatchEvent(new w.Event("pageshow"));await sleep(120)});ok(val()==="Parque Lleras","pageshow restores a wiped pickup");await unmount(m);
// 5 a pickup restored from the draft is never overwritten by the stored one
m=await mount({initial:"Draft pickup"});await act(async()=>{await sleep(300)});ok(val()==="Draft pickup","existing pickup is never overwritten");await unmount(m);
// 6 stale (older than 45 min) is not restored; a pending request wins
const k="ow_ride_lastpu_uid1",o=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify({...o,l:"Old place",t:Date.now()-3e6}));sessionStorage.clear();localStorage.setItem("ow_ride_pending_uid1",JSON.stringify({label:"x"}));
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","stale or pending-request case never restores");await unmount(m);localStorage.removeItem("ow_ride_pending_uid1");
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","expired (50 min) pickup not restored");await unmount(m);
// 6b no recoverable verified guard => NOT restored (a verified pick is required): label only, other scope, bad coordinates, country mismatch
for(const[nmx,rec]of[["label only",{l:"X1",c:"CO",s:"geocode"}],["other user's scope",{l:"X1",c:"CO",g:{...G1,scope:"uidX"}}],["bad coordinates",{l:"X1",c:"CO",g:{...G1,lat:null}}],["country mismatch",{l:"X1",c:"CO",g:{...G1,country:"US"}}]]){localStorage.setItem("ow_ride_lastpu_uid1",JSON.stringify({...rec,t:Date.now()}));sessionStorage.clear();m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","no verified guard recoverable ("+nmx+") -> not restored");await unmount(m)}
// 6c fresh tab, no draft (sessionStorage empty), conflicting label lookup: stored label A wins only with its own guard
localStorage.setItem("ow_ride_lastpu_uid1",JSON.stringify({l:"Label A",c:"CO",g:{...G1,lat:1},t:Date.now()}));sessionStorage.clear();m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="Label A"&&state.OWGL("Label A","pu").lat===1,"fresh tab with no draft restores label + its verified guard");ok(!state.OWGL("Label B","pu"),"a different label gets no guard");await unmount(m);
// 7 other users/scopes never share it
localStorage.setItem("ow_ride_lastpu_uid1",JSON.stringify({l:"Mine",c:"CO",s:"geocode",t:Date.now()}));m=await mount({P:"uid2"});await act(async()=>{await sleep(300)});ok(val()==="","another user's pickup is not restored");await unmount(m);
console.log("pickup tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
