# Builds the C2 Vehicle chunk from C's chunk (bc47f608 Vehicle-jDIkg_Yu.js).
# Fix: initial status read failure/timeout => unknown-state gate (notice + Check again), Send disabled until a successful read.
import sys,hashlib,base64,re
src=open(sys.argv[1]).read(); out=sys.argv[2]
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a,s.count(a)); return s.replace(a,b)
s=src
# 1) timeout-bounded read helper (12 s): a hung read is a failed read
s=rep(s,"async function owRd(i){","function owRdT(i){return Promise.race([owRd(i),new Promise((_,r)=>setTimeout(()=>r(new Error('owRd timeout')),12e3))])}async function owRd(i){")
# 2) confirmed-status state; Send stays disabled until one successful read (or an accepted write) confirmed status
s=rep(s,"[owUnk,owSetUnk]=l.useState(!1)","[owUnk,owSetUnk]=l.useState(!1),[owOk,owSetOk]=l.useState(!1)")
s=rep(s,"owA.current=n,v(j),owSetUnk(!1))","owA.current=n,v(j),owSetOk(!0),owSetUnk(!1))")
s=rep(s,"owA.current=++owW.current,owSetUnk(!1),v(u)","owA.current=++owW.current,owSetOk(!0),owSetUnk(!1),v(u)")
# 3) initial read: failure or timeout with nothing confirmed => unknown notice
s=rep(s,"return owRd(e.id).then(j=>{u&&owGot(t0,j)},()=>{}),()=>{u=!1}","return owRdT(e.id).then(j=>{u&&owGot(t0,j)},()=>{u&&owA.current===0&&owSetUnk(!0)}),()=>{u=!1}")
# 4) Check again and post-failure revalidation use the bounded read
s=rep(s,"owRd(e.id).then(j=>owGot(n,j),()=>{owA.current===0&&owSetUnk(!0)})","owRdT(e.id).then(j=>owGot(n,j),()=>{owA.current===0&&owSetUnk(!0)})")
s=rep(s,"owRd(e.id).then(j=>owGot(t1,j),()=>{owA.current===0&&owSetUnk(!0)})","owRdT(e.id).then(j=>owGot(t1,j),()=>{owA.current===0&&owSetUnk(!0)})")
# 5) Send gate: also requires a confirmed status
s=rep(s,"if(!(x||owRv||owUnk||r.length<M||owIn.length<M))","if(!(x||owRv||owUnk||!owOk||r.length<M||owIn.length<M))")
s=rep(s,"disabled:x||owRv||owUnk||r.length<M||owIn.length<M,","disabled:x||owRv||owUnk||!owOk||r.length<M||owIn.length<M,")
open(out,'w').write(s)
h=hashlib.sha256(s.encode()).digest()
print(len(s))
