# v13 mutants: each must be caught by v13.test.mjs (run on its own database) or model_r.mjs
import subprocess,os,sys
W=os.environ.get('W','/dev/shm/w13/w');O=W+'/mut';os.makedirs(O,exist_ok=True);T=os.path.dirname(os.path.abspath(__file__))+'/t'
snip=open(W+'/client_snippet.js').read();ent=open(W+'/entry_v13.js').read()
def rep(s,a,b):
    assert s.count(a)==1,(a[:60],s.count(a));return s.replace(a,b)
M=[
 ("no queue: Acq does not wait for the previous section",'snip',lambda s:rep(s,'await Promise.race([prev,new Promise(z=>{T=setTimeout(z,owPCcfg.wq)})]);','')),
 ("queue tail never advances (each section waits on a resolved promise)",'snip',lambda s:rep(s,'let done;owPCs.q=new Promise(z=>{done=z});','let done;new Promise(z=>{done=z});')),
 ("queue is per call, not module-level",'snip',lambda s:rep(s,'async function owPCAcq(A){const prev=owPCs.q;','async function owPCAcq(A){const prev=Promise.resolve();')),
 ("queue wait never times out (cap removed): forced path hangs",'snip',lambda s:rep(s,'setTimeout(z,owPCcfg.wq)','setTimeout(z,9e8)')),
 ("no re-assert: older late completion is not replayed",'snip',lambda s:rep(s,'sec.by&&owPCReplay()','!1&&owPCReplay()')),
 ("re-assert flag never set (older section not marked bypassed)",'snip',lambda s:rep(s,'x.A!==A&&(x.by=!0)','x.A!==A&&(x.by=!1)')),
 ("re-assert skipped for the newest attempt",'snip',lambda s:rep(s,'if(!t||!t.e)return;','return;')),
 ("re-assert sends only the category write (not the title/profile PATCH)",'snip',lambda s:rep(s,'if(t.w.p)await t.w.p();','')),
 ("re-assert sends only the title/profile PATCH (not the category)",'snip',lambda s:rep(s,'if(t.w.c)await t.w.c();','')),
 ("category PATCH not recorded for re-assert",'snip',lambda s:rep(s,'owPCRec(A,"c",()=>W(B()),e,cb);','')),
 ("section release forgotten on the live path (standalone finally removed)",'ent',lambda s:rep(s,'owPCs.e===obzE&&f(!0)}finally{obzR()}}','owPCs.e===obzE&&f(!0)}finally{}}')),
 ("superseded waiter keeps the lock (standalone)",'ent',lambda s:rep(s,'if(!owPCLv(obzA)){obzR();return}try{const{data:{user:w}}','if(!owPCLv(obzA)){return}try{const{data:{user:w}}')),
 ("standalone initial PATCH outside the queue",'ent',lambda s:rep(s,'const obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const{data:{user:w}}','const obzR=()=>{};try{const{data:{user:w}}')),
 ("guided About outside the queue",'ent',lambda s:rep(s,'obzR=await owPCAcq(obzA);if(!owPCLv(obzA)){obzR();return}try{const obzQ','obzR=()=>{};try{const obzQ')),
 ("guided release forgotten",'ent',lambda s:rep(s,'}obzGo("setupLinks")}finally{obzR()},$e='.replace('},$e=','},$e='),'}obzGo("setupLinks")}finally{}},$e=') if False else rep(s,'}obzGo("setupLinks")}finally{obzR()}},$e=','}obzGo("setupLinks")}finally{}},$e=')),
 ("standalone initial PATCH not recorded for re-assert",'ent',lambda s:rep(s,'owPCRec(obzA,"p",obzW,w.id);','')),
 ("guided PATCH not recorded for re-assert",'ent',lambda s:rep(s,'owPCRec(obzA,"p",obzW,y.current);','')),
 ("queue released only after the initial PATCH (category write and read-back unqueued)",'ent',lambda s:rep(s,'const{error:N}=await obzW();if(!owPCLv(obzA))return;','const{error:N}=await obzW();obzR();if(!owPCLv(obzA))return;')),
]
SEL=os.environ.get("ONLYI");res=[]
for i,(name,kind,f) in enumerate(M):
    if SEL and str(i) not in SEL.split(","): continue
    ns=snip;ne=ent
    if kind=='snip': ns=f(snip);ne=rep(ent,snip,ns)
    else: ne=f(ent)
    sp=f'{O}/s{i}.js';ep=f'{O}/e{i}.js';open(sp,'w').write(ns);open(ep,'w').write(ne)
    db=os.environ.get('MDBN','t11')
    env=dict(os.environ,SNIP=sp,ENTRY=ep,DB=db,MDB=db)
    try:
        r=subprocess.run(['node','v13.test.mjs'],cwd=T,env=env,capture_output=True,text=True,timeout=250)
        out=r.stdout+r.stderr;caught=r.returncode!=0
    except subprocess.TimeoutExpired:
        out='FAIL hang (timeout)';caught=True
    if not caught:
        try:
            r2=subprocess.run(['node','model_r.mjs'],cwd=T,env=env,capture_output=True,text=True,timeout=250);caught=r2.returncode!=0;out+=r2.stdout
        except subprocess.TimeoutExpired:
            out+='FAIL hang';caught=True
    nf=sum(1 for l in out.splitlines() if l.startswith('FAIL'))
    print(f"{i} {'CAUGHT' if caught else 'SURVIVED'} ({nf} failing checks) {name}",flush=True)
