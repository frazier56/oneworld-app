// Train D2j: overlay on the D3e build (cec9a74a). Replaces ONLY the share core block (unresolved Stop kept across reload), the D3 nav block (monotonic age) and the public trip chunk (server age_ms).
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d2j/",PREV=process.env.PREV||"cec9a74ac16f1ee61cc282b89a89b494c47009f5",ID=process.env.ID||"20261217210000-traind2j",AT=process.env.AT||"2026-12-17T21:00:00.000Z";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,80));return s.split(a).join(b)};
const N=JSON.parse(sh("git show "+PREV+":_candidate/oneride-train-d3/names.json"));
const old=p=>sh("git show "+PREV+":_candidate/"+p),cur=p=>fs.readFileSync(R+"_candidate/"+p,"utf8");
const blk=s=>s.slice(s.indexOf("/*OWCORE-BEGIN*/"),s.indexOf("/*OWCORE-END*/"));
let rd=sh("git show "+PREV+":"+N.rd);
rd=rep(rd,blk(old("oneride-train-d2i/src/ow_share_core.js")),blk(cur("oneride-train-d2i/src/ow_share_core.js")));
rd=rep(rd,old("oneride-train-d3/src/ow_nav.js"),cur("oneride-train-d3/src/ow_nav.js"));
{const acorn=require("/tmp/tools/node_modules/acorn"),ast=acorn.parse(rd,{ecmaVersion:2022,sourceType:"module"}),seen=new Map;
for(const n of ast.body){const ds=n.type==="FunctionDeclaration"?[n.id.name]:n.type==="VariableDeclaration"?n.declarations.map(d=>d.id.name).filter(Boolean):[];for(const x of ds){if(seen.has(x))throw new Error("dup "+x);seen.set(x,1)}}}
const RD="RideDetail-"+hash(rd)+".js",tp=cur("oneride-train-d3/src/trip_page.js"),TP="TripShare-"+hash(tp)+".js";
let host=sh("git show "+PREV+":"+N.host);
host=rep(host,N.rd,RD,2);host=rep(host,N.tp,TP,1);host=rep(host,N.ID,ID);
sh("git rm -q -f -- "+N.rd+" "+N.tp);
fs.writeFileSync(R+RD,rd);fs.writeFileSync(R+TP,tp);fs.writeFileSync(R+N.host,host);fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2j/names.json",JSON.stringify({...N,rd:RD,tp:TP,ID}));console.log(JSON.stringify({RD,TP,ID}));
