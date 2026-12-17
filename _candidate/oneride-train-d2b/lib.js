const fs=require("fs");
const D="/tmp/d2b/";
exports.D=D;
exports.rd=f=>fs.readFileSync(D+f,"utf8");
exports.wr=(f,s)=>fs.writeFileSync(D+f,s);
// exact replace, assert count
exports.rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,80));return s.split(a).join(b)};
