// The harness copies of the call sites must exist verbatim in the real entry; otherwise the harness is testing something that is not shipped.
import fs from "fs";const E=fs.readFileSync(process.env.ENTRY,"utf8");let bad=0;
const need=[
 'onChange:ae=>(owPCs.e++,obzSP(Oe=>({...Oe,job:String(ae).slice(0,80),__tch:!0,__xAck:!1})))',
 'onCat:(ae,Oe,ze,uu)=>(owPCs.e++,obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})})))',
 'const obzN=await owPCPre(w.id,n,obzA);if(!owPCLv(obzA))return;',
 'const obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const{data:{user:w}}=await C.auth.getUser();',
 'const obzW=()=>C.from("profiles").update(x).eq("id",w.id);owPCRec(obzA,"p",obzW,w.id);const{error:N}=await obzW();',
 'owPCs.e===obzE&&f(!0)}finally{obzR()}}',
 'obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const obzQ=await owPCPre(y.current,obzP,obzA);',
 'const obzW=()=>ht(Oe);owPCRec(obzA,"p",obzW,y.current);const ze=await obzW();',
 '}obzGo("setupLinks")}finally{obzR()}},$e=',
 'const obzA=owPCBeg(),obzE=owPCs.e;',
 'if(!owPCLv(obzA))return;if(N){d(!1),p(g2(N,t));return}',
 'obzPt=>{owPCs.e===obzE&&r(h=>({...h,...obzPt}))},obzA);if(obzK==="S"||!owPCLv(obzA))return;if(d(!1),obzK!==!0){p(owPCMsg(t,obzK));return}owPCs.e===obzE&&f(!0)}',
 'const obzE=owPCs.e,obzA=owPCBeg(),obzR=await owPCAcq(obzA);',
 'if(obzK==="S"||!owPCLv(obzA))return;if(c(!1),obzK===!0&&owPCs.e!==obzE)return;',
 'owPCInit(y.id).then(','owPCInit(y.current,1).then(',
 'onCat:(y,m,tt,uu)=>{v("__cat",y),v("__catM",!!m),tt&&v("__catT",!0),uu&&v("__catU",!0)}',
 'M||(b?s(b,!1,!0):s(null,!1,!0))',
 'v=(w,y)=>{r(x=>({...x,[w]:y,...(w==="job_title"||w==="__cat"||w==="__catM"||w==="__catT"||w==="__catU"?{__tch:!0}:{})})),f(!1),owPCs.e++}',
];
for(const n of need){const ok=E.includes(n);if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+"drift: entry contains harness call site: "+n.slice(0,70))}
const snip=fs.readFileSync(process.env.SNIP,"utf8");const ok=E.includes(snip);if(!ok)bad++;console.log((ok?"PASS ":"FAIL ")+"drift: the client snippet is in the entry byte-for-byte");
process.exit(bad?1:0);
