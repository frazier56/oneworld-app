# Builds the C3 Vehicle chunk from C2's chunk (f448b80c Vehicle-d7hG__69.js).
# Fix (Max HOLD on C2): Send stays disabled for the WHOLE window while the first approval read is unresolved.
# owCf = a read (or an accepted submit) has authoritatively answered for this vehicle. No answer => no Send, no POST.
import sys,hashlib,base64
src=open(sys.argv[1]).read(); out=sys.argv[2]
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a,s.count(a)); return s.replace(a,b)
s=src
s=rep(s,"[owUnk,owSetUnk]=l.useState(!1);","[owUnk,owSetUnk]=l.useState(!1),[owCf,owSetCf]=l.useState(!1);")
# new vehicle id or re-entry: forget the old answer, wait for a fresh authoritative read
s=rep(s,"if(!c)return;let u=!0;const t0=++owW.current;return owRdT","if(!c)return;let u=!0;owSetCf(!1);const t0=++owW.current;return owRdT")
s=rep(s,"n>owA.current&&(owA.current=n,v(j),owSetUnk(!1))","n>owA.current&&(owA.current=n,v(j),owSetUnk(!1),owSetCf(!0))")
# handler guard (the button disabled flag is not the only gate)
s=rep(s,"if(!(x||owRv||owUnk||r.length<M||owIn.length<M)){","if(!(x||owRv||owUnk||!owCf||r.length<M||owIn.length<M)){")
# an accepted submit is an authoritative answer
s=rep(s,"owA.current=++owW.current,owSetUnk(!1),v(u)","owA.current=++owW.current,owSetUnk(!1),owSetCf(!0),v(u)")
# button: disabled until answered; label says Checking while the first read is in flight
s=rep(s,'disabled:x||owRv||owUnk||r.length<M||owIn.length<M,onClick:()=>void w(),"aria-busy":x||owRv,','disabled:x||owRv||owUnk||!owCf||r.length<M||owIn.length<M,onClick:()=>void w(),"aria-busy":x||owRv||!owCf&&!owUnk,')
s=rep(s,'children:x||owRv?t(o,"Checking photos…"','children:x||owRv||!owCf&&!owUnk?t(o,"Checking photos…"')
open(out,'w').write(s)
h=hashlib.sha256(s.encode()).digest()
print(len(s),base64.urlsafe_b64encode(h)[:8].decode())
