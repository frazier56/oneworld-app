# NOTE: cancellation/refund reads fail with 503 (the case Max reported; postgrest-js retries those for about a minute, so the screen gives up after 10-12 s); money reads fail with 500 so the run stays fast.
# Real Chromium run of the commission7 build: FAILED reads must show 'unavailable', never a money claim or a plain Cancelled.
# Usage: python3 browser7.run.py <site dir> <git repo for missing prod chunks>
# Serves the built files locally (missing production chunks are read from origin/main of the repo), stubs only the One World data calls, synthetic sessions only.
import json,sys,time,base64,threading,http.server,socketserver,functools,os,re,subprocess,urllib.parse,mimetypes
from playwright.sync_api import sync_playwright
SITE=sys.argv[1]; REPO=sys.argv[2]; PORT=int(os.environ.get('PORT','8877'))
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
def run(mode,role,fail,page,width=390,lang='en',dark=False,click_retry=False,row_over=None,idonly=False,script=None,failride=None,fail_secs=None,hold=False,rpckind=None,quick=False):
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
            kind=rpckind or ('idonly' if idonly else 'full')
            ps=ROWX.get('payment_status'); pst=ROWX.get('payout_status')
            if kind=='idonly': return route.fulfill(status=200,headers=h,body=json.dumps([{'id':rid_}]))
            amt={'full':(30000,24000),'nullamt':(None,None),'zero':(0,0),'partial':(30000,24000)}[kind]
            if role=='rider':
                out=[{'id':rid_,'offer_amount':30000,'agreed_amount':30000,'paid_amount':amt[0],'payment_status':ps}]
                if kind!='partial': out[0]['refund_due']=True
            else:
                out=[{'id':rid_,'driver_amount':amt[1],'agreed_amount':None}]
                if kind!='partial': out[0]['payout_status']=pst; out[0]['payout_failure_message']=None
                out[0]['payment_status']=ps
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
        pg.goto('http://127.0.0.1:%d%s'%(PORT,page),wait_until='domcontentloaded' if (hold or quick) else 'networkidle'); pg.wait_for_timeout(int(1000*((6.0 if os.environ.get('SLOW') else 2.0) if quick else 1.5)))
        early=pg.inner_text('body'); early_loading=pg.evaluate('!!document.querySelector("[data-ow=ride-money-loading]")')
        # postgrest-js retries a 503 read for several seconds before the failure surfaces: wait it out for failure scenarios
        pg.wait_for_timeout(int(1000*(13 if state['fail'] else ((4.0 if os.environ.get('SLOW') else 0.6) if quick else 2))))
        body=pg.inner_text('body'); ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth'); dom=pg.evaluate('''()=>{const r=document.querySelector("[data-ow=ride-receipt]");const dds=r?Array.from(r.querySelectorAll("dd")).map(x=>x.textContent.trim()):null;const dts=r?Array.from(r.querySelectorAll("dt")).map(x=>x.textContent.trim()):null;const fare=r?(Array.from(r.querySelectorAll("dl > div")).filter(d=>/^(Fare|Tarifa)/.test(d.textContent.trim())).map(d=>d.querySelector("dd").textContent.trim())):null;return {dds,dts,fare,unavail:!!document.querySelector("[data-ow=ride-money-unavailable]")}}''')
        after=None
        if click_retry:
            state['fail'].clear()
            btn=pg.query_selector('[data-ow="ride-money-unavailable"] button')
            if btn: btn.click(); pg.wait_for_timeout(int(1000*(3))); after=pg.inner_text('body')
        if script: after=script(pg,state)
        b.close()
    return dict(body=body,errs=errs,overflow=ov,after=after,early=early,early_loading=early_loading,dom=dom)
ok=0;bad=0
def ck(n,v,extra=''):
    global ok,bad
    if v: ok+=1
    else: bad+=1
    print(('PASS ' if v else 'FAIL ')+n+('' if v else ' '+str(extra)[:500]),flush=True)
low=lambda t:t.lower()
DET='/rides/r/'+RIDE
PS=('paid','refunded','refund_failed')
# state table: (name, status, payment_status, payout_status)
STATES=[('booked-paid-pending','booked','paid','pending'),('booked-paid-pending_connect','booked','paid','pending_connect'),('completed-paid-transferred','completed','paid','transferred'),
 ('completed-paid-failed','completed','paid','failed'),('cancelled-paid-refund_due','cancelled','paid','refund_due'),('cancelled-refunded','cancelled','refunded',None),
 ('cancelled-refund_failed','cancelled','refund_failed',None),('booked-checkout','booked','checkout',None),('booked-unpaid','booked',None,None)]
def spec_unavail(role,status,ps,pst,kind,mode):
    paidish=ps in PS or pst=='transferred'
    if not paidish: return False
    # effective projection
    if mode=='pre': kind={'full':'full','nullamt':'nullamt','idonly':'nullamt','zero':'zero','partial':'full'}[kind]   # compat read always returns the keys
    if role=='rider':
        if ps in PS:
            if kind in('idonly',): return True
            if kind in('nullamt','zero'): return True
            if kind=='partial' and status=='cancelled' and ps!='refunded': return True
        return False
    # driver
    need_pos = (ps=='paid' and status!='cancelled') or pst=='transferred'
    if ps in PS or pst=='transferred':
        if kind=='idonly': return True
        if kind=='partial': return True   # payout_status key missing
        if kind in('nullamt','zero') and need_pos: return True
    return False
SENT=re.compile(r'(you paid|paid:|paid in the app:|refunded:|you receive|owes you|you were paid):?[ \t]*(\.|and the ride was cancelled)',re.M)
if os.environ.get('MATRIX'):
    # key screens: 3 widths x en/es-CO x light/dark; cross-element agreement, no overflow, no page error
    MC=[('rider','booked','paid','pending','idonly',True),('driver','booked','paid','pending','partial',True),('rider','cancelled','paid','refund_due','nullamt',True),('rider','cancelled','paid','refund_due','full',False),('driver','booked','paid','pending','full',False)]
    for (role,status,ps,pst,kind,un) in MC:
        for w in (320,360,390):
            for lang in ('en','co'):
                for dark in (False,True):
                    ov={'status':status,'payment_rail':'wompi','payment_status':ps,'payout_status':pst,'payout_failure_message':None}
                    r=run('post',role,[],DET,width=w,lang=lang,dark=dark,row_over=ov,rpckind=kind,quick=True); t=low(r['body'])
                    tag=f'{role} {status}/{ps}/{kind} {w} {lang} {"dark" if dark else "light"}'
                    bann=('amounts are unavailable' in t) or ('refund details are unavailable' in t) or ('no están disponibles' in t)
                    head=('amount unavailable' in t) or ('monto no disponible' in t)
                    ck(f'X {tag}: no page error, no overflow',not r['errs'] and not r['overflow'],(r['errs'],r['overflow']))
                    ck(f'X {tag}: banner and heading agree, both match the model ({un})',bann==un and head==un,(bann,head,un,t[:200]))
    print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
cells=0
import os as _os
for role in ((_os.environ.get('ROLE'),) if _os.environ.get('ROLE') else ('rider','driver')):
    for (nm,status,ps,pst) in STATES:
        for mode,kinds in (('post',('full','idonly','partial','nullamt','zero')),('pre',('full','nullamt','idonly'))):
            for kind in kinds:
                ov={'status':status,'payment_rail':'wompi','payment_status':ps,'payout_status':pst,'payout_failure_message':None}
                if mode=='pre':
                    if kind in('nullamt','idonly'): ov.update(paid_amount=None,driver_amount=None,offer_amount=None,agreed_amount=None)
                    if kind=='zero': ov.update(paid_amount=0,driver_amount=0)
                    if kind=='full': ov.update(paid_amount=30000,driver_amount=24000)
                if _os.environ.get('ONLY') and _os.environ['ONLY'] not in f'{role} {nm} {mode}/{kind}': continue
                r=run(mode,role,[],DET,row_over=ov,rpckind=kind,quick=True); t=low(r['body']); d=r['dom'] or {}
                un=spec_unavail(role,status,ps,pst,kind,mode); cells+=1
                tag=f'{role} {nm} {mode}/{kind}'
                ck(f'M {tag}: no page error',not r['errs'],r['errs'])
                mm_=SENT.search(t); ck(f'M {tag}: no blank money row/sentence',all(x for x in (d.get('dds') or [])) and not mm_,(d.get('dds'),repr(t[max(0,mm_.start()-60):mm_.end()+60]) if mm_ else ''))
                bann=('amounts are unavailable' in t) or ('refund details are unavailable' in t); head_un=('amount unavailable' in t)
                ck(f'M {tag}: CROSS heading and banner agree on verified/unverified',bann==head_un,(bann,head_un,t[:200]))
                ck(f'M {tag}: CROSS banner agrees with the model verdict',bann==un,(bann,un))
                if un: ck(f'M {tag}: CROSS no amount in heading/receipt beside the warning',not re.search(r'(you receive|agreed price:|rider.s price:|paid:|you paid)\s*[\d$]',t),t[:300])
                if un:
                    show=('unavailable' in t)
                    ck(f'M {tag}: unavailable state shown (spec: incomplete money)',show,t[:300])
                    fare=d.get('fare') or []
                    ck(f'M {tag}: receipt Fare/amount never a number when unavailable',all(('unavailable' in f.lower() or 'no disponible' in f.lower()) for f in fare),fare)
                    ck(f'M {tag}: no refund/owed claim from empty data',('oneride owes you' not in t) and ('owes you this money back' not in t),t[:300])
                else:
                    ck(f'M {tag}: complete money is not flagged unavailable',('amounts are unavailable' not in t) and ('refund details are unavailable' not in t),t[:300])
print(f'cells={cells}')
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
