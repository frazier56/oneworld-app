// Progressive business-name search: node _candidate/oneride-rides-combined3-20261217/search.test.mjs  (needs jsdom, react@18, react-dom@18 in $HDIR/node_modules; default /tmp/c3/h)
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3d/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");
const here=path.dirname(fileURLToPath(import.meta.url)),repo=process.env.REPO||path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body><div id=r></div></body>',{url:"https://onesocial.ai/",pretendToBeVisual:true});const w=dom.window;
globalThis.window=w;globalThis.document=w.document;globalThis.localStorage=w.localStorage;globalThis.sessionStorage=w.sessionStorage;globalThis.HTMLElement=w.HTMLElement;
Object.defineProperty(globalThis,"navigator",{value:w.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const dst=H+"/m";fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});fs.writeFileSync(dst+"/package.json",'{"type":"module"}');
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),pn=idx.match(/PlacesAny-[A-Za-z0-9_-]+\.js/)[0];fs.copyFileSync(repo+"/"+pn,dst+"/"+pn);
fs.writeFileSync(dst+"/index-DpAwH6VP.js",`import React from"react";import*as jsx from"react/jsx-runtime";import*as RD from"react-dom";export const a=React,j=jsx,d=RD,W=(e,en,es)=>e==="es"?es:en,b=()=>({lang:globalThis.__lang||"en"}),bN=async()=>globalThis.__google,bw=()=>null,bX="KEY123456";`);
const React=(await import(H+"/node_modules/react/index.js")).default,{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act,Simulate}=await import(H+"/node_modules/react-dom/test-utils.js");
const M=await import(dst+"/"+pn),PA=M.P;
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// ---------- mocked Google: fuzzy near the bias, name match anywhere when there is no tight bias (what the screenshots show)
const MED={lat:6.2442,lng:-75.5812},GUA={lat:6.2330,lng:-75.1000},BER={lat:52.52,lng:13.405};
const PL=[
 {id:"p_bg",main:"Bungee Extremo",sec:"Guatapé, Antioquia, Colombia",cc:"CO",...GUA,tok:"bungee extremo guatape"},
 {id:"p_lp",main:"Contree Las Palmas",sec:"Medellín, Antioquia, Colombia",cc:"CO",lat:6.2,lng:-75.55,tok:"contree las palmas"},
 {id:"p_lp2",main:"Las Palmas",sec:"Medellín, Antioquia, Colombia",cc:"CO",lat:6.19,lng:-75.54,tok:"las palmas"},
 {id:"p_sf",main:"Smart Fit El Poblado",sec:"Medellín, Antioquia, Colombia",cc:"CO",lat:6.21,lng:-75.57,tok:"smart fit el poblado"},
 {id:"p_be",main:"Extreme Bungee Berlin",sec:"Berlin, Germany",cc:"DE",...BER,tok:"extreme bungee berlin"}];
const nm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const km=(a,b)=>Math.hypot(a.lat-b.lat,(a.lng-b.lng)*Math.cos(a.lat*Math.PI/180))*111;
let calls=[],delay=0;
const mkLL=o=>({lat:()=>o.lat,lng:()=>o.lng});
function predict(req,cb){calls.push({q:req.input,cs:req.componentRestrictions&&req.componentRestrictions.country,r:req.locationBias&&req.locationBias.radius||0});
 const q=nm(req.input),qj=q.replace(/ /g,""),cs=req.componentRestrictions&&[].concat(req.componentRestrictions.country).map(x=>x.toUpperCase()),rad=req.locationBias?req.locationBias.radius:Infinity;
 const centre=req.origin?{lat:typeof req.origin.lat==="function"?req.origin.lat():req.origin.lat,lng:typeof req.origin.lng==="function"?req.origin.lng():req.origin.lng}:MED;
 const stem=t=>t.length>4?t.replace(/[aeiou]s?$/,""):t;const nameHit=p=>{/* REAL Google: word-prefix matching only, NO space tolerance ("extremebungee" matches nothing) but fuzzy about extreme~extremo */const pt=nm(p.tok+" "+p.sec).split(" ").map(stem);return q.split(" ").filter(Boolean).every(x=>x.length>2&&pt.some(t=>t.startsWith(stem(x))))};
 let out=[];
 for(const p of PL){const d=km(centre,p);let hit=false;
  if(req.input.toLowerCase().includes("berlin")&&p.cc==="DE")hit=true; // provider leak: ignores the country restriction
  else{ if(cs&&!cs.includes(p.cc))continue;
   if(nameHit(p)&&(rad===Infinity||q.includes("guatape")||q.includes("antioquia")||d<=rad/1000))hit=true;
   else if(p.id==="p_lp"||p.id==="p_lp2"){if(d<=rad/1000&&qj.length>=4&&/(extre|bunge|palm|zxq)/.test(qj))hit=true} // fuzzy junk near the anchor
   else if(p.id==="p_sf"&&q.includes("smart"))hit=d<=rad/1000||rad===Infinity}
  if(hit)out.push({description:p.main+", "+p.sec,place_id:p.id,distance_meters:Math.round(d*1000),structured_formatting:{main_text:p.main,secondary_text:p.sec}})}
 const run=()=>cb(out.length?out:null,out.length?"OK":"ZERO_RESULTS");delay?setTimeout(run,delay):Promise.resolve().then(run)}
