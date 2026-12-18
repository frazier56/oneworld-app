import sys,json,re,time
sys.path.insert(0,'/tmp/did1/t')
from h import *
R=[]
def ok(n,c,x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ")+n,x,flush=True)
class ID:
    def __init__(s): s.gate=True; s.row=[]; s.stat_fail=None; s.stat_delay=0; s.start='ok'; s.start_delay=0; s.n_start=0; s.n_stat=0; s.n_gate=0; s.gate_fail=None; s.held=[]
def route_id(ctx,be,idb):
    def hd(route,req):
        url=req.url; p='/'+url.split('//',1)[1].split('/',1)[1]; pp=p.split('?')[0]
        hdr={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        if req.method=='OPTIONS': return route.fallback()
        if pp=='/rest/v1/identity_gates':
            idb.n_gate+=1
            if idb.gate_fail: return route.fulfill(status=idb.gate_fail,headers=hdr,body='{"message":"x"}')
            obj='pgrst.object' in (req.headers.get('accept','')); return route.fulfill(status=200,headers=hdr,body=json.dumps({'enabled':idb.gate} if obj else [{'enabled':idb.gate}]))
        if pp=='/rest/v1/rpc/my_identity_status':
            idb.n_stat+=1
            if idb.stat_delay: idb.held.append(route); return
            if idb.stat_fail: return route.fulfill(status=idb.stat_fail,headers=hdr,body='{"message":"x"}')
            return route.fulfill(status=200,headers=hdr,body=json.dumps(idb.row))
        if pp=='/functions/v1/identity-start':
            idb.n_start+=1
            if idb.start_delay: time.sleep(idb.start_delay)
            if idb.start=='503': return route.fulfill(status=503,headers=hdr,body='{"code":"not_configured"}')
            return route.fulfill(status=200,headers=hdr,body=json.dumps({'url':'https://vendor.invalid/s/1'}))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),hd)
def S(last=None,verified=False):
    return [{'verified':verified,'since':None,'valid_until':None,'first_name':None,'last_name':None,'last_status':last,'last_status_at':None,'open_session_url':None}]
def go(p,idb,lang='en',dark=False,w=390,h=844,veh=True):
    be=Backend(); be.vehicle=mk_vehicle() if veh else None
    br,ctx,pg=new_page(p,be,lang,dark,w,h); route_id(ctx,be,idb)
    ctx.add_init_script("try{localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1')}catch(e){}"%('dark' if dark else 'light')); pg.goto(BASE+'/rides/vehicle'); return br,ctx,pg,be
def st(pg):
    l=pg.locator('[data-ow=ride-driver-id]'); return l.get_attribute('data-state') if l.count() else None
def wait_state(pg,timeout=15000):
    try: pg.wait_for_function("()=>{const e=document.querySelector('[data-ow=ride-driver-id]');return e&&e.getAttribute('data-state')!=='loading'}",timeout=timeout)
    except Exception: pass
