// D3 ride-screen hostile tests: Waze/Maps hand-off, auto-open once, live map to drop-off, Share trip.
const C=require("./common"),{H,ok,done,ROOT,T0,fakeMaps,loc,leg}=C;
const base=C.execSync("git show bebbd167d09b808df4f7bb0283c8269be0f727ce:RideDetail-8xR8w93B.js",{cwd:ROOT,maxBuffer:1<<28}).toString();
const nav=H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3/src/ow_nav.js","utf8");
let pre=base.slice(base.indexOf("const OWQ_T="),base.indexOf("function OwLiveMap({ride:e,other:i,lang:r}){"));
const must=(s,a,b)=>{if(s.split(a).length!==2)throw new Error("anchor "+a);return s.replace(a,b)};
pre=must(pre,"setFar(null);ch&&ch()}","setFar(null);try{owNavAuto(e)}catch{}ch&&ch()}");
const code=pre+nav;
async function sc(name,{lang="en",theme="light",rpc=()=>({error:null}),maps=null,ua="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1",cap=null,share,clip,openRet=1,exec}={},fn){
  const dom=H.setup();global.localStorage=dom.window.localStorage;global.sessionStorage=dom.window.sessionStorage;
  const clk=H.clock(),un=H.installClock(clk),calls=[],opens=[],assigns=[];
  const geo={getCurrentPosition:(o)=>o({coords:{latitude:6.2,longitude:-75.57,accuracy:12}}),watchPosition:()=>1,clearWatch(){}};
  const nv={userAgent:ua,language:lang==="en"?"en-US":"es-CO",geolocation:geo,share,clipboard:clip,vibrate:()=>{}};
  const fw=new Proxy(dom.window,{get:(t,k)=>k==="open"?((u,tg)=>{opens.push([u,tg]);return openRet?{opener:1}:null}):k==="location"?{assign:u=>assigns.push(u)}:k==="Capacitor"?cap:(typeof t[k]==="function"?t[k].bind(t):t[k])});
  const OWS={rpc:(n,a)=>{calls.push([n,a]);return Promise.resolve(rpc(n,a))}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:()=>null,oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>maps?Promise.resolve(maps):Promise.reject(new Error("nomaps")),OWTH:()=>({theme}),window:fw,navigator:nv};
  if(exec!==undefined)dom.window.document.execCommand=exec;
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const comps=new Function("env","with(env){"+code+";return{OwShare,OwStart,OwLiveMap,OwNav,OwTripShare,owNavPt,owNavUrls,owNavOpen,owNavAuto,owGeocode}}")(proxy);
  const ctx={dom,clk,calls,opens,assigns,comps,nv,mount:(Cm,p)=>H.mount(Cm,p),$:s=>document.querySelector(s),$$:s=>[...document.querySelectorAll(s)],txt:()=>document.body.textContent,setHidden:h=>{Object.defineProperty(dom.window.document,"visibilityState",{value:h?"hidden":"visible",configurable:true})}};
  try{await fn(ctx)}catch(e){ok(name+" THREW "+String(e.stack).slice(0,300),false)}
  un();
}
const ride=(x={})=>({id:"r1",status:"booked",rider_id:"u-rider",booked_driver_id:"u-drv",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"Parque Lleras",lat:6.2087,lng:-75.5673},dropoff:{label:"Aeropuerto JMC, Rionegro",lat:6.1645,lng:-75.4231},...x});
const TOK="ab".repeat(32);
(async()=>{
// ---- pure helpers
await sc("helpers",{},async c=>{const {owNavPt,owNavUrls}=c.comps;
 ok("pt ok",JSON.stringify(owNavPt({lat:6.2,lng:-75.5,label:" X "}))===JSON.stringify({lat:6.2,lng:-75.5,label:"X"}));
 ok("pt strings",owNavPt({lat:"6.2",lng:"-75.5",label:"X"}).lat===6.2);
 ok("pt null island → text",owNavPt({lat:0,lng:0,label:"X"}).lat===null);
 ok("pt out of range → text",owNavPt({lat:91,lng:0,label:"X"}).lat===null&&owNavPt({lat:1,lng:181,label:"X"}).lat===null);
 ok("pt NaN → text",owNavPt({lat:NaN,lng:2,label:"X"}).lat===null);
 ok("pt empty → null",owNavPt({lat:null,lng:null,label:" "})===null&&owNavPt(null)===null&&owNavPt("x")===null);
 ok("pt null lat is not 0",owNavPt({lat:null,lng:-75,label:"X"}).lat===null);
 const u=owNavUrls({lat:6.2,lng:-75.57,label:"X"});
 ok("waze app url",u.wazeApp==="waze://?ll=6.200000,-75.570000&navigate=yes");
 ok("waze web url",u.wazeWeb==="https://waze.com/ul?ll=6.200000,-75.570000&navigate=yes");
 ok("maps url",u.maps==="https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=6.200000,-75.570000");
 const t=owNavUrls({lat:null,lng:null,label:"Calle 10 #43-5, Medellín & co"});
 ok("text url encoded",t.wazeWeb==="https://waze.com/ul?q="+encodeURIComponent("Calle 10 #43-5, Medellín & co")+"&navigate=yes"&&!/#43/.test(t.wazeWeb));
 ok("no injection in url",!/[<>"]/.test(owNavUrls({lat:null,lng:null,label:'"><script>'}).maps))});
// ---- hand-off by platform
const P={lat:6.2,lng:-75.57,label:"X"};
await sc("iphone",{},async c=>{ok("opens https in new tab",c.comps.owNavOpen("waze",P)===true&&c.opens.length===1&&/^https:\/\/waze\.com\/ul\?ll=/.test(c.opens[0][0])&&c.opens[0][1]==="_blank"&&c.assigns.length===0)});
await sc("iphone popup blocked",{openRet:0},async c=>{ok("falls back to same-tab link",c.comps.owNavOpen("waze",P)===true&&c.assigns.length===1&&/^https:\/\/waze\.com\/ul/.test(c.assigns[0]))});
await sc("capacitor",{cap:{isNativePlatform:()=>true}},async c=>{ok("system opener with https",c.comps.owNavOpen("waze",P)&&c.opens[0][1]==="_system"&&/^https:/.test(c.opens[0][0])&&c.assigns.length===0)});
await sc("capacitor blocked never replaces the app",{cap:{isNativePlatform:()=>true},openRet:0},async c=>{ok("returns false, no assign",c.comps.owNavOpen("waze",P)===false&&c.assigns.length===0)});
await sc("android webview",{ua:"Mozilla/5.0 (Linux; Android 13; Pixel; wv) AppleWebKit"},async c=>{ok("treated as native",c.comps.owNavOpen("waze",P)&&c.opens[0][1]==="_system"&&c.assigns.length===0)});
await sc("android chrome app takes over",{ua:"Mozilla/5.0 (Linux; Android 13; Pixel) Chrome/120 Mobile"},async c=>{ok("scheme first",c.comps.owNavOpen("waze",P)&&c.assigns[0]==="waze://?ll=6.200000,-75.570000&navigate=yes"&&c.opens.length===0);
 c.setHidden(!0);document.dispatchEvent(new c.dom.window.Event("visibilitychange"));await c.clk.advance(2000);ok("no fallback when app opened",c.assigns.length===1&&c.opens.length===0)});
await sc("android chrome no waze",{ua:"Mozilla/5.0 (Linux; Android 13; Pixel) Chrome/120 Mobile"},async c=>{c.comps.owNavOpen("waze",P);await c.clk.advance(2000);ok("https fallback after 1.6s",c.opens.length===1&&/^https:\/\/waze\.com\/ul/.test(c.opens[0][0]))});
await sc("maps + null",{},async c=>{ok("maps opens",c.comps.owNavOpen("maps",P)&&/google\.com\/maps\/dir/.test(c.opens[0][0]));ok("null target does nothing",c.comps.owNavOpen("waze",null)===false&&c.opens.length===1)});
// ---- auto-open on Start
for(const lang of["en","co"])
await sc("start auto "+lang,{lang},async c=>{let ch=0;const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang,onChanged:()=>{ch++}});await mt.render();
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click();c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);
 ok(lang+" started once",c.calls.filter(x=>x[0]==="ride_start").length===1&&ch===1);
 ok(lang+" waze opened once with the DROP-OFF",c.opens.length===1&&c.opens[0][0]==="https://waze.com/ul?ll=6.164500,-75.423100&navigate=yes");
 ok(lang+" guard stored",!!localStorage.getItem("ow_nav_auto_r1"));await mt.unmount()});
await sc("start fails → no waze",{rpc:n=>n==="ride_start"?{error:{message:"503"}}:{error:null}},async c=>{const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang:"en",onChanged:()=>{}});await mt.render();await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);ok("nothing opened",c.opens.length===0&&c.assigns.length===0&&!localStorage.getItem("ow_nav_auto_r1"));await mt.unmount()});
await sc("start too far → override opens once",{rpc:(n,a)=>n==="ride_start"?(a.p_override?{error:null}:{error:{message:"too far from pickup (450)"}}):{error:null}},async c=>{const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang:"en",onChanged:()=>{}});await mt.render();
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);ok("not opened before override",c.opens.length===0);
 await H.act(async()=>{c.$("[data-ow=ride-start-yes]").click()});await c.clk.advance(1000);ok("opened once after override",c.opens.length===1);await mt.unmount()});
