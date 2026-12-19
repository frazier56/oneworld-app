import sys,json,re,os
sys.path.insert(0,'/home/claude/ids1/t')
os.environ['OWPORT']='8811'
from h import *
R=[]
def ok(n,c,x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ")+n,x,flush=True)
HDR={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
class S: pass
def extra(ctx,st):
    def hd(route,req):
        p='/'+req.url.split('//',1)[1].split('/',1)[1].split('?')[0]
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=HDR)
        obj='pgrst.object' in req.headers.get('accept','')
        if p=='/rest/v1/identity_gates':
            return route.fulfill(status=200,headers=HDR,body=json.dumps({'enabled':False,'purpose':'oneride_receive'} if obj else [{'enabled':False,'purpose':'oneride_receive'}]))
        if p=='/rest/v1/identity_config':
            d={'provider':st.provider,'checks_live':False}
            return route.fulfill(status=200,headers=HDR,body=json.dumps(d if obj else [d]))
        if p=='/rest/v1/rpc/my_identity_status':
            if st.status_fail: return route.fulfill(status=503,headers=HDR,body='{"message":"x"}')
            return route.fulfill(status=200,headers=HDR,body=json.dumps([st.status]))
        if p=='/rest/v1/rpc/my_local_payout': return route.fulfill(status=200,headers=HDR,body='[]')
        if p=='/functions/v1/identity-start':
            st.calls.append(req.post_data)
            if st.start=='notcfg': return route.fulfill(status=503,headers=HDR,body=json.dumps({'error':'Identity checks are not switched on yet.','code':'not_configured'}))
            if st.start=='fail': return route.fulfill(status=502,headers=HDR,body=json.dumps({'error':'x','code':'provider_failed'}))
            return route.fulfill(status=200,headers=HDR,body=json.dumps({'url':'https://magic.veriff.me/v/test123','sessionId':'s1','provider':'veriff'}))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),hd)
def go(p,lang='en',dark=False,w=390,**k):
    st=S(); st.provider=k.get('provider','veriff'); st.status=k.get('status',{'verified':False,'last_status':None}); st.status_fail=k.get('status_fail',False); st.start=k.get('start','ok'); st.calls=[]
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be,lang,dark,w)
    ctx.route(re.compile(r'https://(magic\.)?veriff\..*|https://.*veriff.*'),lambda r,q: r.fulfill(status=200,content_type='text/html',body='<html><body>VERIFF STUB</body></html>'))
    extra(ctx,st)
    ctx.add_init_script("try{localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1')}catch(e){}"%('dark' if dark else 'light'))
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
    return br,pg,st
def txt(pg): return pg.inner_text('body')
def overflow(pg): return pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
with sync_playwright() as p:
    for lang in ('en','es'):
        T=(lambda a,b: a if lang=='en' else b)
        for w in (390,320):
            for dark in (False,True):
                tag=f'{lang} w{w} {"dark" if dark else "light"}'
                br,pg,st=go(p,lang,dark,w); b=txt(pg); bl=b.lower()
                h1=pg.inner_text('[data-ow=ride-step-1]') if pg.locator('[data-ow=ride-step-1]').count() else ''
                ok(f'A {tag}: step 1 titled ID verification',T('id verification','verificación de id') in h1.lower(),h1[:40])
                ok(f'B {tag}: card visible with gate OFF',pg.locator('[data-ow=ride-driver-id]').is_visible())
                ok(f'B {tag}: no coming soon / not open yet / preview note',not any(x in bl for x in ['coming soon','muy pronto','not open yet','aún no está abierto','preview.','vista previa']),[x for x in ['coming soon','muy pronto','not open yet','preview.'] if x in bl])
                ok(f'B {tag}: Lee sentence shown',T('you will scan your id and take a selfie, then come straight back here.','escaneará su id y se tomará una selfie, y volverá aquí de inmediato.') in bl)
                ok(f'B {tag}: placeholder hidden, one step 1',not pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and pg.locator('[data-ow=ride-step-1]').count()==1)
                ok(f'C {tag}: Verify button visible',pg.locator('[data-ow=identity-start]').is_visible())
                bh=pg.locator('[data-ow=identity-start]').evaluate("e=>e.getBoundingClientRect().height")
                ok(f'C {tag}: Verify button >=44px',bh>=43.5,bh)
                ok(f'E {tag}: no overflow',not overflow(pg)); br.close()
    # flow checks (en 390 and es 390)
    for lang in ('en','es'):
        T=(lambda a,b: a if lang=='en' else b)
        br,pg,st=go(p,lang)
        cb=pg.locator('[data-ow=identity-consent] input')
        ok(f'F {lang}: consent box present, button disabled before consent',cb.count()==1 and pg.locator('[data-ow=identity-start]').is_disabled())
        cb.check(); pg.wait_for_timeout(200)
        ok(f'F {lang}: button enabled after consent',pg.locator('[data-ow=identity-start]').is_enabled())
        pg.locator('[data-ow=identity-start]').click(); pg.wait_for_timeout(2500)
        body=json.loads(st.calls[0]) if st.calls else {}
        ok(f'F {lang}: identity-start called once, purpose oneride_receive',len(st.calls)==1 and body.get('purpose')=='oneride_receive',body)
        ok(f'F {lang}: Veriff window/frame opened',('veriff' in pg.url.lower()) or pg.locator('iframe[src*=veriff]').count()>0 or pg.locator('[role=dialog]').count()>0,pg.url[:80])
        br.close()
        br,pg,st=go(p,lang,start='notcfg'); pg.locator('[data-ow=identity-consent] input').check(); pg.locator('[data-ow=identity-start]').click(); pg.wait_for_timeout(1500)
        ok(f'G {lang}: 503 not_configured shows honest message',T('not switched on yet','aún no está activada') in txt(pg).lower())
        br.close()
        br,pg,st=go(p,lang,start='fail'); pg.locator('[data-ow=identity-consent] input').check(); pg.locator('[data-ow=identity-start]').click(); pg.wait_for_timeout(1500)
        ok(f'G {lang}: 502 shows try again, no crash',T('could not be opened','no se pudo abrir') in txt(pg).lower() and pg.locator('[data-ow=identity-start]').is_enabled())
        br.close()
        for nm,sv,key in (('verified',{'verified':True,'last_status':'approved'},T('id verified','identificación verificada')),('pending',{'verified':False,'last_status':'submitted'},T('in review','en revisión')),('declined',{'verified':False,'last_status':'declined'},T("didn't pass",'no pasó'))):
            br,pg,st=go(p,lang,status=sv); ok(f'H {lang}: state {nm}',key in txt(pg).lower() or key in pg.inner_text('[data-ow=ride-driver-id]').lower()); br.close()
        br,pg,st=go(p,lang,status_fail=True); ok(f'H {lang}: status read 503 shows retry, never verified',pg.locator('[data-ow=driver-id-retry]').count()==1 and 'verified' not in pg.inner_text('[data-ow=ride-driver-id]').lower().replace('unverified',''));
        br.close()
        br,pg,st=go(p,lang,provider='truora'); ok(f'I {lang}: provider truora still renders card',pg.locator('[data-ow=ride-driver-id]').is_visible()); br.close()
print('SUMMARY',sum(R),'/',len(R))
