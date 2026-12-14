import subprocess,os
W='/tmp/p10/w';B='/tmp/p10'
snip=open(W+'/client_snippet.js').read();ent=open(W+'/entry_v10.js').read();mig=open(W+'/migration_profession_categories_v10_server_owned.sql').read()
def rep(s,a,b):
    assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
M=[
 ("client: late reads not discarded (token check removed)",'snip',lambda s:rep(s,'return tok<=K.w?{data:null,error:{code:"LATE",message:"superseded by a newer write"}}:r}','return r}'),'logic'),
 ("client: manual blank not remembered (v9 apply)",'snip',lambda s:rep(s,'if(!c)return{...S,__cat:null,__catM:!0,__catT:!1}','if(!c)return S'),'logic'),
 ("client: no read-back hydration after write",'snip',lambda s:rep(s,'rb&&!rb.error&&owPCSrv(rb.data)&&(pt=','!1&&(pt='),'logic'),
 ("client: title token never sent",'snip',lambda s:rep(s,'ti=fl&&!owPCST.nt;','ti=!1;'),'model'),
 ("client: Pre-seen manual value is re-written (no skip)",'snip',lambda s:rep(s,'if(t.__catV&&!t.__catU)return','if(!1)return'),'model'),
 ("client: explicit Other + classifier skips the accepted demotion step",'snip',lambda s:rep(s,'if(cl&&xo&&t.__catS)','if(!1)'),'logic'),
 ("client: no fallback when the title column is missing",'snip',lambda s:rep(s,'if(u&&ti&&owPCColErr(u)){owPCST.nt=!0,ti=!1;','if(!1){'),'logic'),
 ("client: write confirmation does not bump the token",'snip',lambda s:rep(s,'owPCPC(e),owPCWr(e);let pt=null;','owPCPC(e);let pt=null;'),'logic'),
 ("client: typing infers into a manual blank (callback loses manual flag)",'ent',lambda s:rep(s,'obzPt=>r(h=>({...h,...obzPt}))','obzPt=>r(h=>({...h,...obzPt,__catM:!!obzPt.__cat&&!!obzPt.__catM}))'),'logic'),
 ("server: Rule P removed (automatic write may demote manual)",'mig',lambda s:rep(s,"if coalesce(old.profession_category_manual, false) and not coalesce(new.profession_category_manual, false)\n     and new.profession_category is distinct from 'other' then","if false then"),'logic'),
 ("server: Rule P without the explicit-Other exception",'mig',lambda s:rep(s,"\n     and new.profession_category is distinct from 'other' then"," then"),'logic'),
 ("server: Rule T removed (outdated automatic write accepted)",'mig',lambda s:rep(s,"if mk is distinct from public.profession_norm(new.job_title) then","if false then"),'logic'),
 ("server: token not consumed",'mig',lambda s:rep(s,"  new.profession_category_title := null;              -- consumed: the token never persists\n",""),'logic'),
 ("server: token compared without normalisation",'mig',lambda s:rep(s,"mk text := public.profession_norm(new.profession_category_title);","mk text := new.profession_category_title;"),'logic'),
 ("server: manual rows can go stale",'mig',lambda s:rep(s,"    new.profession_category_stale := false;\n    return new;\n  end if;\n  -- T:","    return new;\n  end if;\n  -- T:"),'logic'),
 ("server: outdated write also clears stale",'mig',lambda s:rep(s,"new.profession_category_stale := old.profession_category_stale;","new.profession_category_stale := false;"),'logic'),
]
res=[]
P=['psql','-h','127.0.0.1','-p','55489','-U','postgres','-v','ON_ERROR_STOP=1','-q']
SEL=os.environ.get("ONLYI");
for i,(name,kind,f,by) in enumerate(M):
    if SEL and str(i) not in SEL.split(","): continue
    sp=W+'/client_snippet.js';ep=W+'/entry_v10.js';mp=W+'/migration_profession_categories_v10_server_owned.sql';db='t10'
    if kind=='snip':
        ns=f(snip);sp=f'/tmp/p10m/s{i}.js';open(sp,'w').write(ns);ne=rep(ent,snip,ns);ep=f'/tmp/p10m/e{i}.js';open(ep,'w').write(ne)
    elif kind=='ent':
        ne=f(ent);ep=f'/tmp/p10m/e{i}.js';open(ep,'w').write(ne)
    else:
        nm=f(mig);mp=f'/tmp/p10m/m{i}.sql';open(mp,'w').write(nm);db='t10m'
        subprocess.run(P+['-d','postgres','-c','drop database if exists t10m','-c','create database t10m'],check=True,capture_output=True)
        for fl in [B+'/stub.sql',B+'/migration_profession_categories.sql',B+'/migration_profession_categories_v8_server_marker.sql',B+'/migration_profession_categories_v9_manual_intent.sql',mp]:
            subprocess.run(P+['-d','t10m','-f',fl],check=True,capture_output=True)
    env=dict(os.environ,SNIP=sp,ENTRY=ep,DB=db,MDB=db)
    fails=[]; caught_by='regression+holds'
    for t in ('holds.test.mjs','v10.test.mjs')+(('drift.test.mjs',) if kind!='mig' else ()):
        r=subprocess.run(['node',t],cwd='/tmp/p10/t',env=env,capture_output=True,text=True)
        fails+=[l for l in r.stdout.splitlines() if l.startswith('FAIL')]
        if t=='holds.test.mjs' and r.returncode and not r.stdout.strip(): fails.append('crash '+r.stderr[-200:])
    if not fails and by=='model':
        r=subprocess.run(['node','model.mjs'],cwd='/tmp/p10/t',env=dict(env,ONLY='0,1,3'),capture_output=True,text=True)
        if r.returncode: fails=['model violations: '+r.stdout.strip().splitlines()[-2][:120]] if r.stdout.strip() else ['model crash'];caught_by='interleaving model'
    res.append((name,bool(fails),caught_by,len(fails)))
    print(('CAUGHT ' if fails else 'SURVIVED ')+name+f' [{caught_by}, {len(fails)} failing]',flush=True)
open('/tmp/p10/res/mutations.txt','w').write('\n'.join(('CAUGHT ' if c else 'SURVIVED ')+n+f' [{b}, {k}]' for n,c,b,k in res)+'\n')
