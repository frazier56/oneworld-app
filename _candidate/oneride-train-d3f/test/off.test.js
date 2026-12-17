// D3f: flag oneride_live_location OFF. Runs against the SHIPPED chunks (names.json), plus a flag-ON control built from the same patch.
const C=require("../../oneride-train-d3/test/common"),{H,ok,done,ROOT,T0,fakeMaps}=C;
const cp=require("child_process");
const names=JSON.parse(H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3f/names.json","utf8"));
const rdOff=H.fs.readFileSync(ROOT+names.rd,"utf8"),tpOff=H.fs.readFileSync(ROOT+names.tp,"utf8"),host=H.fs.readFileSync(ROOT+names.host,"utf8");
// static
ok("flag const false in RideDetail",/const OWLL=false;/.test(rdOff));
ok("flag const false in TripShare",/const LIVE=false;/.test(tpOff));
ok("OwShare mounted once, behind OWLL",rdOff.split("a.jsx(OwShare,").length===2&&rdOff.includes("OWLL?o?a.jsx(OwLiveMap,{ride:e,other:i,lang:r}):a.jsx(OwShare,{ride:e,other:i,lang:r}):null"));
ok("OwLiveMap mounted once, same gate",rdOff.split("a.jsx(OwLiveMap,").length===2);
ok("owGeoWatch only used inside OwShare",(rdOff.match(/(?<!function )owGeoWatch\(/g)||[]).length===1&&rdOff.indexOf("owGeoWatch(",rdOff.indexOf("function OwShare("))>rdOff.indexOf("function OwShare(")&&rdOff.indexOf("owGeoWatch(",rdOff.indexOf("function OwShare("))<rdOff.indexOf("function OwStart("));
ok("host points to the new chunks, not the old",host.includes(names.rd)&&host.includes(names.tp)&&!host.includes("RideDetail-416SWtMM")&&!host.includes("TripShare-48WELtAy"));
ok("only D3e chunks in repo that mention location RPCs are the two patched",!H.fs.readdirSync(ROOT).some(f=>/\.js$/.test(f)&&f!==names.rd&&f!==names.tp&&/ride_share_|ride_driver_location_get|ride_trip_public|watchPosition/.test(H.fs.readFileSync(ROOT+f,"utf8"))));
// ---- ride screen (real shipped code), driver and rider
const start=rdOff.indexOf("const OWQ_T="),end=rdOff.indexOf("function et(");
const mountExpr=/OwSos,\{ride:e,lang:r\}\),(OWLL\?[\s\S]*?:null),a\.jsx\(OwNav/.exec(rdOff)[1];
async function ride(name,{code,isRider,status="in_progress",lang="en",theme="light"},fn){
  const dom=H.setup();global.localStorage=dom.window.localStorage;global.sessionStorage=dom.window.sessionStorage;
  const clk=H.clock(),un=H.installClock(clk),calls=[],geo={watch:0,once:0,clear:0};
  const nv={userAgent:"Mozilla/5.0 (iPhone)",language:lang==="en"?"en-US":"es-CO",geolocation:{getCurrentPosition:(s)=>{geo.once++;s({coords:{latitude:6.2,longitude:-75.57,accuracy:12}})},watchPosition:(s)=>{geo.watch++;s({coords:{latitude:6.2,longitude:-75.57,accuracy:12}});return 1},clearWatch(){geo.clear++}},vibrate(){},clipboard:{writeText:async()=>{}}};
  const fw=new Proxy(dom.window,{get:(t,k)=>k==="open"?()=>({opener:1}):(typeof t[k]==="function"?t[k].bind(t):t[k])});
  const F=fakeMaps({});
  const rpc=(n,a)=>{calls.push(n);if(n==="ride_share_state")return Promise.resolve({data:{on:true,version:3,located_at:new Date(T0).toISOString()},error:null});if(n==="ride_driver_location_get")return Promise.resolve({data:[{lat:6.2,lng:-75.5,located_at:new Date(T0).toISOString()}],error:null});return Promise.resolve({data:null,error:null})};
  const env={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS:{rpc},OWSEND:async()=>({}),ae:()=>null,oe:(x,y)=>y,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.resolve(F.g),OWTH:()=>({theme}),window:fw,navigator:nv};
  const proxy=new Proxy(env,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const E={__e:{id:"r1",status,rider_id:"u-r",booked_driver_id:"u-d",driver_on_way_at:new Date(T0).toISOString(),pickup:{label:"A",lat:6.2,lng:-75.57},dropoff:{label:"B",lat:6.16,lng:-75.42}},__o:isRider,__i:{name:"Ana"},__r:lang};Object.assign(env,E);
  const body=code.slice(code.indexOf("const OWQ_T="),code.indexOf("function et("));
  const comps=new Function("env","with(env){"+body+";const e=env.__e,o=env.__o,i=env.__i,r=env.__r,a=env.a;function Mount(){return a.jsxs(env.m.Fragment,{children:["+mountExpr.replace(/,$/,"")+",a.jsx(OwNav,{ride:e,isRider:o,lang:r})]})};return{Mount,OWLL}}")(Object.assign(proxy,{}));
  const ctx={dom,clk,calls,geo,F,comps,mount:()=>H.mount(comps.Mount,{}),txt:()=>document.body.textContent,$:s=>document.querySelector(s),$$:s=>[...document.querySelectorAll(s)]};
  try{await fn(ctx)}catch(x){ok(name+" THREW "+String(x.stack).slice(0,300),false)}un();
}
(async()=>{
const liveSel="[data-ow^=ride-live],[data-ow^=ride-share],[data-ow*=share-loc],[data-ow*=live-map]";
const locRpc=/^ride_share_|^ride_driver_location_get$/;
for(const lang of["en","es"])for(const isRider of[false,true]){
 const nm=(isRider?"rider":"driver")+" "+lang+" OFF";
 await ride(nm,{code:rdOff,isRider,lang},async c=>{ok(nm+": flag is false",c.comps.OWLL===false);const mt=c.mount();await mt.render();await c.clk.advance(130000);
  ok(nm+": no location RPC ever ("+c.calls.join(",")+")",!c.calls.some(n=>locRpc.test(n)));
  ok(nm+": no geolocation watch",c.geo.watch===0);ok(nm+": no geolocation read at all",c.geo.once===0);
  ok(nm+": no marker or map",c.F.st.markers.length===0&&c.F.st.maps.length===0);
  ok(nm+": no Share/Stop/live controls in DOM",c.$$(liveSel).length===0&&!/Share location|Stop sharing|Compartir ubicación|Dejar de compartir|location was last updated|actualizó hace/i.test(c.txt()));
  ok(nm+": rest of ride screen still there (Waze/Maps hand-off)",/waze|maps|navegar|navigate/i.test(c.txt())||c.$$("[data-ow*=nav]").length>0);
  await mt.unmount()});
}
// control: flag ON from the same build really mounts location (proves the OFF assertions can fail)
await ride("driver ON control",{code:H.fs.readFileSync(ROOT+names.rd,"utf8").replace("const OWLL=false;","const OWLL=true;"),isRider:false},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(5000);
 ok("ON control: driver side publishes/reads share state",c.calls.some(n=>locRpc.test(n)));await mt.unmount()});
await ride("rider ON control",{code:H.fs.readFileSync(ROOT+names.rd,"utf8").replace("const OWLL=false;","const OWLL=true;"),isRider:true},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);
 ok("ON control: rider polls driver location",c.calls.includes("ride_driver_location_get"));await mt.unmount()});
// ---- public trip page (shipped chunk)
const tcode=tpOff.replace(/^import[^\n]*\n/,"").replace(/export\{[^}]*\};?\s*$/,"return TripShare;");
async function page(name,{lang="en-US",dark=false,tcodeX=tcode,rowx={}},fn){
 const dom=H.setup();dom.reconfigure({url:"https://app.oneworldlabs.ai/trip/"+"ab".repeat(32)});
 const clk=H.clock(),un=H.installClock(clk),calls=[],F=fakeMaps({}),maps={n:0};
 const row={status:"in_progress",ended:false,driver_first:"Ana",car_make:"Kia",car_model:"Picanto",car_colour:"Rojo",car_plate:"abc123",lat:6.2,lng:-75.5,located_at:new Date(T0).toISOString(),eta_min:9,progress_pct:40,drop_lat:6.16,drop_lng:-75.42,drop_label:"Aeropuerto JMC",...rowx};
 const env={a:H.jsx,m:H.React,OWS:{rpc:(n)=>{calls.push(n);return Promise.resolve({data:[row]})}},OWMAPS:()=>{maps.n++;return Promise.resolve(F.g)},navigator:{language:lang},location:dom.window.location,matchMedia:()=>({matches:dark})};
 const proxy=new Proxy(env,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
 const Page=new Function("env","with(env){"+tcodeX+"}")(proxy);
 try{await fn({calls,F,maps,clk,mount:()=>H.mount(Page,{}),txt:()=>document.body.textContent,$:s=>document.querySelector(s)})}catch(x){ok(name+" THREW "+String(x.stack).slice(0,300),false)}un();
}
for(const lang of["en-US","es-CO"])for(const dark of[false,true])
await page("trip OFF "+lang+(dark?" dark":" light"),{lang,dark},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(30000);
 const nm="trip OFF "+lang+(dark?" dark":" light")+": ";
 ok(nm+"server asked for status (public RPC), position ignored",c.calls.length>=3);
 ok(nm+"no map element, no Google Maps load, no marker",!c.$("[data-ow=trip-map]")&&c.maps.n===0&&c.F.st.markers.length===0&&c.F.st.maps.length===0);
 ok(nm+"no stale/last-seen text, no ETA, no progress",!c.$("[data-ow=trip-stale]")&&!c.$("[data-ow=trip-progress]")&&!/min left|Faltan|Last seen|Visto hace/.test(c.txt()));
 ok(nm+"never promises a location",!/driver's location|ubicación del conductor|live location is|The dot/i.test(c.txt().replace(/It does not show a live location\.|No muestra la ubicación en vivo\./,"")));
 ok(nm+"status copy shown",!!c.$("[data-ow=trip-status]"));
 ok(nm+"driver, car, plate, destination still shown",/Ana/.test(c.txt())&&/Rojo Kia Picanto/.test(c.txt())&&/ABC123/.test(c.txt())&&/Aeropuerto JMC/.test(c.txt()));
 ok(nm+"heading says status only",/On the way to the drop-off|En camino al destino/.test(c.txt()));await mt.unmount()});
await page("trip OFF heading to pickup",{rowx:{status:"booked"}},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("pickup status, no map",/heading to the pickup/.test(c.txt())&&!c.$("[data-ow=trip-map]")&&c.maps.n===0);await mt.unmount()});
await page("trip OFF fresh position never reaches DOM",{rowx:{lat:6.2123456,lng:-75.5987654}},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("no coordinates in page",!/6\.2123|75\.5987/.test(document.body.innerHTML));await mt.unmount()});
await page("trip ON control",{tcodeX:tpOff.replace("const LIVE=false;","const LIVE=true;").replace(/^import[^\n]*\n/,"").replace(/export\{[^}]*\};?\s*$/,"return TripShare;")},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("ON control: map drawn with a marker",!!c.$("[data-ow=trip-map]")&&c.F.st.markers.length>=1);await mt.unmount()});
done("D3f OFF");
})();
