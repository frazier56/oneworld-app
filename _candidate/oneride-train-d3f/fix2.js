// D3f1 part 2: route summary "8,9 km · 35 min" broke mid-unit at 320 wide. Keep each figure on one line, let the row wrap between items.
const fs=require("fs"),cr=require("crypto");
const R="/tmp/d3fs/",ID="20261216235800-traind3f1",AT="2026-12-16T23:58:00.000Z";
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rep=(s,a,b)=>{const k=s.split(a).length-1;if(k!==1)throw new Error("anchor x"+k+" "+a.slice(0,50));return s.split(a).join(b)};
const N=JSON.parse(fs.readFileSync(R+"_candidate/oneride-train-d3f/names.json"));
let ps=fs.readFileSync(R+N.ps,"utf8");
ps=rep(ps,'className:"flex items-baseline gap-3 text-[15px] font-extrabold tabular-nums",children:[n.jsx("span",{children:K(t.km,s,z(c))}),n.jsx("span",{className:"opacity-30",children:"·"}),n.jsx("span",{children:_(t.minutes,s)}),','className:"flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[15px] font-extrabold tabular-nums",children:[n.jsx("span",{className:"whitespace-nowrap",children:K(t.km,s,z(c))}),n.jsx("span",{className:"opacity-30",children:"·"}),n.jsx("span",{className:"whitespace-nowrap",children:_(t.minutes,s)}),');
const PS="PriceStepper-"+hash(ps)+".js";
const sw=(f,txt,n)=>{const k=txt.split(N.ps).length-1;if(k<1)throw new Error(f+" refs "+k);return txt.split(N.ps).join(PS)};
fs.writeFileSync(R+PS,ps);fs.unlinkSync(R+N.ps);
for(const f of [N.rq,N.rd,N.host]){let t=fs.readFileSync(R+f,"utf8");t=sw(f,t);if(f===N.host)t=rep(t,N.ID,ID);fs.writeFileSync(R+f,t)}
// Request/RideDetail chunks changed content: rename by new content hash and fix refs
function rename(oldn,pre){const t=fs.readFileSync(R+oldn,"utf8");const nn=pre+"-"+hash(t)+".js";fs.writeFileSync(R+nn,t);fs.unlinkSync(R+oldn);return nn}
const RQ=rename(N.rq,"Request"),RD=rename(N.rd,"RideDetail");
let host=fs.readFileSync(R+N.host,"utf8");
for(const [o,n] of [[N.rq,RQ],[N.rd,RD]]){const k=host.split(o).length-1;if(k<1)throw new Error("host ref "+o+" "+k);host=host.split(o).join(n)}
fs.writeFileSync(R+N.host,host);
// any other chunk importing the renamed ones?
const all=fs.readdirSync(R).filter(f=>/\.js$/.test(f));
for(const f of all){const t=fs.readFileSync(R+f,"utf8");for(const [o,n] of [[N.rq,RQ],[N.rd,RD]]) if(t.includes(o)){fs.writeFileSync(R+f,t.split(o).join(n));console.log("fixed ref in",f)}}
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d3f/names.json",JSON.stringify({...N,ps:PS,rq:RQ,rd:RD,ID}));
console.log(PS,RQ,RD,ID);
