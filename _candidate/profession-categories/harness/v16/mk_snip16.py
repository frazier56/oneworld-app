# v16 snippet = v15 snippet with the version CARRIED by the page (captured once, never fetched at save time). Usage: mk_snip16.py snip_v15.js snip_v16.js
import sys
S=open(sys.argv[1]).read()
def rep(a,b):
    global S
    assert S.count(a)==1,("count",S.count(a),a[:60])
    S=S.replace(a,b)
# 1) page state: cv = carried version (undefined until known), sx = the form is known to be older than the stored profile, ip = init status, i0 = init args
rep("owPCs={a:0,f:0,e:0,tk:{},","owPCs={a:0,f:0,e:0,cv:void 0,sx:!1,ip:null,i0:null,tk:{},")
# 2) owPCUpd: no save-time fetch. The write carries owPCs.cv. Unknown -> wait bounded for the load read, else write nothing.
old_fetch='if(wt&&rec.v===void 0){await owPCPrev(rec.A);const r0=await C.from("profiles").select("profession_row_version").eq("id",e).maybeSingle();if(r0.error){if(owPCColErr(r0.error)){owPCST.nk=!0;wt=!1}else return{error:r0.error}}else rec.v=Number(r0.data&&r0.data.profession_row_version)||0}'
new_fetch='if(wt&&rec.v===void 0){await owPCPrev(rec.A);await owPCVer();if(owPCST.nk)wt=!1;else if(owPCs.sx)return{error:null,none:!1,sup:!0};else if(owPCs.cv===void 0)return{error:{code:"NOVER",message:"profile version not confirmed, nothing saved"}};else rec.v=owPCs.cv}'
rep(old_fetch,new_fetch)
rep("rec.v=Number(w.profession_row_version)||0}","rec.v=Number(w.profession_row_version)||0;owPCs.cv=rec.v}")
# 3) helpers: adopt (only the load read, only when nothing is known, only when the stored title is the title the form loaded) and wait
rep("async function owPCWait(){","""function owPCAdopt(d){if(owPCs.cv!==void 0||owPCs.sx||owPCST.nk)return;if(!("profession_row_version"in d)){owPCST.nk=!0;return}const j=owPCs.i0&&owPCs.i0.j;if(typeof j=="string"&&String(d.job_title==null?"":d.job_title)!==j){owPCs.sx=!0;return}owPCs.cv=Number(d.profession_row_version)||0}
async function owPCVer(){const t0=Date.now();let k=!1;for(;;){if(owPCST.nk||owPCs.sx||owPCs.cv!==void 0||Date.now()-t0>=owPCcfg.wd)return;if(!owPCs.ip||owPCs.ip.d){if(k||!owPCs.i0)return;k=!0;owPCInit(owPCs.i0.e,owPCs.i0.t,owPCs.i0.j).catch(()=>{})}await new Promise(z=>setTimeout(z,50))}}
async function owPCWait(){""")
# 4) owPCRead: the load read also fetches job_title and hands the row to owPCAdopt before anything else
rep('async function owPCRead(e,tt){const k=tt?",job_title":""','async function owPCRead(e,tt,ad){const k=tt||ad?",job_title":""')
rep("return tok<=K.w?{data:null,error:{code:\"LATE\",message:\"superseded by a newer write\"}}:r}","ad&&r&&!r.error&&r.data&&owPCAdopt(r.data);return tok<=K.w?{data:null,error:{code:\"LATE\",message:\"superseded by a newer write\"}}:r}")
# 5) owPCInit(e,tt,j): j = the job title the form was loaded with
rep("async function owPCInit(e,tt){let r={data:null,error:{code:\"LATE\"}};for(let i=0;i<8;i++){","async function owPCInit(e,tt,j){const ip={d:!1};owPCs.ip=ip;if(!owPCs.i0)owPCs.i0={e,t:tt,j};try{return await owPCInit2(e,tt)}finally{ip.d=!0}}async function owPCInit2(e,tt){let r={data:null,error:{code:\"LATE\"}};for(let i=0;i<8;i++){")
rep("r=await owPCRead(e,tt);if(!r.error&&owPCs.f===0","r=await owPCRead(e,tt,1);if(!r.error&&owPCs.f===0")
open(sys.argv[2],'w').write(S)
print(len(S))
