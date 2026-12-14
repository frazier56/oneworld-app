import subprocess,os
S=open('/tmp/v17w/s17.js').read()
cm=[("dirty check removed (v16 rule)","owPCs.e!==I.e0||",""),
("title check removed","||typeof j==\"string\"&&String(d.job_title==null?\"\":d.job_title)!==j",""),
("stale flag not set on dirty","if(owPCs.e!==I.e0||typeof j==\"string\"&&String(d.job_title==null?\"\":d.job_title)!==j){owPCs.sx=!0;return}","if(typeof j==\"string\"&&String(d.job_title==null?\"\":d.job_title)!==j){owPCs.sx=!0;return}"),
("missing baseline adopts","if(!I){owPCs.sx=!0;return}","if(!I){}"),
("adopt ignores late race flag","owPCs.ip===ip)owPCAdopt","1)owPCAdopt"),
("stale flag ignored by save","else if(owPCs.sx)return{error:null,none:!1,sup:!0};",""),
("expected version not sent","profession_expected_version:rec.v,",""),
("nonce compare removed","if(w.profession_save_nonce!==nn)return{error:null,none:!1,sup:!0}","if(0)return{error:null,none:!1,sup:!0}")]
res=[]
for i,(n,o,nw) in enumerate(cm):
    if o not in S: print("NOMATCH",n);continue
    p='/tmp/v17w/mut_snip%d.js'%i;open(p,'w').write(S.replace(o,nw,1))
    r=subprocess.run("QUICK=1 DB=t15a DB2=t11 SNIP=%s ENTRY=/tmp/v17w/e17.js timeout 900 nice node v17.test.mjs | grep RESULT | cut -c1-160"%p,shell=True,cwd='/tmp/v17w/t',env=dict(os.environ,PGPORT='55489'),capture_output=True,text=True)
    k=('FAILS' in r.stdout);res.append((n,k));print("KILLED " if k else "SURVIVED",n,r.stdout.strip()[:100],flush=True)
print("KILLED %d/%d"%(sum(k for _,k in res),len(res)))
open('/tmp/v17w/res/mut17.log','w').write("\n".join(("KILLED " if k else "SURVIVED ")+n for n,k in res)+"\n")