await sc("auto once per ride (guard)",{},async c=>{localStorage.setItem("ow_nav_auto_r1","1");c.comps.owNavAuto(ride());ok("guard blocks second auto-open",c.opens.length===0)});
await sc("auto: no drop-off → text or nothing",{},async c=>{ok("no drop-off → nothing",c.comps.owNavAuto(ride({id:"r9",dropoff:{label:""}}))===false&&c.opens.length===0);
 c.comps.owNavAuto(ride({id:"r8",dropoff:{label:"Cra 43A #1S-50, Medellín"}}));ok("address text used",c.opens.length===1&&/waze\.com\/ul\?q=Cra%2043A/.test(c.opens[0][0]))});
await sc("auto: storage blocked still works",{},async c=>{const bad=()=>{throw new Error("denied")};Object.defineProperty(c.dom.window,"localStorage",{value:{getItem:bad,setItem:bad},configurable:true});global.localStorage=c.dom.window.localStorage;
 ok("opens despite blocked storage",c.comps.owNavAuto(ride({id:"r7"}))===true&&c.opens.length===1)});
// ---- OwNav component
for(const lang of["en","co"])
await sc("nav driver "+lang,{lang},async c=>{
 let mt=c.mount(c.comps.OwNav,{ride:ride(),isRider:!1,lang});await mt.render();
 ok(lang+" to pickup label",lang==="en"?/Navigate to pickup/.test(c.txt()):/Navegar a la recogida/.test(c.txt()));
 await H.act(async()=>{c.$("[data-ow=ride-nav-waze]").click();c.$("[data-ow=ride-nav-waze]").click()});ok(lang+" one open on double tap, pickup point",c.opens.length===1&&/ll=6\.208700,-75\.567300/.test(c.opens[0][0]));
 await c.clk.advance(800);await H.act(async()=>{c.$("[data-ow=ride-nav-maps]").click()});ok(lang+" maps second button",c.opens.length===2&&/google\.com\/maps/.test(c.opens[1][0]));
 await mt.render({ride:ride({status:"in_progress"}),isRider:!1,lang});ok(lang+" in progress → Navigate/Navegar",/Navigate|Navegar/.test(c.$("[data-ow=ride-nav-waze]").textContent)&&!/pickup|recogida/.test(c.$("[data-ow=ride-nav-waze]").textContent));
 await c.clk.advance(800);await H.act(async()=>{c.$("[data-ow=ride-nav-waze]").click()});ok(lang+" drop-off point",/ll=6\.164500,-75\.423100/.test(c.opens[c.opens.length-1][0]));await mt.unmount()});
