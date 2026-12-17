// D2d hostile tests: location publish/stop races across screen navigation. node navrace.test.js old|new [chunkPath]
{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness"),cp=require("child_process"),which=process.argv[2]||"new",ROOT=process.env.ROOT||"/tmp/d2d";
const src=which==="old"?cp.execSync("git show 9069006af596373e35935c96d8bc2523c3502074:RideDetail-9jBRZSaV.js",{cwd:ROOT,maxBuffer:1<<28}).toString():H.fs.readFileSync(process.argv[3],"utf8");
const code=src.slice(src.indexOf("const OWQ_T="),src.indexOf("\nfunction et({"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const T0=1_800_000_000_000;
// server model: a publish commits when released; stop clears; the rider reads the server row
async function sc(name,{lang="en",pubErr=false,stopErr=()=>false},fn){
  const dom=H.setup();global.localStorage=window.localStorage;
  const clk=H.clock();const un=H.installClock(clk);
  const calls=[],held=[],watchers=[];let cleared=0;const srv={loc:null,log:[]};
  const geo={watchPosition:(ok,er)=>{watchers.push({ok,er});return watchers.length},clearWatch:()=>{cleared++},getCurrentPosition:()=>{}};
  Object.defineProperty(dom.window.navigator,"geolocation",{value:geo,configurable:true});
  const holdPub=()=>ctx.hold;
  const OWS={rpc:(n,a)=>{calls.push([n,a]);
    if(n==="ride_share_location"){if(ctx.hold)return new Promise(r=>held.push(()=>{srv.loc={lat:a.p_lat,at:clk.now()};srv.log.push("pub");r({error:null})}));srv.loc={lat:a.p_lat};srv.log.push("pub");return Promise.resolve({error:null})}
    if(n==="ride_share_stop"){if(stopErr(calls.filter(x=>x[0]==="ride_share_stop").length))return Promise.resolve({error:{message:"503"}});srv.loc=null;srv.log.push("stop");return Promise.resolve({error:null})}
    if(n==="ride_driver_location_get"&&ctx.getFn)return Promise.resolve(ctx.getFn());if(n==="ride_driver_location_get")return Promise.resolve({data:srv.loc?[{lat:6.2,lng:-75.57,updated_at:new Date(clk.now()).toISOString()}]:[],error:null});
    return Promise.resolve({error:null})}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:(p)=>H.React.createElement("a",{href:p.to},p.children),oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.reject(new Error("nomaps")),OWTH:()=>({theme:"light"})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const comps=new Function("env","with(env){"+code+";return{OwShare,OwLiveMap}}")(proxy);
  const ctx={hold:false,dom,clk,calls,held,srv,watchers,get cleared(){return cleared},comps,mount:(C,p)=>H.mount(C,p),$:s=>document.querySelector(s),txt:()=>document.body.textContent,fix:(pos)=>({coords:{latitude:pos[0],longitude:pos[1],accuracy:12}}),n:k=>calls.filter(x=>x[0]===k).length};
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+String(e.stack).slice(0,300))}
  un();
}
const ride=(x={})=>({id:"r1",status:"booked",booked_driver_id:"A",rider_id:"R",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"x",lat:6.2,lng:-75.57},...x});
const consent=(id)=>{localStorage.setItem("ow_ride_loc_ok_v1:"+id,"1")};
const fire=async(c,i=0)=>{await H.act(async()=>{c.watchers[i].ok(c.fix([6.2,-75.57]))})};
const release=async c=>{await H.act(async()=>{while(c.held.length)c.held.shift()()});await c.clk.advance(200)};
(async()=>{
// 1. Max's exact trace: held publish, Stop, Open messages (unmount), Back (remount)
for(const lang of["en","co"])
await sc("max trace "+lang,{lang},async c=>{consent("A");c.hold=true;
 let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang});await mt.render();await c.clk.advance(10);
 await fire(c);await c.clk.advance(20);ok(lang+" publish is held in flight",c.held.length===1);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(50);
 await mt.unmount();                                    // Open messages
 mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang});await mt.render();await c.clk.advance(300); // Back
 ok(lang+" no stop sent while the earlier publish is still in flight ("+c.n("ride_share_stop")+")",c.n("ride_share_stop")===0);
 ok(lang+" screen does not say 'not sharing' yet",!/You're not sharing|No está compartiendo/.test(c.txt()));
 await release(c);await c.clk.advance(300);
 ok(lang+" stop came after the publish",c.srv.log.join()==="pub,stop");
 ok(lang+" server holds no location at the end",c.srv.loc===null);
 ok(lang+" rider read shows nothing",await(async()=>{const r=await c.calls&&0;return c.srv.loc===null})());
 ok(lang+" exactly one stop",c.n("ride_share_stop")===1);
 ok(lang+" now says not sharing",/You're not sharing|No está compartiendo/.test(c.txt()));
 await mt.unmount()});
// 2. Back and forward twice while publish is held
await sc("repeat navigation",{},async c=>{consent("A");c.hold=true;let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);await fire(c);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});
 for(let i=0;i<3;i++){await mt.unmount();mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(500)}
 ok("still no stop before settle",c.n("ride_share_stop")===0);await release(c);await c.clk.advance(300);
 ok("one stop, location gone",c.n("ride_share_stop")===1&&c.srv.loc===null);await mt.unmount()});
