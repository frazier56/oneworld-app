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
    # ===== 7. start recovery (shell VerifyIdentity)
    def start_page(lang='en',w=390,idb=None):
        i=idb or ID(); i.row=[]; br,ctx,pg,be=go(p,i,lang,False,w); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000)
        pg.check('[data-ow=identity-consent] input'); return i,br,ctx,pg
    def alert(pg): 
        l=pg.locator('[data-ow=ride-driver-id] [role=alert], [data-ow=identity-verify] [role=alert]'); return l.first.inner_text() if l.count() else ''
    for lang,needle in [('en','could not be opened'),('es','No se pudo abrir')]:
        for label,sj in [('malformed url',{'url':'not a url'}),('missing link',{}),('non-string url',{'url':12345}),('javascript: url',{'url':'javascript:alert(1)'}),('empty url',{'url':''})]:
            i=ID(); i.start_json=sj; i,br,ctx,pg=start_page(lang,idb=i)
            pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1200)
            ok(f'7a {lang} 200 {label}: localized retryable message, no throw, no navigation',needle in alert(pg) and not pg.errs and not pg.vend and pg.locator('[data-ow=identity-start]').is_enabled(),(alert(pg),pg.errs,pg.vend))
            i.start_json=None; pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1500)
            ok(f'7b {lang} {label}: deliberate retry works (consent kept, 2 calls, vendor opened)',i.n_start==2 and any('vendor.invalid' in u for u in pg.vend),(i.n_start,pg.vend)); br.close()
        i=ID(); i.start='abort'; i,br,ctx,pg=start_page(lang,idb=i)
        pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1500)
        ok(f'7c {lang} transport failure: message, no throw, button usable again',needle in alert(pg) and not pg.errs and pg.locator('[data-ow=identity-start]').is_enabled(),(alert(pg),pg.errs)); br.close()
    i,br,ctx,pg=start_page('en'); i.row=S('approved',True)
    pg.evaluate("window.__x=1"); 
    i.start_json={'verified':True}; pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(4500)
    ok('7d verified outcome: no vendor navigation, status re-read -> verified',not pg.vend and st(pg)=='verified',(pg.vend,st(pg))); br.close()
    i,br,ctx,pg=start_page('en'); i.start_hold=True
    pg.dblclick('[data-ow=identity-start]'); pg.wait_for_timeout(600)
    ok('7e double tap: one identity-start while in flight',i.n_start==1,i.n_start); br.close()
    # desktop handoff for a valid reply still works
    i=ID(); i.row=[]; br,ctx,pg,be=go(p,i,'en',False,1280,900); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000); pg.check('[data-ow=identity-consent] input'); pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(2000)
    ok('7f desktop valid reply: handoff panel (not a navigation)',pg.locator('[data-ow=identity-handoff]').count()==1 and not pg.vend,(pg.locator('[data-ow=identity-handoff]').count(),pg.vend)); br.close()
    # ===== 8. held reply then Back / unmount / sign-out / route change: no handoff, no navigation
    def held_case(name,leave,w=390,pre=None):
        i=ID(); i.row=[]; i.start_hold=True; br,ctx,pg,be=go(p,i,'en',False,w); pg.wait_for_selector('[data-ow=identity-start]',timeout=25000)
        pg.check('[data-ow=identity-consent] input')
        if pre: pg.evaluate(pre); pg.wait_for_timeout(300)
        pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(500)
        ok(f'8 {name}: request is held',i.n_start==1 and len(i.held_start)==1)
        leave(pg); pg.wait_for_timeout(700)
        i.start_hold=False
        for r in i.held_start: r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps({'url':'https://vendor.invalid/s/9'}))
        pg.wait_for_timeout(2000)
        ok(f'8 {name}: late reply never navigates or opens the handoff',not pg.vend and pg.locator('[data-ow=identity-handoff]').count()==0 and not pg.errs,(pg.vend,pg.url,pg.errs)); br.close()
    held_case('Back link (unmount)',lambda pg: pg.click('text=Back'))
    held_case('browser back',lambda pg: (pg.go_back(),),pre="history.pushState({},'',location.pathname+'?a=1')")
    held_case('hash route change',lambda pg: pg.evaluate("history.pushState({},'','/rides/vehicle?x=1');window.dispatchEvent(new PopStateEvent('popstate'))"))
    held_case('sign-out',lambda pg: pg.evaluate("(k)=>{for(const x of k){const ch=new BroadcastChannel(x);ch.postMessage({event:'SIGNED_OUT',session:null});ch.close()}}",['sb-wseblryyqxawvbjmylbo-auth-token','sb-auth-auth-token']))
    held_case('desktop Back',lambda pg: pg.click('text=Back'),1280)
print('SUMMARY',sum(R2),'/',len(R2))