await sc("nav rider",{},async c=>{const mt=c.mount(c.comps.OwNav,{ride:ride(),isRider:!0,lang:"en"});await mt.render();ok("rider booked: nothing",c.txt()==="");
 await mt.render({ride:ride({status:"in_progress"}),isRider:!0,lang:"en"});ok("rider in progress: Open in Waze",/Open in Waze/.test(c.txt()));ok("no auto-open for rider",c.opens.length===0&&c.assigns.length===0);
 await H.act(async()=>{c.$("[data-ow=ride-nav-waze]").click()});ok("tap opens drop-off",c.opens.length===1&&/ll=6\.164500/.test(c.opens[0][0]));
 for(const s of["completed","cancelled","open"]){await mt.render({ride:ride({status:s}),isRider:!0,lang:"en"});ok("hidden when "+s,c.txt()==="")}await mt.unmount()});
await sc("nav no coords says what it used",{},async c=>{const mt=c.mount(c.comps.OwNav,{ride:ride({status:"in_progress",dropoff:{label:"Calle 10 con 43, Medellín"}}),isRider:!1,lang:"en"});await mt.render();
 ok("says address text is used",/No map point saved.*Calle 10 con 43/.test(c.txt()));await H.act(async()=>{c.$("[data-ow=ride-nav-waze]").click()});ok("opened with q=",/waze\.com\/ul\?q=Calle%2010/.test(c.opens[0][0]));
 await mt.render({ride:ride({status:"in_progress",dropoff:{label:"   "}}),isRider:!1,lang:"en"});ok("nothing when no destination at all",c.txt()==="");await mt.unmount()});
