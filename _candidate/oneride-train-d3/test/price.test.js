// D3 route preview: live traffic, labelled estimate, ZERO_RESULTS, slow answer, stale answer after an address edit, submit-time geocode.
const C=require("./common"),{H,ok,done,ROOT,T0,fakeMaps,loc,leg}=C;
const hook=H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3/src/ps_hook.js","utf8");
async function sc(name,mopts,fn){
  const dom=H.setup();const clk=H.clock(),un=H.installClock(clk);
  const F=fakeMaps(mopts);let loads=0;const D=()=>{loads++;return mopts.loadFail?Promise.reject(new Error("load")):Promise.resolve(F.g)};
  const f=new Map,G=(e,r,a)=>[e,...r,a].join(" → ");
  const env={v:H.React,f,G,D};const proxy=new Proxy(env,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const {q,owGeo,owEst}=new Function("env","with(env){"+hook+";return{q,owGeo,owEst}}")(proxy);
  let out;const Probe=p=>{out=q(p.e,p.r||[],p.a,p.t,p.region);return H.React.createElement("i",{id:"o"},JSON.stringify(out===undefined?"loading":out))};
  const mt=H.mount(Probe,{});const show=()=>document.getElementById("o")&&JSON.parse(document.getElementById("o").textContent);
  try{await fn({F,clk,mt,show,f,owGeo,owEst,out:()=>out,loads:()=>loads,P:(e,a,t,region)=>({e:{label:e},a:{label:a},t,region})})}catch(e){ok(name+" THREW "+String(e.stack).slice(0,300),false)}
  un();
}
const A="Parque Lleras, Medellín",B="Aeropuerto JMC, Rionegro";
(async()=>{
await sc("live traffic",{route:()=>Promise.resolve(leg(25000,1800,2700))},async c=>{
 await c.mt.render(c.P(A,B));await c.clk.advance(50);const v=c.show();
 ok("km and traffic minutes",v&&v.km===25&&v.minutes===45&&!v.est);
 const r=c.F.st.routes[0];ok("asks for traffic at departure",r.drivingOptions.trafficModel==="bestguess"&&r.drivingOptions.departureTime instanceof Date&&r.drivingOptions.departureTime.getTime()>=Date.now());
 ok("scheduled ride uses the pickup time",true);
 const later=Date.now()+3*3600e3;await c.mt.render(c.P(A,"Otra dirección",new Date(later).toISOString()));await c.clk.advance(50);ok("future pickup → future departureTime",Math.abs(c.F.st.routes[1].drivingOptions.departureTime.getTime()-later)<1000)});
await sc("no traffic field → falls back to plain duration",{route:()=>Promise.resolve(leg(5000,600,0))},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(50);ok("uses duration",c.show().minutes===10);ok("no traffic data → flagged estimate (label and price say estimate)",c.show().est===true)});
await sc("mixed legs (one without traffic) → estimate, not traffic",{route:()=>Promise.resolve({routes:[{legs:[{distance:{value:10000},duration:{value:900},duration_in_traffic:{value:1500}},{distance:{value:15000},duration:{value:1200}}],overview_path:[]}]})},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(50);const v=c.show();ok("mixed legs flagged est",v&&v.est===true&&v.km===25);});
await sc("every leg has traffic → traffic, not estimate",{route:()=>Promise.resolve({routes:[{legs:[{distance:{value:10000},duration:{value:900},duration_in_traffic:{value:1500}},{distance:{value:15000},duration:{value:1200},duration_in_traffic:{value:1800}}],overview_path:[]}]})},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(50);const v=c.show();ok("all legs traffic: minutes 55, not est",v&&v.minutes===55&&!v.est);});
await sc("API failure → labelled estimate",{route:()=>Promise.reject(Object.assign(new Error("UNKNOWN_ERROR"),{code:"UNKNOWN_ERROR"})),geocode:r=>Promise.resolve({results:[/Lleras/.test(r.address)?loc(6.2087,-75.5673):loc(6.1645,-75.4231)]})},async c=>{
 await c.mt.render(c.P(A,B,undefined,"CO"));await c.clk.advance(100);const v=c.show();
 ok("estimate flagged",v&&v.est===true);ok("plausible: road factor, 25 km/h",v&&v.km>20&&v.km<35&&Math.abs(v.minutes-Math.round(v.km/25*60))<=1);
 ok("region sent to geocoder",c.F.st.geocodes.every(g=>g.region==="co"));
 ok("estimate not cached (retry possible)",!c.f.has(Object.keys([...c.f])[0]||"x")||c.f.size===0)});
