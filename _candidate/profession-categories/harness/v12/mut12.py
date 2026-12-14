import subprocess,os
W='/tmp/p11/w12';V11='/tmp/p11/w';B='/tmp/p11';os.makedirs('/tmp/p12m',exist_ok=True)
snip=open(W+'/client_snippet.js').read();ent=open(W+'/entry_v12.js').read();mig=open(V11+'/migration_profession_categories_v11_other_is_manual.sql').read()
def rep(s,a,b):
    assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
M=[
 # --- carried from v10 (strings follow the v11 code)
 ("client: late reads not discarded (token check removed)",'snip',lambda s:rep(s,'return tok<=K.w?{data:null,error:{code:"LATE",message:"superseded by a newer write"}}:r}','return r}')),
 ("client: manual blank not remembered (v9 apply)",'snip',lambda s:rep(s,'if(!c)return{...S,__cat:null,__catM:!0,__catT:!1}','if(!c)return S')),
 ("client: no read-back hydration after write (FIN never calls back)",'snip',lambda s:rep(s,'cb&&cb({__cat:d.profession_category||null,','!1&&cb({__cat:d.profession_category||null,')),
 ("client: title token never sent",'snip',lambda s:rep(s,'ti=fl&&!owPCST.nt;','ti=!1;')),
 ("client: Pre-seen manual value is re-written (no skip)",'snip',lambda s:rep(s,'if(t.__catV&&!t.__catU)return await FIN();','if(!1)return;')),
 ("client: no fallback when the title column is missing",'snip',lambda s:rep(s,'if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;','if(!1){')),
 ("client: write confirmation does not bump the token",'snip',lambda s:rep(s,'owPCPC(e),owPCWr(e);return await FIN()','owPCPC(e);return await FIN()')),
 ("client: typing infers into a manual blank (callback loses manual flag)",'ent',lambda s:rep(s,'obzPt=>{owPCs.e===obzE&&r(h=>({...h,...obzPt}))},obzA);if(obzK==="S"','obzPt=>{owPCs.e===obzE&&r(h=>({...h,...obzPt,__catM:!!obzPt.__cat&&!!obzPt.__catM}))},obzA);if(obzK==="S"')),
 # --- v11 client
 ("v11 client: manual Other read back as non-manual (apply)",'snip',lambda s:rep(s,'if(c)return{...S,__cat:c,__catM:!0}','if(c&&c!=="other")return{...S,__cat:c,__catM:!0}')),
 ("v11 client: classifier runs for a manual Other",'snip',lambda s:rep(s,'if(r&&(s==="other"&&!t.__catM||','if(r&&(s==="other"||')),
 ("v11 client: explicit Other written as automatic (manual flag dropped)",'snip',lambda s:rep(s,'const mn=!cl&&(!!s&&!!t.__catM||','const mn=!cl&&(!!s&&s!=="other"&&!!t.__catM||')),
 ("v11 client: shortcut save shows the pre-read value (no read-back)",'snip',lambda s:rep(s,'if(t.__catV&&!t.__catU)return await FIN();','if(t.__catV&&!t.__catU)return cb&&cb({__cat:t.__cat||null,__catM:!0,__catT:!1,__catU:!1,__catR:!0}),!0;')),
 ("v11 client: read-back failure still shows the guess",'snip',lambda s:rep(s,'if(!d)return"x";','if(!d)return cb&&cb({__cat:t.__cat||null,__catM:!!t.__catM,__catT:!1,__catU:!1,__catR:!0}),!0;')),
 ("v11 client: no read-back when no category write is needed",'snip',lambda s:rep(s,'t.__catX&&owPCChg(t)?"x":await FIN()','t.__catX&&owPCChg(t)?"x":!0')),
 ("v11 client: no read-back after the category write",'snip',lambda s:rep(s,'owPCPC(e),owPCWr(e);return await FIN()','owPCPC(e),owPCWr(e);return!0')),
 ("v11 client: read-back tried once (no retry)",'snip',lambda s:rep(s,'for(let i=0;i<2;i++){if(!L())return"S";let rb=null','for(let i=0;i<1;i++){if(!L())return"S";let rb=null')),
 # --- v12 attempt-id mutants
 ("v12: stale attempt sets UI (read-back not checked for liveness: older attempt applies its callback and reports success)",'snip',lambda s:rep(s,'clearTimeout(T);if(!L())return"S";','clearTimeout(T);')),
 ("v12: a superseded read-back is reported as success (v11 behaviour)",'snip',lambda s:rep(s,'if(d==="S")return"S";if(!d)return"x";','if(d==="S")return!0;if(!d)return"x";')),
 ("v12: liveness always true",'snip',lambda s:rep(s,'owPCLv=A=>A===void 0||A===owPCs.a','owPCLv=A=>!0')),
 ("v12: tick not cleared when a new save starts",'ent',lambda s:rep(s,'const obzA=owPCBeg(),obzE=owPCs.e;p(null),d(!0),f(!1);','const obzA=owPCBeg(),obzE=owPCs.e;p(null),d(!0);')),
 ("v12: Save released before category confirmation (not pending)",'ent',lambda s:rep(s,'.update(x).eq("id",w.id);if(!owPCLv(obzA))return;if(N){','.update(x).eq("id",w.id);d(!1);if(!owPCLv(obzA))return;if(N){')),
 ("v12: standalone ignores a superseded result (shows its message/tick)",'ent',lambda s:rep(s,'obzA);if(obzK==="S"||!owPCLv(obzA))return;if(d(!1),obzK!==!0){','obzA);if(d(!1),obzK!==!0&&obzK!=="S"){')),
 ("v12: guided superseded attempt may advance/dismiss",'ent',lambda s:rep(s,'obzA);if(obzK==="S"||!owPCLv(obzA))return;if(c(!1)','obzA);if(c(!1)')),
 ("v12: guided callback not edit-guarded / unguarded",'ent',lambda s:rep(s,'obzPt=>{owPCs.e===obzE&&obzSP(tt=>({...tt,...obzPt}))},obzA)','obzPt=>{obzSP(tt=>({...tt,...obzPt}))},obzA)')),
 ("v12: tick set although the user edited during the save",'ent',lambda s:rep(s,'owPCs.e===obzE&&f(!0)}','f(!0)}')),
 ("v12: callback overwrites edits made during the save",'ent',lambda s:rep(s,'obzPt=>{owPCs.e===obzE&&r(h=>({...h,...obzPt}))},obzA);if(obzK==="S"','obzPt=>{r(h=>({...h,...obzPt}))},obzA);if(obzK==="S"')),
 ("v12: attempt id allocated after getUser (late)",'ent',lambda s:rep(rep(s,'k=async()=>{const obzA=owPCBeg(),obzE=owPCs.e;p(null),d(!0),f(!1);const{data:{user:w}}=await C.auth.getUser();if(!owPCLv(obzA))return;','k=async()=>{p(null),d(!0),f(!1);const{data:{user:w}}=await C.auth.getUser();const obzA=owPCBeg(),obzE=owPCs.e;if(!owPCLv(obzA))return;'),'f(!1)},k=async()=>{','f(!1)},k=async()=>{')),
 ("v12: stale write failure leaves a pending marker",'snip',lambda s:rep(s,'if(!L())return"S";if(u)return owPCPS(e,t),!1;','if(u)return owPCPS(e,t),!1;if(!L())return"S";')),
 ("v12: stale pre-read leaves a pending marker",'snip',lambda s:rep(s,'if(x)return L()&&owPCPS(e,t),','if(x)return owPCPS(e,t),')),
 ("v12: superseded attempt still issues its category write",'snip',lambda s:rep(s,'if(!L())return"S";\nconst mn=','\nconst mn=')),
 ("v12: no read timeout (hung read pends forever)",'snip',lambda s:rep(s,'rb=await Promise.race([owPCRead(e,1),new Promise(z=>{T=setTimeout(()=>z(null),owPCcfg.to)})])','rb=await owPCRead(e,1)')),
 ("v12: re-opened editor reads once (does not wait out an in-flight save)",'ent',lambda s:rep(s,'owPCInit(y.id).then(','owPCRead(y.id).then(')),
 ("v12: superseded attempt resurrects state via token bump (owPCWr ungated)",'snip',lambda s:rep(s,'L()&&owPCWr(e);','owPCWr(e);')),
 ("v11 copy: hint still promises re-filing",'ent',lambda s:rep(s,'Your profile stays in Other until you pick a better-fit category.','We\'ll file it in the best-fit category when you save, and you can change it after.')),
 # --- v11 server
 ("v11 server: Rule P removed (automatic write may demote manual)",'mig',lambda s:rep(s,"if coalesce(old.profession_category_manual, false) and not coalesce(new.profession_category_manual, false) then","if false then")),
 ("v11 server: explicit-Other exception restored",'mig',lambda s:rep(s,"and not coalesce(new.profession_category_manual, false) then","and not coalesce(new.profession_category_manual, false)\n     and new.profession_category is distinct from 'other' then")),
 ("v11 server: Rule T removed (outdated automatic write accepted)",'mig',lambda s:rep(s,"if mk is distinct from public.profession_norm(new.job_title) then","if false then")),
 ("v11 server: token not consumed",'mig',lambda s:rep(s,"  new.profession_category_title := null;              -- consumed: the token never persists\n","")),
 ("v11 server: token compared without normalisation",'mig',lambda s:rep(s,"mk text := public.profession_norm(new.profession_category_title);","mk text := new.profession_category_title;")),
 ("v11 server: manual rows can go stale",'mig',lambda s:rep(s,"    new.profession_category_stale := false;\n    return new;\n  end if;\n  -- T:","    return new;\n  end if;\n  -- T:")),
 ("v11 server: outdated write also clears stale",'mig',lambda s:rep(s,"new.profession_category_stale := old.profession_category_stale;","new.profession_category_stale := false;")),
]
res=[]
P=['psql','-h','127.0.0.1','-p','55489','-U','postgres','-v','ON_ERROR_STOP=1','-q']
SEL=os.environ.get("ONLYI")
for i,(name,kind,f) in enumerate(M):
    if SEL and str(i) not in SEL.split(","): continue
    sp=W+'/client_snippet.js';ep=W+'/entry_v12.js';db='t11'
    if kind=='snip':
        ns=f(snip);sp=f'/tmp/p12m/s{i}.js';open(sp,'w').write(ns);ep=f'/tmp/p12m/e{i}.js';open(ep,'w').write(rep(ent,snip,ns))
    elif kind=='ent':
        ep=f'/tmp/p12m/e{i}.js';open(ep,'w').write(f(ent))
    else:
        mp=f'/tmp/p12m/m{i}.sql';open(mp,'w').write(f(mig));db='t11m'
        subprocess.run(P+['-d','postgres','-c','drop database if exists t11m','-c','create database t11m'],check=True,capture_output=True)
        for fl in [B+'/stub.sql',B+'/migration_profession_categories.sql',B+'/migration_profession_categories_v8_server_marker.sql',B+'/migration_profession_categories_v9_manual_intent.sql',B+'/migration_profession_categories_v10_server_owned.sql',mp]:
            subprocess.run(P+['-d','t11m','-f',fl],check=True,capture_output=True)
    env=dict(os.environ,SNIP=sp,ENTRY=ep,DB=db,MDB=db,PGPORT='55489')
    fails=[];by=[]
    for t in ('v12.test.mjs','holds.test.mjs','v11.test.mjs','v10.test.mjs')+(('drift.test.mjs',) if kind!='mig' else ()):
        r=subprocess.run(['node',t],cwd='/tmp/p11/t12',env=env,capture_output=True,text=True)
        fl=[l for l in r.stdout.splitlines() if l.startswith('FAIL')]
        if r.returncode and not r.stdout.strip(): fl.append('crash '+r.stderr[-200:])
        if fl:
            by.append(t.split('.')[0]);fails+=fl;break
    if not fails:
        r=subprocess.run(['node','model.mjs'],cwd='/tmp/p11/t12',env=dict(env,ONLY='0,2,4',KIND='ss'),capture_output=True,text=True)
        if r.returncode: fails=['model violations'];by=['interleaving model']
    res.append((name,bool(fails),','.join(by),len(fails)))
    print(('CAUGHT ' if fails else 'SURVIVED ')+name+f' [{",".join(by)}; {len(fails)} failing]',flush=True)
open('/tmp/p11/res12/mutations.txt','w').write('\n'.join(('CAUGHT ' if c else 'SURVIVED ')+n+f' [{b}; {k}]' for n,c,b,k in res)+'\n')
