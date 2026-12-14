import sys
SRC,DST=sys.argv[1:3]
s=open(SRC).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70])
    s=s.replace(a,b)
# v14: SERVER-side write order. Every write of one save carries one save token (monotonic per member, persisted max in localStorage);
# the server ignores a write whose token is older than the stored one. No client queue.
rep('owPCST={nf:!1,nt:!1},owPCs={a:0,f:0,e:0},owPCcfg={to:12e3},owPCBeg=()=>++owPCs.a,',
    'owPCST={nf:!1,nt:!1,nk:!1},owPCs={a:0,f:0,e:0,tm:0,tk:{},pend:new Set},owPCcfg={to:12e3,wd:12e3},owPCTok=()=>{let m=0;try{m=Number(localStorage.getItem("ow-pc-tok"))||0}catch{}const t=Math.max(Date.now()*1e3,m+1,owPCs.tm+1);owPCs.tm=t;try{localStorage.setItem("ow-pc-tok",String(t))}catch{}return t},owPCBeg=()=>{const A=++owPCs.a;owPCs.tk[A]=owPCTok();owPCs.pend.add(A);return A},owPCEnd=A=>{owPCs.pend.delete(A)},')
rep('owPCWr=e=>{const k=owPCTk(e);k.w=++k.s};async function owPCRead(e,tt){',
    '''owPCWr=e=>{const k=owPCTk(e);k.w=++k.s};
async function owPCWait(){const t0=Date.now();while(owPCs.pend.size>0&&Date.now()-t0<owPCcfg.wd)await new Promise(z=>setTimeout(z,100))}
async function owPCUpd(e,obj,tok){let o=obj,wt=!!tok&&!owPCST.nk;wt&&(o={...obj,profession_save_token:tok});let r=await C.from("profiles").update(o).eq("id",e).select(wt?"id,profession_save_token":"id");
if(wt&&r.error&&owPCColErr(r.error)){const r2=await C.from("profiles").update(obj).eq("id",e).select("id");if(!r2.error)owPCST.nk=!0;r=r2;wt=!1}
if(r.error)return{error:r.error};const w=r.data&&r.data[0];return{error:null,none:!w,sup:!!(wt&&w&&w.profession_save_token!=null&&Number(w.profession_save_token)>tok)}}
async function owPCRead(e,tt){''')
# read-back also returns the stored save token so a superseded save is recognised
rep('''let r=await C.from("profiles").select("profession_category,profession_category_manual,profession_category_stale"+k).eq("id",e).maybeSingle();if(r&&r.error&&(''',
    '''const cl=r=>r&&r.error&&(/^(42703|42501|PGRST204)$/.test(String(r.error.code))||/column|permission denied/i.test(String(r.error.message||"")));let r;if(!owPCST.nk){r=await C.from("profiles").select("profession_category,profession_category_manual,profession_category_stale,profession_save_token"+k).eq("id",e).maybeSingle();if(cl(r))r=null}if(!r)r=await C.from("profiles").select("profession_category,profession_category_manual,profession_category_stale"+k).eq("id",e).maybeSingle();if(r&&r.error&&(''')
# owPCSave: token on every write, superseded handling
rep('const r=String(t.job_title||"").trim(),W=o=>C.from("profiles").update(o).eq("id",e);',
    'const r=String(t.job_title||"").trim(),TK=owPCs.tk[A],W=o=>owPCUpd(e,o,TK);')
rep('''let{error:u}=await W(B());
if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;
({error:u}=await W(B()))}if(u&&fl&&!t.__catS&&owPCColErr(u)){owPCST.nf=!0,owPCST.nt=!0,fl=!1,ti=!1;
({error:u}=await W(B()))}if(!L())return"S";if(u)return owPCPS(e,t),!1;''',
'''let R=await W(B()),u=R.error;
if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;
R=await W(B()),u=R.error}if(u&&fl&&!t.__catS&&owPCColErr(u)){owPCST.nf=!0,owPCST.nt=!0,fl=!1,ti=!1;
R=await W(B()),u=R.error}if(!L())return"S";if(u)return owPCPS(e,t),!1;if(R.sup)return"N";''')
rep('if(!d)return"x";cb&&cb(','if(!d)return"x";if(owPCs.tk[A]&&d.profession_save_token!=null&&Number(d.profession_save_token)>owPCs.tk[A])return"N";cb&&cb(')
rep('function owPCMsg(l,k){return k==="x"?',
    'function owPCMsg(l,k){return k==="N"?u(l,"A newer save of your profile is already stored, so this one was not applied. Reload to see it.","Ya hay un guardado más reciente de su perfil, así que este no se aplicó. Recargue para verlo."):k==="x"?')
open(DST,'w').write(s);print(len(s))
