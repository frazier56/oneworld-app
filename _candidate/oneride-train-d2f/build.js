// Train D2f: per-interval sharing session (publish carries the session id the server issued). Reads the D2e chunk + host from git (a4117625).
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2f/repo/",ID="20261217060000-traind2f",AT="2026-12-17T06:00:00.000Z",BASE="a4117625a6340a233d116aaa27239b30e589e203";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-IvR7AE5C.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("/* ---- D2e: sharing is ENFORCED ON THE SERVER"),j=s.indexOf("/* ---- D2b: driver starts the ride");
if(i<0||j<0||j<i)throw new Error("bounds");
s=s.slice(0,i)+fs.readFileSync(R+"_candidate/oneride-train-d2f/src/ow_share.js","utf8")+s.slice(j);
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261217030000-traind2e",ID);
sh("git rm -q -f -- "+OLD);
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2f/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
