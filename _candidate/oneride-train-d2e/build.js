// Train D2e: location sharing enforced on the server (ride_location_sharing); rider ages the point by a self-running clock + server_now.
// Reads the D2d ride chunk and host from git (f7da0ed4); writes the new ride chunk (content-hashed), host in place, app-version.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2e/",ID="20261217030000-traind2e",AT="2026-12-17T03:00:00.000Z",BASE="f7da0ed4c674fcfd24a0242059bd632288a3aa8b";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-14woBlim.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("/* ---- D2d: ONE module-level single-flight queue"),j=s.indexOf("/* ---- D2b: driver starts the ride");
if(i<0||j<0||j<i)throw new Error("bounds");
s=s.slice(0,i)+fs.readFileSync(R+"_candidate/oneride-train-d2e/src/ow_share.js","utf8")+s.slice(j);
// rider: self-running clock, server clock offset, hide the point when it is too old
s=rep(s,"[loc,setLoc]=m.useState(null),","[loc0,setLoc]=m.useState(null),");
s=rep(s,"seq=m.useRef(0),lastAt=m.useRef(0),dir=","seq=m.useRef(0),lastAt=m.useRef(0),skew=m.useRef(0),dir=");
s=rep(s,"ts=okr?Date.parse(row.updated_at):NaN;if(okr&&Number.isFinite(ts)){","ts=okr?Date.parse(row.updated_at):NaN,sn=okr?Date.parse(row.server_now):NaN;if(Number.isFinite(sn))skew.current=sn-Date.now();if(okr&&Number.isFinite(ts)){");
s=rep(s,"const ageS=loc&&loc.updated_at?Math.max(0,(now-Date.parse(loc.updated_at))/1e3):null,stale=ageS!=null&&ageS>90,\nlat=",
"m.useEffect(()=>{if(!show)return;const iv=setInterval(()=>setNow(Date.now()),5e3);return()=>clearInterval(iv)},[show]);\nconst ts0=loc0?Date.parse(loc0.updated_at):NaN,age0=loc0?(Number.isFinite(ts0)?Math.max(0,(now+skew.current-ts0)/1e3):1e9):null,gone=age0!=null&&age0>300,loc=gone?null:loc0,ageS=gone?null:age0,stale=ageS!=null&&ageS>90,\nlat=");
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261217000500-traind2d",ID);
sh("git rm -q -f -- "+OLD);
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2e/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