await sc("nav hint after auto-open",{},async c=>{const mt=c.mount(c.comps.OwNav,{ride:ride({status:"in_progress"}),isRider:!1,lang:"co"});await mt.render();ok("no hint yet",!c.$("[data-ow=ride-nav-hint]"));
 await H.act(async()=>{c.comps.owNavAuto(ride({status:"booked"}))});ok("hint shown (es)",/Abriendo Waze/.test(c.txt()));await c.clk.advance(21000);ok("hint gone after 20s",!c.$("[data-ow=ride-nav-hint]"));await mt.unmount()});
await sc("nav blocked shows address",{openRet:0,cap:{isNativePlatform:()=>true}},async c=>{const mt=c.mount(c.comps.OwNav,{ride:ride({status:"in_progress"}),isRider:!1,lang:"en"});await mt.render();await H.act(async()=>{c.$("[data-ow=ride-nav-waze]").click()});ok("alert with address",/Couldn't open the app\. Address: Aeropuerto/.test(c.txt()));await mt.unmount()});
// ---- live map
const rowAt=(ts,lat=6.2,lng=-75.57)=>({data:[{lat,lng,updated_at:new Date(ts).toISOString()}]});
await sc("map in progress to drop-off",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:null},async c=>{
 const F=fakeMaps({route:()=>Promise.resolve(leg(4300,600,720))});const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});
 // build again with maps
 await mt.unmount()});
const mapSc=(name,o,fn)=>{const F=fakeMaps(o.maps||{});return sc(name,{...o,maps:F.g},c=>fn(c,F))};
await mapSc("map in progress",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{route:()=>Promise.resolve(leg(4300,600,720))}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);
 ok("routes to the DROP-OFF not pickup",F.st.routes.length>=1&&F.st.routes[0].destination.lat===6.1645&&F.st.routes[0].destination.lng===-75.4231);
 ok("live traffic options",F.st.routes[0].drivingOptions&&F.st.routes[0].drivingOptions.trafficModel==="bestguess");
 ok("minutes (traffic) and km",/12 min to the drop-off · 4\.3 km/.test(c.txt()));
 ok("map and route line drawn",!!c.$("[data-ow=ride-live-map]")&&F.st.lines.length===1&&F.st.lines[0].path.length===3);
 ok("dest + car markers",F.st.markers.length===2);ok("not stale",c.$("[data-ow=ride-live-map]").getAttribute("data-stale")==="0");await mt.unmount()});
