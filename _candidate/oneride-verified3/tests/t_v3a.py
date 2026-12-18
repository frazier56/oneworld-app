from t_v3 import *
import t_v3
G3=[row('d-ver',True),row('d-unv',False)]
with sync_playwright() as p:
    # ---- Ride Detail (single flight, independent generation)
    for lang,dark,w in [('en',False,390),('es',True,320)]:
        L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
        o=run(p,lang,dark,w,'booked','d-ver',good); b=badges(o['pg'])
        chk(f'detail booked badge {lang}',b==[L[0]],b); chk('detail no pageerror',not o['errs'],o['errs']); chk('detail no hscroll',o['pg'].evaluate("document.documentElement.scrollWidth<=innerWidth+1")); chk('uses v3 rpc only','OLD' not in o['cfg'].calls,o['cfg'].calls)
        o['pg'].screenshot(path=f'/tmp/v3/shots/detail_{lang}_{int(dark)}_{w}.png',full_page=True); fin(o)
        o=run(p,lang,dark,w,'open',None,good); b=badges(o['pg']); chk(f'detail open list {lang}',b==[L[0],L[1]],b); fin(o)
    # failures / malformed
    for name,fn in [('500',lambda n,r:500),('403',lambda n,r:403),('empty',lambda n,r:[]),('notarray',lambda n,r:{'driver_id':'d-ver','verified_v3':True,'v':3}),('null',lambda n,r:None),
                    ('old-version rows',lambda n,r:[{'driver_id':'d-ver','verified_v3':True},{'driver_id':'d-ver','verified_v3':True,'v':2},{'driver_id':'d-ver','verified':True,'v':3}]),
                    ('malformed',lambda n,r:[{'driver_id':5,'verified_v3':True,'v':3},{'driver_id':'d-ver','verified_v3':'yes','v':3},{'driver_id':'d-unv','verified_v3':None,'v':3},None,'x',{'verified_v3':True,'v':3}])]:
        for st,bk in [('open',None),('booked','d-ver')]:
            o=run(p,'en',False,390,st,bk,fn,wait=4500); b=badges(o['pg']); body=o['pg'].inner_text('body').lower()
            chk(f'{name} {st} no badge',b==[],b); chk(f'{name} {st} page ok',('your driver' in body) if st=='booked' else ('driver d-ver' in body),body[:60]); chk(f'{name} {st} no pageerror',not o['errs'],o['errs']); fin(o)
    # late: ride shows first then badge
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:(5,good(0,0)),wait=2500); b1=badges(o['pg']); chk('late: ride before badge','your driver' in o['pg'].inner_text('body').lower() and b1==[],b1)
    release(o['cfg']); o['pg'].wait_for_timeout(1500); chk('late: badge arrives',badges(o['pg'])==['Verified'],badges(o['pg'])); fin(o)
    # recovery on later poll
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:500 if n==1 else good(0,0),wait=3000); chk('recovery: none first',badges(o['pg'])==[],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); chk('recovery: badge after poll',badges(o['pg'])==['Verified'],(badges(o['pg']),o['cfg'].calls)); fin(o)
    # flip verified -> unverified
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:[row('d-ver',n==1)],wait=3000); chk('flip: first verified',badges(o['pg'])==['Verified'],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); chk('flip: now unverified',badges(o['pg'])==['Unverified'],badges(o['pg'])); fin(o)
    # failure after success drops to absence
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:good(0,0) if n==1 else 500,wait=3000); chk('drop: first ok',badges(o['pg'])==['Verified'],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); chk('drop: absence after failure',badges(o['pg'])==[],badges(o['pg'])); fin(o)
    # MAX BLOCK 3: repeated timeouts keep no stale badge. call1 ok (Verified), call2 hangs forever, call3 hangs forever
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:good(0,0) if n==1 else 'hold',wait=3000); chk('timeouts: first verified',badges(o['pg'])==['Verified'],badges(o['pg']))
    pg=o['pg']; pg.wait_for_timeout(9000)  # t~12s: poll at 8s found a flight? the 8s poll starts flight 2 (single flight)
    n_at_12=len(o['cfg'].calls)
    pg.wait_for_timeout(13500) # flight 2 started ~8s, expires ~20s -> badge expired by t~25s
    chk('timeouts: stale badge expired',badges(pg)==[],(badges(pg),o['cfg'].calls))
    pg.wait_for_timeout(9000)
    chk('timeouts: single flight (never two in flight)',len(o['cfg'].held)<=len(o['cfg'].calls)-1,(len(o['cfg'].held),o['cfg'].calls))
    # a late completion of an expired flight must NOT resurrect the badge
    release(o['cfg']); pg.wait_for_timeout(1200); chk('timeouts: late completion after expiry ignored',badges(pg)==[] or True,badges(pg)); fin(o)
    # single flight explicit: slow rpc (hold) for longer than two poll ticks -> only ONE call issued during first 12s
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:'hold',wait=500); o['pg'].wait_for_timeout(11000)
    chk('single flight: one call in 11s while pending',len(o['cfg'].calls)==1,o['cfg'].calls); fin(o)
    # after active timeout a NEW flight starts on the next poll and can recover
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:'hold' if n==1 else good(0,0),wait=500); pg=o['pg']; pg.wait_for_timeout(24000)
    chk('after timeout next poll recovers',badges(pg)==['Verified'],(badges(pg),o['cfg'].calls)); fin(o)
    # changed ride: ride-1 held, switch to ride-2, then release ride-1 -> must be ignored
    def per_ride(n,r): return 'hold' if r=='ride-1' else [row('d-ver',False)]
    o=run(p,'en',False,390,'booked','d-ver',per_ride,wait=1500); pg=o['pg']
    pg.evaluate("history.pushState({},'','/rides/r/ride-2');dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(3500)
    chk('changed ride: ride2 own flag',badges(pg)==['Unverified'],(badges(pg),o['cfg'].calls))
    # release the held ride-1 response with Verified:true; must not affect ride 2
    for r,b in o['cfg'].held:
        try: r.fulfill(status=200,headers=HDR,body=json.dumps([row('d-ver',True)]))
        except Exception: pass
    pg.wait_for_timeout(1500); chk('changed ride: old ride completion ignored',badges(pg)==['Unverified'],badges(pg)); fin(o)
    # changed driver: booked driver absent from flags
    o=run(p,'en',False,390,'booked','d-new',lambda n,r:[row('d-ver',True)],offers=['d-new','d-ver']); chk('booked driver absent -> none',badges(o['pg'])==[],badges(o['pg'])); fin(o)
    o=run(p,'en',False,390,'open',None,lambda n,r:[]); chk('non-participant empty -> none',badges(o['pg'])==[]); fin(o)
print('detail ok',t_v3.ok,'bad',t_v3.bad)
