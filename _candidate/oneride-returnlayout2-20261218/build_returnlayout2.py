#!/usr/bin/env python3
"""returnlayout2 = returnlayout1 (592f1f5b) + fixes for Max's HOLD (relay 36396 and 36408):
(1) ONE-WAY FRESH PICKUP (class): the as-soon-as-possible time (owAs) may be stale (timers suspended, tab backgrounded). Now:
    - one-way mode never shows 'Pick a time from now on' (no controls exist to fix it), the value is refreshed instead;
    - owAs refreshes on the 15 s tick AND on visibilitychange/focus/pageshow;
    - refreshed when entering confirmation (stale-price sheet) and again, from the clock, immediately before the create call
      (after the async address verification), so pickupAt is always >= now+90 s.
(2) RETURN LEG PAYLOAD: RTd (return transition) used to clear pickup provenance (setPV(null)); it now carries the verified
    locality (country, source 'place') of the old drop-off into the new pickup, so the second-leg create includes country and cs.
Usage: python3 build_returnlayout2.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
rq=rd(OLDREQ)
# ASAP time = now + 2 min rounded UP to the next 5-minute boundary, i.e. always 2 to 7 minutes ahead (the old rounding could land only ~61 s ahead)
rq=once(rq,'const OWASn=()=>{const d=new Date(Date.now()+12e4);d.setMinutes(Math.ceil(d.getMinutes()/5)*5,0,0);return d},','const OWASn=()=>new Date(Math.ceil((Date.now()+12e4)/3e5)*3e5),')
rq=once(rq,'OWASn=()=>new Date(Math.ceil((Date.now()+12e4)/3e5)*3e5),OWTCSS=','OWASn=()=>new Date(Math.ceil((Date.now()+12e4)/3e5)*3e5),OWASf=d=>d&&d.getTime()>=Date.now()+9e4?d:OWASn(),OWTCSS=')
rq=once(rq,'r.useEffect(()=>{const id=setInterval(()=>owSAs(c=>c.getTime()<Date.now()+6e4?OWASn():c),15e3);return()=>clearInterval(id)},[]);',
 'r.useEffect(()=>{const f=()=>owSAs(OWASf),id=setInterval(f,15e3);document.addEventListener("visibilitychange",f);window.addEventListener("focus",f);window.addEventListener("pageshow",f);return()=>{clearInterval(id);document.removeEventListener("visibilitychange",f);window.removeEventListener("focus",f);window.removeEventListener("pageshow",f)}},[]);')
rq=once(rq,'b.getTime()>Date.now()||c.push(a(e,"Pick a time from now on."','!LG&&!RT||b.getTime()>Date.now()||c.push(a(e,"Pick a time from now on."')
rq=once(rq,'if(OWSTALE&&OWCF.current!==OWK){setOWCO(!0);return}','!LG&&!RT&&owSAs(OWASf);if(OWSTALE&&OWCF.current!==OWK){setOWCO(!0);return}')
rq=once(rq,'pickupAt:b,note:','pickupAt:(!LG&&!RT?OWASf(owAs):b),note:')
rq=once(rq,'function RTd(o){const g=new Date(b.getTime()+108e5);','function RTd(o){const OWdg=OWGL(u,"dr"),g=new Date(b.getTime()+108e5);')
rq=once(rq,'setLG(o),setRT(!1),OWT.current++,setPV(null),U(fu)','setLG(o),setRT(!1),OWT.current++,setPV(OWdg?{c:OWdg.country,l:String(fu).trim(),s:"place"}:null),U(fu)')
rqn='Request-Rc'+h8(rq)+'.js'
assert rqn!=OLDREQ
idx=idx.replace(OLDREQ,rqn)
mm=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(mm)==1; idx=idx.replace('u2="'+mm[0]+'"','u2="'+BID+'"')
for n,t in((rqn,rq),('index-WguBc3sX.js',idx)): w(n,t)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T12:00:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'old':OLDREQ}))
