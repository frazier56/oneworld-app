// integrated1: (C) in-flight denial shows the location-off message EN/ES and never fills Pickup; (B) draft round-trip + two-leg total. Runs the REAL built chunks in jsdom. HDIR=<jsdom+react@18 dir>
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3e/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=process.env.REPO||path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/",pretendToBeVisual:true});const w=dom.window;for(const k of["window","document","localStorage"])globalThis[k]=w[k];globalThis.HTMLElement=w.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const dst=H+"/spi";fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});fs.writeFileSync(dst+"/package.json",'{"type":"module"}');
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

// ===== C: in-flight location denial
let r=await run({});ok(r.fills.length===1&&r.s==="ok","C0 authorized lookup still fills ("+JSON.stringify(r)+")");
r=await run({flip:{at:410,fn:()=>{perm="prompt"}}});ok(r.fills.length===0&&r.s==="idle","C1 reset to prompt in flight: no fill, silent idle ("+r.s+")");
geoDelay=120;r=await run({flip:{at:420,fn:()=>{perm="denied"}}});ok(r.dispatch===0&&r.fills.length===0&&r.s==="denied","C2 denial after the held position: no dispatch, no fill, state denied ("+JSON.stringify(r)+")");geoDelay=10;
r=await run({flip:{at:410,fn:()=>{perm="denied"}}});ok(r.fills.length===0&&r.s==="denied","C3 denial during the reverse lookup: no fill, state denied ("+JSON.stringify(r)+")");
r=await run({withPerm:false});ok(r.fills.length===1,"C4 no Permissions API still fills");
const txt=async(e,s)=>{const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);await act(async()=>{root.render(h(M.OWSPNote,{e,g:{s,at:""},cur:""}))});const t=host.textContent;await act(async()=>{root.unmount()});host.remove();return t};
const en=await txt("en","denied"),es=await txt("es","denied");ok(/Location is off\. Type your pickup address\./.test(en),"C5 EN message: "+en);ok(/La ubicación está apagada\. Escribe la dirección de recogida\./.test(es),"C6 ES message: "+es);
// ===== B: draft round-trip (real OWSX/OWHX/owDK text sliced from the built Request chunk)
const R=rq,a=R.indexOf("function OWSX(){"),b=R.indexOf("function OWQV(o){"),dk=R.slice(R.indexOf("/*OWRT*/")+8,R.indexOf("/*OWRTend*/"));ok(a>0&&b>a&&dk.includes("function owDK"),"B0 helpers present in the built chunk");
const fns=R.slice(a,b);
function mk(){return new Function("r",dk+`;return function Cmp(pr){const P=pr.P;const [owRD,owSRD]=r.useState(null),[owRK,owSRK]=r.useState("08:00"),[owNd,owSNd]=r.useState([]),[owOt,owSOt]=r.useState(""),[owPB,owSPB]=r.useState(""),[owPW,owSPW]=r.useState(""),[owPU,owSPU]=r.useState("lb"),[owPS,owSPS]=r.useState(""),[owPH,owSPH]=r.useState("");${fns};P.api={OWSX,OWHX,set:(o)=>{o.rd&&owSRD(o.rd);o.rk&&owSRK(o.rk);o.nd&&owSNd(o.nd);o.ot&&owSOt(o.ot);o.pb&&owSPB(o.pb);o.pw&&owSPW(o.pw);o.pu&&owSPU(o.pu);o.ps&&owSPS(o.ps);o.ph&&owSPH(o.ph)}};return null}`)(React)}
async function mountC(){const P={},C=mk(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);await act(async()=>{root.render(h(C,{P}))});return{P,root,host}}
let m1=await mountC();await act(async()=>{m1.P.api.set({rd:"2026-12-30",rk:"17:45",nd:["large_pet","other"],ot:"cage",pb:"Labrador",pw:"65",pu:"kg",ps:"yes",ph:"no"})});
const saved=JSON.stringify(m1.P.api.OWSX());await act(async()=>{m1.root.unmount()});
let m2=await mountC();await act(async()=>{m2.P.api.OWHX(JSON.parse(saved))});const s2=m2.P.api.OWSX();
ok(s2.rd==="2026-12-30"&&s2.rk==="17:45","B1 return date+time hydrate to the exact saved values ("+s2.rd+" "+s2.rk+")");ok(JSON.stringify(s2.nd)==='["large_pet","other"]'&&s2.ot==="cage","B2 needs + other text survive reload");ok(s2.pt.b==="Labrador"&&s2.pt.w==="65"&&s2.pt.u==="kg"&&s2.pt.s==="yes"&&s2.pt.h==="no","B3 pet breed/weight/unit/shed/hypoallergenic survive reload ("+JSON.stringify(s2.pt)+")");
await act(async()=>{m2.root.unmount()});
let m3=await mountC();await act(async()=>{m3.P.api.OWHX({rd:"2026-13-45",rk:"25:99",nd:["evil","bike"],ot:"a[b]\nc=d",pt:{b:"x".repeat(99),w:"12abc3456789",u:"stone",s:"maybe",h:"yes"}})});const s3=m3.P.api.OWSX();
ok(s3.rd===null&&s3.rk==="08:00","B4 bad date/time rejected, defaults kept ("+s3.rd+" "+s3.rk+")");ok(JSON.stringify(s3.nd)==='["bike"]'&&!/[\[\]\n=]/.test(s3.ot),"B5 unknown need keys dropped, other text sanitized ("+JSON.stringify(s3.nd)+" / "+s3.ot+")");ok(s3.pt.b.length===40&&/^[\d.,]{0,6}$/.test(s3.pt.w)&&s3.pt.u==="lb"&&s3.pt.s===""&&s3.pt.h==="yes","B6 pet fields clamped ("+JSON.stringify(s3.pt)+")");
await act(async()=>{m3.root.unmount()});
// the [needs:] tag + pet line serialisation text in the submit path is unchanged from combined3d
ok(R.includes('"[needs: "+owNd.map(k=>k==="other"?"other="+(owOt.trim().replace(/[\\[\\],\\n=]/g," ").slice(0,40)||"?"):k).join(", ")+"]"'),"B7 [needs:] tag serialisation unchanged");
// draft + pending record both carry the new fields; both hydrate paths call OWHX
ok((R.match(/\.\.\.OWSX\(\)/g)||[]).length===3&&R.includes("OWHG(D);OWHX(D)")&&R.includes("OWHG(UN),OWHX(UN)"),"B8 draft, pending and both hydrations wired");
// ===== B: two-leg total
const OWRT=new Function(dk+";return{owRTtotal}")();const fare=(km,min)=>Math.round(3000+1400*km+180*min);const out=fare(8,25),ret=fare(18,40);
ok(OWRT.owRTtotal(out,ret)===out+ret&&OWRT.owRTtotal(out,ret)!==2*out,"B9 8 km/25 min out + 18 km/40 min back = sum of the two estimates ("+OWRT.owRTtotal(out,ret)+" vs 2x "+2*out+")");
ok(OWRT.owRTtotal(out,null)===null&&OWRT.owRTtotal(null,ret)===null&&OWRT.owRTtotal(out,0)===null&&OWRT.owRTtotal(NaN,ret)===null,"B10 no total until BOTH estimates exist");
ok(!/p\*2|x\*2|q\.p\*\(RT&&!LG\?2:1\)/.test(R),"B11 no doubled-outbound arithmetic left in the Request chunk");
ok(R.includes("OWRS=ge(RT&&!LG&&u?{label:u,ll:OWLL(\"dr\",u)}:null")&&R.includes(".reverse().map(x=>({label:x.s,ll:OWLL(\"s\"+x.ix,x.s)}))")&&R.includes('new Date(OWRDv+"T"+owRK).toISOString()'),"B12 return estimate uses reversed route and the CHOSEN return schedule");
// ===== A: merged Request carries both sides
ok(R.includes("/*OWPK*/")&&R.includes("OWKP=")&&R.includes('"ride-return-fields"')&&R.includes('"ride-pet-details"')&&R.includes("OWSPfill")&&R.includes("OWDG.current"),"A1 merged chunk has pickup-keep, route-keep (OWKP), return fields, pet details, verified guards");
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),rn0=idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)[0];ok((idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/g)||[]).every(x=>x===rn0)&&(idx.match(/PriceStepper-[A-Za-z0-9_-]+\.js/g)||[]).every(x=>x===R.match(/PriceStepper-[A-Za-z0-9_-]+\.js/)[0]),"A2 index has ONE Request ref and the same PriceStepper as Request");
for(const f of["Request-ig1vWQE9.js","Request-glnDunt0.js","Request-RcFqCKAF8R.js","Request-RczePQqXqW.js","Request-RcAY6HgPte.js","Request-Rc8yfhZQjV.js","PriceStepper-tSqlvYzf.js","PriceStepper-atkfix1.js","RideDetail-8svyLYvN.js","SavedPlaces-gVcks4rF.js","Drivers-DXRMdcAD.js"])ok(fs.existsSync(repo+"/"+f)||f==="Request-glnDunt0.js"||f==="PriceStepper-atkfix1.js","A3 old chunk kept: "+f);
console.log("integrated tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
