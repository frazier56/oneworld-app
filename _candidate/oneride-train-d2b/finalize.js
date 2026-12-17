const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const D="/tmp/d2b/";const ID="20261216233000-traind2b",AT="2026-12-16T23:30:00.000Z";
const sh=c=>cp.execSync(c,{cwd:D,maxBuffer:1<<28}).toString();
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rd=f=>fs.readFileSync(D+f,"utf8");
const old={places:"PlacesAny-I7PTbenT.js",price:"PriceStepper-DEtu9nDD.js",data:"data-CSttvCX6.js",drivers:"Drivers-WFBicNyb.js",history:"History-DGhi2sNc.js",home:"Home-TLrHK5hm.js",request:"Request-6sqAxFOz.js",ride:"RideDetail-op5n9kg6.js",vehicle:"Vehicle-UoOojw9v.js"};
const cont={};for(const k in old)cont[k]=(k==="history")?sh("git show HEAD:"+old.history):rd(old[k]);
const nw={};const base=f=>f.replace(/-[^-]+\.js$/,"");
const give=k=>{nw[k]=base(old[k])+"-"+hash(cont[k])+".js"};
for(const k of["places","price","data"])give(k);
for(const k of["drivers","history","home","vehicle","request","ride"]){for(const d of["places","price","data"]){cont[k]=cont[k].split(old[d]).join(nw[d])}give(k)}
// importers must not still reference old names
for(const k of["drivers","history","home","vehicle","request","ride"])for(const d of["places","price","data"])if(cont[k].includes(old[d]))throw new Error("stale ref");
let host=sh("git show HEAD:index-xsW1jQEN.js");
for(const k in old){const c=host.split(old[k]).length-1;if(c<1)throw new Error("host lacks "+old[k]);host=host.split(old[k]).join(nw[k])}
const a='u2="20261216213000-trainc4b"';if(host.split(a).length!==2)throw new Error("u2");host=host.replace(a,'u2="'+ID+'"');
const eff='m.useEffect(()=>{const s=document.documentElement;return t?s.dataset.owUpdate="1":delete s.dataset.owUpdate,()=>{delete s.dataset.owUpdate}},[t])';
if(host.split(eff).length!==2)throw new Error("eff");
host=host.replace(eff,'m.useEffect(()=>{const s=document.documentElement,b=document.body,prev=b.style.paddingBottom;let iv=0;const f=()=>{try{const el=document.querySelector(\'[data-ow-nudge="update"]\');el&&(b.style.paddingBottom=Math.ceil(el.getBoundingClientRect().height)+24+"px")}catch{}};return t?(s.dataset.owUpdate="1",f(),iv=window.setInterval(f,400),window.addEventListener("resize",f)):delete s.dataset.owUpdate,()=>{delete s.dataset.owUpdate,iv&&window.clearInterval(iv),window.removeEventListener("resize",f),b.style.paddingBottom=prev}},[t])');
const hn="index-"+hash(host)+".js";
// restore old files, write new
for(const k in old)sh("git checkout -- "+old[k]);
for(const k in old)fs.writeFileSync(D+nw[k],cont[k]);
fs.writeFileSync(D+hn,host);
fs.writeFileSync(D+"index-DpAwH6VP.js",`export*from"./${hn}";`);
fs.writeFileSync(D+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync("/tmp/d2bwork/names.json",JSON.stringify({nw,host:hn,ID}));
console.log(JSON.stringify({nw,host:hn}));