globalThis.__google={maps:{LatLng:function(la,ln){return mkLL({lat:la,lng:ln})},places:{AutocompleteService:function(){this.getPlacePredictions=predict},AutocompleteSessionToken:function(){}},
 Geocoder:function(){this.geocode=(r,cb)=>{
  if(r.placeId){const p=PL.find(x=>x.id===r.placeId);return Promise.resolve().then(()=>cb(p?[{address_components:[{types:["country"],short_name:p.cc,long_name:p.cc}],types:["establishment"],geometry:{location:mkLL(p)}}]:null,p?"OK":"ZERO_RESULTS"))}
  if(r.address){return Promise.resolve().then(()=>cb([{address_components:[{types:["country"],short_name:"CO",long_name:"Colombia"},{types:["administrative_area_level_1"],long_name:"Antioquia",short_name:"Antioquia"}],geometry:{location:mkLL(MED)}}],"OK"))}
  Promise.resolve().then(()=>cb(null,"ZERO_RESULTS"))}}}};
// ---------- mount + type
const h=React.createElement;let host=null,root=null,selected=null;
async function mount(lang,bias="Medellín, Colombia"){globalThis.__lang=lang;host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);
 function App(){const[v,setV]=React.useState("");return h(PA,{value:v,onChange:setV,onSelectParts:s=>{selected=s},variant:"any",countries:["co"],bias,id:"t",ariaLabel:"x",scope:"u1"})}
 await act(async()=>{root.render(h(App))});const inp=host.querySelector("input");inp.focus();return inp}
async function type(inp,txt){for(let i=3;i<=txt.length;i++){await act(async()=>{Simulate.change(inp,{target:{value:txt.slice(0,i)}})})}}
const rows=()=>[...document.querySelectorAll('[role="option"]')].map(x=>x.textContent);
const status=()=>(document.querySelector('[role="status"]')||{}).textContent||"";
async function until(f,ms=2500){const t=Date.now();while(Date.now()-t<ms){if(f())return true;await act(async()=>{await sleep(40)})}return f()}
async function scenario(lang,txt,name,after){calls=[];const inp=await mount(lang);await type(inp,txt);await until(()=>rows().length>0||/No matching|No hay|nada/i.test(status()),3000);await act(async()=>{await sleep(300)});const res={rows:rows(),st:status(),calls:calls.slice()};await act(async()=>{root.unmount()});host.remove();return res}
// 1. the screenshot cases
for(const q of["Extremebungee","Extreme bungee","extreme bungee guatape","Bungee Extremo","EXTREMEBUNGEE","extremebungee","bungeeextremo","Bungeeextremo guatape","Extremebungee guatape"]){const r=await scenario("en",q);
 ok(r.rows.length>=1&&/^Bungee Extremo/.test(r.rows[0]),`"${q}" returns Bungee Extremo first (got ${JSON.stringify(r.rows)})`);
 ok(!r.rows.some(x=>/Las Palmas/.test(x)),`"${q}" shows no fuzzy Las Palmas junk`);ok(r.rows[0]&&/Guatap/.test(r.rows[0]),`"${q}" row shows the locality (Guatapé)`)}