def overflow(pg): return pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
with sync_playwright() as p:
    # 1 gate off
    i=ID(); i.gate=False
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('text=My car',timeout=25000); pg.wait_for_timeout(2500)
    ok('gate off: no card, car page shows',st(pg) is None and pg.locator('text=My car').count()>0,'gate calls=%d stat=%d'%(i.n_gate,i.n_stat)); ok('gate off: status never read',i.n_stat==0); br.close()
    # 1b gate read fails -> hidden, nothing blocks
    i=ID(); i.gate_fail=503
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('text=My car',timeout=25000); pg.wait_for_timeout(2500)
    ok('gate read 503: card hidden, car page shows',st(pg) is None); br.close()
    # 2 states EN/ES
    cases=[('start',[],None),('incomplete',S('created'),None),('pending',S('submitted'),None),('pending',S('review'),None),('pending',S('approved'),None),('declined',S('declined'),None),('retry',S('resubmission_requested'),None),('retry',S('expired'),None),('retry',S('abandoned'),None),('verified',S('approved',True),None)]
    for lang in ['en','es']:
        for exp,row,_ in cases:
            i=ID(); i.row=row
            br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
            txt=pg.inner_text('[data-ow=ride-driver-id]')
            good=st(pg)==exp and overflow(pg)
            if exp=='verified': good=good and pg.locator('[data-ow=driver-id-verified]').count()==1 and pg.locator('[data-ow=identity-start]').count()==0
            elif exp=='pending': good=good and pg.locator('[data-ow=identity-start]').count()==0
            else: good=good and pg.locator('[data-ow=identity-start]').count()==1
            good=good and (('paso 1 de 2' in txt.lower()) if lang=='es' else ('step 1 of 2' in txt.lower()))
            ok(f'{lang} state {exp} ({row[0]["last_status"] if row else None})',good,repr(txt[:90]))
            nm='/tmp/did1/shots/%s_%s_%s.png'%(lang,exp,(row[0]['last_status'] if row else 'none')) 
            import os; os.makedirs('/tmp/did1/shots',exist_ok=True)
            pg.locator('[data-ow=ride-driver-id]').scroll_into_view_if_needed(); pg.screenshot(path=nm)
            br.close()
    # 3 widths + dark
    for (w,dk) in [(320,False),(320,True),(390,True)]:
        for row in [[],S('declined'),S('submitted')]:
            i=ID(); i.row=row
            br,ctx,pg,be=go(p,i,'es',dk,w); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
            isd=pg.evaluate("document.documentElement.classList.contains('dark')"); ok(f'es w{w} dark={dk} {st(pg)} no overflow isDark={isd}',overflow(pg) and isd==dk)
            pg.locator('[data-ow=ride-driver-id]').scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/did1/shots/w{w}_{"dark" if dk else "light"}_{st(pg)}.png'); br.close()
    # 4 status read 503 -> error, never verified; retry recovers
    i=ID(); i.row=S('approved',True); i.stat_fail=503
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
    ok('read 503: error state, no Verified',st(pg)=='error' and pg.locator('[data-ow=driver-id-verified]').count()==0 and 'verified' not in pg.inner_text('[data-ow=ride-driver-id]').lower().replace("nothing shows as verified",""))
    i.stat_fail=None; pg.click('[data-ow=driver-id-retry]'); wait_state(pg); pg.wait_for_timeout(500)
    ok('retry after 503 -> verified',st(pg)=='verified'); br.close()
    # 5 delayed read: shimmer, never verified while loading
    i=ID(); i.row=S('approved',True); i.stat_delay=4
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(800)
    ok('delayed read: loading, not Verified',st(pg)=='loading' and pg.locator('[data-ow=driver-id-verified]').count()==0)
    pg.wait_for_timeout(2500); ok('still loading after 2.5s, not Verified',st(pg)=='loading')
    i.stat_delay=0; [r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps(i.row)) for r in i.held]; pg.wait_for_timeout(1200); ok('delayed read: lands verified',st(pg)=='verified'); br.close()
    # 5b hang beyond 12s timeout -> error not verified
    i=ID(); i.row=S('approved',True); i.stat_delay=14
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(13500); [r.abort() for r in i.held]
    ok('hung read >12s: error, not Verified',st(pg)=='error' and pg.locator('[data-ow=driver-id-verified]').count()==0,st(pg)); br.close()
    # 6 double tap -> one session
    i=ID(); i.row=[]; i.start_delay=2
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000)
    ok('start disabled until consent',pg.locator('[data-ow=identity-start]').is_disabled())
    pg.check('[data-ow=identity-consent] input'); pg.dblclick('[data-ow=identity-start]'); pg.click('[data-ow=identity-start]',force=True,no_wait_after=True) if pg.locator('[data-ow=identity-start]').is_enabled() else None
    pg.wait_for_timeout(3500)
    ok('double tap -> exactly one identity-start',i.n_start==1,'n=%d'%i.n_start); br.close()
    # 7 not_configured
    i=ID(); i.row=[]; i.start='503'
    br,ctx,pg,be=go(p,i,'es'); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000); pg.check('[data-ow=identity-consent] input'); pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1500)
    t=pg.inner_text('[data-ow=ride-driver-id]'); ok('503 not_configured shows plain message, no Verified',('no está activada' in t or 'aún no' in t) and st(pg)=='start',repr(t[-120:])); br.close()
    # 8 reload restores place + new status
    i=ID(); i.row=[]
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000)
    i.row=S('submitted'); pg.reload(); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
    ok('reload keeps /rides/vehicle and shows in-review',pg.url.endswith('/rides/vehicle') and st(pg)=='pending',pg.url)
    # visibility refresh: flips to verified; then failed refetch keeps verified (not downgraded) 
    i.row=S('approved',True); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1500)
    ok('visibility refetch -> verified',st(pg)=='verified')
    i.stat_fail=503; pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1500)
    ok('failed refetch after verified keeps verified',st(pg)=='verified'); br.close()
    # 9 pending check again
    i=ID(); i.row=S('submitted')
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=driver-id-refresh]',timeout=25000); wait_state(pg); i.row=S('declined'); pg.click('[data-ow=driver-id-refresh]'); pg.wait_for_timeout(1200)
    ok('check again -> declined',st(pg)=='declined'); br.close()
    # 10 car form still present with gate on (not blocked)
    i=ID(); i.row=[]
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(3000)
    ok('gate on, unverified: car form still usable',pg.locator('input#ride-make, input#ride-plate').count()>0 or pg.locator('text=My car').count()>0); br.close()
print('SUMMARY',sum(R),'/',len(R))
