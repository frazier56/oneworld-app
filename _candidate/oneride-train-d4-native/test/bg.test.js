// D4 hostile tests: native background location. node bg.test.js <ride chunk path>
{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("../../oneride-train-d2e/test/harness"),RDC=require("/tmp/tools/node_modules/react-dom/client");
const src=H.fs.readFileSync(process.argv[2],"utf8");
const code=src.slice(src.indexOf("const OWQ_T="),src.indexOf("\nfunction et({"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const T0=1_800_000_000_000;
const ride=(x={})=>({id:"r1",status:"booked",booked_driver_id:"A",rider_id:"R",driver_on_way_at:new Date(T0).toISOString(),driver_arrived_at:null,pickup:{label:"x",lat:6.2,lng:-75.57},...x});
// cap: null (browser) | {plugin:false} native without the plugin | {plugin:true,...}
async function sc(name,{cap=null,lang="en",consent=true,bgConsent=true,hidden=false,startErr=null,stopRpcErr=false}={},fn){
  const dom=H.setup();global.localStorage=window.localStorage;
  const clk=H.clock(),un=H.installClock(clk);
  const calls=[],ops=[],webW=[];let cb=null,live=0,maxLive=0;
  Object.defineProperty(dom.window.navigator,"geolocation",{value:{watchPosition:(o,e)=>{webW.push({o,e});return webW.length-1},clearWatch(){},getCurrentPosition(){}},configurable:true});
  if(hidden)Object.defineProperty(dom.window.document,"visibilityState",{get:()=>"hidden",configurable:true});
  const plug={async start(o,f){ops.push(["start",o]);if(startErr)throw startErr;cb=f;live++;maxLive=Math.max(maxLive,live)},async stop(){ops.push(["stop"]);if(live>0)live--;cb=null}};
  if(cap){dom.window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:n=>cap.plugin&&n==="BackgroundGeolocation",Plugins:cap.plugin?{BackgroundGeolocation:plug}:{},registerPlugin:()=>plug}}
  if(consent)localStorage.setItem("ow_ride_loc_ok_v1:A","1");
  if(bgConsent)localStorage.setItem("ow_ride_loc_bg_ok_v1:A","1");
  const sv={sharing:undefined,pubs:[]};
  const OWS={rpc:(n,a)=>{calls.push([n,a]);
    if(n==="ride_share_start"){sv.sharing=true;return Promise.resolve({data:{state:"on"},error:null})}
    if(n==="ride_share_location"){if(sv.sharing!==true)return Promise.resolve({error:{message:"location sharing is off for this ride",code:"55000"}});sv.pubs.push(a.p_lat);return Promise.resolve({error:null})}
    if(n==="ride_share_stop"){if(stopRpcErr&&calls.filter(x=>x[0]==="ride_share_stop").length<2)return Promise.resolve({error:{message:"503"}});sv.sharing=false;return Promise.resolve({error:null})}
    return Promise.resolve({error:null})}};
  const names={a:H.jsx,m:H.React,t:H.t,c:H.c,OWS,OWSEND:async()=>({}),ae:p=>null,oe:(a,b)=>b,he:H.RD,me:()=>({current:null}),OWMAPS:()=>Promise.reject(new Error("nomaps")),OWTH:()=>({theme:"light"})};
  const proxy=new Proxy(names,{has:(t,k)=>k in t,get:(t,k)=>t[k]});
  const comps=new Function("env","with(env){"+code+";return{OwShare,owBgPlugin,owBgOn}}")(proxy);
  const el=document.createElement("div");document.body.appendChild(el);const root=RDC.createRoot(el);
  const c={clk,calls,ops,webW,sv,comps,el,get cb(){return cb},get live(){return live},get maxLive(){return maxLive},
   render:(p={})=>H.act(async()=>{root.render(H.React.createElement(comps.OwShare,{ride:ride(p.ride),other:"Ana",lang}))}),
   $:s=>el.querySelector(s)||document.querySelector(s),click:s=>H.act(async()=>{(el.querySelector(s)||document.querySelector(s)).click()}),
   txt:()=>el.textContent+document.body.textContent,unmount:()=>H.act(async()=>root.unmount()),
   fire:async(lat=6.2,lng=-75.57,acc=10)=>{await H.act(async()=>{cb&&cb({latitude:lat,longitude:lng,accuracy:acc,time:Date.now()})})},
   err:async e=>{await H.act(async()=>{cb&&cb(undefined,e)})},st:()=>{const e=el.querySelector("[data-ow=ride-share]");return e?e.getAttribute("data-state"):null},
   starts:()=>ops.filter(o=>o[0]==="start").length,stops:()=>ops.filter(o=>o[0]==="stop").length,n:k=>calls.filter(x=>x[0]===k).length};
  try{await fn(c)}catch(e){fail++;failed.push(name+" THREW "+String(e.stack).slice(0,300))}
  un();
}
(async()=>{
// 1. browser: nothing changes
await sc("browser path",{cap:null},async c=>{await c.render();await c.clk.advance(100);
 ok("web watch used",c.webW.length===1&&c.ops.length===0);
 ok("no native plugin",c.comps.owBgPlugin()===null);
 c.webW[0].o({coords:{latitude:6.2,longitude:-75.57,accuracy:9}});await c.clk.advance(50);ok("web publishes",c.n("ride_share_location")===1)});
await sc("browser hidden still drops",{cap:null,hidden:!0},async c=>{await c.render();await c.clk.advance(100);
 c.webW[0]&&c.webW[0].o({coords:{latitude:6.2,longitude:-75.57,accuracy:9}});await c.clk.advance(50);ok("hidden browser tab publishes nothing",c.n("ride_share_location")===0)});
// 2. native app from before this release (no plugin): old behaviour
await sc("native without plugin",{cap:{plugin:!1}},async c=>{await c.render();await c.clk.advance(100);
 ok("falls back to the web watch",c.webW.length===1&&c.ops.length===0&&c.comps.owBgPlugin()===null)});
// 3. native with plugin
for(const lang of["en","co"])await sc("native bg "+lang,{cap:{plugin:!0},lang},async c=>{await c.render();await c.clk.advance(100);
 ok(lang+" bg started once, web watch not used",c.starts()===1&&c.webW.length===0);
 const o=c.ops[0][1];ok(lang+" start options: permissions asked by plugin, fresh only, 5 s",o.requestPermissions===!0&&o.stale===!1&&o.minIntervalMs===5e3);
 ok(lang+" notice text in "+lang,lang==="en"?/sharing your location/.test(o.backgroundTitle)&&/Only during this ride/.test(o.backgroundMessage):/compartiendo su ubicación/.test(o.backgroundTitle)&&/Solo durante este viaje/.test(o.backgroundMessage));
 await c.fire(6.21);await c.clk.advance(50);ok(lang+" point published",c.sv.pubs.length===1&&c.sv.pubs[0]===6.21);
 await c.fire(6.22);ok(lang+" 5 s throttle holds",c.n("ride_share_location")===1);
 await c.clk.advance(5200);await c.fire(6.23);await c.clk.advance(50);ok(lang+" next point after 5 s",c.n("ride_share_location")===2)});
// 4. THE point of D4: app in the background (document hidden) keeps publishing with the plugin
await sc("hidden + plugin publishes",{cap:{plugin:!0},hidden:!0},async c=>{await c.render();await c.clk.advance(100);
 ok("owBgOn true",c.comps.owBgOn()===!0);
 await c.fire(6.3);await c.clk.advance(50);ok("published while hidden",c.sv.pubs.length===1)});
// 5. disclosure before the system prompt, per driver, once
for(const lang of["en","co"])await sc("disclosure "+lang,{cap:{plugin:!0},lang,consent:!1,bgConsent:!1},async c=>{await c.render();await c.clk.advance(100);
 const d=c.$("[data-ow=ride-share-bg-disclosure]");ok(lang+" disclosure shown",!!d);
 const x=d?d.textContent:"";
 ok(lang+" says location + background + closed/not in use + feature",lang==="en"?/location/.test(x)&&/in the background/.test(x)&&/closed or not in use/.test(x)&&/showing Ana where you are/.test(x):/ubicación/.test(x)&&/segundo plano/.test(x)&&/cerrada o no se está usando/.test(x)&&/Ana/.test(x));
 ok(lang+" NOTHING started before Yes (no system prompt yet)",c.starts()===0&&c.n("ride_share_start")===0);
 await c.click("[data-ow=ride-share-no]");await c.clk.advance(100);ok(lang+" No: still nothing started",c.starts()===0&&c.n("ride_share_start")===0);
 await c.click("[data-ow=ride-share-again]");await c.clk.advance(100);ok(lang+" Share again shows the disclosure again",!!c.$("[data-ow=ride-share-bg-disclosure]"));
 await c.click("[data-ow=ride-share-yes]");await c.clk.advance(200);ok(lang+" Yes: server start + plugin start",c.n("ride_share_start")===1&&c.starts()===1);
 ok(lang+" both consents stored",localStorage.getItem("ow_ride_loc_ok_v1:A")==="1"&&localStorage.getItem("ow_ride_loc_bg_ok_v1:A")==="1")});
await sc("browser: no bg disclosure",{cap:null,consent:!1,bgConsent:!1},async c=>{await c.render();await c.clk.advance(100);ok("sheet shows without the background paragraph",!!c.$("[data-ow=ride-share-sheet]")&&!c.$("[data-ow=ride-share-bg-disclosure]"))});
await sc("old web consent in native app re-asks once",{cap:{plugin:!0},consent:!0,bgConsent:!1},async c=>{await c.render();await c.clk.advance(100);
 ok("sheet with disclosure, nothing started",!!c.$("[data-ow=ride-share-bg-disclosure]")&&c.starts()===0)});
await sc("old web consent in browser stays on",{cap:null,consent:!0,bgConsent:!1},async c=>{await c.render();await c.clk.advance(100);ok("no sheet, web watch live",!c.$("[data-ow=ride-share-sheet]")&&c.webW.length===1)});
// 6. Stop
await sc("stop sharing",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);await c.fire(6.2);await c.clk.advance(50);
 await c.click("[data-ow=ride-share-stop]");await c.clk.advance(300);
 ok("plugin stopped",c.stops()>=1&&c.live===0);ok("server stop sent",c.n("ride_share_stop")===1);
 const n=c.n("ride_share_location");await c.fire(6.4);await c.clk.advance(6000);ok("late callback after Stop publishes nothing",c.n("ride_share_location")===n);
 ok("owBgOn false",c.comps.owBgOn()===!1)});
await sc("stop survives a failed stop request",{cap:{plugin:!0},stopRpcErr:!0},async c=>{await c.render();await c.clk.advance(100);
 await c.click("[data-ow=ride-share-stop]");await c.clk.advance(100);ok("location already off in the plugin even while server stop retries",c.live===0);
 await c.clk.advance(5000);ok("stop eventually lands",c.sv.sharing===!1)});
// 7. ride ends / cancel
await sc("ride completes",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);ok("live",c.live===1);
 await c.render({ride:{status:"completed"}});await c.clk.advance(300);ok("plugin stopped when the ride ends",c.live===0&&c.n("ride_share_stop")===1)});
