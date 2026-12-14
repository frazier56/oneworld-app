# Mutants of v18: each must be KILLED (a test fails). Usage: python3 mut18.py  (needs scratch Postgres on 55489, DB t18a; browser mutants need the bridge on 56318 with BDB=t18d)
import subprocess,os,shutil,sys
W="/tmp/v18w/mut";os.makedirs(W,exist_ok=True)
H=os.path.dirname(os.path.abspath(__file__));E0="/tmp/v18w/entry_v18.js";S0=H+"/s18.js"
env=dict(os.environ,PGPORT="55489",DB="t18a")
def sh(c,t=170,e=None):
    r=subprocess.run(c,shell=True,capture_output=True,text=True,timeout=t,env=e or env);return r.returncode,(r.stdout+r.stderr)
def mutate(name,where,a,b):
    src=open(E0 if where=="entry" else S0).read();assert src.count(a)>=1,(name,"anchor missing");src=src.replace(a,b,1)
    e=W+"/e_"+name+".js";s=W+"/s_"+name+".js"
    open(e,"w").write(src if where=="entry" else open(E0).read().replace(open(S0).read().rstrip("\n")+"\n",src.rstrip("\n")+"\n") if False else open(E0).read());open(s,"w").write(open(S0).read())
    if where=="entry":open(e,"w").write(src)
    else:open(s,"w").write(src)
    return e,s
NODE=[("M1 std sends every field (no changed-only diff)","entry","if(B[j]===_)continue;",""),
 ("M2 guided always sends bio","entry","obzP.bio!==B.bio&&(Oe.bio=ae)","(Oe.bio=ae)"),
 ("M3 load does not carry the row version","snip","owPCs.cv=Number(d.profession_row_version)||0}else if(d)","owPCs.cv=void 0}else if(d)"),
 ("M4 transient read errors are not retried","snip","te<2","te<0"),
 ("M5 guided title-only edit sends the title but the baseline compare is dropped","entry","obzP.job.trim()&&obzP.job!==B.job&&","obzP.job.trim()&&")]
killed=0;tot=0
for i,(nm,wh,a,b) in enumerate(NODE):
    e,s=mutate("m%d"%i,wh,a,b);tot+=1
    rc,o=sh(f"cd {H} && DB=t18a SNIP={s} ENTRY={e} ONLY=core nice node v18.test.mjs",170)
    ok=rc!=0;killed+=ok;print(("KILLED  " if ok else "SURVIVED"),nm,"|",[l for l in o.splitlines() if l.startswith("FAIL")][:1])
# browser mutants (std en light / guided en light)
BR=[("B1 guided shows controls before the read returns","entry","(obzP.ok&&obzP.__catR)?a.jsxs(a.Fragment,{children:[","!0?a.jsxs(a.Fragment,{children:[","guided"),
    ("B2 standalone failed read shows editable defaults","entry","if(j)slf(!0),p(g2(j,t));else","if(j)p(g2(j,t));else","std")]
for i,(nm,wh,a,b,mode) in enumerate(BR):
    e,s=mutate("b%d"%i,wh,a,b);tot+=1
    rc,o=sh(f"cd {H} && ./build18.sh {e} {s} {W}/hx{i} && ROOT={W}/hx{i} true",60)
    # restart bridge on this root
    sh("pkill -f 'bridge18.mjs' || true",10)
    subprocess.Popen(f"cd /tmp/v18w && PGPORT=55489 BDB=t18d ROOT={W}/hx{i} nice node bridge18.mjs >/dev/null 2>&1",shell=True,env=env);import time;time.sleep(2)
    rc,o=sh(f"cd {H} && MODES={mode} LANGS=en DARKS=0 OUT={W}/shots python3 shot18.py",120)
    ok=rc!=0;killed+=ok;print(("KILLED  " if ok else "SURVIVED"),nm,"|",[l for l in o.splitlines() if l.startswith("FAIL")][:1])
print(f"MUTANTS killed {killed}/{tot}")
