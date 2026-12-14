# mutants: each must make the v14 hostile suite (QUICK) or the order model FAIL. usage: python3 mut14.py <snip> <entry> <migration> <tdir>
import sys,subprocess,os,re
SN,EN,MG,TD=sys.argv[1:5];snip=open(SN).read();ent=open(EN).read();mig=open(MG).read()
P="psql -h 127.0.0.1 -p 55489 -U postgres -v ON_ERROR_STOP=1 -q"
MC="/dev/shm/w14/r/_candidate/profession-categories"
def mkdb(sqltext):
    subprocess.run(f'{P} -d postgres -c "drop database if exists t12m" -c "create database t12m" >/dev/null 2>&1',shell=True,check=True)
    steps=["harness/v8/sql/stub.sql","migration_profession_categories.sql","migration_profession_categories_v8_server_marker.sql","migration_profession_categories_v9_manual_intent.sql","migration_profession_categories_v10_server_owned.sql","migration_profession_categories_v11_other_is_manual.sql"]
    for s in steps: subprocess.run(f'{P} -d t12m -f {MC}/{s} >/dev/null 2>&1',shell=True,check=True)
    open("/dev/shm/w14/m.sql","w").write(sqltext);subprocess.run(f'{P} -d t12m -f /dev/shm/w14/m.sql >/dev/null 2>&1',shell=True,check=True)
def run(name,s,e,m):
    open("/dev/shm/w14/ms.js","w").write(s);open("/dev/shm/w14/me.js","w").write(e);mkdb(m)
    env=dict(os.environ,DB="t12m",SNIP="/dev/shm/w14/ms.js",ENTRY="/dev/shm/w14/me.js",QUICK="1")
    a=subprocess.run(["node",TD+"/v14.test.mjs"],env=env,capture_output=True,text=True,timeout=300)
    b=subprocess.run(["node",TD+"/model14.mjs"],env=env,capture_output=True,text=True,timeout=120)
    caught=a.returncode!=0 or b.returncode!=0
    print(("CAUGHT " if caught else "SURVIVED ")+name,flush=True);return caught
def sub(txt,a,b,cnt=1):
    assert txt.count(a)>=1,(a[:60]);return txt.replace(a,b,cnt)
M=[]
M.append(("server compares > instead of <",snip,ent,sub(mig,"new.profession_save_token < old.profession_save_token","new.profession_save_token > old.profession_save_token")))
M.append(("server check removed",snip,ent,sub(mig,"return old;","null;")))
M.append(("server returns NULL (skips row) not OLD",snip,ent,sub(mig,"return old;","return null;")))
M.append(("server <= (equal token ignored)",snip,ent,sub(mig,"new.profession_save_token < old.profession_save_token","new.profession_save_token <= old.profession_save_token")))
M.append(("trigger not fired on token column",snip,ent,sub(mig,"profession_category_title, profession_save_token on","profession_category_title on")))
M.append(("initial PATCH carries no token (std)",snip,sub(ent,"owPCUpd(w.id,x,owPCs.tk[obzA])","owPCUpd(w.id,x,0)"),mig))
M.append(("initial PATCH carries no token (guided)",snip,sub(ent,"owPCUpd(y.current,Oe,owPCs.tk[obzA])","owPCUpd(y.current,Oe,0)"),mig))
M.append(("category PATCH carries no token",sub(snip,"TK=owPCs.tk[A],","TK=0,"),ent,mig))
M.append(("superseded not detected",sub(snip,"sup:!!(wt&&w&&","sup:!!(!1&&w&&"),ent,mig))
M.append(("read-back superseded not detected",sub(snip,'if(owPCs.tk[A]&&d.profession_save_token!=null','if(!1&&d.profession_save_token!=null'),ent,mig))
M.append(("N treated as success (std)",snip,sub(ent,'if(obzU.sup){d(!1),p(owPCMsg(t,"N"));return}',''),mig))
M.append(("N treated as success (guided)",snip,sub(ent,'if(obzU.sup){c(!1),p(owPCMsg(n,"N"));return}',''),mig))
M.append(("category write error ignored",sub(snip,"if(u)return owPCPS(e,t),!1;if(R.sup)return\"N\";","if(R.sup)return\"N\";"),ent,mig))
M.append(("token not monotonic across loads",sub(snip,"Math.max(Date.now()*1e3,m+1,owPCs.tm+1)","Date.now()*1e3-Math.floor(Math.random()*1e4)"),ent,mig))
M.append(("token not monotonic in page",sub(snip,"Math.max(Date.now()*1e3,m+1,owPCs.tm+1)","Date.now()*1e3"),ent,mig))
M.append(("Done does not wait",sub(snip,"while(owPCs.pend.size>0&&","while(!1&&"),ent,mig))
M.append(("pending never cleared",sub(snip,"owPCEnd=A=>{owPCs.pend.delete(A)}","owPCEnd=A=>{}"),ent,mig))
M.append(("Done button bypasses wait",snip,sub(ent,"owPCWait().then(()=>window.location.replace(e))","window.location.replace(e)"),mig))
M.append(("missing-column fallback removed",sub(snip,"if(wt&&r.error&&owPCColErr(r.error))","if(!1)"),ent,mig))
caught=sum(run(*x) for x in M);print(f"MUTANTS {caught}/{len(M)} caught")
