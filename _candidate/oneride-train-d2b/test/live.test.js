{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness");
const src=H.fs.readFileSync("/tmp/d2b/RideDetail-BP33zBqE.js","utf8");
const code=src.slice(src.indexOf("const OWQ_T="),src.indexOf("\nfunction et({"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const T0=1_800_000_000_000;
async function sc(name,{lang="en",theme="light",rpc=()=>({error:null}),maps=null},fn){
  const dom=H.setup();global.localStorage=window.localStorage;
  const clk=H.clock();const un=H.installClock(clk);
  const calls=[];const watchers=[];let cleared=0;let onceCb=null;
  const geo={watchPosition:(ok,er)=>{watchers.push({ok,er});return watchers.length},clearWatch:()=>{cleared++},getCurrentPosition:(ok,er)=>{onceCb={ok,er};geo.once&&geo.once(ok,er)}};
  Object.defineProperty(dom.window.navigator,"geolocation",{value:geo,configurable:true});
  const OWS={rpc:(n,a)=>{calls.push([n,a]);return Promise.resolve(rpc(n,a))}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:(p)=>H.React.createElement("a",{href:p.to},p.children),oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>maps?Promise.resolve(maps):Promise.reject(new Error("nomaps")),OWTH:()=>({theme})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const comps=new Function("env","with(env){"+code+";return{OwShare,OwStart,OwLiveMap}}")(proxy);
  const ctx={dom,clk,calls,geo,watchers,get cleared(){return cleared},comps,mount:(C,p)=>{const mt=H.mount(C,p);return mt},$:s=>document.querySelector(s),$$:s=>[...document.querySelectorAll(s)],txt:()=>document.body.textContent,fix:(pos)=>({coords:{latitude:pos[0],longitude:pos[1],accuracy:12}})};
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+String(e.stack).slice(0,200))}
  un();
}
const ride=(x={})=>({id:"r1",status:"booked",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"x",lat:6.2,lng:-75.57},...x});
(async()=>{
// ---- OwStart
for(const lang of["en","co"])
await sc("start ok "+lang,{lang},async c=>{let ch=0;const mt=c.mount(c.comps.OwStart,{ride:ride({driver_arrived_at:"x"}),other:"Ana",lang,onChanged:()=>{ch++}});await mt.render();
 c.geo.once=(ok)=>ok(c.fix([6.2,-75.57]));
 ok(lang+" start btn",/Start ride|Iniciar viaje/.test(c.txt()));
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click();c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);
 const s=c.calls.filter(x=>x[0]==="ride_start");ok(lang+" one call on double tap",s.length===1);ok(lang+" no override",s[0][1].p_override===false&&s[0][1].p_lat===6.2);ok(lang+" changed",ch===1);await mt.unmount()});
await sc("too far → confirm → override",{rpc:(n,a)=>n==="ride_start"?(a.p_override?{error:null}:{error:{message:"too far from pickup (450)"}}):{error:null}},async c=>{const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang:"en",onChanged:()=>{}});await mt.render();c.geo.once=(ok)=>ok(c.fix([6.3,-75.6]));
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);
 ok("far panel",!!c.$("[data-ow=ride-start-far]")&&/450 m/.test(c.txt()));
 await H.act(async()=>{c.$("[data-ow=ride-start-no]").click()});ok("not yet returns to btn",!!c.$("[data-ow=ride-start-btn]"));
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);
 await H.act(async()=>{c.$("[data-ow=ride-start-yes]").click()});await c.clk.advance(1000);
 const last=c.calls.filter(x=>x[0]==="ride_start").pop();ok("override true",last[1].p_override===true);await mt.unmount()});
