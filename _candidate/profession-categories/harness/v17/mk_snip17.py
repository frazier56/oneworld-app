# v17 snippet = v16 snippet with the version taken from the SAME read that fills the form, and never when the member edited before that read returned. Usage: mk_snip17.py snip_v16.js snip_v17.js
import sys
S=open(sys.argv[1]).read()
def rep(a,b):
    global S
    assert S.count(a)==1,("count",S.count(a),a[:70])
    S=S.replace(a,b)
# 1) adoption rule (called ONLY with the very read the caller is about to apply to the form): refuse (page stale) if the member edited anything since the form opened (owPCs.e moved) or if the stored title is not the title the form loaded
rep('const j=owPCs.i0&&owPCs.i0.j;if(typeof j=="string"&&String(d.job_title==null?"":d.job_title)!==j){owPCs.sx=!0;return}owPCs.cv=Number(d.profession_row_version)||0}',
    'const I=owPCs.i0;if(!I){owPCs.sx=!0;return}const j=I.j;if(owPCs.e!==I.e0||typeof j=="string"&&String(d.job_title==null?"":d.job_title)!==j){owPCs.sx=!0;return}owPCs.cv=Number(d.profession_row_version)||0}')
# 2) owPCRead no longer adopts by itself (it only asks for job_title when ad is set)
rep('ad&&r&&!r.error&&r.data&&owPCAdopt(r.data);return tok<=K.w','return tok<=K.w')
# 3) owPCInit: a NEW form (not a retry of the same unadopted form) starts a fresh baseline: version unknown, not stale, e0 = edits so far. The adopted read is the one returned to the caller.
rep('async function owPCInit(e,tt,j){const ip={d:!1};owPCs.ip=ip;if(!owPCs.i0)owPCs.i0={e,t:tt,j};try{return await owPCInit2(e,tt)}finally{ip.d=!0}}',
    'async function owPCInit(e,tt,j,re){const ip={d:!1};owPCs.ip=ip;const I=owPCs.i0;if(!re&&!(I&&I.e===e&&I.t===tt&&I.j===j&&owPCs.cv===void 0&&!owPCs.sx)){owPCs.cv=void 0;owPCs.sx=!1;owPCs.i0={e,t:tt,j,e0:owPCs.e}}try{const r=await owPCInit2(e,tt);if(!r.error&&r.data&&owPCs.ip===ip)owPCAdopt(r.data);return r}finally{ip.d=!0}}')
# 4) the save-time retry of a failed load read is the same init, flagged as a retry
rep('owPCInit(owPCs.i0.e,owPCs.i0.t,owPCs.i0.j).catch(()=>{})','owPCInit(owPCs.i0.e,owPCs.i0.t,owPCs.i0.j,1).catch(()=>{})')
# 5) a transient error on the load read is retried twice quietly (clean form) before it is reported
rep('if(r.error&&r.error.code!=="LATE")return r;','if(r.error&&r.error.code!=="LATE"){if(i<2){await new Promise(z=>setTimeout(z,400));continue}return r}')
open(sys.argv[2],'w').write(S);print(len(S))