await mapSc("map es + dark",{lang:"co",theme:"dark",rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{route:()=>Promise.resolve(leg(12000,1500,1500))}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"co"});await mt.render();await c.clk.advance(200);ok("spanish eta",/25 min al destino · 12 km/.test(c.txt()));ok("dark style",F.st.maps[0].opt.backgroundColor==="#141a2a");await mt.unmount()});
await mapSc("map stale in progress stays, dimmed",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0-5*60000):{error:null},maps:{route:()=>Promise.resolve(leg(4300,600,720))}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);
 ok("map kept",!!c.$("[data-ow=ride-live-map]"));ok("dimmed + flagged",c.$("[data-ow=ride-live-map]").getAttribute("data-stale")==="1"&&/opacity-50/.test(c.$("[data-ow=ride-live-map]").className));
 ok("says last updated N min",/last updated 5 min ago/.test(c.txt()));ok("no fake eta when stale",!/min to the drop-off/.test(c.txt()));
 ok("no directions call when stale",F.st.routes.length===0);await mt.unmount()});
await mapSc("map stale before start still hides",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0-5*60000):{error:null},maps:{}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);ok("booked+stale: no map (D2b behaviour)",!c.$("[data-ow=ride-live-map]"));await mt.unmount()});
await mapSc("map booked unchanged → pickup",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{route:()=>Promise.resolve(leg(2000,300,300))}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);
 ok("routes to pickup",F.st.routes[0].destination.lat===6.2087);ok("pickup wording",/Ana is 5 min away/.test(c.txt()));await mt.unmount()});
await mapSc("map no loc yet in progress",{rpc:()=>({data:[]}),maps:{}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);ok("waiting copy",/Ana is driving you\. The map shows up once/.test(c.txt()));ok("no map",!c.$("[data-ow=ride-live-map]"));await mt.unmount()});
await mapSc("map out-of-order rows ignored",{rpc:(n)=>{if(n!=="ride_driver_location_get")return{error:null};globalThis.__n=(globalThis.__n||0)+1;return globalThis.__n===1?rowAt(T0,6.21,-75.57):rowAt(T0-60000,6.3,-75.6)},maps:{route:()=>Promise.resolve(leg(4300,600,720))}},async(c,F)=>{
 globalThis.__n=0;const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);await c.clk.advance(7000);
 ok("older row did not move the dot",F.st.markers[0].pos.lat===6.21);await mt.unmount()});
await mapSc("map failed read never wipes",{rpc:n=>n==="ride_driver_location_get"?(globalThis.__f?{error:{message:"503"}}:rowAt(Date.now())):{error:null},maps:{route:()=>Promise.resolve(leg(4300,600,720))}},async(c,F)=>{
 globalThis.__f=!1;const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(200);globalThis.__f=!0;await c.clk.advance(7000);ok("map still there after a 503",!!c.$("[data-ow=ride-live-map]"));await mt.unmount()});
await mapSc("map drop-off without coords → geocoded",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{route:()=>Promise.resolve(leg(4300,600,720)),geocode:()=>Promise.resolve({results:[loc(6.17,-75.42)]})}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress",id:"g1",dropoff:{label:"Aeropuerto JMC sin coords"}}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(300);
 ok("geocoder asked with the label",F.st.geocodes.length===1&&/Aeropuerto JMC/.test(F.st.geocodes[0].address)&&F.st.geocodes[0].region==="co");ok("route goes to geocoded point",F.st.routes.length>=1&&F.st.routes[0].destination.lat===6.17);await mt.unmount()});
