import subprocess,os
W='/tmp/p11/w';B='/tmp/p11';os.makedirs('/tmp/p11m',exist_ok=True)
snip=open(W+'/client_snippet.js').read();ent=open(W+'/entry_v11.js').read();mig=open(W+'/migration_profession_categories_v11_other_is_manual.sql').read()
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
 ("client: typing infers into a manual blank (callback loses manual flag)",'ent',lambda s:rep(s,'obzPt=>r(h=>({...h,...obzPt}))','obzPt=>r(h=>({...h,...obzPt,__catM:!!obzPt.__cat&&!!obzPt.__catM}))')),
 # --- v11 client
 ("v11 client: manual Other read back as non-manual (apply)",'snip',lambda s:rep(s,'if(c)return{...S,__cat:c,__catM:!0}','if(c&&c!=="other")return{...S,__cat:c,__catM:!0}')),
 ("v11 client: classifier runs for a manual Other",'snip',lambda s:rep(s,'if(r&&(s==="other"&&!t.__catM||','if(r&&(s==="other"||')),
 ("v11 client: explicit Other written as automatic (manual flag dropped)",'snip',lambda s:rep(s,'const mn=!cl&&(!!s&&!!t.__catM||','const mn=!cl&&(!!s&&s!=="other"&&!!t.__catM||')),
 ("v11 client: shortcut save shows the pre-read value (no read-back)",'snip',lambda s:rep(s,'if(t.__catV&&!t.__catU)return await FIN();','if(t.__catV&&!t.__catU)return cb&&cb({__cat:t.__cat||null,__catM:!0,__catT:!1,__catU:!1,__catR:!0}),!0;')),
 ("v11 client: read-back failure still shows the guess",'snip',lambda s:rep(s,'if(!d)return"x";','if(!d)return cb&&cb({__cat:t.__cat||null,__catM:!!t.__catM,__catT:!1,__catU:!1,__catR:!0}),!0;')),
 ("v11 client: no read-back when no category write is needed",'snip',lambda s:rep(s,'t.__catX&&owPCChg(t)?"x":await FIN()','t.__catX&&owPCChg(t)?"x":!0')),
 ("v11 client: no read-back after the category write",'snip',lambda s:rep(s,'owPCPC(e),owPCWr(e);return await FIN()','owPCPC(e),owPCWr(e);return!0')),
 ("v11 client: read-back tried once (no retry)",'snip',lambda s:rep(s,'for(let i=0;i<2;i++){let rb=null','for(let i=0;i<1;i++){let rb=null')),
 ("v11 client: read-back superseded by a newer write is reported unconfirmed",'snip',lambda s:rep(s,'if(d==="L")return!0;','if(d==="L")return"x";')),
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
    sp=W+'/client_snippet.js';ep=W+'/entry_v11.js';db='t11'
    if kind=='snip':
        ns=f(snip);sp=f'/tmp/p11m/s{i}.js';open(sp,'w').write(ns);ep=f'/tmp/p11m/e{i}.js';open(ep,'w').write(rep(ent,snip,ns))
    elif kind=='ent':
        ep=f'/tmp/p11m/e{i}.js';open(ep,'w').write(f(ent))
    else:
        mp=f'/tmp/p11m/m{i}.sql';open(mp,'w').write(f(mig));db='t11m'
        subprocess.run(P+['-d','postgres','-c','drop database if exists t11m','-c','create database t11m'],check=True,capture_output=True)
        for fl in [B+'/stub.sql',B+'/migration_profession_categories.sql',B+'/migration_profession_categories_v8_server_marker.sql',B+'/migration_profession_categories_v9_manual_intent.sql',B+'/migration_profession_categories_v10_server_owned.sql',mp]:
            subprocess.run(P+['-d','t11m','-f',fl],check=True,capture_output=True)
    env=dict(os.environ,SNIP=sp,ENTRY=ep,DB=db,MDB=db,PGPORT='55489')
    fails=[];by=[]
    for t in ('v11.test.mjs','holds.test.mjs','v10.test.mjs')+(('drift.test.mjs',) if kind!='mig' else ()):
        r=subprocess.run(['node',t],cwd='/tmp/p11/t',env=env,capture_output=True,text=True)
        fl=[l for l in r.stdout.splitlines() if l.startswith('FAIL')]
        if r.returncode and not r.stdout.strip(): fl.append('crash '+r.stderr[-200:])
        if fl: by.append(t.split('.')[0]);fails+=fl
    if not fails:
        r=subprocess.run(['node','model.mjs'],cwd='/tmp/p11/t',env=dict(env,ONLY='0,2,4',KIND='ss'),capture_output=True,text=True)
        if r.returncode: fails=['model violations'];by=['interleaving model']
    res.append((name,bool(fails),','.join(by),len(fails)))
    print(('CAUGHT ' if fails else 'SURVIVED ')+name+f' [{",".join(by)}; {len(fails)} failing]',flush=True)
open('/tmp/p11/res/mutations.txt','w').write('\n'.join(('CAUGHT ' if c else 'SURVIVED ')+n+f' [{b}; {k}]' for n,c,b,k in res)+'\n')
