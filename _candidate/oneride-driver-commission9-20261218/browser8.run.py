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
RIDE_B='44444444-4444-4444-8444-444444444444'
def run(mode,role,fail,page,width=390,lang='en',dark=False,click_retry=False,row_over=None,idonly=False,script=None,failride=None,fail_secs=None,hold=False):
    uid=RID if role=='rider' else DRV; now=int(time.time())
    jwt=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':uid,'aud':'authenticated','role':'authenticated','exp':now+86400,'email':role+'@example.com'})+'.sig'
    user={'id':uid,'aud':'authenticated','role':'authenticated','email':role+'@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
    sess={'access_token':jwt,'refresh_token':'r','expires_in':86400,'expires_at':now+86400,'token_type':'bearer','user':user}
    state={'fail':set(fail),'canc_gets':0,'log':[],'held':{}}; T0=time.time(); FU=(T0+fail_secs) if fail_secs else None
    ROWX=dict(ROW,**(row_over or {}))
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
            mid=re.search(r'ride_id=eq\.([0-9a-f-]+)',u); mid=mid.group(1) if mid else RIDE; state['canc_gets']+=1; state['log'].append(('canc',mid))
            if hold and 'c' not in state['held']: state['held']['c']=route; return
            if FU and time.time()<FU: return e503()
            if 'canc' in state['fail'] and (failride is None or mid==failride): return e503()
            return route.fulfill(status=200,headers=h,body=json.dumps(CANC if obj else [CANC]))
        if '/rest/v1/ride_refund_requests' in u:
            if hold and 'r' not in state['held']: state['held']['r']=route; return
            if FU and time.time()<FU: return e503()
            if 'refs' in state['fail']: return e503()
            return route.fulfill(status=200,headers=h,body=json.dumps(REFS))
        if '/rest/v1/ride_requests' in u and req.method=='GET':
            sel=re.search(r'select=([^&]*)',u); cols=[c.strip() for c in urllib.parse.unquote(sel.group(1)).split(',')] if sel else []
            if any(c in MONEY for c in cols):
                if mode=='post': return route.fulfill(status=403,headers=h,body=json.dumps({'code':'42501','message':'permission denied'}))
                if 'compat' in state['fail']: return e500()
            mid=re.search(r'[?&]id=(?:eq\.|in\.(?:\(|%28))([0-9a-f-]+)',u); mid=mid.group(1) if mid else RIDE
            row={c:ROWX.get(c) for c in cols}
            if 'id' in row: row['id']=mid
            return route.fulfill(status=200,headers=h,body=json.dumps(row if obj else [row]))
        if '/rest/v1/rpc/ride_money_for_me' in u:
            if mode=='pre': return route.fulfill(status=404,headers=h,body=json.dumps({'code':'PGRST202','message':'Could not find the function public.ride_money_for_me(p_rides) in the schema cache'}))
            if 'rpc' in state['fail']: return e500()
            rid_=(json.loads(req.post_data or '{}').get('p_rides') or [RIDE])[0]
            if idonly: return route.fulfill(status=200,headers=h,body=json.dumps([{'id':rid_}]))
            if role=='rider': out=[{'id':rid_,'offer_amount':30000,'agreed_amount':30000,'paid_amount':30000,'payment_status':'paid','refund_due':True}]
            else: out=[{'id':rid_,'driver_amount':24000,'payout_status':'refund_due','payout_failure_message':'refund_due_ride_cancelled','agreed_amount':None}]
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
        pg.goto('http://127.0.0.1:%d%s'%(PORT,page),wait_until='domcontentloaded' if hold else 'networkidle'); pg.wait_for_timeout(int(1000*(1.5)))
        early=pg.inner_text('body'); early_loading=pg.evaluate('!!document.querySelector("[data-ow=ride-money-loading]")')
        # postgrest-js retries a 503 read for several seconds before the failure surfaces: wait it out for failure scenarios
        pg.wait_for_timeout(int(1000*(13 if state['fail'] else 2)))
        body=pg.inner_text('body'); ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth')
        after=None
        if click_retry:
            state['fail'].clear()
            btn=pg.query_selector('[data-ow="ride-money-unavailable"] button')
            if btn: btn.click(); pg.wait_for_timeout(int(1000*(3))); after=pg.inner_text('body')
        if script: after=script(pg,state)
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
BTN='[data-ow="ride-money-unavailable"] button'
# S1: ID-only successful money projection on an exact booked+paid ride: unavailable card, never an empty amount sentence (Max supplement 36497)
for mode in ('pre','post'):
    for role in ('rider','driver'):
        for lang in ('en','co'):
            ov={'status':'booked','payment_status':'paid','payment_rail':'wompi','payout_status':None,'payout_failure_message':None}
            r=run(mode,role,[],DET,lang=lang,row_over=dict(ov,paid_amount=None,driver_amount=None,offer_amount=None,agreed_amount=None) if mode=='pre' else ov,idonly=(mode=='post')); t=low(r['body'])
            want='amounts are unavailable right now' if lang=='en' else 'los montos no están disponibles ahora'
            ck(f'S1 {mode} {role} {lang} booked paid ride with an ID-only/empty money answer: unavailable card shown',want in t and not r['errs'],(r['errs'],t[:300]))
            ck(f'S1 {mode} {role} {lang}: no empty amount sentence ("paid ." / "receive ." / "paid:" with nothing)',not re.search(r'(paid in the app|you receive|you were paid|owes you|usted recibe|pagado en la app)[:\s]*(\.|$)',t),t[:400])
# S1b: legitimate healthy paid booked ride still shows its amounts
for mode in ('pre','post'):
    for role in ('rider','driver'):
        r=run(mode,role,[],DET,row_over={'status':'booked','payment_status':'paid','payment_rail':'wompi','payout_status':'pending','payout_failure_message':None}); t=low(r['body'])
        ck(f'S1b {mode} {role} healthy booked paid ride: amount shown, no unavailable card',('amounts are unavailable' not in t) and ('30.000' in r['body'] or '24.000' in r['body'] or '30,000' in r['body'] or '24,000' in r['body']),t[:300])
# S2: Try again is disabled while the retry is pending and issues exactly ONE read
def s2(pg,state):
    state['fail'].clear(); n0=state['canc_gets']
    res=pg.evaluate("""async (sel)=>{const b=document.querySelector(sel); if(!b) return null; b.click(); await new Promise(r=>setTimeout(r,60)); const b2=document.querySelector(sel); const d1=!!b2&&b2.disabled; const busy=b2?b2.getAttribute('aria-busy'):null; if(b2){b2.click();b2.click();} return {d1, busy}}""",BTN)
    pg.wait_for_timeout(2500)
    return {'res':res,'gets':state['canc_gets']-n0,'body':pg.inner_text('body')}
for mode in ('pre','post'):
    r=run(mode,'rider',['canc'],DET,script=s2); a=r['after']
    ck(f'S2 {mode} Try again exists after the failure',a is not None and a['res'] is not None,a)
    if a and a['res']: ck(f'S2 {mode} Try again: disabled right after the first click, aria-busy set, extra clicks ignored, exactly one cancellation read',a['res']['d1'] is True and a['res']['busy']=='true' and a['gets']==1,a)
    if a: ck(f'S2 {mode} Try again: recovers to the real refund afterwards',('24.000' in a['body'] or '24,000' in a['body']) and 'unavailable right now' not in low(a['body']),a['body'][:300])
# S3: older ride A's late failure must not replace ride B's successful state (navigate A -> B while A's read is pending)
def s3(pg,state):
    pg.evaluate("(id)=>{history.pushState({}, '', '/rides/r/'+id); window.dispatchEvent(new PopStateEvent('popstate'))}",RIDE_B)
    pg.wait_for_timeout(14000)
    return {'body':pg.inner_text('body'),'url':pg.url}
for mode in ('pre','post'):
    for role in ('rider','driver'):
        r=run(mode,role,['canc'],DET,script=s3,failride=RIDE,row_over=None); a=r['after']; t=low(a['body']) if a else ''
        ck(f'S3 {mode} {role} ride A read fails late after navigating to ride B: B keeps its real state (no unavailable card from A)',a is not None and RIDE_B in a['url'] and 'refund details are unavailable' not in t and not r['errs'],(r['errs'],a['url'] if a else None,t[:200]))
# S4: overlapping requests INSIDE one mounted detail. A = first load (its cancellation + refund reads are HELD), B = a newer p() (visibilitychange refresh of an in-progress ride) that succeeds,
# then A is released as a FAILURE after B completed. A's late failure must never replace B's successful state (the old code showed the 'report status is unavailable' note).
def s4(pg,state):
    for _ in range(80):
        if 'c' in state['held'] and 'r' in state['held']: break
        pg.wait_for_timeout(100)
    held=('c' in state['held'] and 'r' in state['held'])
    pg.evaluate("()=>document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(2500)
    before=pg.evaluate('!!document.querySelector("[data-ow=ride-report-unavailable]")')
    hh={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
    for k in ('c','r'):
        if k in state['held']: state['held'][k].fulfill(status=500,headers=hh,body=json.dumps({'code':'XX000','message':'internal error'}))
    pg.wait_for_timeout(2500)
    return {'held':held,'before':before,'note':pg.evaluate('!!document.querySelector("[data-ow=ride-report-unavailable]")'),'gets':state['canc_gets']}
for mode in ('pre','post'):
    for role in ('rider','driver'):
        ov={'status':'in_progress','payment_status':'paid','payment_rail':'wompi','payout_status':'pending'}
        r=run(mode,role,[],DET,row_over=ov,hold=True,script=s4); a=r['after']
        ck(f'S4 {mode} {role} overlapping requests in one detail (held failing A released AFTER newer B succeeded): A late failure never replaces B (no unavailable note), no crash',a is not None and a['held'] and not a['before'] and not a['note'] and not r['errs'],(r['errs'],a))
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