await mapSc("map geocode fails → still works",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{route:()=>Promise.resolve(leg(1,1,1)),geocode:()=>Promise.reject(new Error("OVER_QUERY_LIMIT"))}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress",id:"g2",dropoff:{label:"Nowhere land"}}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(300);ok("no crash, dot map + plain line",!!c.$("[data-ow=ride-live-map]")&&/Ana is driving you\./.test(c.txt())&&F.st.routes.length===0);await mt.unmount()});
await mapSc("map geocode hangs 4s",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{geocode:()=>new Promise(()=>{})}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress",id:"g3",dropoff:{label:"Hang place"}}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(5000);ok("gives up, screen alive",!!c.$("[data-ow=ride-live-map]"));await mt.unmount()});
await mapSc("map late answer for the old destination ignored",{rpc:n=>n==="ride_driver_location_get"?rowAt(Date.now()):{error:null},maps:{route:(req,n)=>n===1?new Promise(r=>setTimeout(()=>r(leg(1000,300,300)),3000)):Promise.resolve(leg(9000,1800,1800))}},async(c,F)=>{
 let mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);
 await mt.render({ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await c.clk.advance(100);await c.clk.advance(4000);
 ok("shows the drop-off minutes (30), not the pickup's (5)",/30 min to the drop-off/.test(c.txt())&&!/5 min/.test(c.txt()));await mt.unmount()});
await mapSc("map completes → nothing",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{}},async(c,F)=>{
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);await mt.render({ride:ride({status:"completed"}),other:"Ana",lang:"en"});ok("rider map gone when completed",c.txt()==="");await mt.unmount()});
await mapSc("map hidden tab does not poll",{rpc:n=>n==="ride_driver_location_get"?rowAt(T0):{error:null},maps:{}},async(c,F)=>{
 c.setHidden(!0);const mt=c.mount(c.comps.OwLiveMap,{ride:ride({status:"in_progress"}),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(20000);ok("no polls while hidden",c.calls.length===0);await mt.unmount()});
// ---- share trip
const shareSc=(name,o,fn)=>sc(name,{...o},fn);
const ok64=(d)=>({data:d,error:null}),inf=(t,sd=!1)=>({data:t?[{token:t,show_destination:sd}]:[],error:null});
for(const lang of["en","co"])
await shareSc("share flow "+lang,{lang,rpc:n=>n==="ride_trip_share_info"?inf(null):n==="ride_trip_share_create"?ok64(TOK):n==="ride_trip_share_revoke"?ok64(1):{error:null},share:undefined,clip:{writeText:async()=>{}}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang});await mt.render();await c.clk.advance(50);
 ok(lang+" open button",!!c.$("[data-ow=trip-share-open]"));await H.act(async()=>{c.$("[data-ow=trip-share-open]").click()});
 ok(lang+" consent says what is shared",!!c.$("[data-ow=trip-share-consent]")&&(lang==="en"?/first name.*plate.*drop-off.*don't see phone numbers, email or payment/s.test(c.txt()):/primer nombre.*placa.*No ven teléfonos, correo ni pagos/s.test(c.txt())));
 ok(lang+" nothing created before consent",!c.calls.some(x=>x[0]==="ride_trip_share_create"));
 await H.act(async()=>{c.$("[data-ow=trip-share-yes]").click();c.$("[data-ow=trip-share-yes]").click()});await c.clk.advance(1000);
 ok(lang+" one create on double tap",c.calls.filter(x=>x[0]==="ride_trip_share_create").length===1);
 ok(lang+" url shown (fixed host)",c.$("[data-ow=trip-share-url]").value==="https://app.oneworldlabs.ai/trip/"+TOK);
 ok(lang+" whatsapp link carries the url",decodeURIComponent(c.$("[data-ow=trip-share-wa]").getAttribute("href")).includes("https://app.oneworldlabs.ai/trip/"+TOK)&&/^https:\/\/wa\.me\/\?text=/.test(c.$("[data-ow=trip-share-wa]").getAttribute("href")));
 await H.act(async()=>{c.$("[data-ow=trip-share-send]").click()});await c.clk.advance(1000);ok(lang+" copy fallback when no navigator.share",/Link copied|Enlace copiado/.test(c.txt()));
 await H.act(async()=>{c.$("[data-ow=trip-share-off]").click()});await c.clk.advance(1000);ok(lang+" revoke called, back to start",c.calls.some(x=>x[0]==="ride_trip_share_revoke")&&!!c.$("[data-ow=trip-share-open]")&&!c.$("[data-ow=trip-share-url]"));await mt.unmount()});
await shareSc("share: native sheet",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):{error:null},share:async()=>{}},async c=>{let got=null;c.nv.share=async x=>{got=x};
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!1,lang:"en"});await mt.render();await c.clk.advance(50);ok("existing link shown on load",!!c.$("[data-ow=trip-share-on]"));
 await H.act(async()=>{c.$("[data-ow=trip-share-send]").click()});await c.clk.advance(800);ok("navigator.share gets url + friendly text",got&&got.url.endsWith(TOK)&&got.text.includes(got.url)&&/Follow my trip live/.test(got.text));await mt.unmount()});
