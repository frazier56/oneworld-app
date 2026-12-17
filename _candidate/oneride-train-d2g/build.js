// Train D2g: versioned sharing state machine. Reads the D2f chunk + host from git (bebbd167) and writes the D2g chunk, host and app-version.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2g/",ID="20261217120000-traind2g",AT="2026-12-17T12:00:00.000Z",BASE="bebbd167d09b808df4f7bb0283c8269be0f727ce";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const OLD="RideDetail-8xR8w93B.js";
let s=sh("git show "+BASE+":"+OLD);
const i=s.indexOf("/* ---- D2f: every sharing interval has a SESSION id"),j=s.indexOf("/* ---- D2b: driver starts the ride");
if(i<0||j<0||j<i)throw new Error("bounds");
const D=R+"_candidate/oneride-train-d2g/src/";
s=s.slice(0,i)+fs.readFileSync(D+"ow_share_core.js","utf8")+fs.readFileSync(D+"ow_share_ui.js","utf8")+s.slice(j);
// a fix carries the time the phone acquired it (the position's own timestamp; now if the plugin gives none)
s=rep(s,"acc:Number.isFinite(p.coords.accuracy)?p.coords.accuracy:null}:null}","acc:Number.isFinite(p.coords.accuracy)?p.coords.accuracy:null,ts:Number.isFinite(p.timestamp)?p.timestamp:Date.now()}:null}");
// rider: ignore any reply older (lower version) than one already applied; a row with no point still carries the version
s=rep(s,"seq=m.useRef(0),lastAt=m.useRef(0),","seq=m.useRef(0),lastAt=m.useRef(0),ver=m.useRef({ver:0}),");
s=rep(s,"m.useEffect(()=>{lastAt.current=0;if(!show){setLoc(null);return}","m.useEffect(()=>{lastAt.current=0;ver.current={ver:0};if(!show){setLoc(null);return}");
s=rep(s,"const row=Array.isArray(d)?d[0]:d,okr=","const row=Array.isArray(d)?d[0]:d,okr0=owRdAccept(ver.current,row);if(!okr0)return;const okr=");
const h8=cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x"),NEW="RideDetail-"+h8+".js";
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD,NEW,2);host=rep(host,"20261217060000-traind2f",ID);
try{sh("git rm -q -f -- "+OLD)}catch{}
fs.writeFileSync(R+NEW,s);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2g/names.json",JSON.stringify({ride:NEW,host:"index-WguBc3sX.js",ID}));
console.log(NEW);
