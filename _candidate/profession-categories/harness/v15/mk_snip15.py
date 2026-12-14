import sys
SRC,DST=sys.argv[1:3]
s=open(SRC).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80])
    s=s.replace(a,b)
# v15: the SERVER owns write order with a version counter (optimistic concurrency). No client clock, no client ordering.
# Every save reads the member's current profession_row_version once (after earlier saves of this page settled), sends it as the EXPECTED version on its
# first write and on every later write of the same save (each accepted write returns the new version), and treats "my nonce did not come back" as superseded.
rep('owPCs={a:0,f:0,e:0,tm:0,tk:{},pend:new Set},owPCcfg={to:12e3,wd:12e3},owPCTok=()=>{let m=0;try{m=Number(localStorage.getItem("ow-pc-tok"))||0}catch{}const t=Math.max(Date.now()*1e3,m+1,owPCs.tm+1);owPCs.tm=t;try{localStorage.setItem("ow-pc-tok",String(t))}catch{}return t},owPCBeg=()=>{const A=++owPCs.a;owPCs.tk[A]=owPCTok();owPCs.pend.add(A);return A},',
    'owPCs={a:0,f:0,e:0,tk:{},pend:new Set,pg:(globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2))},owPCcfg={to:12e3,wd:12e3},owPCBeg=()=>{const A=++owPCs.a;owPCs.tk[A]={A,v:void 0,n:0};owPCs.pend.add(A);return A},')
OLDUPD=s[s.index('async function owPCUpd(e,obj,tok){'):s.index('async function owPCRead(e,tt){')]
NEWUPD='''async function owPCPrev(A){const t0=Date.now();while([...owPCs.pend].some(x=>x<A)&&Date.now()-t0<owPCcfg.wd)await new Promise(z=>setTimeout(z,50))}
async function owPCUpd(e,obj,rec){let wt=!!rec&&!owPCST.nk;
if(wt&&rec.v===void 0){await owPCPrev(rec.A);const r0=await C.from("profiles").select("profession_row_version").eq("id",e).maybeSingle();if(r0.error){if(owPCColErr(r0.error)){owPCST.nk=!0;wt=!1}else return{error:r0.error}}else rec.v=Number(r0.data&&r0.data.profession_row_version)||0}
let o=obj,nn=null;if(wt){nn=owPCs.pg+"."+rec.A+"."+(++rec.n);o={...obj,profession_expected_version:rec.v,profession_save_nonce:nn}}
let r=await C.from("profiles").update(o).eq("id",e).select(wt?"id,profession_row_version,profession_save_nonce":"id");
if(wt&&r.error&&owPCColErr(r.error)){const r2=await C.from("profiles").update(obj).eq("id",e).select("id");if(!r2.error)owPCST.nk=!0;r=r2;wt=!1}
if(r.error)return{error:r.error};const w=r.data&&r.data[0];if(!w)return{error:null,none:!0,sup:!1};
if(wt){if(w.profession_save_nonce!==nn)return{error:null,none:!1,sup:!0};rec.v=Number(w.profession_row_version)||0}
return{error:null,none:!1,sup:!1}}
'''
rep(OLDUPD,NEWUPD)
rep('profession_category_manual,profession_category_stale,profession_save_token"+k','profession_category_manual,profession_category_stale,profession_row_version"+k')
rep('if(owPCs.tk[A]&&d.profession_save_token!=null&&Number(d.profession_save_token)>owPCs.tk[A])return"N";',
    'if(owPCs.tk[A]&&owPCs.tk[A].v!==void 0&&d.profession_row_version!=null&&Number(d.profession_row_version)>owPCs.tk[A].v)return"N";')
assert 'save_token' not in s and 'owPCTok' not in s and 'ow-pc-tok' not in s
open(DST,'w').write(s);print(len(s))