await shareSc("share: user closes the sheet",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):{error:null}},async c=>{c.nv.share=async()=>{const e=new Error("x");e.name="AbortError";throw e};c.nv.clipboard={writeText:async()=>{}};
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-send]").click()});await c.clk.advance(800);ok("no error, no copy note",!c.$("[data-ow=trip-share-err]")&&!c.$("[data-ow=trip-share-note]"));await mt.unmount()});
await shareSc("share: share throws → copy",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):{error:null}},async c=>{c.nv.share=async()=>{throw new Error("NotAllowedError")};let copied="";c.nv.clipboard={writeText:async x=>{copied=x}};
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-send]").click()});await c.clk.advance(800);ok("copied with url",copied.includes(TOK)&&/Link copied/.test(c.txt()));await mt.unmount()});
await shareSc("share: copy impossible",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):{error:null},clip:{writeText:async()=>{throw new Error("denied")}},exec:()=>false},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-copy]").click()});await c.clk.advance(300);ok("tells the user to press and hold the link",/Couldn't copy/.test(c.txt())&&!!c.$("[data-ow=trip-share-url]"));await mt.unmount()});
for(const [code,msg,re] of [["42501","x",/Only the rider or the driver/],["55000","x",/isn't active/],["54000","x",/Too many links/],["",'503',/Check your connection/]])
await shareSc("share errors "+code,{rpc:n=>n==="ride_trip_share_info"?inf(null):n==="ride_trip_share_create"?{error:{code,message:msg}}:{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-open]").click()});await H.act(async()=>{c.$("[data-ow=trip-share-yes]").click()});await c.clk.advance(1000);
 ok("error "+code+" text",re.test(c.$("[data-ow=trip-share-err]").textContent)&&!c.$("[data-ow=trip-share-url]"));await mt.unmount()});
await shareSc("share: garbage token from server rejected",{rpc:n=>n==="ride_trip_share_info"?inf(null):n==="ride_trip_share_create"?ok64("<script>x</script>"):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-open]").click()});await H.act(async()=>{c.$("[data-ow=trip-share-yes]").click()});await c.clk.advance(1000);ok("no link built from a bad token",!c.$("[data-ow=trip-share-url]")&&!!c.$("[data-ow=trip-share-err]"));await mt.unmount()});
await shareSc("share: late get for the old ride ignored",{rpc:n=>n==="ride_trip_share_info"?new Promise(r=>setTimeout(()=>r(inf(TOK)),2000)):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride({id:"old"}),isRider:!0,lang:"en"});await mt.render();await mt.render({ride:ride({id:"new",status:"cancelled"}),isRider:!0,lang:"en"});await c.clk.advance(3000);ok("nothing shown for a finished ride",c.txt()==="");
 await mt.render({ride:ride({id:"new3"}),isRider:!0,lang:"en"});await c.clk.advance(100);ok("no link carried over to another ride",!c.$("[data-ow=trip-share-url]"));await mt.unmount()});
await shareSc("share: hidden once ride ends",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);ok("shown while booked",!!c.$("[data-ow=trip-share-on]"));
 for(const s of["completed","cancelled"]){await mt.render({ride:ride({status:s}),isRider:!0,lang:"en"});ok("hidden when "+s,c.txt()==="")}await mt.unmount()});
