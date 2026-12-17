# NOTE: cancellation/refund reads fail with 503 (the case Max reported; postgrest-js retries those for about a minute, so the screen gives up after 10-12 s); money reads fail with 500 so the run stays fast.
# Real Chromium run of the commission7 build: FAILED reads must show 'unavailable', never a money claim or a plain Cancelled.
# Usage: python3 browser7.run.py <site dir> <git repo for missing prod chunks>
# Serves the built files locally (missing production chunks are read from origin/main of the repo), stubs only the One World data calls, synthetic sessions only.
import json,sys,time,base64,threading,http.server,socketserver,functools,os,re,subprocess,urllib.parse,mimetypes
from playwright.sync_api import sync_playwright
SITE=sys.argv[1]; REPO=sys.argv[2]; PORT=8877
CACHE={}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/')
        f=os.path.join(SITE,p)
        if p and os.path.isfile(f): data=open(f,'rb').read()
        elif p and p not in CACHE and '.' in os.path.basename(p):
            r=subprocess.run(['git','-C',REPO,'show','origin/main:'+p],capture_output=True); CACHE[p]=r.stdout if r.returncode==0 else None; data=CACHE[p]
        elif p in CACHE: data=CACHE[p]
        else: data=None
        if data is None:
            if '.' in os.path.basename(p) and p: self.send_response(404); self.end_headers(); return
            data=open(os.path.join(SITE,'index.html'),'rb').read() if os.path.isfile(os.path.join(SITE,'index.html')) else subprocess.run(['git','-C',REPO,'show','origin/main:index.html'],capture_output=True).stdout; p='index.html'
        ct=mimetypes.guess_type(p)[0] or 'text/html'
        if p.endswith('.js'): ct='text/javascript'
        self.send_response(200); self.send_header('content-type',ct); self.send_header('content-length',str(len(data))); self.end_headers(); self.wfile.write(data)
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',PORT),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
RID='11111111-1111-4111-8111-111111111111'; DRV='22222222-2222-4222-8222-222222222222'; RIDE='33333333-3333-4333-8333-333333333333'
MONEY=['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate']
BASE={'id':RIDE,'rider_id':RID,'booked_driver_id':DRV,'status':'cancelled','price_mode':'offer','currency':'COP','pickup':{'label':'Parque Lleras','lat':6.2087,'lng':-75.5671},'dropoff':{'label':'Aeropuerto JMC','lat':6.1645,'lng':-75.4231},'stops':[],'pickup_at':'2026-12-20T15:00:00Z','created_at':'2026-12-18T00:00:00Z','cancelled_by':RID,'cancelled_at':'2026-12-18T01:00:00Z','payment_rail':'wompi','payment_status':'paid','note':None,'vehicle_class':'regular','is_luxury':False}
ROW=dict(BASE,offer_amount=30000,agreed_amount=30000,paid_amount=30000,driver_amount=24000,platform_fee=6000,fee_rate=0.2,payout_status='refund_due',payout_failure_message='refund_due_ride_cancelled')
CANC={'actor_id':RID,'actor_role':'rider','reason_code':'other','reason_note':None,'fault_side':'rider','fee_pct':20,'fee_amount':6000,'fee_collected':True,'paid_amount':30000,'refund_amount':24000,'needs_review':False,'created_at':'2026-12-18T01:00:00Z'}
REFS=[{'id':'rf1','kind':'cancel_refund','requested_by':RID,'reason_code':'other','status':'approved','amount':24000,'refunded_amount':None,'refunded_at':None,'reference':None,'resolution_note':None,'created_at':'2026-12-18T01:00:00Z','wants_refund':True}]
def run(mode,role,fail,page,width=390,lang='en',dark=False,click_retry=False):
    uid=RID if role=='rider' else DRV; now=int(time.time())
    jwt=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':uid,'aud':'authenticated','role':'authenticated','exp':now+86400,'email':role+'@example.com'})+'.sig'
    user={'id':uid,'aud':'authenticated','role':'authenticated','email':role+'@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
    sess={'access_token':jwt,'refresh_token':'r','expires_in':86400,'expires_at':now+86400,'token_type':'bearer','user':user}
    state={'fail':set(fail)}
    def handler(route):
        req=route.request; u=req.url; acc=req.headers.get('accept','')
        h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        e503=lambda: route.fulfill(status=503,headers=h,body=json.dumps({'code':'503','message':'upstream unavailable'}))
        e500=lambda: route.fulfill(status=500,headers=h,body=json.dumps({'code':'XX000','message':'internal error'}))  # money reads: 500 (postgrest-js retries 503 for about a minute)
        obj='vnd.pgrst.object' in acc
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=h)
        if '/auth/v1/user' in u: return route.fulfill(status=200,headers=h,body=json.dumps(user))
        if 'my_onboarding_status' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'is_required':False,'is_complete':True,'full_name':'Test'}]))
        if 'one_world_products' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'product':'oneride'}]))
        if '/rest/v1/ride_cancellations' in u:
            if 'canc' in state['fail']: return e503()
            return route.fulfill(status=200,headers=h,body=json.dumps(CANC if obj else [CANC]))
        if '/rest/v1/ride_refund_requests' in u:
            if 'refs' in state['fail']: return e503()
            return route.fulfill(status=200,headers=h,body=json.dumps(REFS))
        if '/rest/v1/ride_requests' in u and req.method=='GET':
            sel=re.search(r'select=([^&]*)',u); cols=[c.strip() for c in urllib.parse.unquote(sel.group(1)).split(',')] if sel else []
            if any(c in MONEY for c in cols):
                if mode=='post': return route.fulfill(status=403,headers=h,body=json.dumps({'code':'42501','message':'permission denied'}))
                if 'compat' in state['fail']: return e500()
            row={c:ROW.get(c) for c in cols}
            return route.fulfill(status=200,headers=h,body=json.dumps(row if obj else [row]))
        if '/rest/v1/rpc/ride_money_for_me' in u:
            if mode=='pre': return route.fulfill(status=404,headers=h,body=json.dumps({'code':'PGRST202','message':'Could not find the function public.ride_money_for_me(p_rides) in the schema cache'}))
            if 'rpc' in state['fail']: return e500()
            if role=='rider': out=[{'id':RIDE,'offer_amount':30000,'agreed_amount':30000,'paid_amount':30000,'payment_status':'paid','refund_due':True}]
            else: out=[{'id':RIDE,'driver_amount':24000,'payout_status':'refund_due','payout_failure_message':'refund_due_ride_cancelled','agreed_amount':None}]
            return route.fulfill(status=200,headers=h,body=json.dumps(out))
        if '/rest/v1/ride_request_drivers' in u and req.method=='GET':
            if 'request_id=eq' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'driver_id':DRV,'state':'won','quote_amount':None,'responded_at':None,'request_id':RIDE}]))
            return route.fulfill(status=200,headers=h,body=json.dumps([{'request_id':RIDE,'state':'won'}]))
        if '/rest/v1/rpc/' in u: return route.fulfill(status=200,headers=h,body='null')
        if '/rest/v1/profiles' in u and obj: return route.fulfill(status=200,headers=h,body=json.dumps({'id':uid,'full_name':'Test','photo_url':None,'job_title':None,'signup_app':'oneride'}))
        if obj: return route.fulfill(status=200,headers=h,body='null')
        return route.fulfill(status=200,headers=h,body='[]')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(viewport={'width':width,'height':844},locale='es-CO' if lang=='co' else 'en-US',is_mobile=True,has_touch=True,color_scheme='dark' if dark else 'light')
        init="localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('ow-lang','%s');localStorage.setItem('oneride-mode','%s');"%(json.dumps(json.dumps(sess)),lang,'driver' if role=='driver' else 'rider')
        if dark: init+="localStorage.setItem('ow-theme','dark');"
        ctx.add_init_script(init)
        ctx.route('**/auth.oneworldlabs.ai/**',handler); ctx.route('**/*.supabase.co/**',handler)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
        if os.environ.get('DEBUG'): pg.on('response',lambda r: print(r.status,r.url[:150]) if ('rest/v1' in r.url or 'RideDetail' in r.url or 'data-' in r.url) else None); pg.on('console',lambda m: print('CONSOLE',m.text[:200]) if m.type in ('error','warning') else None)
        pg.goto('http://127.0.0.1:%d%s'%(PORT,page),wait_until='networkidle'); pg.wait_for_timeout(int(1000*(1.5)))
        early=pg.inner_text('body'); early_loading=pg.evaluate('!!document.querySelector("[data-ow=ride-money-loading]")')
        # postgrest-js retries a 503 read for several seconds before the failure surfaces: wait it out for failure scenarios
        pg.wait_for_timeout(int(1000*(13 if state['fail'] else 2)))
        body=pg.inner_text('body'); ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth')
        after=None
        if click_retry:
            state['fail'].clear()
            btn=pg.query_selector('[data-ow="ride-money-unavailable"] button')
            if btn: btn.click(); pg.wait_for_timeout(int(1000*(3))); after=pg.inner_text('body')
        os.makedirs('/tmp/cm7shots',exist_ok=True); pg.screenshot(path='/tmp/cm7shots/%s_%s_%s_%d_%s.png'%(mode,role,'-'.join(sorted(fail)) or 'ok',width,lang)); b.close()
    return dict(body=body,errs=errs,overflow=ov,after=after,early=early,early_loading=early_loading)
