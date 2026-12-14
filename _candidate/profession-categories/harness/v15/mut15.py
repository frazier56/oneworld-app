import subprocess,os,re,sys
M=open('/tmp/v15w/migration_profession_categories_v12_row_version_guard.sql').read()
S=open('/tmp/v15w/snip_v15.js').read()
fn=re.search(r"create or replace function public\.profiles_profession_category_guard\(\).*?end \$\$;",M,re.S).group(0)
tr=re.search(r"drop trigger if exists profiles_profession_category_guard.*?;\ncreate trigger.*?;",M,re.S).group(0)
srv=[("server compares wrong (<> -> =)","<> new.profession_expected_version","= new.profession_expected_version"),
("server check removed","if coalesce(old.profession_row_version, 0) <> new.profession_expected_version then\n      return old;","if false then\n      return old;"),
("server returns NULL","return old;\n    end if;\n    new.profession_row_version","return null;\n    end if;\n    new.profession_row_version"),
("version not incremented","coalesce(old.profession_row_version, 0) + 1;","coalesce(old.profession_row_version, 0);"),
("version bumps by 2","coalesce(old.profession_row_version, 0) + 1;","coalesce(old.profession_row_version, 0) + 2;"),
("expected persists","new.profession_expected_version := null;                                      -- consumed","null;                                      -- consumed"),
("null version not treated as 0","coalesce(old.profession_row_version, 0) <> new","old.profession_row_version <> new"),
("rule P removed","if coalesce(old.profession_category_manual, false) and not coalesce(new.profession_category_manual, false) then","if false then")]
cli=[]
def cm(name,old,new,n=1):
    assert S.count(old)>=1,(name,old[:40]);cli.append((name,old,new))
import json
open('/tmp/v15w/mut_client_probe.txt','w').write('')
res=[]
def sh(cmd,env=None):
    e=dict(os.environ,PGPORT='55489');e.update(env or {})
    return subprocess.run(cmd,shell=True,cwd='/tmp/v15w/t',env=e,capture_output=True,text=True)
def run(name,db,snip):
    r=sh("QUICK=1 EXPECT_FAIL=1 DB=%s DB2=t11 SNIP=%s ENTRY=/tmp/v15w/entry_v15.js timeout 900 node v15.test.mjs | tail -1 | cut -c1-200"%(db,snip))
    killed=r.returncode==0
    res.append((name,killed,r.stdout.strip()[:120]));print(("KILLED  " if killed else "SURVIVED"),name,flush=True)
for i,(n,o,nw) in enumerate(srv):
    assert o in fn,n
    db="tmut%d"%i
    sh('psql -h 127.0.0.1 -U postgres -p 55489 -d postgres -c "drop database if exists %s" -c "create database %s template t15a"'%(db,db))
    open('/tmp/v15w/mut_fn.sql','w').write(fn.replace(o,nw,1))
    sh('psql -h 127.0.0.1 -U postgres -p 55489 -d %s -f /tmp/v15w/mut_fn.sql'%db)
    run("server: "+n,db,'/tmp/v15w/snip_v15.js')
    sh('psql -h 127.0.0.1 -U postgres -p 55489 -d postgres -c "drop database if exists %s"'%db)
cmut=[("nonce compare removed","if(w.profession_save_nonce!==nn)return{error:null,none:!1,sup:!0}","if(0)return{error:null,none:!1,sup:!0}"),
("superseded (sup) not detected","if(R.sup)return\"N\"","if(0)return\"N\""),
("read-back newer-version check removed","Number(d.profession_row_version)>owPCs.tk[A].v)return\"N\"","0)return\"N\""),
("prev-wait removed","await owPCPrev(rec.A);",""),
("expected version not sent","profession_expected_version:rec.v,",""),
("chain: later write of same save uses stale version","rec.v=Number(w.profession_row_version)||0","0")]
for i,(n,o,nw) in enumerate(cmut):
    assert o in S,n
    p='/tmp/v15w/mut_snip%d.js'%i;open(p,'w').write(S.replace(o,nw,1))
    run("client: "+n,'t15a',p)
print("KILLED %d/%d"%(sum(1 for r in res if r[1]),len(res)))
for r in res:
    if not r[1]:print("SURVIVED:",r[0],r[2])
open('/tmp/v15w/res/mut15.log','w').write("\n".join(("KILLED  " if r[1] else "SURVIVED ")+r[0] for r in res)+"\nKILLED %d/%d\n"%(sum(1 for r in res if r[1]),len(res)))