await shareSc("share: revoke error keeps link on",{rpc:n=>n==="ride_trip_share_info"?inf(TOK):n==="ride_trip_share_revoke"?{error:{message:"503"}}:{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-off]").click()});await c.clk.advance(1000);ok("still says on + error, never claims off",!!c.$("[data-ow=trip-share-url]")&&!!c.$("[data-ow=trip-share-err]")&&!/Sharing is off/.test(c.txt()));await mt.unmount()});
// ---- D3b: destination hidden by default, rider toggle
await shareSc("dest: rider toggle off by default, on, off, error keeps state",{rpc:(n,a)=>n==="ride_trip_share_info"?inf(TOK,!1):n==="ride_trip_share_set_destination"?(globalThis.__fail?{error:{message:"503"}}:ok64(1)):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);
 let sw=c.$("[data-ow=trip-share-dest]");ok("rider sees Show destination, off by default",!!sw&&sw.getAttribute("data-on")==="0"&&sw.getAttribute("aria-checked")==="false"&&/Show destination/.test(c.txt()));
 await H.act(async()=>{sw.click();sw.click()});await c.clk.advance(1000);
 ok("one call to turn on (double tap)",c.calls.filter(x=>x[0]==="ride_trip_share_set_destination").length===1&&c.calls.find(x=>x[0]==="ride_trip_share_set_destination")[1].p_show===!0);
 ok("switch now on",c.$("[data-ow=trip-share-dest]").getAttribute("data-on")==="1");
 await c.clk.advance(1000);await H.act(async()=>{c.$("[data-ow=trip-share-dest]").click()});await c.clk.advance(1000);
 ok("turned off again with p_show false",c.calls.filter(x=>x[0]==="ride_trip_share_set_destination").pop()[1].p_show===!1&&c.$("[data-ow=trip-share-dest]").getAttribute("data-on")==="0");
 globalThis.__fail=!0;await c.clk.advance(1000);await H.act(async()=>{c.$("[data-ow=trip-share-dest]").click()});await c.clk.advance(1000);globalThis.__fail=!1;
 ok("failed toggle keeps it off and shows an error",c.$("[data-ow=trip-share-dest]").getAttribute("data-on")==="0"&&!!c.$("[data-ow=trip-share-err]"));await mt.unmount()});
await shareSc("dest: existing link with destination on shows the switch on",{rpc:n=>n==="ride_trip_share_info"?inf(TOK,!0):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"co"});await mt.render();await c.clk.advance(50);
 ok("switch on, spanish label",c.$("[data-ow=trip-share-dest]").getAttribute("data-on")==="1"&&/Mostrar destino/.test(c.txt()));await mt.unmount()});
await shareSc("dest: driver has no switch, is told it is hidden",{rpc:n=>n==="ride_trip_share_info"?inf(TOK,!1):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!1,lang:"en"});await mt.render();await c.clk.advance(50);
 ok("no switch for the driver",!c.$("[data-ow=trip-share-dest]")&&!!c.$("[data-ow=trip-share-dest-note]")&&/hidden/.test(c.txt()));await mt.unmount()});
await shareSc("dest: new link after revoke starts hidden even if the old one was shown",{rpc:(n)=>n==="ride_trip_share_info"?inf(TOK,!0):n==="ride_trip_share_revoke"?ok64(1):{error:null}},async c=>{
 const mt=c.mount(c.comps.OwTripShare,{ride:ride(),isRider:!0,lang:"en"});await mt.render();await c.clk.advance(50);await H.act(async()=>{c.$("[data-ow=trip-share-off]").click()});await c.clk.advance(1000);
 ok("after turning sharing off nothing about the destination remains",!c.$("[data-ow=trip-share-dest]")&&!!c.$("[data-ow=trip-share-open]"));await mt.unmount()});
done("ride");
})();