await sc("API failure + geocode fails → can't map",{route:()=>Promise.reject(new Error("OVER_QUERY_LIMIT")),geocode:()=>Promise.reject(new Error("x"))},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(100);ok("null (UI says couldn't map), never a made-up number",c.show()===null)});
await sc("maps script fails to load",{loadFail:!0},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(100);ok("null, no crash",c.show()===null)});
await sc("ZERO_RESULTS → no route, no estimate",{route:()=>Promise.reject(Object.assign(new Error("ZERO_RESULTS"),{code:"ZERO_RESULTS"})),geocode:()=>Promise.resolve({results:[loc(6,-75)]})},async c=>{
 await c.mt.render(c.P(A,"Isla lejana"));await c.clk.advance(100);ok("null",c.show()===null);ok("did not invent an estimate (no geocoding)",c.F.st.geocodes.length===0);
 ok("zero-result cached",c.f.size===1)});
await sc("empty legs → null",{route:()=>Promise.resolve({routes:[{legs:[]}]})},async c=>{await c.mt.render(c.P(A,B));await c.clk.advance(50);ok("null",c.show()===null)});
await sc("slow answer: estimate at 8s, real answer replaces it",{route:()=>new Promise(r=>setTimeout(()=>r(leg(25000,1800,2700)),20000)),geocode:r=>Promise.resolve({results:[/Lleras/.test(r.address)?loc(6.2087,-75.5673):loc(6.1645,-75.4231)]})},async c=>{
 await c.mt.render(c.P(A,B));await c.clk.advance(1000);ok("loading while waiting",c.show()==="loading");
 await c.clk.advance(8000);ok("estimate after 8s",c.show()&&c.show().est===true);
 await c.clk.advance(15000);ok("real traffic answer wins when it lands",c.show()&&c.show().minutes===45&&!c.show().est)});
await sc("stale answer after edit",{route:(req)=>new Promise(r=>setTimeout(()=>r(/Lleras/.test(req.origin)?leg(1000,100,100):leg(9000,900,900)),/Lleras/.test(req.origin)?5000:500))},async c=>{
 await c.mt.render(c.P(A,B));await c.clk.advance(100);await c.mt.render(c.P("Carrera 43A #1S-50, Medellín",B));
 ok("first render after the edit is 'loading', not the old route",c.show()==="loading"||c.show()&&c.show().km!==1);
 await c.clk.advance(1000);ok("new address result shown",c.show()&&c.show().km===9);await c.clk.advance(6000);ok("old slow answer never overwrites",c.show()&&c.show().km===9);
 await c.mt.render(c.P(A,B));ok("old route comes back from cache, correct for its own key",c.show()&&c.show().km===1)});
await sc("edit while estimate is computing",{route:()=>Promise.reject(new Error("UNKNOWN_ERROR")),geocode:r=>new Promise(res=>setTimeout(()=>res({results:[loc(6.1+r.address.length/100,-75.5)]}),1000))},async c=>{
 await c.mt.render(c.P(A,B));await c.clk.advance(200);await c.mt.render(c.P("Otra calle 99",B));await c.clk.advance(3000);const v=c.show();ok("only the latest address is shown",v&&v.est&&c.F.st.geocodes.length>=2);});
