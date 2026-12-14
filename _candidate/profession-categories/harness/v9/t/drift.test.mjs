// The harness copies of the call sites must exist verbatim in the real entry; otherwise the harness is testing something that is not shipped.
import fs from "fs";const E=fs.readFileSync(process.env.ENTRY,"utf8");let bad=0;
const need=[
 'onChange:ae=>obzSP(Oe=>({...Oe,job:String(ae).slice(0,80),__tch:!0,__xAck:!1}))',
 'onCat:(ae,Oe,ze,uu)=>obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}))',
 'const obzN=await owPCPre(w.id,n)',
 'const obzK=await owPCSave(w.id,obzN,t,(obzC,obzM)=>r(h=>({...h,__cat:obzC,__catM:!!obzC&&!!obzM,__catR:!0,__catT:!1,__catU:!1})));if(obzK!==!0){p(owPCMsg(t,obzK));return}f(!0)',
 'onCat:(y,m,tt,uu)=>{v("__cat",y),v("__catM",!!m),tt&&v("__catT",!0),uu&&v("__catU",!0)}',
 'M||(b?s(b,!1,!0):s(null,!1,!0))',
 'v=(w,y)=>{r(x=>({...x,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:!0}:{})})),f(!1)}',
];
for(const n of need){const ok=E.includes(n);if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+"drift: entry contains harness call site: "+n.slice(0,70))}
const snip=fs.readFileSync(process.env.SNIP,"utf8");const ok=E.includes(snip);if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+"drift: the client snippet is in the entry byte-for-byte");
process.exit(bad?1:0);