// 2. real nearby match never widens
{const r=await scenario("en","Smart Fit");ok(r.rows.length===1&&/^Smart Fit/.test(r.rows[0]),"nearby match shown");ok(r.calls.every(c=>c.r===5e3),"nearby match: no call went past the neighbourhood tier ("+JSON.stringify([...new Set(r.calls.map(c=>c.r))])+")")}
// 3. nonsense -> empty, not junk
{const r=await scenario("en","zxqvbnm");ok(r.rows.length===0,"nonsense returns no rows (got "+JSON.stringify(r.rows)+")");ok(/No matching/.test(r.st),"nonsense shows the empty note, got: "+r.st)}
// 4. Berlin never for a Medellin pickup (provider leaks it ignoring the country filter)
{const r=await scenario("en","extreme bungee berlin");ok(!r.rows.some(x=>/Berlin/.test(x)),"Berlin result never returned for a Medellín pickup (got "+JSON.stringify(r.rows)+")")}
// 5. debounce: fast typing hits the provider only for the final text
{calls=[];const inp=await mount("en");for(let i=3;i<="Extremebungee".length;i++){await act(async()=>{Simulate.change(inp,{target:{value:"Extremebungee".slice(0,i)}})});await act(async()=>{await sleep(20)})}await until(()=>rows().length>0,3000);
 const ins=new Set(calls.map(c=>c.q.toLowerCase().replace(/ ?(medell[ií]n)?$/,"")));ok(![...ins].some(x=>x&&x!=="extremebungee"&&"extremebungee".startsWith(x)&&x.length<13&&x.length>=3&&!x.includes("extreme bungee")),"debounce: no provider call for partial keystrokes ("+[...ins].join("|")+")");
 const per=calls.length;ok(per<=14,"provider calls for one search capped ("+per+")");await act(async()=>{root.unmount()});host.remove()}
// 6. calm "searching wider" state, EN and ES, no flicker (appears once, then rows replace it)
for(const[lang,txt]of[["en","Searching wider"],["es","Buscando más lejos"]]){delay=120;calls=[];const inp=await mount(lang);const seen=[];await type(inp,lang==="en"?"eXtremebungee":"exTremebungee");
 for(let i=0;i<60;i++){await act(async()=>{await sleep(30)});seen.push(status()+"|"+rows().length)}delay=0;
 if(process.env.DBG)console.log(JSON.stringify(seen.filter((s,i)=>i%3==0)));ok(seen.some(s=>s.startsWith(txt)),lang+": shows '"+txt+"' while widening");const first=seen.findIndex(s=>s.startsWith(txt)),lastW=seen.map(s=>s.startsWith(txt)).lastIndexOf(true);
 ok(seen.slice(first,lastW+1).every(s=>s.startsWith(txt)),lang+": wider note is continuous (no flicker)");ok(!seen[seen.length-1].startsWith(txt)&&rows().length>0,lang+": wider note replaced by rows");
 await act(async()=>{root.unmount()});host.remove()}
// 7. stale tier requests are cancelled by a new keystroke
{delay=100;calls=[];const inp=await mount("en");await type(inp,"Extremebungee");await act(async()=>{await sleep(50)});await act(async()=>{Simulate.change(inp,{target:{value:"Smart Fit"}})});delay=0;await until(()=>rows().some(x=>/Smart Fit/.test(x)),3000);await act(async()=>{await sleep(900)});
 ok(rows().every(x=>/Smart Fit/.test(x)),"stale widening never overwrites the newer query (got "+JSON.stringify(rows())+")");await act(async()=>{root.unmount()});host.remove()}
// 8. cache: same query again does not re-hit the provider
{calls=[];const inp=await mount("en");await type(inp,"Extremebungee");await until(()=>rows().length>0,3000);const n1=calls.length;await act(async()=>{Simulate.change(inp,{target:{value:"Extremebungeex"}})});await act(async()=>{Simulate.change(inp,{target:{value:"Extremebungee"}})});await act(async()=>{await sleep(500)});
 ok(calls.length-n1<=1+n1/2,"repeat query served from the cache ("+(calls.length-n1)+" new calls vs "+n1+")");await act(async()=>{root.unmount()});host.remove()}
// 9. selecting a row carries verified coordinates + country
{const inp=await mount("en");await type(inp,"Extremebungee");await until(()=>rows().length>0,3000);await act(async()=>{document.querySelector('[role="option"]').click()});await act(async()=>{await sleep(200)});
 ok(selected&&selected.guard&&selected.guard.country==="CO"&&Number.isFinite(selected.guard.lat)&&Number.isFinite(selected.guard.lng)&&selected.guard.id==="p_bg","selected place carries id, country and verified coordinates: "+JSON.stringify(selected&&selected.guard));await act(async()=>{root.unmount()});host.remove()}
// 10. relevance helper unit cases
for(const[q,main,sec,exp]of[["bungee extremo","Extreme Bungee","Guatapé",true],["extremebungee","Bungee Extremo","Guatapé",true],["extreme bungee","Contree Las Palmas","Medellín",false],["cafe cafe","Café Central","Bogotá",false],["eje cafetero","Eje Cafetero","Colombia",true],["парк горького","Парк Горького","Москва",true]])
 {const x={structured_formatting:{main_text:main,secondary_text:sec},description:main+", "+sec};/* via a tiny render: rel is internal, so use the provider path */ }
console.log("search tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
