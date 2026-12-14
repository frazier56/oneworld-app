import sys
OLD,NEW,ENT_IN,ENT_OUT=sys.argv[1:5]
e=open(ENT_IN).read();o=open(OLD).read();n=open(NEW).read()
assert e.count(o)==1
e=e.replace(o,n)
def rep(a,b):
    global e
    assert e.count(a)==1,(e.count(a),a[:80])
    e=e.replace(a,b)
# standalone editor: the whole save (getUser, pre-read, initial title/profile PATCH, category PATCH, read-back) is one section of the module-level queue
rep('p(null),d(!0),f(!1);const{data:{user:w}}=await C.auth.getUser();if(!owPCLv(obzA))return;if(!w){',
    'p(null),d(!0),f(!1);const obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const{data:{user:w}}=await C.auth.getUser();if(!owPCLv(obzA))return;if(!w){')
rep('x.is_public=s;const{error:N}=await C.from("profiles").update(x).eq("id",w.id);if(!owPCLv(obzA))return;',
    'x.is_public=s;const obzW=()=>C.from("profiles").update(x).eq("id",w.id);owPCRec(obzA,"p",obzW,w.id);const{error:N}=await obzW();if(!owPCLv(obzA))return;')
rep('owPCs.e===obzE&&f(!0)}','owPCs.e===obzE&&f(!0)}finally{obzR()}}')
# guided About step: same section
rep('obzA=owPCBeg(),obzQ=await owPCPre(y.current,obzP,obzA);if(!owPCLv(obzA))return;const Oe={bio:ae};',
    'obzA=owPCBeg(),obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const obzQ=await owPCPre(y.current,obzP,obzA);if(!owPCLv(obzA))return;const Oe={bio:ae};')
rep('const ze=await ht(Oe);if(!owPCLv(obzA))return;if(ze){c(!1),p(ze);return}','const obzW=()=>ht(Oe);owPCRec(obzA,"p",obzW,y.current);const ze=await obzW();if(!owPCLv(obzA))return;if(ze){c(!1),p(ze);return}')
rep('}obzGo("setupLinks")},$e=async()=>{if(!Re.trim())','}obzGo("setupLinks")}finally{obzR()}},$e=async()=>{if(!Re.trim())')
open(ENT_OUT,'w').write(e)