ok=0;bad=0
def ck(n,v,extra=''):
    global ok,bad
    if v: ok+=1
    else: bad+=1
    print(('PASS ' if v else 'FAIL ')+n+('' if v else ' '+str(extra)[:400]))
low=lambda t:t.lower()
DET='/rides/r/'+RIDE
for mode in ('pre','post'):
    for role in ('rider','driver'):
        # healthy detail: real refund and fee statements, no unavailable card
        r=run(mode,role,[],DET); t=r['body']
        ck(f'{mode} {role} healthy cancelled ride: renders, no crash, no overflow',('Aeropuerto' in t or 'Parque Lleras' in t) and not r['errs'] and not r['overflow'],(r['errs'],t[:200]))
        ck(f'{mode} {role} healthy: no unavailable card',('unavailable right now' not in low(t)),t[:300])
        if role=='rider': ck(f'{mode} rider healthy: refund 24.000 and fee 6.000 shown',('24.000' in t or '24,000' in t) and ('6.000' in t or '6,000' in t),t[:500])
        # cancellation read fails (503): the unavailable card, never 'get back all' / full amount owed
        r=run(mode,role,['canc'],DET); t=r['body']
        ck(f'{mode} {role} cancellation read 503: shows Refund details are unavailable',('refund details are unavailable' in low(t)),t[:400])
        ck(f'{mode} {role} cancellation read 503: no refund or owed claim (get back / on its way / owes you)',not any(x in low(t) for x in ['get back','on its way','owes you','refunded']) ,t[:500])
        ck(f'{mode} {role} cancellation read 503: while the read is still retrying the card is a neutral placeholder, no refund claim',r['early_loading'] and not any(x in low(r['early']) for x in ['get back','on its way','owes you','you paid','refunded']),(r['early_loading'],r['early'][:400]))
        ck(f'{mode} {role} cancellation read 503: no crash',not r['errs'],r['errs'])
        # refund list fails: cancel summary says refund status unavailable, report form not offered
        r=run(mode,role,['refs'],DET); t=r['body']
        ck(f'{mode} {role} refund list 503: no refund claim, no crash',not r['errs'] and not any(x in low(t) for x in ['refund on its way','is being refunded']),(r['errs'],t[:300]))
        if role=='rider': ck(f'{mode} rider refund list 503: refund status unavailable shown',('refund status is unavailable' in low(t)),t[:500])
    # money read fails
    mf=['rpc'] if mode=='post' else ['compat']
    for role in ('rider','driver'):
        r=run(mode,role,mf,DET); t=r['body']
        ck(f'{mode} {role} money read fails: shows unavailable card (not an amount)',('unavailable right now' in low(t)),t[:500])
        ck(f'{mode} {role} money read fails: no refund/payout claim from the failed money read (a refund request row that DID load may still be shown)',not any(x in low(t) for x in ['get back','you were paid','owes you']),t[:500])
        r=run(mode,role,mf,'/rides/history'); t=r['body']
        ck(f'{mode} {role} history with money read fails: no crash, no invented amount',not r['errs'] and not ('0 COP' in t or 'COP 0' in t or '$ 0' in t),(r['errs'],t[:300]))
        if role=='rider': ck(f'{mode} rider history with money read fails: badge says Refund status unavailable, not plain Cancelled','refund status unavailable' in low(t) and 'cancelled' not in low(t).replace('refund status unavailable',''),t[:400])
    # retry recovers
    r=run(mode,'rider',['canc'],DET,click_retry=True)
    ck(f'{mode} rider retry: after the failure clears, Try again shows the real refund',r['after'] is not None and ('24.000' in r['after'] or '24,000' in r['after']) and 'unavailable right now' not in low(r['after']),(r['after'] or '')[:400])
# Spanish, widths 320/360/390, light/dark (post state, rider, cancellation 503)
for w in (320,360,390):
    for lang in ('en','co'):
        for dark in (False,True):
            r=run('post','rider',['canc'],DET,width=w,lang=lang,dark=dark); t=low(r['body'])
            want='refund details are unavailable' if lang=='en' else 'los detalles del reembolso no están disponibles'
            ck(f'unavailable card {w}px {lang} {"dark" if dark else "light"}: text present, no overflow, no crash',want in t and not r['overflow'] and not r['errs'],(r['overflow'],r['errs'],t[:200]))
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
