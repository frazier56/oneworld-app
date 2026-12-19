import sys,json,re,time,base64
sys.path.insert(0,'/tmp/did2/t')
from common import *   # h.* + helpers (ok, load, add_app, add_car, waitst, status)
import h as H
R2=R
UID_B='99999999-8888-7777-6666-555555555555'
def sub_of(req):
    a=req.headers.get('authorization','').replace('Bearer ','')
    try:
        pl=a.split('.')[1]; pl+='='*(-len(pl)%4); return json.loads(base64.urlsafe_b64decode(pl)).get('sub')
    except Exception: return None
class ID:
    def __init__(s):
        s.gate=True; s.row=[]; s.stat_fail=None; s.hold_stat=False; s.start='ok'; s.start_hold=False; s.start_json=None
        s.n_start=0; s.n_stat=0; s.n_gate=0; s.gate_fail=None; s.held=[]; s.held_start=[]; s.subs=[]; s.rows_by_sub={}
def route_id(ctx,idb):
    hdr={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
    def hd(route,req):
        url=req.url; p='/'+url.split('//',1)[1].split('/',1)[1]; pp=p.split('?')[0]
        if req.method=='OPTIONS': return route.fallback()
        if pp=='/rest/v1/identity_gates':
            idb.n_gate+=1
            if idb.gate_fail: return route.fulfill(status=idb.gate_fail,headers=hdr,body='{"message":"x"}')
            obj='pgrst.object' in (req.headers.get('accept','')); return route.fulfill(status=200,headers=hdr,body=json.dumps({'enabled':idb.gate} if obj else [{'enabled':idb.gate}]))
        if pp=='/rest/v1/rpc/my_identity_status':
            idb.n_stat+=1; idb.subs.append(sub_of(req))
            if idb.hold_stat: idb.held.append((route,sub_of(req))); return
            if idb.stat_fail: return route.fulfill(status=idb.stat_fail,headers=hdr,body='{"message":"x"}')
            row=idb.rows_by_sub.get(sub_of(req),idb.row)
            return route.fulfill(status=200,headers=hdr,body=json.dumps(row))
        if pp=='/functions/v1/identity-start':
            idb.n_start+=1
            if idb.start_hold: idb.held_start.append(route); return
            if idb.start=='abort': return route.abort()
            if idb.start=='503': return route.fulfill(status=503,headers=hdr,body='{"code":"not_configured"}')
            if idb.start_json is not None: return route.fulfill(status=200,headers=hdr,body=json.dumps(idb.start_json))
            return route.fulfill(status=200,headers=hdr,body=json.dumps({'url':'https://vendor.invalid/s/1'}))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),hd)
def S(last=None,verified=False):
    return [{'verified':verified,'since':None,'valid_until':None,'first_name':None,'last_name':None,'last_status':last,'last_status_at':None,'open_session_url':None}]
def go(p,idb,lang='en',dark=False,w=390,h=844,veh=True,guest=False,path='/rides/vehicle'):
    be=Backend(); be.vehicle=mk_vehicle() if veh else None
    if guest:
        br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=br.new_context(viewport={'width':w,'height':h},locale='es-CO' if lang=='es' else 'en-US',timezone_id='America/Bogota')
        ctx.add_init_script("try{localStorage.setItem('ow-lang','%s')}catch(e){}"%lang)
        H.install(ctx,be); pg=ctx.new_page(); pg.on('pageerror',lambda e: print('PAGEERROR',str(e)[:200]))
    else:
        br,ctx,pg=new_page(p,be,lang,dark,w,h)
    route_id(ctx,idb)
    ctx.add_init_script("try{localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1')}catch(e){}"%('dark' if dark else 'light'))
    pg.errs=[]; pg.on('pageerror',lambda e: pg.errs.append(str(e)[:200]))
    pg.vend=[]; pg.on('request',lambda r: pg.vend.append(r.url) if 'vendor.invalid' in r.url else None)
    pg.goto(BASE+path); return br,ctx,pg,be
def st(pg):
    l=pg.locator('[data-ow=ride-driver-id]'); return l.get_attribute('data-state') if l.count() else None
def wait_state(pg,timeout=15000):
    try: pg.wait_for_function("()=>{const e=document.querySelector('[data-ow=ride-driver-id]');return e&&e.getAttribute('data-state')!=='loading'}",timeout=timeout)
    except Exception: pass
def noflow(pg): return pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
def active(pg): return pg.evaluate("(()=>{const a=document.activeElement;const c=document.querySelector('[data-ow=ride-driver-id]');return {tag:a&&a.tagName,ow:a&&a.getAttribute&&a.getAttribute('data-ow'),inCard:!!(c&&a&&c.contains(a)),isCard:a===c}})()")
def card_text(pg): return pg.inner_text('[data-ow=ride-driver-id]')
with sync_playwright() as p:
    # ---- B3 preview + step-1 placement
    def steps(pg): return pg.evaluate("[...document.querySelectorAll('[data-ow=ride-get-approved] [data-ow^=ride-step-], [data-ow=ride-step2-wrap] [data-ow^=ride-step-], [data-ow=ride-driver-id], [data-ow=ride-apply]')].map(e=>e.getAttribute('data-ow'))")
    for lang in ['en','es']:
        i=ID(); i.gate=False
        br,ctx,pg,be=go(p,i,lang,path='/rides/vehicle?preview=driverid'); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
        sq=steps(pg); ok(f'B3a {lang} preview + gate OFF: real card shows under Step 1, before car photos',st(pg)=='start' and 'ride-step-1' in sq and sq.index('ride-step-1')<sq.index('ride-driver-id')<sq.index('ride-step-2'),sq)
        ok(f'B3b {lang} preview: no gate read, a "preview" note, consent + start present',i.n_gate==0 and pg.locator('[data-ow=driver-id-preview-note]').count()==1 and pg.locator('[data-ow=identity-start]').count()==1,(i.n_gate,))
        ok(f'B3c {lang} preview: MYCAR3 "not open yet" placeholder hidden, one Step 1 heading',not pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and pg.locator('[data-ow=ride-step-1]').count()==1)
        pg.check('[data-ow=identity-consent] input'); pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1500)
        ok(f'B3d {lang} preview: Start opens the provider link once (identity-start called once, vendor navigated)',i.n_start==1 and any('vendor.invalid' in u for u in pg.vend),(i.n_start,pg.vend)); br.close()
        i=ID(); i.gate=False
        br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
        ok(f'B3e {lang} no flag + gate OFF: no ID card, nothing read, MYCAR3 placeholder shown once under one Step 1 heading',st(pg) is None and pg.locator('[data-ow=ride-step-1]').count()==1 and pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and i.n_stat==0 and i.n_start==0); br.close()
        i=ID(); i.row=[]
        br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
        sq=steps(pg); ok(f'B3f {lang} gate ON no flag: Step 1 is the ID card, then Step 2 car photos',sq.index('ride-step-1')<sq.index('ride-driver-id')<sq.index('ride-step-2') and pg.locator('[data-ow=driver-id-preview-note]').count()==0,sq); br.close()
    # guest never sees the card even with the flag
    i=ID(); br,ctx,pg,be=go(p,i,'en',guest=True,path='/rides/vehicle?preview=driverid'); pg.wait_for_timeout(4000)
    ok('B3g guest + preview flag: no card, no status request',st(pg) is None and i.n_stat==0 and i.n_start==0); br.close()
print('SUMMARY B3',sum(R2),'/',len(R2))
