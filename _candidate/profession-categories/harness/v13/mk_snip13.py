import sys
SRC,DST=sys.argv[1:3]
s=open(SRC).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70])
    s=s.replace(a,b)
# module-level write queue (survives closing and re-opening the editor in the same tab): every profile write of an attempt
# (initial title/profile PATCH, category PATCH, read-backs) runs inside one section; a newer save is not SENT until the older section settled
rep('owPCs={a:0,f:0,e:0},owPCcfg={to:12e3},','owPCs={a:0,f:0,e:0,q:Promise.resolve(),act:[],top:null},owPCcfg={to:12e3,wq:5e3},')
rep('async function owPCRead(e,tt){','''async function owPCAcq(A){const prev=owPCs.q;let done;owPCs.q=new Promise(z=>{done=z});const sec={A,d:!1,by:!1};let T;await Promise.race([prev,new Promise(z=>{T=setTimeout(z,owPCcfg.wq)})]);clearTimeout(T);owPCs.act.push(sec);return()=>{if(sec.d)return;sec.d=!0;owPCs.act=owPCs.act.filter(x=>x!==sec);done();sec.by&&owPCReplay()}}
function owPCRec(A,k,f,e,cb){if(A===void 0)return;let t=owPCs.top;if(!t||t.A!==A){for(const x of owPCs.act)x.A!==A&&(x.by=!0);t=owPCs.top={A,w:{},e:null,cb:null}}t.w[k]=f;e&&(t.e=e);cb&&(t.cb=cb)}
async function owPCReplay(){const R=await owPCAcq(-1);try{const t=owPCs.top;if(!t||!t.e||t.A!==owPCs.a)return;owPCWr(t.e);if(t.w.p)await t.w.p();if(t.w.c)await t.w.c();owPCWr(t.e);if(t.cb){const{data:d,error:x}=await owPCRead(t.e,1);if(!x&&d&&t.A===owPCs.a)t.cb({__cat:d.profession_category||null,__catM:owPCSrv(d)&&!!d.profession_category_manual,__catT:!1,__catU:!1,__catR:!0})}}catch{}finally{R()}}
async function owPCRead(e,tt){''')
# the category PATCH is recorded so the newest values can be re-asserted if an older write lands late
rep('let{error:u}=await W(B());','owPCRec(A,"c",()=>W(B()),e,cb);let{error:u}=await W(B());')
open(DST,'w').write(s);print(len(s))
