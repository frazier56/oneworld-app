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
  const sv={loc:null,sharing:undefined,sess:null,seq:0,log:[]};const newSess=()=>"S"+(++sv.seq);
  const geo={watchPosition:(ok,er)=>{watchers.push({ok,er});return watchers.length-1},clearWatch:i=>{cleared[i]=1},getCurrentPosition:()=>{}};
  Object.defineProperty(dom.window.navigator,"geolocation",{value:geo,configurable:true});
  const ctx={hold:false,calls,held,sv,watchers,clk,getFn:null,startErr:()=>false,stopErr:()=>false};
  // the server: same rules as the SQL when NEW; the old server has no sharing switch
  const arrive=(n,a)=>{
    if(n==="ride_share_start"){
      if(sv.sharing===undefined||(opt.otherPhoneStopped&&sv.sharing!==true)){sv.sharing=opt.otherPhoneStopped?false:true;sv.sess=sv.sharing?newSess():null;sv.log.push(opt.otherPhoneStopped?"start-off":"start");return{data:{state:sv.sharing?"on":"off",...(SESS?{session:sv.sess}:{})},error:null}}
      if(sv.sharing===false&&a.p_force){sv.sharing=true;if(SESS){sv.sess=newSess();sv.loc=null}sv.log.push("start!");return{data:{state:"on",...(SESS?{session:sv.sess}:{})},error:null}}
      return{data:{state:sv.sharing?"on":"off",...(SESS&&sv.sharing?{session:sv.sess}:{})},error:null}}
    if(n==="ride_share_location"){if(sv.sharing!==true){sv.log.push("pub-refused");return{error:{message:"location sharing is off for this ride",code:"55000"}}}
      if(SESS&&(a.p_session==null||a.p_session!==sv.sess)){sv.log.push("pub-stale");return{error:{message:"sharing session is stale",code:"55000"}}}
      sv.loc={lat:a.p_lat,at:clk.now(),sess:a.p_session};sv.log.push("pub");return{error:null}}
    if(n==="ride_share_stop"){sv.sharing=false;sv.sess=null;sv.loc=null;sv.log.push("stop");return{error:null}}
    if(n==="ride_driver_location_get"){const on=sv.sharing===true&&(!SESS||(sv.loc&&sv.loc.sess===sv.sess));return{data:on&&sv.loc?[{lat:sv.loc.lat,lng:-75.57,updated_at:new Date(sv.loc.at).toISOString(),eta_min:9,server_now:new Date(clk.now()).toISOString()}]:[],error:null}}
    return{error:null}};
  const OWS={rpc:(n,a)=>{calls.push([n,a]);
    if(n==="ride_share_location"&&ctx.hold)return new Promise(r=>held.push(()=>r(arrive(n,a))));
    if(n==="ride_share_start"&&ctx.startErr(calls.filter(x=>x[0]==="ride_share_start").length))return Promise.resolve({error:{message:"503"}});
    if(n==="ride_share_stop"&&ctx.stopErr(calls.filter(x=>x[0]==="ride_share_stop").length))return Promise.resolve({error:{message:"503"}});
    if(n==="ride_driver_location_get"&&ctx.getFn)return Promise.resolve(ctx.getFn());
    return Promise.resolve(arrive(n,a))}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:(p)=>H.React.createElement("a",{href:p.to},p.children),oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.reject(new Error("nomaps")),OWTH:()=>({theme:"light"})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  let nTab=0;
  // each call is a separate "tab": its own module state (queue), same storage and same server
  ctx.tab=()=>{const comps=new Function("env","with(env){"+code+";return{OwShare,OwLiveMap}}")(proxy);const el=document.createElement("div");el.id="tab"+(++nTab);document.body.appendChild(el);const root=RDC.createRoot(el);
    const tb={el,$:s=>el.querySelector(s),txt:()=>el.textContent,render:(C,p)=>H.act(async()=>{root.render(H.React.createElement(C==="live"?comps.OwLiveMap:comps.OwShare,p))}),unmount:()=>H.act(async()=>root.unmount()),click:s=>H.act(async()=>{el.querySelector(s).click()}),state:()=>{const e=el.querySelector("[data-ow=ride-share]");return e?e.getAttribute("data-state"):null}};return tb};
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
(async()=>{
// A. Max trace 1: two tabs. Tab A publish is in flight, tab B taps Stop (200, shows Off), A's late request lands: the rider must NOT see the dot.
for(const lang of["en","co"])
await sc("two-tab late commit "+lang,{},async c=>{consent();
 const A=c.tab(),B=c.tab();await A.render("share",P(lang));await B.render("share",P(lang));await c.clk.advance(50);
 c.hold=true;await c.fire(0);await c.clk.advance(20);ok(lang+" A publish is in flight ("+c.held.length+")",c.held.length===1);
 await B.click("[data-ow=ride-share-stop]");await c.clk.advance(300);
 ok(lang+" B stop reached the server",c.sv.log.includes("stop"));ok(lang+" B shows Off",/You're not sharing|No está compartiendo/.test(B.txt()));
 await c.release();await c.clk.advance(300);
 const r=await c.rider();
 ok(lang+" rider sees NO dot after A's late commit (server log "+c.sv.log.join()+")",c.sv.loc===null&&!c.dot(r));
 await c.clk.advance(7000);ok(lang+" rider still no dot after next poll",!c.dot(r));
 await r.unmount();await A.unmount();await B.unmount()});
// B. Max trace 2: A has a live watch and nothing in flight; B taps Stop; a NEW GPS fix reaches A 129 ms later.
await sc("new GPS after Stop",{},async c=>{consent();
 const A=c.tab(),B=c.tab();await A.render("share",P("en"));await B.render("share",P("en"));await c.clk.advance(50);
 await c.fire(0);await c.clk.advance(6000);
 await B.click("[data-ow=ride-share-stop]");await c.clk.advance(100);
 await c.clk.advance(29);await c.fire(0,[6.3,-75.6]).catch(()=>{});await c.clk.advance(300);
 const r=await c.rider();
 ok("rider does not see the dot move after Stop (log "+c.sv.log.join()+")",c.sv.loc===null&&!c.dot(r));
 if(NEW){ok("A learns the server said off: shows Off",A.state()==="off");ok("A cleared its watch",c.live()<=1)}
 await r.unmount();await A.unmount();await B.unmount()});
// C. Max trace 3: rider age never freezes. Accepted fresh point, then 503s / older rows; after 121 s it must not say live; after 5 min it is hidden.
for(const kind of["503","older"])
await sc("rider age "+kind,{},async c=>{let k=0;const at0=T0;
 c.getFn=()=>{k++;if(k===1)return{data:[{lat:6.2,lng:-75.57,updated_at:new Date(c.clk.now()).toISOString(),eta_min:9,server_now:new Date(c.clk.now()).toISOString()}],error:null};
  return kind==="503"?{data:null,error:{message:"503"}}:{data:[{lat:6.2,lng:-75.57,updated_at:new Date(at0-30000).toISOString(),eta_min:9,server_now:new Date(c.clk.now()).toISOString()}],error:null}};
 const r=c.tab();await r.render("live",P("en"));await c.clk.advance(50);
 ok(kind+" first fresh point is live",/9 min away/.test(r.txt()));
 await c.clk.advance(121000);
 ok(kind+" 121 s old point is NOT live (text: "+r.txt().slice(0,60)+")",!/min away/.test(r.txt())&&/last updated/.test(r.txt()));
 await c.clk.advance(200000);
 ok(kind+" after 5 min the point is hidden (text: "+r.txt().slice(0,60)+")",/once their location is shared/.test(r.txt()));
 await r.unmount()});
// C2. phone clock wrong by +10 min: age is measured by the server clock
await sc("rider age uses server clock",{newOnly:true},async c=>{c.getFn=()=>({data:[{lat:6.2,lng:-75.57,updated_at:new Date(T0-1000).toISOString(),eta_min:9,server_now:new Date(T0).toISOString()}],error:null});
 const r=c.tab();await r.render("live",P("en"));await c.clk.advance(50);ok("fresh by server clock is live even if the phone clock differs",/9 min away/.test(r.txt()));await r.unmount()});
// D. Max trace 4: ride ends while an already-sent publish is held: the Stop must go out at once, before and without waiting for it.
for(const st of["completed","cancelled"])
await sc("terminal with held publish "+st,{},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 c.hold=true;await c.fire(0);await c.clk.advance(20);
 await A.render("share",{ride:ride({status:st}),other:"Ana",lang:"en"});await c.clk.advance(100);
 ok(st+": Stop request sent while the publish is still held ("+c.n("ride_share_stop")+")",c.n("ride_share_stop")>=1);
 ok(st+": watch cleared",c.live()===0);
 await c.release();await c.clk.advance(300);
 const r=await c.rider();ok(st+": rider sees no dot at the end (log "+c.sv.log.join()+")",c.sv.loc===null&&!c.dot(r));await r.unmount();await A.unmount()});
await sc("terminal, nothing in flight",{},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);await c.fire(0);await c.clk.advance(50);
 await A.render("share",{ride:ride({status:"completed"}),other:"Ana",lang:"en"});await c.clk.advance(100);ok("stop sent on terminal",c.n("ride_share_stop")===1&&c.sv.loc===null);await A.unmount()});
// E. the rest of the D2e behaviour (server switch)
await sc("start then publish",{newOnly:true},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 ok("one start, forced=false",c.n("ride_share_start")===1&&c.calls.find(x=>x[0]==="ride_share_start")[1].p_force===false);
 ok("no publish before start answered",c.n("ride_share_location")===0);await c.fire(0);await c.clk.advance(50);ok("publish after start, live",c.sv.loc&&A.state()==="live");await A.unmount()});
