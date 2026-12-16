// D3 public trip page: hostile tests (token enumeration, location after end, stale data, XSS, offline).
const C=require("./common"),{H,ok,done,ROOT,T0,fakeMaps}=C;
const srcRaw=H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3/src/trip_page.js","utf8");
const code=srcRaw.replace(/^import[^\n]*\n/,"").replace(/export\{[^}]*\};?\s*$/,"return TripShare;");
async function sc(name,{path="/trip/"+"ab".repeat(32),lang="en-US",dark=!1,rpc=()=>({data:[]}),maps}={},fn){
  const dom=H.setup();dom.reconfigure({url:"https://app.oneworldlabs.ai"+path});
  const clk=H.clock(),un=H.installClock(clk),calls=[];
  const F=fakeMaps(maps||{});const OWS={rpc:(n,a)=>{calls.push([n,a]);return Promise.resolve(rpc(n,a,calls.length))}};
  const env={a:H.jsx,m:H.React,OWS,OWMAPS:()=>Promise.resolve(F.g),navigator:{language:lang},location:dom.window.location,matchMedia:()=>({matches:dark})};
  const proxy=new Proxy(env,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const Page=new Function("env","with(env){"+code+"}")(proxy);
  const ctx={dom,clk,calls,F,Page,mount:p=>H.mount(Page,p||{}),$:s=>document.querySelector(s),txt:()=>document.body.textContent,setHidden:h=>{Object.defineProperty(dom.window.document,"visibilityState",{value:h?"hidden":"visible",configurable:true})}};
  try{await fn(ctx)}catch(e){ok(name+" THREW "+String(e.stack).slice(0,300),false)}
  un();
}
const row=(x={})=>({status:"in_progress",ended:false,driver_first:"Ana",car_make:"Kia",car_model:"Picanto",car_colour:"Rojo",car_plate:"abc123",lat:6.2,lng:-75.5,located_at:new Date(T0).toISOString(),eta_min:9,drop_lat:6.16,drop_lng:-75.42,drop_label:"Aeropuerto JMC",...x});
(async()=>{
for(const bad of["/trip/short","/trip/"+"AB".repeat(32),"/trip/"+"g".repeat(64),"/trip/"+"ab".repeat(33),"/trip/%3Cscript%3E"])
await sc("bad token "+bad.slice(0,20),{path:bad},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(30000);
 ok("no rpc for malformed token "+bad.slice(0,16),c.calls.length===0);ok("generic not-active message",/This link isn't active/.test(c.txt()));await mt.unmount()});
await sc("wrong token: same answer as expired, polling stops",{rpc:()=>({data:[]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("asked once with the token",c.calls.length===1&&c.calls[0][0]==="ride_trip_public"&&c.calls[0][1].p_token==="ab".repeat(32));
 ok("not-active copy, no car/driver",/isn't active/.test(c.txt())&&!/Kia|Ana/.test(c.txt()));await c.clk.advance(60000);ok("keeps asking slowly after gone (sharing may resume)",c.calls.length>=7&&c.calls.length<=9);await mt.unmount()});
await sc("sharing off then on: page recovers; off again: page goes blank, no stale dot",{rpc:(n,a,k)=>({data:k>=3&&k<6?[row()]:[]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("empty first: not active",/isn't active/.test(c.txt()));await c.clk.advance(8000*2);ok("live again when sharing resumes",/Ana/.test(c.txt())&&!/isn't active/.test(c.txt()));
 await c.clk.advance(8000*3);ok("Stop: back to not-active, no driver/car shown",/isn't active/.test(c.txt())&&!/Kia|Ana|ABC123/i.test(c.txt()));await mt.unmount()});
await sc("gives up after 90 empty answers",{rpc:()=>({data:[]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(8000*100);ok("stopped at 90",c.calls.length<=91&&c.calls.length>=90);await mt.unmount()});
await sc("live",{rpc:()=>({data:[row()]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("whitelisted details shown",/Ana/.test(c.txt())&&/Rojo Kia Picanto/.test(c.txt())&&/ABC123/.test(c.txt())&&/Aeropuerto JMC/.test(c.txt())&&/About 9 min left \(estimate\)/.test(c.txt()));
 ok("map + both markers",!!c.$("[data-ow=trip-map]")&&c.F.st.markers.length===2);ok("fresh",c.$("[data-ow=trip-map]").getAttribute("data-stale")==="0");
 ok("noindex + no referrer",document.head.querySelector('meta[name="robots"]').content.includes("noindex")&&document.head.querySelector('meta[name="referrer"]').content==="no-referrer");
 await mt.unmount();ok("meta removed on leave",!document.head.querySelector('meta[name="robots"]'))});
await sc("booked wording + spanish",{lang:"es-CO",rpc:()=>({data:[row({status:"booked",eta_min:null})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("es pickup text",/El conductor Ana va a la recogida/.test(c.txt()));ok("no eta before the ride starts",!/Faltan/.test(c.txt()));await mt.unmount()});
await sc("dark theme renders",{dark:!0,rpc:()=>({data:[row()]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("dark map style",c.F.st.maps[0].opt.backgroundColor==="#141a2a");await mt.unmount()});
await sc("XSS in driver/dest/car",{rpc:()=>({data:[row({driver_first:'<img src=x onerror=alert(1)>',car_make:"<b>Kia</b>",drop_label:'"><script>alert(1)</script>'})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("rendered as text only",!document.querySelector("img")&&!document.querySelector("script")&&/<img src=x/.test(c.txt()));await mt.unmount()});
await sc("ended clears everything",{rpc:(n,a,k)=>({data:[k===1?row():{status:"completed",ended:true}]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("live first",/ABC123/.test(c.txt()));
 await c.clk.advance(9000);ok("ended copy",/This trip has ended/.test(c.txt()));ok("no plate, car, name, destination, map after end",!/ABC123|Kia|Ana|Aeropuerto/.test(c.txt())&&!c.$("[data-ow=trip-map]"));
 const n=c.calls.length;await c.clk.advance(60000);ok("polling stopped after end",c.calls.length===n);await mt.unmount()});
await sc("revoked mid-trip → gone",{rpc:(n,a,k)=>({data:k===1?[row()]:[]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);ok("flips to not active and clears",/isn't active/.test(c.txt())&&!/ABC123/.test(c.txt()));await mt.unmount()});
await sc("network error keeps last update, says so",{rpc:(n,a,k)=>k===1?{data:[row()]}:{error:{message:"503"}}},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);
 ok("still shows car",/ABC123/.test(c.txt()));ok("reconnecting note",/Reconnecting/.test(c.txt()));await mt.unmount()});
await sc("first load offline",{rpc:()=>({error:{message:"503"}})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);ok("never claims the link is dead on a network error",!/isn't active/.test(c.txt())&&/Retrying/.test(c.txt()));await mt.unmount()});
await sc("rpc rejects",{rpc:()=>Promise.reject(new Error("net"))},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("no crash",/Loading|Reconnecting/.test(c.txt()));await mt.unmount()});
await sc("stale 5 min: dimmed + honest",{rpc:()=>({data:[row({located_at:new Date(T0-5*60000).toISOString()})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("dimmed",c.$("[data-ow=trip-map]").getAttribute("data-stale")==="1");ok("last seen 5 min",/Last seen 5 min ago/.test(c.txt()));ok("no eta while stale",!/min left/.test(c.txt()));await mt.unmount()});
await sc("299 s: dot shown dimmed; copy says the 5-minute rule",{rpc:()=>({data:[row({located_at:new Date(T0-299000).toISOString()})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("dot at 299 s, dimmed",!!c.$("[data-ow=trip-map]")&&c.$("[data-ow=trip-map]").getAttribute("data-stale")==="1");ok("copy says removed after 5 minutes",/removed after 5 minutes/.test(c.txt()));await mt.unmount()});
await sc("301 s and 6 min: no dot (same 5-minute cutoff as the signed-in map)",{rpc:()=>({data:[row({located_at:new Date(T0-301000).toISOString()})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("no dot at 301 s",!c.$("[data-ow=trip-map]"));await mt.unmount()});
await sc("6 min: no dot",{rpc:()=>({data:[row({located_at:new Date(T0-6*60000).toISOString()})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("no dot at 6 min",!c.$("[data-ow=trip-map]"));await mt.unmount()});
await sc("located 11 min ago: no dot at all",{rpc:()=>({data:[row({located_at:new Date(T0-11*60000).toISOString()})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("no map, explains",!c.$("[data-ow=trip-map]")&&/map shows up when/.test(c.txt()));await mt.unmount()});
await sc("no location yet",{rpc:()=>({data:[row({lat:null,lng:null,located_at:null})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("car + status still shown, no map",/ABC123/.test(c.txt())&&!c.$("[data-ow=trip-map]"));await mt.unmount()});
// ---- D2j (Max D3e finding b): the public dot's age is the SERVER's age_ms + monotonic time since receipt; the viewer's wall clock (here +-120 s) must not matter
for(const skew of[120000,-120000,0])
await sc("viewer clock "+skew/1000+" s: healthy read of a 200 s old point",{rpc:()=>({data:[row({located_at:new Date(T0-200000).toISOString(),age_ms:200000})]})},async c=>{c.clk.skew=skew;const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("skew "+skew+" dot shown (server says 200 s, 5-minute rule not reached)",!!c.$("[data-ow=trip-map]"));ok("skew "+skew+" dimmed, says 3 min",c.$("[data-ow=trip-map]").getAttribute("data-stale")==="1"&&/Last seen 3 min ago/.test(c.txt()));await mt.unmount()});
for(const skew of[120000,-120000,0])
await sc("viewer clock "+skew/1000+" s: repeated 503 after a fresh point",{rpc:(n,a,k)=>k===1?{data:[row({located_at:new Date(T0).toISOString(),age_ms:0})]}:{error:{message:"503"}}},async c=>{c.clk.skew=skew;const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("skew "+skew+" fresh dot at start",!!c.$("[data-ow=trip-map]")&&c.$("[data-ow=trip-map]").getAttribute("data-stale")==="0");
 await c.clk.advance(200000);ok("skew "+skew+" 200 s of 503s: still shown, dimmed",!!c.$("[data-ow=trip-map]")&&c.$("[data-ow=trip-map]").getAttribute("data-stale")==="1");
 await c.clk.advance(101000);ok("skew "+skew+" true age 301 s: dot removed even though every read failed",!c.$("[data-ow=trip-map]"));
 ok("skew "+skew+" still says reconnecting, never claims the link is dead",/Reconnecting/.test(c.txt())&&!/isn't active/.test(c.txt()));await mt.unmount()});
await sc("viewer clock +120 s, healthy read WITHOUT a point clears it",{rpc:(n,a,k)=>k===1?{data:[row({located_at:new Date(T0).toISOString(),age_ms:0})]}:{data:[row({lat:null,lng:null,located_at:null,age_ms:null})]}},async c=>{c.clk.skew=120000;const mt=c.mount();await mt.render();await c.clk.advance(100);ok("dot first",!!c.$("[data-ow=trip-map]"));await c.clk.advance(9000);ok("no dot after a healthy read with no point",!c.$("[data-ow=trip-map]"));await mt.unmount()});
await sc("out-of-order responses",{rpc:(n,a,k)=>k===1?new Promise(r=>setTimeout(()=>r({data:[row({driver_first:"Old"})]}),12000)):{data:[row({driver_first:"New"})]}},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);await c.clk.advance(5000);ok("slow older answer cannot overwrite a newer one",/New/.test(c.txt())&&!/Old/.test(c.txt()));await mt.unmount()});
await sc("hidden tab pauses",{rpc:()=>({data:[row()]})},async c=>{c.setHidden(!0);const mt=c.mount();await mt.render();await c.clk.advance(60000);ok("no calls while hidden",c.calls.length===0);
 c.setHidden(!1);document.dispatchEvent(new c.dom.window.Event("visibilitychange"));await c.clk.advance(100);ok("refreshes on return",c.calls.length===1&&/ABC123/.test(c.txt()));await mt.unmount()});
await sc("never asks for anything but the token",{rpc:()=>({data:[row()]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(30000);ok("only ride_trip_public",c.calls.every(x=>x[0]==="ride_trip_public"&&Object.keys(x[1]).join()==="p_token"));await mt.unmount()});
await sc("no personal fields rendered even if the server sent them",{rpc:()=>({data:[row({rider_phone:"+57 300 111 2222",rider_email:"a@b.co",pickup:"Calle 1 casa",amount:"90000"})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("not on screen",!/300 111|a@b\.co|Calle 1|90000/.test(c.txt()));await mt.unmount()});
await sc("hidden destination: progress + minutes only",{rpc:()=>({data:[row({drop_lat:null,drop_lng:null,drop_label:null,progress_pct:42})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);
 ok("no destination line, no Aeropuerto",!/Aeropuerto/.test(c.txt()));ok("progress bar 42%",/42% of the trip done/.test(c.txt())&&c.$("[role=progressbar]").getAttribute("aria-valuenow")==="42");
 ok("minutes still shown",/9 min left/.test(c.txt()));ok("map centred on the car, not fit to a destination",c.F.st.center>0&&c.F.st.markers.length===1);await mt.unmount()});
await sc("spanish progress",{lang:"es-CO",rpc:()=>({data:[row({drop_lat:null,drop_lng:null,drop_label:null,progress_pct:70})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("70% del viaje",/70% del viaje/.test(c.txt()));await mt.unmount()});
await sc("progress out of range is clamped, junk ignored",{rpc:(n,a,k)=>({data:[row({progress_pct:k===1?250:"abc"})]})},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(100);ok("clamped to 100",c.$("[role=progressbar]").getAttribute("aria-valuenow")==="100");await c.clk.advance(9000);ok("junk: no bar, no NaN",!c.$("[data-ow=trip-progress]")&&!/NaN/.test(c.txt()));await mt.unmount()});
done("page");
})();
