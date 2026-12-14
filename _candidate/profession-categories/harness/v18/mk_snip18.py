# v18 snippet = v17 snippet with ONE combined read (owPCLoad) replacing the adopt/late-read machinery. Usage: mk_snip18.py s17.js s18.js
import sys,re
S=open(sys.argv[1]).read()
def rep(a,b,cnt=1):
    global S
    assert S.count(a)==cnt,("count",S.count(a),a[:80])
    S=S.replace(a,b)
# 1) state: no adopt bookkeeping (sx, ip, i0 are gone). cv = the version of the ONE read that filled the form (or the member's own last accepted write).
rep('owPCs={a:0,f:0,e:0,cv:void 0,sx:!1,ip:null,i0:null,tk:{}','owPCs={a:0,f:0,e:0,cv:void 0,tk:{}')
# 2) remove owPCAdopt and owPCVer entirely
i=S.index('function owPCAdopt(d)');j=S.index('async function owPCWait()')
S=S[:i]+S[j:]
# 3) owPCUpd: the version is known from the load read; if it is not (no load happened) nothing is written
rep('if(wt&&rec.v===void 0){await owPCPrev(rec.A);await owPCVer();if(owPCST.nk)wt=!1;else if(owPCs.sx)return{error:null,none:!1,sup:!0};else if(owPCs.cv===void 0)return{error:{code:"NOVER",message:"profile version not confirmed, nothing saved"}};else rec.v=owPCs.cv}',
    'if(wt&&rec.v===void 0){await owPCPrev(rec.A);if(owPCST.nk)wt=!1;else if(owPCs.cv===void 0)return{error:{code:"NOVER",message:"profile version not confirmed, nothing saved"}};else rec.v=owPCs.cv}')
# 4) replace owPCInit + owPCInit2 with owPCLoad / owPCForm / owPCGForm
i=S.index('async function owPCInit(e,tt,j,re)');j=S.index('async function owPCPre(')
NEW='''/* v18: the ONE read. Everything the form shows or saves AND the row version come from this single response. Nothing is editable until it returns; nothing from an earlier read is merged. */
async function owPCLoad(e,cols){const X=cols?cols+",":"",P="profession_category,profession_category_manual,profession_category_stale",T=[X+P+",profession_row_version",X+P,X+"profession_category",cols||"id"],cl=r=>!!r&&!!r.error&&(/^(42703|42501|PGRST204)$/.test(String(r.error.code))||/column|permission denied/i.test(String(r.error.message||"")));let last={data:null,error:{code:"LATE",message:"profile read superseded"}};for(let i=0;i<8;i++){await owPCWait();let w=0;while(owPCs.f>0&&w++<150)await new Promise(z=>setTimeout(z,100));const a=owPCs.a,K=owPCTk(e),w0=K.w;let ti=owPCST.nk?1:0,te=0,r;for(;;){try{r=await C.from("profiles").select(T[ti]).eq("id",e).maybeSingle()}catch(x){r={data:null,error:{code:"NET",message:String(x&&x.message||x)}}}if(cl(r)&&ti<T.length-1){ti++;continue}if(r.error&&!cl(r)&&te<2){te++;await new Promise(z=>setTimeout(z,400));continue}break}if(r.error)return r;if(owPCs.a!==a||owPCs.f>0||owPCs.pend.size>0||K.w!==w0){last=r.error?r:{data:null,error:{code:"LATE",message:"profile read superseded"}};await new Promise(z=>setTimeout(z,150));continue}const d=r.data;if(d&&"profession_row_version"in d){owPCs.cv=Number(d.profession_row_version)||0}else if(d){owPCST.nk=!0;owPCs.cv=void 0}else owPCs.cv=0;return r}return last}
function owPCForm(N,F,e){const _={};for(const S of F){const E=N[S];_[S]=E==null?"":String(E)}const b={..._},q=owPCApply({},N,_.job_title,e);return{..._,__jt0:_.job_title,__b:b,__bp:!!N.is_public,__catR:!0,...(q||null)}}
function owPCGForm(P,d,e,db,dj){const D=d||{},q=owPCApply(P,D,D.job_title||"",e),o={...P,ok:!0,photo:P.photo||D.photo_url||"",bio:P.__bT?P.bio:db||D.bio||"",job:P.__tch?P.job:D.job_title||"",__jt0:D.job_title||"",__b:{bio:D.bio||"",job:D.job_title||""},__catR:!0,__le:!1,...(q||null)};if(!P.__tch&&dj&&dj!==(D.job_title||"")){o.job=dj;o.__tch=!0;if(!o.__catM){o.__cat=owPCMatch(dj)||null;o.__catM=!1;o.__catT=!0}owPCs.e++}return o}
'''
S=S[:i]+NEW+S[j:]
open(sys.argv[2],'w').write(S);print(len(S))