await sc("no consent: nothing starts; Yes starts forced",{newOnly:true},async c=>{const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 ok("sheet shown, no start yet",c.n("ride_share_start")===0&&!!document.querySelector("[data-ow=ride-share-sheet]"));
 const yes=document.querySelector("[data-ow=ride-share-yes]");ok("has Yes button",!!yes);
 if(yes){await H.act(async()=>{yes.click()});await c.clk.advance(50);ok("forced start sent",c.calls.some(x=>x[0]==="ride_share_start"&&x[1].p_force===true));ok("watching",c.live()>=1)}await A.unmount()});
await sc("No: nothing is sent",{newOnly:true},async c=>{const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 const no=document.querySelector("[data-ow=ride-share-no]");ok("sheet has Not now",!!no);if(no){await H.act(async()=>{no.click()});await c.clk.advance(50)}
 ok("no start, no publish",c.n("ride_share_start")===0&&c.n("ride_share_location")===0);await A.unmount()});
await sc("remount after Stop does not revive",{newOnly:true},async c=>{consent();let A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);await A.click("[data-ow=ride-share-stop]");await c.clk.advance(200);await A.unmount();
 A=c.tab();await A.render("share",P("en"));await c.clk.advance(500);ok("still off, no new start",A.state()==="off"&&c.n("ride_share_start")===1&&c.sv.sharing===false);
 localStorage.removeItem("ow_ride_loc_off_r1");const B=c.tab();await B.render("share",P("en"));await c.clk.advance(500);
 ok("even with the phone flag lost, the server keeps it off and the phone shows Off",B.state()==="off"&&c.sv.sharing===false&&c.sv.loc===null);await B.unmount();await A.unmount()});
