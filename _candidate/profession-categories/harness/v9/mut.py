import subprocess,os,re,shutil
W='/tmp/p9/w';CAT='/tmp/p9/_candidate/profession-categories'
snip=open(W+'/snippet_v9.js').read();ent=open(W+'/entry_v9.js').read();mig=open(W+'/migration_profession_categories_v9_manual_intent.sql').read()
def rep(s,a,b):
    assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
M=[
 ("restore c!==mt (manual lost when it equals inference)",'snip',lambda s:rep(s,'if(c&&c!=="other")return{...S,__cat:c,__catM:!0}','if(c&&c!=="other"&&c!==mt)return{...S,__cat:c,__catM:!0}')),
 ("explicit pick equal to inference stored as auto",'snip',lambda s:rep(s,'!!s&&s!=="other"&&!!t.__catM||','!!s&&s!=="other"&&!!t.__catM&&s!==owPCMatch(r)||')),
 ("omit flags when marker read unknown (__catS only)",'snip',lambda s:rep(s,'fl=t.__catS||!owPCST.nf','fl=!!t.__catS')),
 ("Pre-save skips re-read when read already done",'snip',lambda s:rep(s,'async function owPCPre(e,t){if(!t.__catT||t.__catU)return t;','async function owPCPre(e,t){if(!t.__catT||t.__catU||t.__catR)return t;')),
 ("null category not re-inferred when stale",'snip',lambda s:rep(s,'if(d.profession_category_stale&&!p.__catT)return','if(d.profession_category_stale&&c&&!p.__catT)return')),
 ("guided: no partial-save message for unconfirmed read",'ent',lambda s:rep(s,'if(obzK===!1||obzK==="x"&&!obzP.__xAck){','if(obzK===!1){')),
 ("guided: ack never resets on title edit",'ent',lambda s:rep(s,'__tch:!0,__xAck:!1}))','__tch:!0}))')),
 ("save callbacks keep __catT after write (stale device rewrites)",'ent',lambda s:s.replace('__catR:!0,__catT:!1,__catU:!1','__catR:!0')),
 ("migration without backfill",'mig',lambda s:rep(s,"and profession_category is distinct from public.profession_category_infer(job_title);","and false;")),
 ("trigger: null category never stale",'mig',lambda s:rep(s,"and new.profession_category is not distinct from old.profession_category\n     and not coalesce(old.profession_category_manual, false) then","and new.profession_category is not distinct from old.profession_category\n     and new.profession_category is not null\n     and not coalesce(old.profession_category_manual, false) then")),
 ("trigger: manual rows can go stale",'mig',lambda s:rep(s,"    new.profession_category_stale := false;\n    return new;\n  end if;\n  -- A","    return new;\n  end if;\n  -- A")),
]
res=[]
for i,(name,kind,f) in enumerate(M):
    sp=W+'/snippet_v9.js';ep=W+'/entry_v9.js';mp=W+'/migration_profession_categories_v9_manual_intent.sql';db='t9'
    if kind=='snip':
        ns=f(snip);sp=f'/tmp/p9m/s{i}.js';open(sp,'w').write(ns)
        ne=rep(ent,snip,ns);ep=f'/tmp/p9m/e{i}.js';open(ep,'w').write(ne)
    elif kind=='ent':
        ne=f(ent);ep=f'/tmp/p9m/e{i}.js';open(ep,'w').write(ne)
    else:
        nm=f(mig);mp=f'/tmp/p9m/m{i}.sql';open(mp,'w').write(nm);db='t9m'
        P=['psql','-h','127.0.0.1','-p','55489','-U','postgres','-v','ON_ERROR_STOP=1','-q']
        subprocess.run(P+['-d','postgres','-c','drop database if exists t9m','-c','create database t9m'],check=True,capture_output=True)
        for fl in [CAT+'/harness/v8/sql/stub.sql',CAT+'/migration_profession_categories.sql',mp]:
            subprocess.run(P+['-d','t9m','-f',fl],check=True,capture_output=True)
    env=dict(os.environ,SNIP=sp,ENTRY=ep,DB=db,MIG=mp)
    r=subprocess.run(['node','v9.test.mjs'],cwd='/tmp/p9h/t',env=env,capture_output=True,text=True)
    fails=[l for l in r.stdout.splitlines() if l.startswith('FAIL')]
    by='logic tests'
    if not fails:
        env2=dict(env,N='300',SEED='4242');r2=subprocess.run(['node','sweep.mjs'],cwd='/tmp/p9h/t',env=env2,capture_output=True,text=True)
        if r2.returncode!=0: fails=[l for l in r2.stdout.splitlines() if 'msg' in l][:1] or ['sweep failed'];by='property sweep'
    res.append((name,len(fails)>0,by,len(fails)))
    print(('CAUGHT ' if fails else 'SURVIVED ')+name+f' [{by}, {len(fails)} failing]',flush=True)
open('/tmp/p9h/res/mutations.txt','w').write('\n'.join(('CAUGHT ' if c else 'SURVIVED ')+n+f' [{b}, {k}]' for n,c,b,k in res)+'\n')
