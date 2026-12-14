import sys
SRC=sys.argv[1];DST=sys.argv[2]
s=open(SRC).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70])
    s=s.replace(a,b)
# (1) attempt registry: one global counter (the profile id is only known after getUser), in-flight counter, read timeout config
rep('owPCST={nf:!1,nt:!1},','owPCST={nf:!1,nt:!1},owPCs={a:0,f:0,e:0},owPCcfg={to:12e3},owPCBeg=()=>++owPCs.a,owPCLv=A=>A===void 0||A===owPCs.a,')
# (2) pre-read: only the live attempt may leave a pending marker
i=s.index('async function owPCPre');j=s.index('async function owPCSave');k=s.index('function owPCMsg')
pre='''async function owPCInit(e,tt){let r={data:null,error:{code:"LATE"}};for(let i=0;i<8;i++){let w=0;while(owPCs.f>0&&w++<150)await new Promise(z=>setTimeout(z,100));const a=owPCs.a;r=await owPCRead(e,tt);if(!r.error&&owPCs.f===0&&a===owPCs.a)return r;if(r.error&&r.error.code!=="LATE")return r;await new Promise(z=>setTimeout(z,150))}return r}async function owPCPre(e,t,A){if(!t.__catT||t.__catU)return t;const L=()=>owPCLv(A);try{const{data:d,error:x}=await owPCRead(e,1);if(x)return L()&&owPCPS(e,t),{...t,__catT:!1,__catX:!0};const q=owPCApply(t,d,d&&d.job_title,e);return q?{...t,...q,__catX:!1,...q.__catM?{__catV:!0}:null}:{...t,__catX:!1}}catch{return L()&&owPCPS(e,t),{...t,__catT:!1,__catX:!0}}}
'''
save='''async function owPCSave(e,t,n,cb,A){const L=()=>owPCLv(A);if(!L())return"S";owPCs.f++;L()&&owPCWr(e);
const RB=async()=>{for(let i=0;i<2;i++){if(!L())return"S";let rb=null,T;try{rb=await Promise.race([owPCRead(e,1),new Promise(z=>{T=setTimeout(()=>z(null),owPCcfg.to)})])}catch{}clearTimeout(T);if(!L())return"S";if(rb&&!rb.error&&rb.data)return rb.data;i<1&&await new Promise(z=>setTimeout(z,150))}return null},
FIN=async()=>{const d=await RB();if(d==="S")return"S";if(!d)return"x";cb&&cb({__cat:d.profession_category||null,__catM:owPCSrv(d)&&!!d.profession_category_manual,__catT:!1,__catU:!1,__catR:!0});return!0};
try{if(t.__catV&&!t.__catU)return await FIN();if(!t.__catT)return t.__catX&&owPCChg(t)?"x":await FIN();
const r=String(t.job_title||"").trim(),W=o=>C.from("profiles").update(o).eq("id",e);
let s=t.__cat||(t.__catU?null:owPCMatch(r))||null,cl=!1;
if(r&&(s==="other"&&!t.__catM||!s&&!t.__catU&&!t.__catM))try{const{data:o,error:i}=await C.functions.invoke("classify-profession",{body:{text:r,lang:n==="es"||n==="co"?"es":"en"}});
!i&&o&&o.category&&o.category!=="other"&&owPCats.some(g=>g[0]===o.category)&&Number(o.confidence)>=.6&&(s=o.category,cl=!0)}catch{}
if(!L())return"S";
const mn=!cl&&(!!s&&!!t.__catM||!s&&!!t.__catU);let fl=t.__catS||!owPCST.nf,ti=fl&&!owPCST.nt;
const B=()=>({profession_category:s||null,...fl?{profession_category_manual:mn,profession_category_stale:!1}:{},...ti?{profession_category_title:owPCNorm(r)}:{}});
let{error:u}=await W(B());
if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;
({error:u}=await W(B()))}if(u&&fl&&!t.__catS&&owPCColErr(u)){owPCST.nf=!0,owPCST.nt=!0,fl=!1,ti=!1;
({error:u}=await W(B()))}if(!L())return"S";if(u)return owPCPS(e,t),!1;
owPCPC(e),owPCWr(e);return await FIN()}catch{try{L()&&owPCPS(e,t)}catch{}return L()?!1:"S"}finally{owPCs.f--}}'''
s=s[:i]+pre+save+s[k:]
open(DST,'w').write(s);print(len(s))