await sc("stopped on another phone",{newOnly:true,otherPhoneStopped:true},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(300);
 ok("shows Off, no watch, no publish",A.state()==="off"&&c.n("ride_share_location")===0&&c.live()===0);await A.unmount()});
await sc("share again after Stop (forced)",{newOnly:true},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);await A.click("[data-ow=ride-share-stop]");await c.clk.advance(200);
 await A.click("[data-ow=ride-share-again]");await c.clk.advance(100);ok("forced start",c.calls.some(x=>x[0]==="ride_share_start"&&x[1].p_force===true)&&c.sv.sharing===true);
 await c.fire(c.watchers.length-1,[6.25,-75.6]);await c.clk.advance(100);ok("publish works again",c.sv.loc&&c.sv.loc.lat===6.25);await A.unmount()});
await sc("start 503 retries, never claims sharing",{newOnly:true},async c=>{c.startErr=n=>n<=2;consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(100);
 ok("retry state, nothing published, not 'can see where you are'",A.state()==="retry"&&c.n("ride_share_location")===0&&!/can see where you are/.test(A.txt()));
 await c.clk.advance(9000);ok("started after retries",c.sv.sharing===true&&c.n("ride_share_start")>=3);await c.fire(0);await c.clk.advance(50);ok("then publishes",!!c.sv.loc);await A.unmount()});
await sc("Stop does not wait for a held publish, and Stop 503 retries",{newOnly:true,},async c=>{consent();c.stopErr=n=>n<=1;const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);c.hold=true;await c.fire(0);await c.clk.advance(20);
 await A.click("[data-ow=ride-share-stop]");await c.clk.advance(100);ok("stop sent immediately",c.n("ride_share_stop")>=1);await c.clk.advance(5000);ok("retried",c.n("ride_share_stop")>=2&&c.sv.sharing===false);
 await c.release();ok("late publish refused, no point",c.sv.loc===null&&c.sv.log.includes("pub-refused"));await A.unmount()});
await sc("double Stop tap = one stop; hidden tab publishes nothing",{newOnly:true},async c=>{consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});await c.fire(0);await c.clk.advance(6000);ok("hidden: no publish",c.n("ride_share_location")===0);
 Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});
 const b=A.$("[data-ow=ride-share-stop]");await H.act(async()=>{b.click();b.click()});await c.clk.advance(200);ok("one stop request",c.n("ride_share_stop")===1);await A.unmount()});
await sc("Spanish Off text",{newOnly:true},async c=>{consent();const A=c.tab();await A.render("share",P("co"));await c.clk.advance(50);await A.click("[data-ow=ride-share-stop]");await c.clk.advance(200);
 ok("Spanish Off",/No está compartiendo/.test(A.txt()));await A.unmount()});