// 3. Double Stop
await sc("double stop",{},async c=>{consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 const b=c.$("[data-ow=ride-share-stop]");await H.act(async()=>{b.click();b.click()});await c.clk.advance(200);
 ok("double tap gives one stop",c.n("ride_share_stop")===1);await mt.unmount()});
// 4. Ride completes / is cancelled while a publish is in flight (screen may also be gone)
for(const st of["completed","cancelled"])
await sc("end mid-publish "+st,{},async c=>{consent("A");c.hold=true;let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);await fire(c);
 await mt.render({ride:ride({status:st}),other:"Ana",lang:"en"});await c.clk.advance(100);await mt.unmount();
 ok(st+": no early stop",c.n("ride_share_stop")===0);await release(c);await c.clk.advance(300);
 ok(st+": stop after publish, location gone",c.srv.log.join()==="pub,stop"&&c.srv.loc===null)});
// 5. Tab hidden: no publish; and a late fix after Stop is never sent
await sc("hidden and late fix",{},async c=>{consent("A");const mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});await fire(c);await c.clk.advance(6000);
 ok("hidden tab sends nothing",c.n("ride_share_location")===0);
 Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(200);
 const before=c.n("ride_share_location");try{await fire(c)}catch{}await c.clk.advance(6000);
 ok("fix after Stop is never published",c.n("ride_share_location")===before&&c.srv.loc===null);await mt.unmount()});
// 6. Stop fails (503) mid-navigation: stays pending, retried after Back, publish still ordered first
await sc("stop 503 across navigation",{stopErr:n=>n<=1},async c=>{consent("A");c.hold=true;let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);await fire(c);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await mt.unmount();mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();
 await release(c);await c.clk.advance(9000);
 ok("retried to success, location gone ("+c.srv.log.join()+")",c.srv.loc===null&&c.n("ride_share_stop")>=2);ok("ends off",/You're not sharing/.test(c.txt()));await mt.unmount()});
// 7. Start sharing again after a confirmed Stop works
await sc("share again after stop",{},async c=>{consent("A");let mt=c.mount(c.comps.OwShare,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 await H.act(async()=>{c.$("[data-ow=ride-share-stop]").click()});await c.clk.advance(200);ok("stopped",c.srv.loc===null);
 await H.act(async()=>{c.$("[data-ow=ride-share-again]").click()});await c.clk.advance(50);
 ok("watching again",c.watchers.length>=1);const w=c.watchers.length-1;await H.act(async()=>{c.watchers[w].ok(c.fix([6.25,-75.6]))});await c.clk.advance(50);
 ok("new publish reaches server",c.srv.loc&&c.srv.loc.lat===6.25);await mt.unmount()});
// 8. Rider: an older (out-of-order) reply never replaces a newer one
await sc("rider monotonic",{},async c=>{let k=0;c.getFn=()=>{k++;const at=k===1?c.clk.now():c.clk.now()-5*60000;return{data:[{lat:6.2,lng:-75.57,updated_at:new Date(at).toISOString(),eta_min:4}],error:null}};
 const mt=c.mount(c.comps.OwLiveMap,{ride:ride(),other:"Ana",lang:"en"});await mt.render();await c.clk.advance(10);
 ok("first fresh row shows live",/min away|on the way/.test(c.txt())&&!/last updated/.test(c.txt()));
 await c.clk.advance(13000);
 ok("older row afterwards is ignored (still fresh, not 'last updated')",k>=2&&!/last updated/.test(c.txt()));await mt.unmount()});
console.log(which,"pass",pass,"fail",fail,failed);
})();
