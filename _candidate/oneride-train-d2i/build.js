// Train D2i: on top of D2h (a91b74d3). Replaces the core block and patches the OwShare / OwLiveMap UI text. Writes the D2i chunk, host and app-version.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2i/",ID="20261217180000-traind2i",AT="2026-12-17T18:00:00.000Z",BASE="a91b74d302c06e26388b5f9b04f33c08d59d5383";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-8YxQzrKs.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("/*OWCORE-BEGIN*/"),j=s.indexOf("/*OWCORE-END*/");
if(i<0||j<0||j<i)throw new Error("bounds");
const core=fs.readFileSync(R+"_candidate/oneride-train-d2i/src/ow_share_core.js","utf8").replace(/\n$/,"");
s=s.slice(0,i)+core+"\n"+s.slice(j+"/*OWCORE-END*/".length).replace(/^\n/,"");
// ---- D2i UI patches (outside the core block) ----
// 1. the stored pending Stop is dropped at once, in the FIRST render (so "Stopping…" never flashes), and never re-sent: the mount effect no longer calls owShRetry
s=rep(s,"owSh(id).drv=drv;\nconst okv=","owSh(id).drv=drv;owShBoot(id);\nconst okv=");
s=rep(s,'m.useEffect(()=>{lastSend.current=0;shown.current=!1;bump();if(owLs(stopK)==="1")owShRetry(id)},[id,drv]);',
 'm.useEffect(()=>{lastSend.current=0;shown.current=!1;bump();if(drv)owShRead(id)},[id,drv]);\n/* D2i: the screen follows the server: read on load (above), on focus / visible / online, and every 5 s while the page is open. No tap needed. */\nm.useEffect(()=>{if(!drv)return;const poke=()=>{owShPoke(id)},vis=()=>{document.visibilityState==="visible"&&poke()},iv=setInterval(()=>{document.visibilityState!=="hidden"&&poke()},5e3);document.addEventListener("visibilitychange",vis);window.addEventListener("focus",poke);window.addEventListener("online",poke);return()=>{clearInterval(iv);document.removeEventListener("visibilitychange",vis);window.removeEventListener("focus",poke);window.removeEventListener("online",poke)}},[id,drv]);');
// 2. the rider map also refreshes on focus and when the phone comes back online
s=rep(s,'document.addEventListener("visibilitychange",vis);\nreturn()=>{dead=!0;clearInterval(iv);document.removeEventListener("visibilitychange",vis)}','document.addEventListener("visibilitychange",vis);window.addEventListener("focus",vis);window.addEventListener("online",vis);\nreturn()=>{dead=!0;clearInterval(iv);document.removeEventListener("visibilitychange",vis);window.removeEventListener("focus",vis);window.removeEventListener("online",vis)}');
// the core in the file ends with /*OWCORE-END*/ itself
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261217160000-traind2h",ID);
try{sh("git rm -q -f -- "+OLD)}catch{}
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2i/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