// F. D2f. Max's exact trace: A's publish is HELD, B confirms Stop, driver explicitly taps Share again, THEN the old request is released.
for(const lang of["en","co"])
await sc("Max trace: held publish, Stop, Share again, release "+lang,{},async c=>{consent();
 const A=c.tab(),B=c.tab();await A.render("share",P(lang));await B.render("share",P(lang));await c.clk.advance(50);
 await c.fire(0);await c.clk.advance(6000);                       // an earlier point is accepted
 c.hold=true;await c.fire(0,[9.9,-70]);await c.clk.advance(20);ok(lang+" A publish held ("+c.held.length+")",c.held.length===1);
 c.hold=false;
 await B.click("[data-ow=ride-share-stop]");await c.clk.advance(300);ok(lang+" Stop confirmed",c.sv.sharing===false);
 const r=await c.rider();ok(lang+" rider dot clears",c.sv.loc===null&&!c.dot(r));
 await B.click("[data-ow=ride-share-again]");await c.clk.advance(200);ok(lang+" driver shared again",c.sv.sharing===true);
 await c.release();await c.clk.advance(300);
 ok(lang+" old request must not write a point (log "+c.sv.log.join()+")",c.sv.loc===null);
 await c.clk.advance(6500);ok(lang+" rider still does not redraw the old point",!c.dot(r)||(c.sv.loc&&c.sv.loc.lat!==9.9));
 // the new interval works from the tab that did Share again
 await c.fire(c.watchers.length-1,[6.4,-75.6]);await c.clk.advance(100);ok(lang+" new interval publishes (log "+c.sv.log.join()+")",c.sv.loc&&c.sv.loc.lat===6.4);
 await r.unmount();await A.unmount();await B.unmount()});
// G. A tab that holds the old session learns the new one (no second Stop, no stuck state) and keeps working; its stale publish is discarded.
await sc("stale tab adopts the newer session",{newOnly:true,sessOnly:true},async c=>{if(!SESS)return;consent();
 const A=c.tab(),B=c.tab();await A.render("share",P("en"));await B.render("share",P("en"));await c.clk.advance(50);
 await B.click("[data-ow=ride-share-stop]");await c.clk.advance(300);await B.click("[data-ow=ride-share-again]");await c.clk.advance(200);
 const sess2=c.sv.sess;
 await c.fire(0,[6.31,-75.6]);await c.clk.advance(300);
 ok("A's stale publish was refused, not stored (log "+c.sv.log.join()+")",c.sv.log.includes("pub-stale")&&(c.sv.loc===null||c.sv.loc.sess===sess2));
 ok("A re-read the server and adopted the current session (start calls "+c.n("ride_share_start")+")",c.calls.filter(x=>x[0]==="ride_share_start").length>=3);
 await c.clk.advance(6000);ok("A dropped its old watch and made a new one",c.watchers.length>=3);await c.fire(c.watchers.length-1,[6.32,-75.6]);await c.clk.advance(300);
 ok("A publishes again with the current session",c.sv.loc&&c.sv.loc.sess===sess2&&c.sv.loc.lat===6.32);
 await A.unmount();await B.unmount()});
// H. stop invalidates: a publish sent with the session after Stop is refused even without any Share again
await sc("stale session after Stop only",{sessOnly:true},async c=>{if(!SESS)return;consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);
 c.hold=true;await c.fire(0);await c.clk.advance(20);c.hold=false;await A.click("[data-ow=ride-share-stop]");await c.clk.advance(300);await c.release();
 ok("no point, sharing off",c.sv.loc===null&&c.sv.sharing===false&&c.sv.sess===null);await A.unmount()});
// I. publish always carries a session; start is idempotent for the session while on
await sc("publish carries the session",{sessOnly:true},async c=>{if(!SESS)return;consent();const A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);await c.fire(0);await c.clk.advance(100);
 const p=c.calls.find(x=>x[0]==="ride_share_location");ok("p_session present and equals the server's",!!p&&p[1].p_session===c.sv.sess&&!!c.sv.sess);await A.unmount()});
// J. remount re-reads the session from the server and keeps publishing with it
await sc("remount keeps the session",{sessOnly:true},async c=>{if(!SESS)return;consent();let A=c.tab();await A.render("share",P("en"));await c.clk.advance(50);const s1=c.sv.sess;await A.unmount();
 A=c.tab();await A.render("share",P("en"));await c.clk.advance(100);await c.fire(c.watchers.length-1);await c.clk.advance(100);
 ok("same session after remount, publish accepted",c.sv.sess===s1&&c.sv.loc&&c.sv.loc.sess===s1);await A.unmount()});
console.log(which,"pass",pass,"fail",fail,failed);
})();