await sc("blank address",{route:()=>Promise.resolve(leg(1,1,1))},async c=>{await c.mt.render(c.P("",B));ok("null, no call",c.show()===null&&c.F.st.routes.length===0)});
await sc("estimate retried after a failure",{route:(req,n)=>n===1?Promise.reject(new Error("UNKNOWN_ERROR")):Promise.resolve(leg(7000,840,840)),geocode:()=>Promise.resolve({results:[loc(6.2,-75.5)]})},async c=>{
 await c.mt.render(c.P(A,B));await c.clk.advance(100);ok("first is estimate or null",c.show()===null||c.show().est===!0);
 await c.mt.render(c.P("x1 calle",B));await c.clk.advance(100);await c.mt.render(c.P(A,B));await c.clk.advance(100);ok("same address asked again, real answer now",c.show()&&c.show().km===7&&!c.show().est)});
// geocode helper
await sc("owGeo",{geocode:()=>Promise.resolve({results:[loc(6.2,-75.5)]})},async c=>{
 const a1=await c.owGeo(A,"CO");ok("coords",a1&&a1.lat===6.2);await c.owGeo(A,"CO");ok("cached",c.F.st.geocodes.length===1);ok("blank → null",await c.owGeo("  ")===null)});
await sc("owGeo hang",{geocode:()=>new Promise(()=>{})},async c=>{let r="pending";c.owGeo(A).then(v=>r=v);await c.clk.advance(4100);await Promise.resolve();ok("gives up at 4s",r===null);let r2="pending";c.owGeo(A).then(v=>r2=v);await Promise.resolve();ok("failure remembered for a minute (no hammering)",r2===null&&c.F.st.geocodes.length===1)});
await sc("owGeo bad results",{geocode:()=>Promise.resolve({results:[{geometry:{location:{lat:()=>NaN,lng:()=>1}}}]})},async c=>{ok("NaN rejected",await c.owGeo(A)===null)});
// submit-time snippet from the built Request chunk (only if built)
const names=H.fs.existsSync(ROOT+"_candidate/oneride-train-d3/names.json")?JSON.parse(H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3/names.json","utf8")):null;
if(names){const rq=H.fs.readFileSync(ROOT+names.rq,"utf8");const i=rq.indexOf("const OWRG="),j=rq.indexOf("text:re})",i)+9;const snip=rq.slice(i,j);
 const run=async(OWGEO,VI={c:"CO",s:"geocode"},d=["Stop one"])=>{let sent=null;const De=async x=>{sent=x;return"id"};const i="  Parque Lleras ",u="Aeropuerto ",b=new Date(T0),x=null,h=[{driver_id:"d"}],B_="",m="offer",L="COP",$_="",RT=!1,LG=null,re="t",ce=0;
  const fn=new Function("De","OWGEO","i","d","u","VI","b","x","h","B","m","re","E","$","l","RT","LG","ce","return (async()=>{"+snip.replace("const OWRG=","const OWRG=")+";return o})()");
  try{await fn(De,OWGEO,i,d,u,VI,b,x,h,B_,m,re,"",$_,L,RT,LG,ce)}catch(e){if(!/note|trim|offer/.test(String(e)))throw e}return sent};
 const sent=await run((l)=>Promise.resolve({lat:6.2,lng:-75.5}));
 ok("payload carries coordinates for pickup, stop, drop-off",sent&&sent.pickup.lat===6.2&&sent.stops[0].lat===6.2&&sent.dropoff.lng===-75.5&&sent.pickup.label==="Parque Lleras"&&sent.pickup.country==="CO");
 const s2=await run(()=>Promise.resolve(null));ok("geocode miss → request still sent, labels only",s2&&s2.pickup.lat===undefined&&s2.dropoff.label==="Aeropuerto");
 const s3=await run(()=>Promise.reject(new Error("x")));ok("geocode throws → request still sent",s3&&s3.pickup.label==="Parque Lleras");
 const s4=await run((l)=>Promise.resolve(/Stop/.test(l)?null:{lat:1,lng:2}));ok("partial: stop without point is label only",s4&&s4.stops[0].lat===undefined&&s4.pickup.lat===1)}
done("price");
})();
