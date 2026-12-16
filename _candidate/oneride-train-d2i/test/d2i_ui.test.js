// D2i hostile tests: Max's two D2h findings, in the real OwShare/OwLiveMap UI (jsdom + React). node d2i_ui.test.js x <chunkPath>
// D2f hostile tests (session epoch). `old` = the D2e chunk a4117625 against the D2e server rules (no session id); `new` = D2f chunk against the D2f server model.
// Inherited D2e suite follows. D2e hostile tests: Stop is enforced on the SERVER. node server_stop.test.js old|new [chunkPath]
// old = D2d chunk (f7da0ed4) against the D2d server (no sharing table); new = D2e chunk against the D2e server model (same rules as the SQL).
{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness"),cp=require("child_process"),RDC=require("/tmp/tools/node_modules/react-dom/client"),which=process.argv[2]||"new",ROOT=process.env.ROOT||"/tmp/d2f/repo/";
const src=which==="old"?cp.execSync("git show a4117625a6340a233d116aaa27239b30e589e203:RideDetail-IvR7AE5C.js",{cwd:ROOT,maxBuffer:1<<28}).toString():H.fs.readFileSync(process.argv[3],"utf8");
const code=src.slice(src.indexOf("const OWQ_T="),src.indexOf("\nfunction et({"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const NEW=true,SESS=which==="new";
const T0=1_800_000_000_000;
async function sc(name,opt,fn){
  if(opt.newOnly&&!NEW)return;
  const dom=H.setup();global.localStorage=window.localStorage;
  const clk=H.clock();const un=H.installClock(clk);
  const calls=[],held=[],watchers=[],cleared={};
  const {Server}=require("./servermodel");const SM=Server();SM.ride.booked="A";
  const sv={log:[],get loc(){const p=SM.point;return p?{lat:p.lat,at:T0+p.updated,sess:p.session}:null},get sharing(){return SM.row?SM.row.sharing:undefined},get sess(){return SM.row&&SM.row.sharing?SM.row.session:null},set loc(x){if(x===null)SM.point=null}};
  const geo={watchPosition:(ok,er)=>{watchers.push({ok,er});return watchers.length-1},clearWatch:i=>{cleared[i]=1},getCurrentPosition:()=>{}};
  Object.defineProperty(dom.window.navigator,"geolocation",{value:geo,configurable:true});
  const ctx={hold:false,calls,held,sv,watchers,clk,getFn:null,startErr:()=>false,stopErr:()=>false};
  if(opt.otherPhoneStopped){SM.row={driver:"A",sharing:false,session:null,started:null,version:2,lastClient:"other-phone"};}
  const iso=ms=>new Date(T0+ms).toISOString();
  const arrive=(n,a)=>{SM.T=clk.now()-T0;
    try{
      if(n==="ride_share_start"){const before=SM.row?SM.row.version:0,r=SM.start("A",!!a.p_force,a.p_client||null,a.p_seq==null?null:a.p_seq,a.p_seen==null?null:a.p_seen);if(r.refused)sv.log.push("start-refused");else if(SM.row.version!==before)sv.log.push(a.p_force&&before>0?"start!":"start");return{data:r,error:null}}
      if(n==="ride_share_stop"){const r=SM.stop("A",a.p_client||null,a.p_seq==null?null:a.p_seq);sv.log.push(r&&r.refused?"stop-refused":"stop");return{data:r,error:null}}
      if(n==="ride_share_location"){const r=SM.pub("A",a.p_lat,a.p_lng,a.p_session,a.p_age_ms);sv.log.push(r.accepted?"pub":"pub-"+r.reason);return{data:r,error:null}}
      if(n==="ride_share_state"){const r=SM.state("A");sv.log.push("state");return{data:r,error:null}}
      if(n==="ride_driver_location_get"){const rows=SM.get("R").map(x=>({lat:x.lat,lng:x.lat==null?null:-75.57,updated_at:x.updated_at==null?null:iso(x.updated_at),eta_min:x.lat==null?null:9,server_now:iso(x.server_now),version:x.version,session_id:x.session}));return{data:rows,error:null}}
    }catch(e){return{error:{message:e.message,code:e.code}}}
    return{error:null}};
  const OWS={rpc:(n,a)=>{calls.push([n,a]);
    if(n==="ride_share_location"&&ctx.hold)return new Promise(r=>held.push(()=>r(arrive(n,a))));
    if(n==="ride_share_start"&&ctx.holdStart){ctx.holdStart=false;return new Promise(r=>held.push(()=>r(arrive(n,a))))}   // the REQUEST is late (reaches the server after later commands)
    if(n==="ride_share_start"&&ctx.holdStartReply){ctx.holdStartReply=false;const v=arrive(n,a);return new Promise(r=>held.push(()=>r(v)))}   // the REPLY is late
    if(n==="ride_share_start"&&ctx.startErr(calls.filter(x=>x[0]==="ride_share_start").length))return Promise.resolve({error:{message:"503"}});
    if(n==="ride_share_stop"&&ctx.stopErr(calls.filter(x=>x[0]==="ride_share_stop").length))return Promise.resolve({error:{message:"503"}});
    if(n==="ride_share_state"&&ctx.stateErr)return Promise.resolve({error:{message:"503"}});
    if(n==="ride_share_state"&&ctx.holdState){ctx.holdState=false;const v=arrive(n,a);return new Promise(r=>held.push(()=>r(v)))}
    if(n==="ride_driver_location_get"&&ctx.getFn)return Promise.resolve(ctx.getFn());
    return Promise.resolve(arrive(n,a))}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:(p)=>H.React.createElement("a",{href:p.to},p.children),oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.reject(new Error("nomaps")),OWTH:()=>({theme:"light"})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  let nTab=0;
  // each call is a separate "tab": its own module state (queue), same storage and same server
  ctx.tab=()=>{const life={dead:!1},tOWS={rpc:(n,a)=>life.dead?new Promise(()=>{}):OWS.rpc(n,a)},px=new Proxy(Object.assign({},names,{OWS:tOWS}),{has:(t,k)=>k in t,get:(t,k)=>t[k]});const comps=new Function("env","with(env){"+code+";return{OwShare,OwLiveMap}}")(px);const el=document.createElement("div");el.id="tab"+(++nTab);document.body.appendChild(el);const root=RDC.createRoot(el);
    const tb={life,kill:()=>{life.dead=!0},el,$:s=>el.querySelector(s),txt:()=>el.textContent,render:(C,p)=>H.act(async()=>{root.render(H.React.createElement(C==="live"?comps.OwLiveMap:comps.OwShare,p))}),unmount:()=>H.act(async()=>root.unmount()),click:s=>H.act(async()=>{el.querySelector(s).click()}),state:()=>{const e=el.querySelector("[data-ow=ride-share]");return e?e.getAttribute("data-state"):null}};return tb};
  let n2=0;ctx.dev2={start:()=>{SM.T=clk.now()-T0;return SM.start("A",true,"dev2",++n2,null)},stop:()=>{SM.T=clk.now()-T0;return SM.stop("A","dev2",++n2)}};
  ctx.SM=SM;
  ctx.live=()=>watchers.filter((w,i)=>!cleared[i]).length;
  ctx.n=k=>calls.filter(x=>x[0]===k).length;
  ctx.fire=async(i,pos=[6.2,-75.57])=>{await H.act(async()=>{watchers[i].ok({coords:{latitude:pos[0],longitude:pos[1],accuracy:12}})})};
  ctx.release=async()=>{await H.act(async()=>{while(held.length)held.shift()()});await clk.advance(200)};
  ctx.rider=async()=>{const r=ctx.tab();await r.render("live",{ride:ride(),other:"Ana",lang:"en"});await clk.advance(50);return r};
  ctx.dot=r=>!/once their location is shared/.test(r.txt());
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+String(e.stack).slice(0,300))}
  un();
}
const ride=(x={})=>({id:"r1",status:"booked",booked_driver_id:"A",rider_id:"R",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"x",lat:6.2,lng:-75.57},...x});
const consent=(id="A")=>{localStorage.setItem("ow_ride_loc_ok_v1:"+id,"1")};
const P=lang=>({ride:ride(),other:"Ana",lang});

const OFFRE=/You're not sharing|No está compartiendo/;
(async()=>{
for(const lang of["en","co"]){
// ---- Max finding 1: a reload must not re-send a stored Stop under a fresh id (it cancelled a newer Share from another device)
await sc("reload with a pending Stop after another device restarted "+lang,{},async c=>{consent();
 const A=c.tab();await A.render("share",P(lang));await c.clk.advance(300);
 ok(lang+" F1 shared (server On)",c.SM.row&&c.SM.row.sharing===true);
 c.stopErr=()=>true;await A.click("[data-ow=ride-share-stop]");await c.clk.advance(100);
 ok(lang+" F1 the Stop is pending in storage (503)",localStorage.getItem("ow_ride_loc_stop_r1")==="1");
 const r2=c.dev2.start();ok(lang+" F1 another device restarted sharing (server On, v"+r2.version+")",c.SM.row.sharing===true);const v2=c.SM.row.version,s2=c.SM.row.session;
 A.kill();await A.unmount();c.stopErr=()=>false;const stops0=c.n("ride_share_stop");
 const B=c.tab();await B.render("share",P(lang));await c.clk.advance(400);
 ok(lang+" F1 the reload sent NO Stop ("+(c.n("ride_share_stop")-stops0)+" new)",c.n("ride_share_stop")===stops0);
 ok(lang+" F1 the newer Share is still On (v"+c.SM.row.version+", same session)",c.SM.row.sharing===true&&c.SM.row.version===v2&&c.SM.row.session===s2);
 ok(lang+" F1 the stored pending Stop is gone",localStorage.getItem("ow_ride_loc_stop_r1")!=="1");
 ok(lang+" F1 screen shows On with a Stop control, not Off/Stopping (state "+B.state()+")",!!B.$("[data-ow=ride-share-stop]")&&!OFFRE.test(B.txt())&&B.state()!=="stopping");
 await B.unmount()});
// ---- D2j (Max D3e finding a): a Stop that got a 503 before it committed must not be forgotten on reload; the phone must not silently resume publishing in the same session
for(const readFails of[false,true])
await sc("D2j unresolved Stop survives reload (state read fails: "+readFails+") "+lang,{},async c=>{consent();
 const A=c.tab();await A.render("share",P(lang));await c.clk.advance(300);
 ok(lang+" J1 shared (server On)",c.SM.row&&c.SM.row.sharing===true);const sess0=c.SM.row.session;
 c.stopErr=()=>true;await A.click("[data-ow=ride-share-stop]");await c.clk.advance(100);
 ok(lang+" J1 server never got the Stop (still On)",c.SM.row.sharing===true);
 A.kill();await A.unmount();c.stopErr=()=>true;if(readFails)c.stateErr=!0;const pub0=c.n("ride_share_location");
 const B=c.tab();await B.render("share",P(lang));await c.clk.advance(700);
 ok(lang+" J1 reload keeps the Stop marker while unresolved rf="+readFails,localStorage.getItem("ow_ride_loc_stop_r1")==="1");
 ok(lang+" J1 no GPS watch re-armed ("+c.live()+" rf="+readFails+")",c.live()===0);
 ok(lang+" J1 no position published after reload",c.n("ride_share_location")===pub0);
 ok(lang+" J1 screen does not claim On",!B.$("[data-ow=ride-share-stop]")||/Stopping|Deteniendo|not sharing|No está/.test(B.txt())||B.state()!=="on");
 c.stopErr=()=>false;c.stateErr=!1;await B.unmount();const C2=c.tab();await C2.render("share",P(lang));await c.clk.advance(700);
 ok(lang+" J1 once reads work, the same session still On gets a NEW Stop and the server ends Off",c.SM.row.sharing===false);
 ok(lang+" J1 marker cleared, watch still off ("+c.live()+")",localStorage.getItem("ow_ride_loc_stop_r1")!=="1"&&c.live()===0);
 await C2.unmount()});
// ---- D2j (Max D3e finding b, signed-in rider map): phone clock +-120 s must not change when the dot dims or goes (server age at receipt + monotonic time)
for(const skew of[120000,-120000])
await sc("D2j rider map, phone clock "+skew/1000+" s, then 503s "+lang,{},async c=>{consent();let k=0;c.clk.skew=skew;
 c.getFn=()=>{k++;if(k===1)return{data:[{lat:6.2,lng:-75.57,updated_at:new Date(c.clk.now()).toISOString(),eta_min:9,server_now:new Date(c.clk.now()).toISOString()}],error:null};return{data:null,error:{message:"503"}}};
 const r=c.tab();await r.render("live",P("en"));await c.clk.advance(50);
 ok(lang+" K1 skew "+skew+" fresh point live",/9 min away/.test(r.txt()));
 await c.clk.advance(121000);ok(lang+" K1 skew "+skew+" 121 s: not live, last updated (text: "+r.txt().slice(0,50)+")",!/min away/.test(r.txt())&&/last updated/.test(r.txt()));
 await c.clk.advance(100000);ok(lang+" K1 skew "+skew+" 221 s: still shown as last updated",/last updated/.test(r.txt()));
 await c.clk.advance(85000);ok(lang+" K1 skew "+skew+" true age ~306 s: hidden",/once their location is shared/.test(r.txt()));
 await r.unmount()});
// ---- Max finding 2: the first device shows stale Off after another device restarts sharing, until a Share tap
for(const trig of["poll","focus","visible","online"])
await sc("second-device restart "+trig+" "+lang,{},async c=>{consent();
 const A=c.tab();await A.render("share",P(lang));await c.clk.advance(300);
 await A.click("[data-ow=ride-share-stop]");await c.clk.advance(300);
 ok(lang+" "+trig+" F2 first device stopped: server Off, screen Off, Share control",c.SM.row.sharing===false&&OFFRE.test(A.txt())&&!!A.$("[data-ow=ride-share-again]"));
 c.dev2.start();const calls0=c.n("ride_share_start");
 if(trig==="poll")await c.clk.advance(5600);
 else{await c.clk.advance(1200);ok(lang+" "+trig+" F2 still Off before the trigger (no timer yet)",OFFRE.test(A.txt()));
  await H.act(async()=>{if(trig==="focus")window.dispatchEvent(new window.Event("focus"));else if(trig==="online")window.dispatchEvent(new window.Event("online"));else{Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});document.dispatchEvent(new window.Event("visibilitychange"))}});await c.clk.advance(300)}
 ok(lang+" "+trig+" F2 first device now shows On with a Stop control (state "+A.state()+")",!OFFRE.test(A.txt())&&!!A.$("[data-ow=ride-share-stop]")&&!A.$("[data-ow=ride-share-again]"));
 ok(lang+" "+trig+" F2 no Share tap and no start call was needed ("+(c.n("ride_share_start")-calls0)+" start calls)",c.n("ride_share_start")===calls0);
 ok(lang+" "+trig+" F2 the GPS watch is live again and publishes",c.live()>=1);
 await A.unmount()});
// ---- hostile: a failed read never wipes the screen; an older read reply never beats a newer Stop
await sc("failed and late reads "+lang,{},async c=>{consent();
 const A=c.tab();await A.render("share",P(lang));await c.clk.advance(300);
 c.stateErr=!0;await c.clk.advance(6000);
 ok(lang+" F3 503 on every read: still On with a Stop control",!!A.$("[data-ow=ride-share-stop]")&&!OFFRE.test(A.txt()));
 c.stateErr=!1;c.holdState=!0;await c.clk.advance(5200);ok(lang+" F3 a read is held in flight ("+c.held.length+")",c.held.length===1);
 await A.click("[data-ow=ride-share-stop]");await c.clk.advance(300);
 ok(lang+" F3 Stop confirmed, screen Off",c.SM.row.sharing===false&&OFFRE.test(A.txt()));
 await c.release();await c.clk.advance(100);
 ok(lang+" F3 the OLD read (On, older version) did not flip the screen back to On",OFFRE.test(A.txt())&&!A.$("[data-ow=ride-share-stop]"));
 await A.unmount()});
// ---- rider map refreshes on focus / online too (not only every 6 s)
await sc("rider map triggers "+lang,{},async c=>{consent();
 const r=await c.rider();const n0=c.n("ride_driver_location_get");
 await H.act(async()=>{window.dispatchEvent(new window.Event("online"))});await c.clk.advance(100);
 await H.act(async()=>{window.dispatchEvent(new window.Event("focus"))});await c.clk.advance(100);
 ok(lang+" R rider map reads again on online and on focus ("+(c.n("ride_driver_location_get")-n0)+" new reads in 200 ms)",c.n("ride_driver_location_get")-n0>=2);
 await r.unmount()});
}
console.log(which,"pass",pass,"fail",fail,failed);process.exitCode=fail?1:0;
})();
