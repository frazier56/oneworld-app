import sys
OLD,NEW,ENT_IN,ENT_OUT=sys.argv[1:5]
e=open(ENT_IN).read();o=open(OLD).read();n=open(NEW).read()
assert e.count(o)==1
e=e.replace(o,n)
def rep(a,b):
    global e
    assert e.count(a)==1,(e.count(a),a[:80])
    e=e.replace(a,b)
# standalone editor
rep('const obzA=owPCBeg(),obzE=owPCs.e;p(null),d(!0),f(!1);','const obzA=owPCBeg(),obzE=owPCs.e;try{p(null),d(!0),f(!1);')
rep('const{error:N}=await C.from("profiles").update(x).eq("id",w.id);if(!owPCLv(obzA))return;if(N){d(!1),p(g2(N,t));return}',
    'const obzU=await owPCUpd(w.id,x,owPCs.tk[obzA]),N=obzU.error;if(!owPCLv(obzA))return;if(N){d(!1),p(g2(N,t));return}if(obzU.sup){d(!1),p(owPCMsg(t,"N"));return}')
rep('owPCs.e===obzE&&f(!0)};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"','owPCs.e===obzE&&f(!0)}finally{owPCEnd(obzA)}};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"')
rep('onClick:()=>window.location.replace(e),className:"ow-tap block w-full pt-1 text-center text-[13px] font-medium opacity-55",children:u(t,"Done","Listo")',
    'onClick:()=>{owPCWait().then(()=>window.location.replace(e))},className:"ow-tap block w-full pt-1 text-center text-[13px] font-medium opacity-55",children:u(t,"Done","Listo")')
# guided About step
rep('const obzE=owPCs.e,obzA=owPCBeg(),obzQ=await owPCPre(y.current,obzP,obzA);if(!owPCLv(obzA))return;const Oe={bio:ae};obzP.job.trim()&&(Oe.job_title=obzP.job.trim());const ze=await ht(Oe);if(!owPCLv(obzA))return;if(ze){c(!1),p(ze);return}',
    'const obzE=owPCs.e,obzA=owPCBeg();try{const obzQ=await owPCPre(y.current,obzP,obzA);if(!owPCLv(obzA))return;const Oe={bio:ae};obzP.job.trim()&&(Oe.job_title=obzP.job.trim());const obzU=await owPCUpd(y.current,Oe,owPCs.tk[obzA]);if(!owPCLv(obzA))return;const ze=obzU.error?Fe(obzU.error):obzU.none?u(n,"We could not find your profile to update. Nothing was saved — tell support and we will fix it, your account is fine.","No encontramos su perfil para actualizarlo. No se guardó nada; avísele a soporte y lo arreglaremos. Su cuenta está bien."):null;if(ze){c(!1),p(ze);return}if(obzU.sup){c(!1),p(owPCMsg(n,"N"));return}')
rep('if(obzK===!1||obzK==="x"&&!obzP.__xAck){','if(obzK===!1||obzK==="N"||obzK==="x"&&!obzP.__xAck){')
rep('}obzGo("setupLinks")},$e=async()=>{if(!Re.trim())','}obzGo("setupLinks")}finally{owPCEnd(obzA)}},$e=async()=>{if(!Re.trim())')
open(ENT_OUT,'w').write(e)
