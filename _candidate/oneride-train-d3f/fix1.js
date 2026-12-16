// D3f1: polish only. "Enviar enlace" wrapped to two lines in the share card (ES, 390 wide). One class change, no logic.
const fs=require("fs"),cr=require("crypto");
const R=process.env.R||"/tmp/d3fs/",ID=process.env.ID||"20261216235500-traind3f1",AT=process.env.AT||"2026-12-16T23:55:00.000Z";
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rep=(s,a,b)=>{const k=s.split(a).length-1;if(k!==1)throw new Error("anchor x"+k);return s.split(a).join(b)};
const N=JSON.parse(fs.readFileSync(R+"_candidate/oneride-train-d3f/names.json"));
let rd=fs.readFileSync(R+N.rd,"utf8");
rd=rep(rd,'"data-ow":"trip-share-send",className:"btn-primary min-h-[44px]"','"data-ow":"trip-share-send",className:"btn-primary min-h-[44px] whitespace-nowrap px-2 text-[14px]"');
const RD="RideDetail-"+hash(rd)+".js";
let host=fs.readFileSync(R+N.host,"utf8");
const k=host.split(N.rd).length-1;if(k!==2)throw new Error("host refs "+k);
host=host.split(N.rd).join(RD);host=rep(host,N.ID,ID);
fs.unlinkSync(R+N.rd);fs.writeFileSync(R+RD,rd);fs.writeFileSync(R+N.host,host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d3f/names.json",JSON.stringify({...N,rd:RD,ID}));
console.log(RD,ID);
