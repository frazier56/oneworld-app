// Train D2h: sharing ordered by the server. Reads the D2g chunk + host from git (0a433be9) and writes the D2h chunk, host and app-version.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2h/",ID="20261217160000-traind2h",AT="2026-12-17T16:00:00.000Z",BASE="0a433be91a36f1b5d11e30f97830c458671b3719";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-UedwLjl7.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("/*OWCORE-BEGIN*/"),j=s.indexOf("/*OWCORE-END*/");
if(i<0||j<0||j<i)throw new Error("bounds");
const core=fs.readFileSync(R+"_candidate/oneride-train-d2h/src/ow_share_core.js","utf8").replace(/\n$/,"");
s=s.slice(0,i)+core+"\n"+s.slice(j+"/*OWCORE-END*/".length).replace(/^\n/,"");
// the core in the file ends with /*OWCORE-END*/ itself
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261217120000-traind2g",ID);
try{sh("git rm -q -f -- "+OLD)}catch{}
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2h/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
