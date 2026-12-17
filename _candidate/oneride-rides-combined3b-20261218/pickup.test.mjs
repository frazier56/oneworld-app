// Pickup keep: runs the REAL injected /*OWPK*/ block from the built Request chunk inside a jsdom React harness. HDIR=<dir with jsdom, react@18, react-dom@18>
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3b/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/",pretendToBeVisual:true});const w=dom.window;
for(const k of["window","document","localStorage","sessionStorage"])globalThis[k]=w[k];globalThis.HTMLElement=w.HTMLElement;Object.defineProperty(globalThis,"navigator",{value:w.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=(await import(H+"/node_modules/react/index.js")).default,{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act}=React;
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),rn=idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)[0],R=fs.readFileSync(repo+"/"+rn,"utf8");
const a=R.indexOf("/*OWPK*/"),b=R.indexOf("/*OWPKend*/");let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
ok(a>0&&b>a,"OWPK block present in the built Request chunk");const block=R.slice(a+8,b);
const h=React.createElement;let state={};
// harness component: same variable names as the Request component (r,i,U,PV,setPV,P,OWLR,OWT) around the real block
function App({P="uid1",initial=""}){const r=React,[i,U]=r.useState(initial),[PV,setPV]=r.useState(null),OWT=r.useRef(0),OWLR=r.useRef("");OWLR.current=i.trim();state={i,PV,U,setPV};
 new Function("r","i","U","PV","setPV","P","OWLR","OWT","hooks",`${block.replace(/^const /,"const ")};`)(r,i,U,PV,setPV,P,OWLR,OWT);return h("input",{value:i,readOnly:true})}
// the block starts with "const ..." declarations that must run inside the component: evaluate with a wrapper that exposes nothing; hooks run via r.useEffect inside the Function
async function mount(props){const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);await act(async()=>{root.render(h(App,props))});return{root,host}}
const unmount=async m=>{await act(async()=>{m.root.unmount()});m.host.remove()};
const val=()=>state.i;const fire=async(t)=>{await act(async()=>{document.dispatchEvent(new w.Event(t));await sleep(120)})};
// 1 first pickup (GPS fill or pick) is remembered, then a remount (app switch / reload) restores it
localStorage.clear();sessionStorage.clear();
let m=await mount({});await act(async()=>{state.U("Cra 43A #7-50, Medellín, Colombia");state.setPV({c:"CO",l:"Cra 43A #7-50, Medellín, Colombia",s:"geocode"})});await act(async()=>{await sleep(30)});
ok(JSON.parse(localStorage.getItem("ow_ride_lastpu_uid1")).l.startsWith("Cra 43A"),"pickup stored when set");await unmount(m);
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="Cra 43A #7-50, Medellín, Colombia","remount (state lost) restores the pickup");ok(state.PV&&state.PV.c==="CO","restored pickup keeps its verified country");
// 2 user clears it: stays empty across remount
await act(async()=>{state.U("")});await act(async()=>{await sleep(30)});await unmount(m);m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","user-cleared pickup is not refilled");
// 3 typing again lifts the cleared state
await act(async()=>{state.U("Parque Lleras")});await act(async()=>{await sleep(30)});await unmount(m);m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="Parque Lleras","a newly typed pickup is remembered again");
// 4 app switch: tab hidden then visible with the field wiped -> restored without a remount
await act(async()=>{state.U("")});sessionStorage.clear();
Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});await fire("visibilitychange");Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});await fire("visibilitychange");
ok(val()==="Parque Lleras","visibility return restores a wiped pickup");await act(async()=>{state.U("");await sleep(30)});sessionStorage.clear();await act(async()=>{window.dispatchEvent(new w.Event("pageshow"));await sleep(120)});ok(val()==="Parque Lleras","pageshow restores a wiped pickup");await unmount(m);
// 5 a pickup restored from the draft is never overwritten by the stored one
m=await mount({initial:"Draft pickup"});await act(async()=>{await sleep(300)});ok(val()==="Draft pickup","existing pickup is never overwritten");await unmount(m);
// 6 stale (older than 45 min) is not restored; a pending request wins
const k="ow_ride_lastpu_uid1",o=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify({...o,l:"Old place",t:Date.now()-3e6}));sessionStorage.clear();localStorage.setItem("ow_ride_pending_uid1",JSON.stringify({label:"x"}));
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","stale or pending-request case never restores");await unmount(m);localStorage.removeItem("ow_ride_pending_uid1");
m=await mount({});await act(async()=>{await sleep(300)});ok(val()==="","expired (50 min) pickup not restored");await unmount(m);
// 7 other users/scopes never share it
localStorage.setItem("ow_ride_lastpu_uid1",JSON.stringify({l:"Mine",c:"CO",s:"geocode",t:Date.now()}));m=await mount({P:"uid2"});await act(async()=>{await sleep(300)});ok(val()==="","another user's pickup is not restored");await unmount(m);
console.log("pickup tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