await sc("503 never says started",{lang:"co",rpc:(n)=>n==="ride_start"?{error:{message:"503"}}:{error:null}},async c=>{let ch=0;const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang:"co",onChanged:()=>{ch++}});await mt.render();c.geo.once=(ok,er)=>er({code:1});
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);ok("es error",/No se pudo iniciar/.test(c.txt()));ok("no changed",ch===0);ok("no far panel",!c.$("[data-ow=ride-start-far]"));await mt.unmount()});
await sc("no location far",{rpc:(n)=>n==="ride_start"?{error:{message:"too far from pickup (no location)"}}:{error:null}},async c=>{const mt=c.mount(c.comps.OwStart,{ride:ride(),other:"Ana",lang:"en",onChanged:()=>{}});await mt.render();c.geo.once=(ok,er)=>er({code:1});
 await H.act(async()=>{c.$("[data-ow=ride-start-btn]").click()});await c.clk.advance(1000);ok("no-location variant",/couldn't read your location/.test(c.txt())&&!!c.$("[data-ow=ride-start-yes]"));await mt.unmount()});
// ---- OwShare
await sc("share: not eligible",{},async c=>{const mt=c.mount(c.comps.OwShare,{ride:ride({driver_on_way_at:null}),other:"Ana",lang:"en"});await mt.render();ok("nothing",c.txt()===""&&c.watchers.length===0);await mt.unmount()});
for(const lang of["en","co"])
await sc("share: consent first "+lang,{lang},async c=>{const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang});await mt.render();
 ok(lang+" sheet shown",!!c.$("[data-ow=ride-share-sheet]"));ok(lang+" no watch before consent",c.watchers.length===0&&c.calls.length===0);
 await H.act(async()=>{c.$("[data-ow=ride-share-no]").click()});await c.clk.advance(20000);ok(lang+" no rpc after No",c.calls.length===0&&c.watchers.length===0);ok(lang+" again offered",!!c.$("[data-ow=ride-share-again]"));
 await H.act(async()=>{c.$("[data-ow=ride-share-again]").click()});await H.act(async()=>{c.$("[data-ow=ride-share-yes]").click()});await c.clk.advance(10);ok(lang+" watch started",c.watchers.length===1);
 for(let i=0;i<12;i++){await H.act(async()=>{c.watchers[0].ok(c.fix([6.2+i*1e-4,-75.57]))});await c.clk.advance(1000)}
 const n=c.calls.filter(x=>x[0]==="ride_share_location").length;ok(lang+" throttled ~5s ("+n+")",n>=2&&n<=3);
 await mt.unmount();ok(lang+" watch cleared on unmount",c.cleared>=1)});
await sc("share: consent remembered, 503 shows retry not live",{rpc:()=>({error:{message:"503"}})},async c=>{localStorage.setItem("ow_ride_loc_ok_v1","1");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);ok("no sheet again",!c.$("[data-ow=ride-share-sheet]"));
 await H.act(async()=>{c.watchers[0].ok(c.fix([6.2,-75.57]))});await c.clk.advance(100);ok("retry state",c.$("[data-ow=ride-share]").getAttribute("data-state")==="retry"&&!/can see where you are/.test(c.txt()));await mt.unmount()});
await sc("share: cancel/complete stops",{},async c=>{localStorage.setItem("ow_ride_loc_ok_v1","1");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 await mt.render({ride:ride({status:"cancelled"}),other:"Ana",lang:"en"});await c.clk.advance(100);
 ok("watch cleared",c.cleared>=1);ok("stop rpc",c.calls.some(x=>x[0]==="ride_share_stop"));ok("renders nothing",c.txt()==="");await mt.unmount()});
// ---- OwLiveMap
for(const lang of["en","co"])for(const theme of["light","dark"])
await sc("map "+lang+theme,{lang,theme,rpc:(n)=>n==="ride_driver_location_get"?{data:[{lat:6.21,lng:-75.57,updated_at:new Date(T0).toISOString(),eta_min:7}]}:{error:null},maps:null},async c=>{const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang});await mt.render();await c.clk.advance(100);
 ok(lang+theme+" server eta fallback with maps failing",lang==="en"?/Ana is 7 min away/.test(c.txt()):/Ana está a 7 min/.test(c.txt()));await mt.unmount()});
await sc("map: failed read never wipes",{rpc:(n)=>n==="ride_driver_location_get"?(globalThis.__f?{error:{message:"503"}}:{data:[{lat:6.21,lng:-75.57,updated_at:new Date(Date.now()).toISOString(),eta_min:7}]}):{error:null}},async c=>{const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);ok("shows",/7 min/.test(c.txt()));globalThis.__f=1;await c.clk.advance(7000);ok("still shows after 503",/7 min/.test(c.txt()));globalThis.__f=0;await mt.unmount()});
await sc("map: stale",{rpc:(n)=>n==="ride_driver_location_get"?{data:[{lat:6.21,lng:-75.57,updated_at:new Date(T0-5*60000).toISOString(),eta_min:7}]}:{error:null}},async c=>{const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);ok("stale text, no minutes away",/last updated 5 min ago/.test(c.txt())&&!/min away/.test(c.txt()));await mt.unmount()});
await sc("map: arrived and no location",{},async c=>{const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(100);ok("waiting copy",/on the way/.test(c.txt()));await mt.render({ride:ride({driver_arrived_at:"x"}),other:"Ana",lang:"en"});ok("arrived text",/has arrived/.test(c.txt()));await mt.unmount()});
console.log("live pass",pass,"fail",fail,failed);
})();
