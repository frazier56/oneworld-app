// Train D2c finalize: content-hash names for the changed chunks (cascade to importers), host written IN PLACE as index-WguBc3sX.js
// (the file name every cached shim and the Update refresh already know), shim restored to main's, app-version.json bumped.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R="/tmp/d2c/",W=R+"work/",ID="20261216235500-traind2c",AT="2026-12-16T23:55:00.000Z";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const N=JSON.parse(fs.readFileSync(R+"_candidate/oneride-train-d2b/names.json","utf8")).nw;
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const keys=Object.keys(N);const cont={};for(const k of keys)cont[k]=fs.readFileSync(W+k+".js","utf8");
const base=f=>f.replace(/-[^-]+\.js$/,"");
const cur={};for(const k of keys)cur[k]=N[k]; // current name per key (starts as D2b name)
for(let pass=0;pass<12;pass++){let changed=false;
 for(const k of keys){let c=cont[k];for(const d of keys)if(d!==k)c=c.split(N[d]).join(cur[d]);cont[k]=c;}
 // N[d] is the original D2b name; replace chain is by original name so replaced text may contain new names already: fine
 for(const k of keys){const n=base(N[k])+"-"+hash(cont[k])+".js";if(n!==cur[k]){cur[k]=n;changed=true}}
 if(!changed)break;if(pass===11)throw new Error("no fixed point")}
// verify no stale D2b names left in any chunk
for(const k of keys)for(const d of keys)if(d!==k&&cont[k].includes(N[d])&&N[d]!==cur[d])throw new Error("stale "+N[d]+" in "+k);
let host=fs.readFileSync(W+"host.js","utf8");
for(const k of keys){const c=host.split(N[k]).length-1;if(c<1)throw new Error("host lacks "+N[k]);host=host.split(N[k]).join(cur[k])}
for(const k of keys)if(host.includes(N[k])&&N[k]!==cur[k])throw new Error("host stale "+N[k]);
// remove every D2b-era added chunk file, then write the new ones
const added=sh("git diff --name-only --diff-filter=A origin/main HEAD -- '*.js'").split("\n").filter(f=>f&&!f.startsWith("_candidate/"));
for(const f of added)sh("git rm -q -f -- "+JSON.stringify(f));
for(const k of keys)fs.writeFileSync(R+cur[k],cont[k]);
sh("git checkout origin/main -- index-DpAwH6VP.js");
fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d2c/names.json",JSON.stringify({nw:cur,host:"index-WguBc3sX.js",ID}));
console.log(JSON.stringify(cur));
