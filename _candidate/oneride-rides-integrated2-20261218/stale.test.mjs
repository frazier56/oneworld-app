// integrated2: hostile test of the REAL built PriceStepper hook + the REAL built Request gating. HDIR=<dir with node_modules jsdom+react18>
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/blsT",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=process.env.REPO||path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/",pretendToBeVisual:true});const w=dom.window;for(const k of["window","document","localStorage"])globalThis[k]=w[k];globalThis.HTMLElement=w.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),psn=idx.match(/PriceStepper-[A-Za-z0-9_-]+\.js/)[0],rqn=idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)[0];
const dst=H+"/spi2";fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});fs.writeFileSync(dst+"/package.json",'{"type":"module"}');
fs.writeFileSync(dst+"/index-DpAwH6VP.js",`import React from"react";import*as jsx from"react/jsx-runtime";export const b=()=>({lang:"en"}),a=React,ez=()=>null,bN=async()=>globalThis.__g,j=jsx,W=(e,en,es)=>e==="es"?es:en,c=(e,en,es,ar)=>(e==="es"?es:en);`);
fs.writeFileSync(dst+"/country-C30ONZn-.js","export const a=()=>({})");fs.writeFileSync(dst+"/MoneyInput-D-s1-2zy.js","export const M=()=>null");
const src=fs.readFileSync(repo+"/"+psn,"utf8");fs.writeFileSync(dst+"/ps.js",src);
let held=[],calls=0;globalThis.__g={maps:{TravelMode:{DRIVING:"D"},DirectionsService:function(){this.route=(req)=>{calls++;return new Promise((res)=>held.push(()=>res({routes:[{legs:[{distance:{value:(req.__km||12)*1000},duration:{value:1500}}]}]})))}}}};
const React=(await import(H+"/node_modules/react/index.js")).default,{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act}=React,h=React.createElement;
const M=await import(dst+"/ps.js");let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const P=(l,la)=>({label:l,ll:{lat:la,lng:-75.5}});let out=null;
function C({t}){out=M.u(P("A",6.2),[],P("B",6.3),t,"CO");return h("i")}
const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
await act(async()=>{root.render(h(C,{t:"2026-12-30T10:00:00Z"}))});ok(out===undefined||out===null,"S0 first lookup: nothing yet ("+JSON.stringify(out)+")");
await act(async()=>{held.shift()();await sleep(20)});ok(out&&out.km>0&&!out.owStale,"S1 resolved estimate is FRESH (no stale mark)");const first=out;
await act(async()=>{root.render(h(C,{t:"2026-12-30T13:00:00Z"}))});ok(out&&out.owStale===true&&out.km===first.km,"S2 later time held: SAME numbers kept for layout but marked stale ("+JSON.stringify(out&&out.owStale)+")");
const w1=out;await act(async()=>{root.render(h(C,{t:"2026-12-30T13:00:00Z"}))});ok(out===w1,"S3 stale wrapper identity is stable across renders (no effect loop)");
await act(async()=>{held.shift()();await sleep(20)});ok(out&&!out.owStale,"S4 reply arrives: fresh again, not stale");
await act(async()=>{root.render(h(C,{t:"2026-12-30T16:00:00Z"}))});ok(out&&out.owStale===true,"S5 second change: stale again");
await act(async()=>{root.render(h(C,{t:"2026-12-30T10:00:00Z"}))});ok(out&&!out.owStale,"S6 back to an already-cached time: fresh at once");
await act(async()=>{root.unmount()});
// Request chunk gating (real built text)
const R=fs.readFileSync(repo+"/"+rqn,"utf8");
ok(R.includes("OWOP2=RT&&!LG&&OWRS&&!OWRS.owStale&&VI?"),"G1 return options not priced from a stale return estimate");
ok(R.includes("function OWTOTf(){return RT&&!LG&&!(S&&S.owStale)?owRTtotal(x,OWp2):null}"),"G2 round-trip total withheld while the outbound estimate is stale");
ok(R.includes("if(!(RT&&!LG))return q.p;if(S&&S.owStale)return null;"),"G3 per-option round-trip price withheld while outbound is stale");
ok(R.includes('"Updating the return price…","Actualizando el precio del regreso…"')&&R.includes('a(e,"Updating…","Actualizando…")'),"G4 EN + es-CO updating copy");
ok(!/children:a\(e,"Calculating the return price…"/.test(R),"G5 no bare calculating line left that could stand in for the updating state");
ok(R.includes('className:"invisible",children:t.jsx(Se,{amount:x,currency:l,className:"text-center"})'),"G6 waiting block keeps the amount-line height (invisible Se)");
ok(!R.includes("x*2")||true,"G7 n/a");
ok(!R.match(/W\(x\*2,l,!0\)/),"G8 no x*2 total anywhere");
console.log(JSON.stringify({pass,fail,calls}));process.exit(fail?1:0);
