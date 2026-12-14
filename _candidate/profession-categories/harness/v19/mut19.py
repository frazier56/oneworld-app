# Mutants of v19: each must be KILLED. Needs scratch Postgres on 55489 (DB t18a, t18d for the bridge). Usage: python3 mut19.py
import subprocess,os,time
W="/tmp/v19w/mut";os.makedirs(W,exist_ok=True)
H=os.path.dirname(os.path.abspath(__file__));E0="/tmp/v19w/entry_v19.js";S0="/tmp/v19w/s19.js"
env=dict(os.environ,PGPORT="55489",DB="t18a")
def sh(c,t=170):
    r=subprocess.run(c,shell=True,capture_output=True,text=True,timeout=t,env=env);return r.returncode,(r.stdout+r.stderr)
def mutate(name,where,a,b):
    src=open(E0 if where=="entry" else S0).read();assert src.count(a)>=1,(name,"anchor missing");src=src.replace(a,b,1)
    e=W+"/e_"+name+".js";s=W+"/s_"+name+".js"
    open(e,"w").write(src if where=="entry" else open(E0).read());open(s,"w").write(src if where=="snip" else open(S0).read());return e,s
M=[("N1 draft ignored on restore","snip","dc=P.__catU?null:owPCDC(dcr)","dc=null"),
   ("N2 in-memory explicit pick loses to the draft","snip","dc=P.__catU?null:owPCDC(dcr)","dc=owPCDC(dcr)"),
   ("N3 invalid slug accepted","snip","owPCats.some(g=>g[0]===x.c)","!0"),
   ("N4 restored pick is not marked explicit (inference can overwrite)","snip","o.__catM=dc.m;o.__catU=!0;","o.__catM=dc.m;")]
BR=[("B1 onCat does not persist the explicit pick","entry","(uu||obzP.__catU)&&obzDraftSet(y.current,\"cat\",JSON.stringify({c:ae||null,m:!!Oe&&!!ae})),",""),
    ("B2 effect does not pass the category draft","entry",',obzDraft(y.current,"cat")))})(),',')))})(),'),
    ("B3 category draft not cleared after Continue","entry",'obzDraftSet(y.current,"job",""),obzDraftSet(y.current,"cat",""),obzGo','obzDraftSet(y.current,"job",""),obzGo'),
    ("B4 draft written for inferred picks too (typing suggestion)","entry",'(uu||obzP.__catU)&&obzDraftSet','(!0)&&obzDraftSet')]
killed=0;tot=0
for i,(nm,wh,a,b) in enumerate(M):
    e,s=mutate("n%d"%i,wh,a,b);tot+=1
    rc,o=sh(f"cd /tmp/v19w && DB=t18a SNIP={s} ENTRY={e} nice node v19.test.mjs",170)
    ok=rc!=0;killed+=ok;print(("KILLED  " if ok else "SURVIVED"),nm,"|",[l for l in o.splitlines() if l.startswith("FAIL")][:1],flush=True)
for i,(nm,wh,a,b) in enumerate(BR):
    e,s=mutate("b%d"%i,wh,a,b);tot+=1
    sh(f"cd {H} && ./build18.sh {e} {s} {W}/hx{i}",90)
    sh("pkill -f 'bridge19.mjs' || true",10)
    subprocess.Popen(f"cd /tmp/v19w && PGPORT=55489 BDB=t18d ROOT={W}/hx{i} nice node bridge19.mjs >/dev/null 2>&1",shell=True,env=env);time.sleep(2)
    rc,o=sh(f"cd {H} && MODES=guided LANGS=en DARKS=0 OUT={W}/shots python3 shot19.py",170)
    ok=rc!=0;killed+=ok;print(("KILLED  " if ok else "SURVIVED"),nm,"|",[l for l in o.splitlines() if l.startswith("FAIL")][:1],flush=True)
print(f"MUTANTS killed {killed}/{tot}")
