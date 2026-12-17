import{JSDOM}from"jsdom";import fs from"fs";import path from"path";
const dom=new JSDOM('<!doctype html><div id=r></div>',{url:"https://onesocial.ai/",pretendToBeVisual:true});
const w=dom.window;globalThis.window=w;globalThis.document=w.document;globalThis.localStorage=w.localStorage;globalThis.sessionStorage=w.sessionStorage;
Object.defineProperty(globalThis,"navigator",{value:w.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
globalThis.HTMLElement=w.HTMLElement;
const src="/tmp/sp5/repo",dst="/tmp/sp5/h/m";fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});
for(const f of fs.readdirSync(src)){if(/^(SavedPlaces-|SavedPlacesCore-)/.test(f))fs.copyFileSync(path.join(src,f),path.join(dst,f))}
fs.writeFileSync(dst+"/index-DpAwH6VP.js",`import React from"react";import*as jsx from"react/jsx-runtime";export const a=React,j=jsx;export const W=(e,en,es)=>e==="es"?es:en;export const s={from:(...a)=>globalThis.__db(...a)};export const bN=()=>globalThis.__maps();`);
fs.writeFileSync(dst+"/package.json",'{"type":"module"}');
fs.symlinkSync("/tmp/sp5/h/node_modules",dst+"/node_modules");
const spf=fs.readdirSync(dst).find(f=>/^SavedPlaces-/.test(f));
const M=await import(dst+"/"+spf);
const React=(await import("react")).default,{createRoot}=await import("react-dom/client"),{act}=await import("react-dom/test-utils");
const{OWSPPL,OWSPLC,OWSPNote,OWSPList}=M;
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const h=React.createElement;
const GOODROW=(label,t,x={})=>({created_at:t,status:"completed",pickup:{label:"Home Calle 10, Medellín, Colombia",country:"CO",cs:"geocode"},dropoff:{label,country:"CO",cs:"place",...x}});
const ROWS=[GOODROW("Smart Fit Las Palmas, Medellín, Colombia","2026-12-10T10:00:00Z"),GOODROW("Smart Fit Las Palmas, Medellín, Colombia","2026-12-12T10:00:00Z"),GOODROW("Parque Lleras, Medellín, Colombia","2026-12-13T10:00:00Z")];
function mkDb(fn){globalThis.__db=()=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>fn(),};return q}}
function Host({lang="en",pending=false,init="",captured}){
 const[i,U]=React.useState(init),[u,z]=React.useState(""),[PV,setPV]=React.useState(null),OWT=React.useRef(0),OWLR=React.useRef("");OWLR.current=i.trim();
 const[fa,sfa]=React.useState(false);
 const fill=(l,c)=>{OWT.current++;U(l);setPV(c?{c,l:l.trim(),s:"geocode"}:null)};
 const pl=OWSPPL("u1"),g=OWSPLC(OWT,OWLR,fill,!pending,lang);
 const pk=p=>{sfa(false);OWT.current++;U(p.label);setPV(p.c?{c:p.c,l:p.label.trim(),s:p.cs||"geocode"}:null)},pd=p=>z(p.label);
 captured.cur={i,u,PV,g,pl};
 return h("div",{onFocusCapture:()=>sfa(true)},h("input",{id:"pu",value:i,onChange:e=>{U(e.target.value);OWT.current++;setPV(null)}}),h(OWSPNote,{e:lang,g,cur:i.trim()}),h(OWSPList,{e:lang,role:"pick",other:u.trim(),typed:i,pl,show:fa,onPick:pk}),h("input",{id:"dr",value:u,onChange:e=>z(e.target.value)}),h(OWSPList,{e:lang,role:"drop",other:i.trim(),typed:u,pl,show:true,onPick:pd}));
}
const GEO={results:[{formatted_address:"Cl. 16 #27-00, Medellín, Colombia",types:["street_address"],address_components:[{types:["country"],short_name:"CO"}]}],status:"OK"};
function setGeo({perm=["granted"],pos="ok",geo="ok",delay=0,acc=12}={}){
 let n=0;Object.defineProperty(globalThis.navigator,"permissions",{value:{query:async()=>({state:perm[Math.min(n++,perm.length-1)]})},configurable:true});
 Object.defineProperty(globalThis.navigator,"geolocation",{value:{getCurrentPosition:(ok,er)=>{globalThis.__geoCalls=(globalThis.__geoCalls||0)+1;setTimeout(()=>{pos==="ok"?ok({coords:{latitude:6.2,longitude:-75.5,accuracy:acc}}):er({code:pos==="denied"?1:2})},delay)}},configurable:true});
 globalThis.__maps=async()=>({maps:{Geocoder:function(){this.geocode=(q,cb)=>setTimeout(()=>geo==="ok"?cb(GEO.results,"OK"):cb(null,"ZERO_RESULTS"),0)}}});
 globalThis.__geoCalls=0;
}
async function mount(props){const el=document.createElement("div");document.body.appendChild(el);const root=createRoot(el),cap={cur:null};await act(async()=>{root.render(h(Host,{...props,captured:cap}))});return{el,root,cap}}
const txt=el=>el.textContent;
const click=async(btn)=>{if(!btn)return;await act(async()=>{btn.dispatchEvent(new w.MouseEvent("click",{bubbles:true}))})};
const typeIn=async(inp,v)=>{await act(async()=>{const set=Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,"value").set;set.call(inp,v);inp.dispatchEvent(new w.Event("input",{bubbles:true}))})};
const btnBy=(el,s)=>[...el.querySelectorAll("button")].find(b=>(b.textContent+(b.getAttribute("aria-label")||"")).includes(s));
// 1 list + pick
localStorage.clear();setGeo({perm:["prompt"],delay:0});mkDb(async()=>({data:ROWS,error:null}));
let m=await mount({});await act(async()=>{await sleep(600)});
ok(txt(m.el).includes("Frequent places")&&txt(m.el).includes("Smart Fit Las Palmas")&&txt(m.el).includes("Used 2 times"),"frequent shown with count");
ok(txt(m.el).includes("Recent")&&txt(m.el).includes("Parque Lleras"),"recent shown");
const fi=txt(m.el).indexOf("Frequent places"),ri=txt(m.el).indexOf("Recent");ok(fi<ri,"frequent above recent");
ok(m.cap.cur.i.startsWith("Cl. 16"),"auto pickup filled "+m.cap.cur.i);
ok(m.cap.cur.PV&&m.cap.cur.PV.c==="CO"&&m.cap.cur.PV.s==="geocode","PV set from geocode");
ok(txt(m.el).includes("Using your current location"),"ok note");
await click(btnBy(m.el,"Smart Fit"));await click(btnBy(m.el,"Smart Fit"));
ok(m.cap.cur.u.startsWith("Smart Fit"),"dropoff picked (double tap safe)");
ok(!txt(m.el).includes("Frequent places"),"list hides once value >=3 chars");
// hide persists
await typeIn(m.el.querySelector("#dr"),"");
await click(btnBy(m.el,"Remove Parque"));await click(btnBy(m.el,"Remove Parque"));
ok(!txt(m.el).includes("Parque Lleras"),"removed place gone");
ok(Object.keys(JSON.parse(localStorage.getItem("ow_sp_hid_u1"))).length===1,"hide stored once");
await act(async()=>{m.root.unmount()});
m=await mount({});await act(async()=>{await sleep(600)});ok(!txt(m.el).includes("Parque Lleras"),"hide survives reload");
await act(async()=>{m.root.unmount()});
// 2 pickup list on focus; excludes other field value
setGeo({perm:["denied"]});localStorage.clear();mkDb(async()=>({data:ROWS,error:null}));
m=await mount({lang:"es"});await act(async()=>{await sleep(600)});
ok(txt(m.el).includes("La ubicación está apagada"),"Spanish denied note");ok(m.cap.cur.i==="","denied leaves pickup empty");ok(globalThis.__geoCalls===0,"no geolocation call when denied");
ok(txt(m.el).includes("Lugares frecuentes")&&txt(m.el).includes("Usado 2 veces")&&txt(m.el).includes("Recientes"),"Spanish list");
ok(!!btnBy(m.el,"Usar mi ubicación"),"manual button visible when denied");
ok(!!btnBy(m.el,"Quitar Smart Fit"),"Spanish remove label");
await act(async()=>{m.root.unmount()});
// 3 503 on read never blocks typing; retry
let fails=2;setGeo({perm:["denied"]});mkDb(async()=>fails-->0?{data:null,error:{message:"503"}}:{data:ROWS,error:null});
m=await mount({});await act(async()=>{await sleep(400)});
ok(txt(m.el).includes("Saved places unavailable"),"503 shows unavailable");
await typeIn(m.el.querySelector("#dr"),"Calle 5");ok(m.cap.cur.u==="Calle 5","typing works during 503");
await typeIn(m.el.querySelector("#dr"),"");
await click(btnBy(m.el,"Retry"));await act(async()=>{await sleep(50)});
ok(txt(m.el).includes("Saved places unavailable"),"retry still failing shows error");
await click(btnBy(m.el,"Retry"));await act(async()=>{await sleep(50)});
ok(txt(m.el).includes("Smart Fit"),"retry recovers");
await act(async()=>{m.root.unmount()});
// rejected read (thrown)
mkDb(async()=>{throw new Error("net")});m=await mount({});await act(async()=>{await sleep(200)});ok(txt(m.el).includes("unavailable"),"thrown read handled");await act(async()=>{m.root.unmount()});
// 4 late read does not overwrite typed
let rel;mkDb(()=>new Promise(r=>{rel=()=>r({data:ROWS,error:null})}));setGeo({perm:["denied"]});
m=await mount({});await typeIn(m.el.querySelector("#dr"),"Cra 43A 10");await typeIn(m.el.querySelector("#pu"),"Mi casa");
await act(async()=>{rel();await sleep(50)});
ok(m.cap.cur.u==="Cra 43A 10"&&m.cap.cur.i==="Mi casa","late read never overwrites typed");await act(async()=>{m.root.unmount()});
// 5 typed before position -> auto never overwrites
setGeo({perm:["granted"],delay:900});mkDb(async()=>({data:ROWS,error:null}));
m=await mount({});await act(async()=>{await sleep(450)});await typeIn(m.el.querySelector("#pu"),"Calle 70 #52");await act(async()=>{await sleep(1500)});
ok(m.cap.cur.i==="Calle 70 #52","typed pickup not overwritten by slow GPS");await act(async()=>{m.root.unmount()});
// 6 revoked mid-lookup
setGeo({perm:["granted","denied"]});m=await mount({});await act(async()=>{await sleep(700)});
ok(m.cap.cur.i===""&&txt(m.el).includes("Location is off"),"revoked mid-lookup drops result");await act(async()=>{m.root.unmount()});
// 7 reload resume/pending => no auto
setGeo({perm:["granted"]});m=await mount({init:"Calle 9 #1"});await act(async()=>{await sleep(700)});
ok(m.cap.cur.i==="Calle 9 #1"&&globalThis.__geoCalls===0,"restored pickup untouched, no gps call");await act(async()=>{m.root.unmount()});
m=await mount({pending:true});await act(async()=>{await sleep(700)});ok(m.cap.cur.i===""&&globalThis.__geoCalls===0,"pending ride: no auto");
// manual button works, overwrites
await click(btnBy(m.el,"Use my location"));await act(async()=>{await sleep(200)});ok(m.cap.cur.i.startsWith("Cl. 16"),"manual fills");await act(async()=>{m.root.unmount()});
// 8 geocode fail, approx, pos error
setGeo({perm:["granted"],geo:"none"});m=await mount({});await act(async()=>{await sleep(700)});ok(m.cap.cur.i===""&&txt(m.el).includes("Could not find your location"),"geocode fail state");await act(async()=>{m.root.unmount()});
setGeo({perm:["granted"],acc:900});m=await mount({lang:"es"});await act(async()=>{await sleep(700)});ok(txt(m.el).includes("Ubicación aproximada"),"approx Spanish");
await typeIn(m.el.querySelector("#pu"),"X");ok(!txt(m.el).includes("Ubicación aproximada"),"note clears after edit");await act(async()=>{m.root.unmount()});
setGeo({perm:["granted"],pos:"denied"});m=await mount({});await act(async()=>{await sleep(700)});ok(txt(m.el).includes("Location is off"),"position denied code");await act(async()=>{m.root.unmount()});
// no geolocation API
setGeo({perm:["granted"]});Object.defineProperty(globalThis.navigator,"geolocation",{value:undefined,configurable:true});m=await mount({});await act(async()=>{await sleep(700)});ok(txt(m.el).includes("Could not find"),"no geolocation API handled");await act(async()=>{m.root.unmount()});
console.log("harness",pass,"pass",fail,"fail");process.exit(fail?1:0);
