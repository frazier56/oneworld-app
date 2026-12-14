import sys
OLD,NEW,ENT_IN,ENT_OUT=sys.argv[1:5]
e=open(ENT_IN).read();o=open(OLD).read();n=open(NEW).read()
assert e.count(o)==1
e=e.replace(o,n)
def rep(a,b):
    global e
    assert e.count(a)==1,(e.count(a),a[:80])
    e=e.replace(a,b)
# standalone editor: every click is an attempt; only the latest may touch UI state; Save stays pending until its category confirmation ends
rep('k=async()=>{p(null),d(!0),f(!1);const{data:{user:w}}=await C.auth.getUser();if(!w){d(!1),p(',
    'k=async()=>{const obzA=owPCBeg();p(null),d(!0),f(!1);const{data:{user:w}}=await C.auth.getUser();if(!owPCLv(obzA))return;if(!w){d(!1),p(')
rep('const obzN=await owPCPre(w.id,n),y=Mq(n),x={};','const obzN=await owPCPre(w.id,n,obzA);if(!owPCLv(obzA))return;const y=Mq(n),x={};')
rep('.update(x).eq("id",w.id);if(d(!1),N){p(g2(N,t));return}const obzK=await owPCSave(w.id,obzN,t,obzPt=>r(h=>({...h,...obzPt})));if(obzK!==!0){p(owPCMsg(t,obzK));return}f(!0)}',
    '.update(x).eq("id",w.id);if(!owPCLv(obzA))return;if(N){d(!1),p(g2(N,t));return}const obzK=await owPCSave(w.id,obzN,t,obzPt=>{owPCs.e===obzE&&r(h=>({...h,...obzPt}))},obzA);if(obzK==="S"||!owPCLv(obzA))return;if(d(!1),obzK!==!0){p(owPCMsg(t,obzK));return}owPCs.e===obzE&&f(!0)}')
# guided About step
rep('p(null),c(!0);const obzQ=await owPCPre(y.current,obzP),Oe={bio:ae};','p(null),c(!0);const obzA=owPCBeg(),obzQ=await owPCPre(y.current,obzP,obzA);if(!owPCLv(obzA))return;const Oe={bio:ae};')
rep('const ze=await ht(Oe);if(c(!1),ze){p(ze);return}{const obzK=await owPCSave(','const ze=await ht(Oe);if(!owPCLv(obzA))return;if(ze){c(!1),p(ze);return}{const obzK=await owPCSave(')
rep('obzPt=>obzSP(tt=>({...tt,...obzPt})));if(obzK===!1||obzK==="x"&&!obzP.__xAck){','obzPt=>obzSP(tt=>({...tt,...obzPt})),obzA);if(obzK==="S"||!owPCLv(obzA))return;c(!1);if(obzK===!1||obzK==="x"&&!obzP.__xAck){')
# edits made while a save is pending: the finished save must not tick or overwrite them
rep('f(!1)},k=async()=>{const obzA=owPCBeg();','f(!1)},k=async()=>{const obzA=owPCBeg(),obzE=owPCs.e;')
rep('?{__tch:!0}:{})})),f(!1)}','?{__tch:!0}:{})})),f(!1),owPCs.e++}')
rep('onChange:ae=>obzSP(Oe=>({...Oe,job:String(ae).slice(0,80),__tch:!0,__xAck:!1})),','onChange:ae=>(owPCs.e++,obzSP(Oe=>({...Oe,job:String(ae).slice(0,80),__tch:!0,__xAck:!1}))),')
rep('onCat:(ae,Oe,ze,uu)=>obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})})),lang:n}','onCat:(ae,Oe,ze,uu)=>(owPCs.e++,obzSP(tt=>({...tt,__cat:ae,__catM:!!Oe,__tch:!0,...(ze?{__catT:!0}:{}),...(uu?{__catU:!0}:{})}))),lang:n}')
rep('p(null),c(!0);const obzA=owPCBeg(),','p(null),c(!0);const obzE=owPCs.e,obzA=owPCBeg(),')
rep('obzPt=>obzSP(tt=>({...tt,...obzPt})),obzA);if(obzK==="S"||!owPCLv(obzA))return;c(!1);if(','obzPt=>{owPCs.e===obzE&&obzSP(tt=>({...tt,...obzPt}))},obzA);if(obzK==="S"||!owPCLv(obzA))return;if(c(!1),obzK===!0&&owPCs.e!==obzE)return;if(')
# initial reads wait out in-flight saves
rep('owPCRead(y.id).then(','owPCInit(y.id).then(')
rep('owPCRead(y.current,1).then(','owPCInit(y.current,1).then(')
open(ENT_OUT,'w').write(e)
