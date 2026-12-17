#!/usr/bin/env python3
# RIDEFORM6 re-apply script. Run in repo root at e5d27313 (RIDEFORM5 files present).
# (1) ONE settlement path per quote key: a module-level attempt registry (owAtt); only the attempt that still owns the key
#     may write the cache, update the view, time out, or accept a fallback. Canceled/expired attempts are closed.
#     Several consumers of one key share one attempt; it is canceled only when the last subscriber leaves.
# (2) Retry identity per leg: Retry bumps only the failed leg's counter, so a ready outbound is never re-fetched.
import hashlib,base64,json
BUILD="20261218250000-ridform6"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-LjsWkczd.js";PS="PriceStepper--hDFz76C.js";IDX="index-WguBc3sX.js"
s=rd(REQ);ps=rd(PS);ix=rd(IDX)

ps=one(ps,'const f=new Map,C=[','const f=new Map,owAtt=new Map,C=[')
L0='l0(z=>({k:o,v:z.b===G(c,i,s)&&z.v!==null?z.v:void 0,b:G(c,i,s),owS:z.b===G(c,i,s)}));'
ps=one(ps,'let live=!0,done=!1,got=!1;'+L0,
 'let done=!1;'+L0+
 'let A=owAtt.get(o);if(A&&!A.closed){A.subs.add(l);return()=>{A.subs.delete(l);if(!A.subs.size)A.cancel()}}'
 'A={subs:new Set([l]),closed:!1,got:!1,slow:0,dead:0};owAtt.set(o,A);const AA=A;'
 'AA.cancel=()=>{if(AA.closed)return;AA.closed=!0;clearTimeout(AA.slow);clearTimeout(AA.dead);owAtt.get(o)===AA&&owAtt.delete(o)};'
 'const pub=x=>{AA.subs.forEach(fn=>fn(x))},settle=x=>{if(AA.closed||owAtt.get(o)!==AA)return!1;AA.cancel();f.set(o,x);pub(x);return!0};')
ps=one(ps,'const slow=setTimeout(()=>{if(done)return;ptsP.then(P0=>owEst(P0,end,mid,region).then(x=>{if(live&&!done&&x){got=!0;l({...x,pts:[P0,...mid,end]})}}))},8e3),dead=setTimeout(()=>{if(live&&!done&&!got)l(null)},2e4);',
 'AA.slow=setTimeout(()=>{if(done||AA.closed)return;ptsP.then(P0=>owEst(P0,end,mid,region).then(x=>{if(!AA.closed&&!done&&x){AA.got=!0;pub({...x,pts:[P0,...mid,end]})}}))},8e3);AA.dead=setTimeout(()=>{if(!AA.closed&&!done&&!AA.got)settle(null)},2e4);')
ps=one(ps,'done=!0;clearTimeout(slow),clearTimeout(dead);const N0=owLegs(res,pts.length-1),N=N0&&{...N0,pts};f.set(o,N);if(live){N&&(got=!0);l(N)}})',
 'done=!0;clearTimeout(AA.slow),clearTimeout(AA.dead);const N0=owLegs(res,pts.length-1),N=N0&&{...N0,pts};settle(N)})')
ps=one(ps,'done=!0;clearTimeout(slow),clearTimeout(dead);const code=','done=!0;clearTimeout(AA.slow),clearTimeout(AA.dead);const code=')
ps=one(ps,'if(/ZERO_RESULTS|NOT_FOUND/.test(code)){f.set(o,null);if(live)l(null);return}owEst(pts[0],end,mid,region).then(z=>{const N=z&&{...z,pts};if(live)l(N)})})});return()=>{live=!1;clearTimeout(slow),clearTimeout(dead)}},[o]);',
 'if(/ZERO_RESULTS|NOT_FOUND/.test(code)){settle(null);return}owEst(pts[0],end,mid,region).then(z=>{const N=z&&{...z,pts};settle(N)}).catch(()=>{settle(null)})})});return()=>{AA.subs.delete(l);if(!AA.subs.size)AA.cancel()}},[o]);')
PS2="PriceStepper-"+h8(ps)+".js"
s=one(s,'from"./'+PS+'"','from"./'+PS2+'"')

s=one(s,'[owRn,owSRn]=r.useState(0),','[owRn,owSRn]=r.useState(0),[owRr,owSRr]=r.useState(0),')
s=one(s,'VI?VI.c:null,owRn),OWOP2=','VI?VI.c:null,owRr),OWOP2=')
s=one(s,'OWQr=owQs(OWACT,OWRS,owRn)','OWQr=owQs(OWACT,OWRS,owRr)')
s=one(s,'onClick:()=>owSRn(n=>n+1),','onClick:()=>{owQb(OWQo)&&owSRn(n=>n+1);owQb(OWQr)&&owSRr(n=>n+1)},')
REQ2="Request-"+h8(s)+".js"
ix=one(ix,REQ,REQ2,2)
ix=one(ix,"20261218240000-ridform5",BUILD)
wr(REQ2,s);wr(PS2,ps);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T23:59:00.000Z"},separators=(",",":")))
print(REQ2,PS2)
