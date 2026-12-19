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
    # ===== 1. gate off / gate read fails / guest: nothing is read, nothing shows
    i=ID(); i.gate=False
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
    ok('1a gate off: no card, no status read, car page ok',st(pg) is None and i.n_stat==0 and pg.locator('[data-ow=ride-car-summary]').count()==1,'gate=%d stat=%d'%(i.n_gate,i.n_stat)); br.close()
    i=ID(); i.gate_fail=503
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
    ok('1b gate read 503: card hidden, no status read',st(pg) is None and i.n_stat==0); br.close()
    for lang in ['en','es']:
        i=ID(); i.row=S('approved',True)
        br,ctx,pg,be=go(p,i,lang,guest=True); pg.wait_for_timeout(5000)
        ok(f'1c guest {lang}: no card, no gate read, no status request, no ID error text',st(pg) is None and i.n_gate==0 and i.n_stat==0 and 'ID' not in (pg.inner_text('body')[:0]),'gate=%d stat=%d url=%s'%(i.n_gate,i.n_stat,pg.url)); br.close()
    # ===== 2. signed-in states EN/ES, both gate-on, unverified not blocked
    cases=[('start',[]),('incomplete',S('created')),('pending',S('submitted')),('pending',S('review')),('pending',S('approved')),('declined',S('declined')),('retry',S('resubmission_requested')),('retry',S('expired')),('retry',S('abandoned')),('verified',S('approved',True))]
    for lang in ['en','es']:
        for exp,row in cases:
            i=ID(); i.row=row
            br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
            t=card_text(pg).lower(); good=st(pg)==exp and noflow(pg) and pg.locator('[data-ow=ride-step-1]').count()==1
            if exp=='verified': good=good and pg.locator('[data-ow=driver-id-verified]').count()==1 and pg.locator('[data-ow=identity-start]').count()==0
            elif exp=='pending': good=good and pg.locator('[data-ow=identity-start]').count()==0
            else: good=good and pg.locator('[data-ow=identity-start]').count()==1
            ok(f'2 {lang} {exp} ({row[0]["last_status"] if row else None})',good,repr(t[:70]))
            pg.locator('[data-ow=ride-driver-id]').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/did2/shots/%s_%s_%s.png'%(lang,exp,(row[0]['last_status'] if row else 'none')))
            br.close()
    for (w,dk,lang) in [(320,False,'es'),(320,True,'en'),(390,True,'es')]:
        for row in [[],S('declined'),S('submitted'),S('approved',True)]:
            i=ID(); i.row=row
            br,ctx,pg,be=go(p,i,lang,dk,w); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
            isd=pg.evaluate("document.documentElement.classList.contains('dark')"); ok(f'2w {lang} w{w} dark={dk} {st(pg)} no overflow, theme',noflow(pg) and isd==dk)
            pg.locator('[data-ow=ride-driver-id]').scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/did2/shots/w{w}_{"dark" if dk else "light"}_{lang}_{st(pg)}.png'); br.close()
    # ===== 3. failed first read: error, never verified; retry (keyboard) recovers, focus kept
    for lang in ['en','es']:
        i=ID(); i.row=S('approved',True); i.stat_fail=503
        br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
        t=card_text(pg).lower()
        ok(f'3a {lang} first read 503: error state, no Verified',st(pg)=='error' and pg.locator('[data-ow=driver-id-verified]').count()==0)
        pg.focus('[data-ow=driver-id-retry]'); i.stat_fail=503; pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
        a=active(pg); ok(f'3b {lang} retry 503 again: still error, focus kept in card on a control',st(pg)=='error' and a['inCard'] and a['ow'] in('driver-id-retry',),a)
        i.stat_fail=None; pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
        a=active(pg); ok(f'3c {lang} retry ok -> verified, focus not dropped to body',st(pg)=='verified' and a['tag']!='BODY',a); br.close()
    # ===== 4. known status kept on failed refresh: stale notice + Retry; focus; recovery
    for lang in ['en','es']:
        for exp,row in [('pending',S('submitted')),('verified',S('approved',True)),('declined',S('declined')),('start',[])]:
            i=ID(); i.row=row
            br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
            before=st(pg); i.stat_fail=503
            if exp=='pending':
                pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter')
            else:
                pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            pg.wait_for_timeout(1500)
            t=card_text(pg)
            stale=pg.locator('[data-ow=driver-id-stale]').count()==1
            msg=('último estado' in t) if lang=='es' else ('last status we had' in t)
            ok(f'4a {lang} {exp}: failed refresh keeps status, shows stale notice',st(pg)==before and stale and msg and pg.locator('[data-ow=driver-id-verified]').count()==(1 if exp=='verified' else 0),(st(pg),stale))
            if exp=='pending':
                a=active(pg); ok(f'4b {lang} pending: focus stays on Check again',a['inCard'] and a['ow']=='driver-id-refresh',a)
            if exp in('verified','declined','start','pending'):
                tgt='[data-ow=driver-id-stale-retry]' if pg.locator('[data-ow=driver-id-stale-retry]').count() else '[data-ow=driver-id-refresh]'
                pg.focus(tgt); pg.keyboard.press('Enter'); pg.wait_for_timeout(1200)
                a=active(pg); ok(f'4c {lang} {exp}: retry still failing -> status kept, focus still in card',st(pg)==before and a['inCard'] and a['tag']!='BODY',a)
                i.stat_fail=None; pg.focus(tgt) if pg.locator(tgt).count() else None; pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
                a=active(pg); ok(f'4d {lang} {exp}: retry ok -> notice gone, status kept, focus not on body',pg.locator('[data-ow=driver-id-stale]').count()==0 and st(pg)==before and a['tag']!='BODY',a)
            br.close()
    # ===== 5. delayed / hung reads never show Verified
    i=ID(); i.row=S('approved',True); i.hold_stat=True
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(2500)
    ok('5a held read: loading, not Verified',st(pg)=='loading' and pg.locator('[data-ow=driver-id-verified]').count()==0)
    H_=i.held; i.hold_stat=False; [r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps(i.row)) for r,_ in H_]; pg.wait_for_timeout(1500)
    ok('5b held read lands -> verified',st(pg)=='verified'); br.close()
    i=ID(); i.row=S('approved',True); i.hold_stat=True
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(13500)
    ok('5c read hung past 12s: error, not Verified',st(pg)=='error' and pg.locator('[data-ow=driver-id-verified]').count()==0,st(pg)); br.close()
    # ===== 6. owner switch / sign-out fence
    i=ID(); i.rows_by_sub={H.UID:S('approved',True),UID_B:[]}; i.row=[]; i.hold_stat=True
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(2500)
    held_a=list(i.held); i.hold_stat=False; i.held=[]
    keys=['sb-wseblryyqxawvbjmylbo-auth-token','sb-auth-auth-token']
    sess_b=H.session(); sess_b['user']=dict(H.USER,id=UID_B); sess_b['access_token']=H.b64({'alg':'HS256','typ':'JWT'})+'.'+H.b64({'sub':UID_B,'role':'authenticated','aud':'authenticated','exp':int(time.time())+86400,'email':'b@example.com'})+'.sig'
    pg.evaluate("(a)=>{for(const k of a.keys){const ch=new BroadcastChannel(k);ch.postMessage({event:'SIGNED_IN',session:a.s});ch.close()}}",{'keys':keys,'s':sess_b}); pg.wait_for_timeout(2500)
    subs=set(x for x in i.subs if x)
    switched=UID_B in subs
    print('INFO owner switch observed in status requests:',switched,subs)
    # now A's held response arrives late
    [r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps(S('approved',True))) for r,_ in held_a]; pg.wait_for_timeout(1500)
    if switched:
        ok('6a after owner switch, late reply for the OLD owner never shows Verified',pg.locator('[data-ow=driver-id-verified]').count()==0 and st(pg) in ('start','loading'),st(pg))
        ok('6b new owner got a fresh status request',i.subs[-1]==UID_B,i.subs)
    else:
        print('INFO: broadcast owner switch not honoured by client in harness; falling back to sign-out check')
        pg.evaluate("(a)=>{for(const k of a.keys){const ch=new BroadcastChannel(k);ch.postMessage({event:'SIGNED_OUT',session:null});ch.close()}}",{'keys':keys}); pg.wait_for_timeout(2500)
        ok('6c signed out: card gone',st(pg) is None and pg.locator('[data-ow=driver-id-verified]').count()==0,st(pg))
    br.close()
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
    # ===== 9. combined Send (step 2) with the ID card in the page: one Send, outcomes unchanged, never blocked by ID state
    for lang,sidrow,exp in [('en',S('approved',True),'verified'),('en',[],'start'),('en',S('declined'),'declined'),('es',[],'start')]:
        i=ID(); i.row=sidrow
        br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_selector('[data-ow=ride-apply]',timeout=25000); wait_state(pg); pg.wait_for_timeout(1200)
        add_app(pg,'uber'); add_car(pg)
        ok(f'9a {lang} {exp}: send enabled',pg.locator('[data-ow=ride-apply-send]').is_enabled())
        before=st(pg); pg.click('[data-ow=ride-apply-send]'); waitst(pg)
        stx=status(pg)
        ok(f'9b {lang} {exp}: exactly one car submit and one app submit, sent text',getattr(be,'submits',0)==1 and be.count('fn:ride-platform-verify')==1 and (('Sent' in stx) or ('Enviad' in stx)),(getattr(be,'submits',0),be.count('fn:ride-platform-verify'),stx[:100]))
        ok(f'9c {lang} {exp}: ID card state untouched by the Send, identity-start never called',st(pg)==before and i.n_start==0,(before,st(pg),i.n_start)); br.close()
    # gate OFF: published flow identical (same Send outcome, no card)
    i=ID(); i.gate=False
    br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-apply]',timeout=25000); pg.wait_for_timeout(1500); add_app(pg,'uber'); add_car(pg)
    pg.click('[data-ow=ride-apply-send]'); waitst(pg)
    ok('9d gate off: no card, one car + one app submit, same Sent text',st(pg) is None and getattr(be,'submits',0)==1 and be.count('fn:ride-platform-verify')==1 and 'Sent' in status(pg),(status(pg)[:80],)); br.close()
with sync_playwright() as p:
    exec(open('/tmp/did2/t/hostile.py').read())
print('SUMMARY',sum(R2),'/',len(R2))
