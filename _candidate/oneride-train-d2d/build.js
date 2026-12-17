// Train D2d: one module-level single-flight queue per ride for location publish/stop; rider ignores out-of-order older rows.
// Reads the D2c ride chunk and host from git (9069006a); writes the new ride chunk (content-hashed), host in place, app-version.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2d/",ID="20261217000500-traind2d",AT="2026-12-17T00:05:00.000Z",BASE="9069006af596373e35935c96d8bc2523c3502074";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-9jBRZSaV.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("function OwShare({ride:e,other:i,lang:r}){"),j=s.indexOf("/* ---- D2b: driver starts the ride");
if(i<0||j<0||j<i)throw new Error("bounds");
s=s.slice(0,i)+fs.readFileSync(R+"_candidate/oneride-train-d2d/src/ow_share.js","utf8")+s.slice(j);
s=rep(s,"seq=m.useRef(0),dir=","seq=m.useRef(0),lastAt=m.useRef(0),dir=");
s=rep(s,"m.useEffect(()=>{if(!show){setLoc(null);return}\nlet dead=!1;","m.useEffect(()=>{lastAt.current=0;if(!show){setLoc(null);return}\nlet dead=!1;");
s=rep(s,"const row=Array.isArray(d)?d[0]:d;setLoc(row&&Number.isFinite(row.lat)&&Number.isFinite(row.lng)?row:null);setNow(Date.now())","const row=Array.isArray(d)?d[0]:d,okr=!!(row&&Number.isFinite(row.lat)&&Number.isFinite(row.lng)),ts=okr?Date.parse(row.updated_at):NaN;if(okr&&Number.isFinite(ts)){if(ts<lastAt.current)return;lastAt.current=ts}setLoc(okr?row:null);setNow(Date.now())");
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261216235500-traind2c",ID);
sh("git rm -q -f -- "+OLD);
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2d/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
