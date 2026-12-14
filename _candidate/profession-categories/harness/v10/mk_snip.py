import re,sys
s=open('/tmp/p10/client_snippet.js').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60])
    s=s.replace(a,b)
rep('if(d.profession_category_manual){if(c&&c!=="other")return{...S,__cat:c,__catM:!0};if(!c)return S}',
    'if(d.profession_category_manual){if(c&&c!=="other")return{...S,__cat:c,__catM:!0};if(!c)return{...S,__cat:null,__catM:!0,__catT:!1}}')
rep('owPCST={nf:!1};','owPCST={nf:!1,nt:!1},owPCtk={},owPCTk=e=>owPCtk[e]||(owPCtk[e]={s:0,w:0}),owPCWr=e=>{const k=owPCTk(e);k.w=++k.s};')
rep('async function owPCRead(e,tt){const k=tt?",job_title":"";','async function owPCRead(e,tt){const k=tt?",job_title":"",K=owPCTk(e),tok=++K.s;')
rep('return r}async function owPCPre','return tok<=K.w?{data:null,error:{code:"LATE",message:"superseded by a newer write"}}:r}async function owPCPre')
i=s.index('async function owPCSave'); j=s.index('function owPCMsg')
new='''async function owPCSave(e,t,n,cb){owPCWr(e);try{if(t.__catV&&!t.__catU)return cb&&cb({__cat:t.__cat||null,__catM:!0,__catT:!1,__catU:!1,__catR:!0}),!0;if(!t.__catT)return t.__catX&&owPCChg(t)?"x":!0;
const r=String(t.job_title||"").trim(),W=o=>C.from("profiles").update(o).eq("id",e);
let s=t.__cat||(t.__catU?null:owPCMatch(r))||null,cl=!1;const xo=t.__cat==="other";
if(r&&(s==="other"||!s&&!t.__catU&&!t.__catM))try{const{data:o,error:i}=await C.functions.invoke("classify-profession",{body:{text:r,lang:n==="es"||n==="co"?"es":"en"}});
!i&&o&&o.category&&o.category!=="other"&&owPCats.some(g=>g[0]===o.category)&&Number(o.confidence)>=.6&&(s=o.category,cl=!0)}catch{}if(s||t.__catT){const mn=!cl&&(!!s&&s!=="other"&&!!t.__catM||!s&&!!t.__catU);let fl=t.__catS||!owPCST.nf,ti=fl&&!owPCST.nt;
if(cl&&xo&&t.__catS){const{error:x}=await W({profession_category:"other",profession_category_manual:!1,profession_category_stale:!1});if(x){owPCPS(e,t);return!1}}
const B=()=>({profession_category:s||null,...fl?{profession_category_manual:mn,profession_category_stale:!1}:{},...ti?{profession_category_title:owPCNorm(r)}:{}});
let{error:u}=await W(B()),fb=!fl;
if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;
({error:u}=await W(B()))}if(u&&fl&&!t.__catS&&owPCColErr(u)){owPCST.nf=!0,owPCST.nt=!0,fl=!1,ti=!1,fb=!0;
({error:u}=await W(B()))}if(u)return owPCPS(e,t),!1;
owPCPC(e),owPCWr(e);let pt=null;
try{const rb=await owPCRead(e,1);rb&&!rb.error&&owPCSrv(rb.data)&&(pt={__cat:null,__catM:!1,__catT:!1,__catU:!1,...owPCApply({},rb.data,rb.data.job_title,e),__catR:!0})}catch{}
cb&&cb(pt||{__cat:s||null,__catM:fb?mn&&!!s&&s!==owPCMatch(r):mn,__catT:!1,__catU:!1,__catR:!0})}return!0}catch{try{owPCPS(e,t)}catch{}return!1}}'''
s=s[:i]+new+s[j:]
rep('return q?{...t,...q,__catX:!1}:{...t,__catX:!1}','return q?{...t,...q,__catX:!1,...q.__catM?{__catV:!0}:null}:{...t,__catX:!1}')
open('/tmp/p10/w/client_snippet.js','w').write(s)
print(len(s))