await sc("unmount",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);await c.unmount();await c.clk.advance(100);ok("plugin stopped on unmount",c.live===0)});
// 8. errors
await sc("permission denied in callback",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);await c.err({code:"NOT_AUTHORIZED",message:"x"});await c.clk.advance(50);
 ok("shows denied, nothing published",c.st()==="denied"&&c.n("ride_share_location")===0)});
await sc("permission denied at start",{cap:{plugin:!0},startErr:Object.assign(new Error("denied"),{code:"NOT_AUTHORIZED"})},async c=>{await c.render();await c.clk.advance(200);
 ok("denied, no web fallback loop",c.st()==="denied"&&c.webW.length===0&&c.starts()===1)});
await sc("plugin broken -> web fallback",{cap:{plugin:!0},startErr:new Error("UNIMPLEMENTED")},async c=>{await c.render();await c.clk.advance(200);
 ok("web watch takes over",c.webW.length===1);
 c.webW[0].o({coords:{latitude:6.2,longitude:-75.57,accuracy:9}});await c.clk.advance(50);ok("still publishes",c.n("ride_share_location")===1);
 await c.unmount();await c.clk.advance(100)});
await sc("bad points ignored",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);
 await c.fire(NaN,2);await c.fire(91,0);await c.fire(0,181);await c.fire(null,null);await c.clk.advance(50);ok("nothing published",c.n("ride_share_location")===0);
 await c.fire(6.2,-75.5);await c.clk.advance(50);ok("good point goes",c.n("ride_share_location")===1)});
await sc("server says off",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);c.sv.sharing=!1;await c.fire(6.2);await c.clk.advance(300);
 ok("refusal turns the phone Off and the plugin stops",c.live===0&&/not sharing/i.test(c.txt()))});
// 9. re-run ordering: Stop then Share again must end with exactly one live watcher, start/stop in order
await sc("stop then share again",{cap:{plugin:!0}},async c=>{await c.render();await c.clk.advance(100);
 await c.click("[data-ow=ride-share-stop]");await c.clk.advance(300);await c.click("[data-ow=ride-share-again]");await c.clk.advance(300);
 ok("one live watcher, never two",c.live===1&&c.maxLive===1);
 ok("order start,stop,start",JSON.stringify(c.ops.map(o=>o[0]))===JSON.stringify(["start","stop","start"]));
 await c.fire(6.5);await c.clk.advance(50);ok("new watcher publishes",c.sv.pubs.includes(6.5))});
console.log("D4 bg pass",pass,"fail",fail,JSON.stringify(failed));process.exit(fail?1:0)})();
