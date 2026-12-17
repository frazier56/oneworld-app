{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>").window;global.window=w;global.document=w.document;}
const H=require("/tmp/d3/_candidate/oneride-train-d2b/test/harness.js");
const src=H.fs.readFileSync(process.argv[2]||"/tmp/pl2/PlacesAny-OWloc1Ab.js","utf8");
const hs=src.indexOf("const OWTRX="),he=src.indexOf("let Y=!1;"),i=src.indexOf("let Y=!1;function le("),j=src.indexOf("export{");
const helper=src.slice(hs,src.indexOf("const I=("));
const owTr=new Function(helper+";return owTr")();
const code=src.slice(i,j);
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
// translation map
const T=[["Chamber of commerce","Cámara de Comercio"],["chamber of commer","Cámara de Comercio"],["airport","aeropuerto"],["Airport Rionegro","aeropuerto Rionegro"],["bus terminal","terminal de transporte"],["police","policía"],["city hall","alcaldía"],["notary","notaría"],["bank","banco"],["mall","centro comercial"],["pharmacy","farmacia"],["supermarket","supermercado"],["near chamber of commerce","near Cámara de Comercio"]];
for(const[a,b]of T)ok("tr "+a+" -> "+owTr(a),owTr(a)===b);
for(const a of["cafe","hospital","Carrera 51B","ab","El Poblado"])ok("no tr "+a,owTr(a)===null);
async function sc(name,props,fn){
  const dom=H.setup();const pend=[];
  const google={maps:{places:{AutocompleteService:function(){this.getPlacePredictions=(req,cb)=>pend.push({req,cb})},AutocompleteSessionToken:function(){}},Geocoder:function(){this.geocode=(r,cb)=>cb([{geometry:{location:{lat:6.2442,lng:-75.5812}}}],"OK")}}};
  const env=new Proxy({u:H.React,d:H.jsx,Q:()=>({lang:"en"}),j:()=>Promise.resolve(google),K:H.t,ee:H.RD,te:()=>null,ne:"KEY",re:()=>Promise.resolve(null),owTr},{has:()=>true,get:(t,k)=>k===Symbol.unscopables?undefined:(k in t?t[k]:(k in global?global[k]:undefined))});
  const le=new Function("env","with(env){"+code+";return le}")(env);
  let setP;const Wrap=()=>{const [v,setV]=H.React.useState("");const [pp,sp]=H.React.useState(props);setP=sp;return H.React.createElement(le,Object.assign({value:v,onChange:setV,placeholder:"p",variant:"any",id:"a1",ariaLabel:"addr"},pp))};
  const mt=H.mount(Wrap,{});await mt.render();await H.act(async()=>{await new Promise(r=>setImmediate(r))});
  const input=document.getElementById("a1");
  const type=async v=>{await H.act(async()=>{input.focus();const set=Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,"value").set;set.call(input,v);input.dispatchEvent(new dom.window.Event("input",{bubbles:true}))});await H.act(async()=>{await new Promise(r=>setImmediate(r))})};
  const reply=async(k,list,st="OK")=>{await H.act(async()=>{const p=pend.splice(k,1)[0];p.cb(st==="OK"?list.map(x=>({place_id:x[0],description:x[0],distance_meters:x[1],structured_formatting:{main_text:x[0],secondary_text:"s"}})):null,st)});};
  try{await fn({type,reply,pend,setProps:async p=>{await H.act(async()=>{setP(p)});await H.act(async()=>{await new Promise(r=>setImmediate(r))})}})}catch(e){fail++;failed.push(name+" THREW "+e.message)}
  await mt.unmount();
}
const opts=()=>[...document.querySelectorAll('[role=option]')].map(x=>x.textContent);
(async()=>{
await sc("CO region: translated query, origin, bias, country, local first",{countries:["co"],bias:"Contree las palmas, Túnel de Oriente"},async c=>{
 await c.type("Chamber of commerce");
 const ins=c.pend.map(p=>p.req.input);
 ok("original query sent",ins.includes("Chamber of commerce"));
 ok("translated query sent",ins.includes("Cámara de Comercio"));
 ok("origin sent",c.pend.every(p=>p.req.origin&&p.req.origin.lat===6.2442));
 ok("bias 30km",c.pend.every(p=>p.req.locationBias&&p.req.locationBias.radius===3e4));
 ok("country co",c.pend.every(p=>p.req.componentRestrictions&&p.req.componentRestrictions.country[0]==="co"));
 const k=c.pend.findIndex(p=>p.req.input==="Cámara de Comercio");
 await c.reply(0,[["Chamber of Commerce Hall India",8e6],["Riyadh Chamber",1.2e7]]);
 await c.reply(c.pend.findIndex(p=>p.req.input==="Cámara de Comercio"),[["Cámara de Comercio de Medellín para Antioquia",4200]]);
 const o=opts();ok("local first",o.length>=2&&o[0].startsWith("Cámara de Comercio de Medellín"));
});
await sc("US region without country: no translation, no restriction",{},async c=>{
 await c.type("Chamber of commerce");
 ok("only original",c.pend.length===1&&c.pend[0].req.input==="Chamber of commerce");
 ok("no country",!c.pend[0].req.componentRestrictions);
});
await sc("CO: zero local results falls back without country restriction",{countries:["co"],bias:"Medellín, Colombia"},async c=>{
 await c.type("Statue of Liberty");
 const n=c.pend.length;
 for(let q=0;q<n;q++)await c.reply(0,[],"ZERO_RESULTS");
 await H.act(async()=>{await new Promise(r=>setImmediate(r))});
 ok("fallback issued",c.pend.length===1&&!c.pend[0].req.componentRestrictions);
 await c.reply(0,[["Statue of Liberty New York",5e6]]);
 ok("elsewhere result shown",opts().length===1);
});
await sc("STALE: unrestricted reply after pickup resolves to CO is never shown",{},async c=>{
 await c.type("Statue of Liberty");
 ok("one unrestricted lookup pending",c.pend.length===1&&!c.pend[0].req.componentRestrictions);
 const stale=c.pend[0];
 await c.setProps({countries:["co"],bias:"Contree las palmas, Túnel de Oriente"});
 const live=c.pend.filter(p=>p!==stale);
 ok("constrained queries re-issued",live.length>=1&&live.every(p=>p.req.componentRestrictions&&p.req.componentRestrictions.country[0]==="co"));
 await H.act(async()=>{stale.cb([{place_id:"NYC",description:"Statue of Liberty New York",distance_meters:5e6,structured_formatting:{main_text:"Statue of Liberty",secondary_text:"New York"}}],"OK")});
 const o=opts();ok("overseas result not presented",o.length===0);
 ok("nothing enabled to tap",[...document.querySelectorAll("[role=option]")].every(x=>x.disabled));
 for(const p of live){await H.act(async()=>{p.cb([{place_id:"LOC",description:"Local place",distance_meters:900,structured_formatting:{main_text:"Local place",secondary_text:"Medellín"}}],"OK")})}
 ok("local result presented after re-issue",opts().length===1&&opts()[0].includes("Local place"));
});
await sc("STALE: context change while results shown clears them",{countries:["co"],bias:"Medellín, Colombia"},async c=>{
 await c.type("Cafe");await c.reply(0,[["A cafe",500]]);ok("shown",opts().length===1);
 await c.setProps({countries:["us"],bias:"Jackson, Mississippi"});
 ok("old context results removed",opts().length===0);
});

console.log("pass",pass,"fail",fail,failed);
})();
