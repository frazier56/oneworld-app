// D2c hostile tests: location sharing. node share.test.js old|new
{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness"),cp=require("child_process"),which=process.argv[2]||"new";
const N=JSON.parse(H.fs.readFileSync("/tmp/d2c/_candidate/oneride-train-d2c/names.json","utf8")).nw;
const src=which==="old"?cp.execSync("git show eca0377889c805d50c78cf09e133572faf49f997:RideDetail-BP33zBqE.js",{cwd:"/tmp/d2c",maxBuffer:1<<28}).toString():H.fs.readFileSync("/tmp/d2c/"+N.ride,"utf8");
const code=src.slice(src.indexOf("const OWQ_T="),src.indexOf("\nfunction et({"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const T0=1_800_000_000_000;
async function sc(name,{lang="en",rpc=()=>({error:null})},fn){
  const dom=H.setup();global.localStorage=window.localStorage;
  const clk=H.clock();const un=H.installClock(clk);
  const calls=[];const watchers=[];let cleared=0;
  const geo={watchPosition:(ok,er)=>{watchers.push({ok,er});return watchers.length},clearWatch:()=>{cleared++},getCurrentPosition:()=>{}};
  Object.defineProperty(dom.window.navigator,"geolocation",{value:geo,configurable:true});
  const OWS={rpc:(n,a)=>{calls.push([n,a]);return Promise.resolve(rpc(n,a))}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:(p)=>H.React.createElement("a",{href:p.to},p.children),oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.reject(new Error("nomaps")),OWTH:()=>({theme:"light"})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const comps=new Function("env","with(env){"+code+";return{OwShare,OwLiveMap}}")(proxy);
  const ctx={dom,clk,calls,watchers,get cleared(){return cleared},comps,mount:(C,p)=>H.mount(C,p),$:s=>document.querySelector(s),txt:()=>document.body.textContent,fix:(pos)=>({coords:{latitude:pos[0],longitude:pos[1],accuracy:12}})};
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+String(e.stack).slice(0,200))}
  un();
}
const ride=(x={})=>({id:"r1",status:"booked",booked_driver_id:"A",rider_id:"R",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"x",lat:6.2,lng:-75.57},...x});
const consent=(id)=>{localStorage.setItem("ow_ride_loc_ok_v1","1");localStorage.setItem("ow_ride_loc_ok_v1:"+id,"1")}; // legacy global key AND per-driver key (new)
(async()=>{
// 1. Driver B must never publish on Driver A's consent (same browser, same mounted component, session/driver changes)
for(const lang of["en","co"])
await sc("consent per driver "+lang,{lang},async c=>{consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride({id:"r1",booked_driver_id:"A"}),other:"Ana",lang});await mt.render();await c.clk.advance(10);
 ok(lang+" A publishes after own consent",c.watchers.length===1);
 await H.act(async()=>{c.watchers[0].ok(c.fix([6.2,-75.57]))});await c.clk.advance(50);const aCalls=c.calls.filter(x=>x[0]==="ride_share_location").length;ok(lang+" A sent",aCalls===1);
 await mt.render({ride:ride({id:"r2",booked_driver_id:"B"}),other:"Cris",lang});await c.clk.advance(10);
 const w0=c.watchers.length;
 for(let i=0;i<w0;i++)await H.act(async()=>{try{c.watchers[i].ok(c.fix([6.3,-75.6]))}catch{}});await c.clk.advance(6000);
 const bCalls=c.calls.filter(x=>x[0]==="ride_share_location"&&x[1].p_request==="r2").length;
 ok(lang+" B sent nothing without own consent ("+bCalls+")",bCalls===0);ok(lang+" B sees consent sheet",!!c.$("[data-ow=ride-share-sheet]"));await mt.unmount()});
await sc("fresh mount as driver B with A's consent in storage",{},async c=>{consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride({id:"r2",booked_driver_id:"B"}),other:"Cris",lang:"en"});await mt.render();await c.clk.advance(10);
 ok("no watch for B",c.watchers.length===0);ok("sheet for B",!!c.$("[data-ow=ride-share-sheet]"));await mt.unmount()});
// 2. Stop-sharing 503: honest state, keeps retrying, success clears
for(const lang of["en","co"])
await sc("stop 503 honest "+lang,{lang,rpc:(n)=>(n==="ride_share_stop"&&globalThis.__stopFail!==false)?{error:{message:"503"}}:{error:null}},async c=>{globalThis.__stopFail=true;consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang});await mt.render();await c.clk.advance(10);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(100);
 const st=c.$("[data-ow=ride-share]").getAttribute("data-state");
 ok(lang+" state not off while server still has it ("+st+")",st==="stop-failed"||st==="stopping");
 ok(lang+" no 'not sharing' claim",!/You're not sharing|No está compartiendo/.test(c.txt()));
 ok(lang+" honest failure text",lang==="en"?/can still see your last location/.test(c.txt()):/todavía puede ver su última ubicación/.test(c.txt()));
 ok(lang+" local watch stopped",c.cleared>=1);
 const n0=c.calls.filter(x=>x[0]==="ride_share_stop").length;await c.clk.advance(9000);
 ok(lang+" retries automatically",c.calls.filter(x=>x[0]==="ride_share_stop").length>n0);
 globalThis.__stopFail=false;await H.act(async()=>{c.$("[data-ow=ride-share-stop-retry]")&&c.$("[data-ow=ride-share-stop-retry]").click()});await c.clk.advance(100);
 ok(lang+" after success: off",c.$("[data-ow=ride-share]").getAttribute("data-state")==="off");await mt.unmount()});
// 2b. stop fails, screen left and re-entered: pending stop is retried on return
await sc("stop pending survives remount",{rpc:(n)=>n==="ride_share_stop"&&globalThis.__f2?{error:{message:"503"}}:{error:null}},async c=>{globalThis.__f2=true;consent("A");let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(100);await mt.unmount();globalThis.__f2=false;
 const n0=c.calls.filter(x=>x[0]==="ride_share_stop").length;mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);
 ok("retried on return",c.calls.filter(x=>x[0]==="ride_share_stop").length>n0);await mt.unmount()});
// 3. In-flight publish must finish before stop (no resurrected location)
await sc("stop waits for in-flight publish",{rpc:(n)=>n==="ride_share_location"?new Promise(r=>{globalThis.__rel=()=>r({error:null})}):{error:null}},async c=>{consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 await H.act(async()=>{c.watchers[0].ok(c.fix([6.2,-75.57]))});await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(50);
 const stopBefore=c.calls.filter(x=>x[0]==="ride_share_stop").length;
 await H.act(async()=>{globalThis.__rel()});await c.clk.advance(100);
 const order=c.calls.map(x=>x[0]);
 ok("stop issued after the publish settled (not before)",stopBefore===0&&order.lastIndexOf("ride_share_stop")>order.indexOf("ride_share_location"));await mt.unmount()});
// 4. Rider: a stale marker is never drawn
await sc("rider stale marker hidden",{rpc:(n)=>n==="ride_driver_location_get"?{data:[{lat:6.21,lng:-75.57,updated_at:new Date(T0-5*60000).toISOString(),eta_min:7}]}:{error:null}},async c=>{const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);await mt.render();await c.clk.advance(100);
 ok("no map element for a stale location",!c.$("[data-ow=ride-live-map]"));ok("says last updated",/last updated/.test(c.txt()));await mt.unmount()});
console.log(which,"pass",pass,"fail",fail,failed);
})();
