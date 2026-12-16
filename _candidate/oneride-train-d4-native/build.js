// Train D4 (native background location, web side). Based on D3 (32fc74ff). Reads the D3 ride chunk from git, writes a new content-hashed chunk, edits the host in place.
// Does nothing in a browser or in an installed app without the BackgroundGeolocation plugin. The native side (plugin, permissions, notice text) is in native/ and needs a new app release.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d4/",ID="20261217050000-traind4",AT="2026-12-17T05:00:00.000Z",BASE="32fc74ff9a1b1186d0c60958801c3f0ca835a960";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,100));return s.split(a).join(b)};
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const src=n=>fs.readFileSync(R+"_candidate/oneride-train-d4-native/src/"+n,"utf8");
const OLD="RideDetail-hXcJ0Yjt.js";
let rd=sh("git show "+BASE+":"+OLD);
// 1. old watch becomes the foreground path; the new owGeoWatch picks native background when the plugin is there
rd=rep(rd,"function owGeoWatch(onPos,onErr){","function owGeoWatchFg(onPos,onErr){");
rd=rep(rd,'const OWLOC_OK="ow_ride_loc_ok_v1";',src("ow_bg.js")+'const OWLOC_OK="ow_ride_loc_ok_v1",OWBG_OK="ow_ride_loc_bg_ok_v1";');
// 2. consent: in the native app with background, the driver must have seen the background disclosure once (the sheet shows again once for drivers who only accepted the old text)
rd=rep(rd,'okv=!!drv&&owLs(okK)==="1",','okv=!!drv&&owLs(okK)==="1"&&(!owBgPlugin()||owLs(OWBG_OK+":"+drv)==="1"),');
rd=rep(rd,'function yes(){owLs(okK,"1");','function yes(){owLs(okK,"1");owLs(OWBG_OK+":"+drv,"1");');
// 3. the 5-second send gate no longer drops points while the app is in the background IF the native watcher is running
rd=rep(rd,'now-lastSend.current<5e3||document.visibilityState==="hidden")return;','now-lastSend.current<5e3||document.visibilityState==="hidden"&&!owBgOn())return;');
rd=rep(rd,'setSt(x&&x.code===1?"denied":"unavail")});','setSt(x&&x.code===1?"denied":"unavail")},r);');
// 4. prominent disclosure (Google Play wording rules: says location, background, when the app is closed or not in use, lists the feature) shown BEFORE the system prompt; native app only
rd=rep(rd,'a.jsx("button",{type:"button",onClick:y,"data-ow":"ride-share-yes"','owBgPlugin()&&a.jsx("p",{"data-ow":"ride-share-bg-disclosure",className:"mt-2 rounded-xl border p-2.5 text-[13.5px] font-semibold leading-snug",children:c(r,"OneRide collects your location in the background, even when the app is closed or not in use (for example while you use Waze), only from On the way until the ride ends or is cancelled and only while sharing is on. It is used for one thing: showing {0} where you are and how far you are. A notice stays on your screen while it runs.","OneRide recopila su ubicación en segundo plano, incluso cuando la app está cerrada o no se está usando (por ejemplo mientras usa Waze), solo desde En camino hasta que el viaje termine o se cancele y solo mientras el uso compartido esté activado. Se usa para una sola cosa: mostrarle a {0} dónde está y qué tan lejos está. Mientras funciona verá un aviso en su pantalla.",[i])}),a.jsx("button",{type:"button",onClick:y,"data-ow":"ride-share-yes"');
{const acorn=require("/tmp/tools/node_modules/acorn"),ast=acorn.parse(rd,{ecmaVersion:2022,sourceType:"module"}),seen=new Map;
for(const n of ast.body){const ds=n.type==="FunctionDeclaration"?[n.id.name]:n.type==="VariableDeclaration"?n.declarations.map(d=>d.id.name).filter(Boolean):[];for(const x of ds){if(seen.has(x))throw new Error("duplicate top-level name in ride chunk: "+x);seen.set(x,1)}}}
const RD="RideDetail-"+hash(rd)+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,RD,2);host=rep(host,"20261217040000-traind3",ID);
sh("git rm -q -f -- "+OLD);
fs.writeFileSync(R+RD,rd);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d4-native/names.json",JSON.stringify({rd:RD,host:"index-WguBc3sX.js",ID}));
console.log(JSON.stringify({RD}));
