# Real Chromium run of the commission6 build (extends commission5: history + Home list, rider refund due and driver payout) with synthetic sessions (no real data). Usage: python3 browser.run.py <site dir>
# Serves the built files locally, stubs only the One World data calls, and opens a ride detail as rider and as booked driver in BOTH states (pre / post privacy migration).
import json,sys,time,base64,threading,http.server,socketserver,functools,os,re,subprocess,mimetypes
from playwright.sync_api import sync_playwright
SITE=sys.argv[1]; REPO=sys.argv[2]; PORT=8873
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
RID='11111111-1111-4111-8111-111111111111'; DRV='22222222-2222-4222-8222-222222222222'
MONEY=['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate']
BASE={'id':'33333333-3333-4333-8333-333333333333','rider_id':RID,'booked_driver_id':DRV,'status':'booked','price_mode':'offer','currency':'COP','pickup':{'label':'Parque Lleras','lat':6.2087,'lng':-75.5671},'dropoff':{'label':'Aeropuerto JMC','lat':6.1645,'lng':-75.4231},'stops':[],'pickup_at':'2026-12-20T15:00:00Z','created_at':'2026-12-18T00:00:00Z','note':'','payment_rail':'card','payment_status':'paid','booked_at':'2026-12-18T00:10:00Z'}
FULL=dict(BASE,offer_amount=123000,agreed_amount=123000,paid_amount=123000,driver_amount=98400,platform_fee=24600,fee_rate=0.2,payout_status='pending',payout_failure_message=None)
RFD=dict(FULL,status='cancelled',payment_rail='wompi',payment_status='paid',payout_failure_message='refund_due_ride_cancelled',payout_status='refund_due')
DONE=dict(FULL,status='completed',payment_rail='wompi',payment_status='paid',payout_status='transferred',payout_failure_message=None)
SC={'refund':RFD,'done':DONE}
res_out=[]
def run(mode,role,scn='done',page='/rides/history'):
    ROW=SC[scn]
    uid=RID if role=='rider' else DRV; now=int(time.time())
    jwt=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':uid,'aud':'authenticated','role':'authenticated','exp':now+86400,'email':role+'@example.com'})+'.sig'
    user={'id':uid,'aud':'authenticated','role':'authenticated','email':role+'@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
    sess={'access_token':jwt,'refresh_token':'r','expires_in':86400,'expires_at':now+86400,'token_type':'bearer','user':user}
    reqlog=[]
    def handler(route):
        req=route.request; u=req.url; acc=req.headers.get('accept','')
        h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=h)
        if '/auth/v1/user' in u: return route.fulfill(status=200,headers=h,body=json.dumps(user))
        if 'my_onboarding_status' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'is_required':False,'is_complete':True,'full_name':'Test'}]))
        if 'one_world_products' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'product':'oneride'}]))
        if '/rest/v1/ride_requests' in u and req.method=='GET':
            sel=re.search(r'select=([^&]*)',u); cols=[c.strip() for c in __import__('urllib.parse',fromlist=['x']).unquote(sel.group(1)).split(',')] if sel else []
            reqlog.append(('select',cols))
            if mode=='post' and any(c in MONEY for c in cols): return route.fulfill(status=403,headers=h,body=json.dumps({'code':'42501','message':'permission denied for table ride_requests'}))
            row={c:ROW.get(c) for c in cols}
            obj='vnd.pgrst.object' in acc
            return route.fulfill(status=200,headers=h,body=json.dumps(row if obj else [row]))
        if '/rest/v1/rpc/ride_money_for_me' in u:
            reqlog.append(('rpc','ride_money_for_me'))
            if mode=='pre': return route.fulfill(status=404,headers=h,body=json.dumps({'code':'PGRST202','message':'Could not find the function public.ride_money_for_me(p_rides) in the schema cache'}))
            if role=='rider': out=[{'id':BASE['id'],'offer_amount':123000,'agreed_amount':123000,'paid_amount':123000,'payment_status':'paid','refund_due':ROW.get('payout_failure_message')=='refund_due_ride_cancelled'}]
            else: out=[{'id':BASE['id'],'driver_amount':98400,'payout_status':ROW.get('payout_status'),'payout_failure_message':ROW.get('payout_failure_message'),'agreed_amount':None}]
            return route.fulfill(status=200,headers=h,body=json.dumps(out))
        if '/rest/v1/ride_request_drivers' in u and req.method=='GET':
            return route.fulfill(status=200,headers=h,body=json.dumps([{'request_id':BASE['id'],'state':'won'}]))
        if '/rest/v1/rpc/' in u: return route.fulfill(status=200,headers=h,body='null')
        if '/rest/v1/profiles' in u and 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body=json.dumps({'id':uid,'full_name':'Test','photo_url':None,'job_title':None,'signup_app':'oneride'}))
        if 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body='null')
        return route.fulfill(status=200,headers=h,body='[]')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(viewport={'width':390,'height':844},locale='en-US',is_mobile=True,has_touch=True)
        ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('ow-lang','en');localStorage.setItem('oneride-mode','%s');"%(json.dumps(json.dumps(sess)),'driver' if role=='driver' else 'rider'))
        ctx.route('**/auth.oneworldlabs.ai/**',handler); ctx.route('**/*.supabase.co/**',handler)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
        pg.goto('http://127.0.0.1:%d%s'%(PORT,page),wait_until='networkidle'); time.sleep(3)
        body=pg.inner_text('body'); os.makedirs('/tmp/cm7shots6',exist_ok=True); pg.screenshot(path='/tmp/cm7shots6/%s_%s.png'%(mode,role)); b.close()
    sels=[c for k,c in reqlog if k=='select']
    return dict(mode=mode,role=role,body=body,errs=errs,rpc=any(k=='rpc' for k,_ in reqlog),post_money_select=any(any(x in MONEY for x in c) for c in sels))
ok=0;bad=0
def ck(n,v,extra=''):
    global ok,bad
    (ok:=ok+1) if v else (bad:=bad+1); print(('PASS ' if v else 'FAIL ')+n+('' if v else ' '+str(extra)[:300]))
has=lambda t,*nums: any(n in t for n in nums)
low=lambda t: t.lower()
for mode in ('pre','post'):
    # RIDER: cancelled paid Wompi ride -> history badge says Refund due (never plain Cancelled)
    r=run(mode,'rider','refund','/rides/history'); t=r['body']
    ck(f'{mode} rider history: page rendered the ride (no crash)',has(t,'Aeropuerto','Parque Lleras') and not r['errs'],(r['errs'],t[:200]))
    ck(f'{mode} rider history: badge reads Refund due',('refund due' in low(t)) and ('cancelled' not in low(t).replace('refund due','')),t[:300])
    ck(f'{mode} rider history: amount is the price paid, never driver pay/fee',has(t,'123.000','123,000') and not has(t,'98.400','98,400','24.600','24,600'),t[:300])
    if mode=='post': ck('post rider history: no money column requested from the ride row',not r['post_money_select'])
    # DRIVER: completed paid ride -> Driving card shows what the driver receives, never the passenger price
    r=run(mode,'driver','done','/rides/history'); t=r['body']
    # the history page opens on the rider tab; switch to Driving
    ck(f'{mode} driver history: card rendered (Driving tab, no crash)',has(t,'Aeropuerto','Parque Lleras') and not r['errs'],(r['errs'],t[:200]))
    ck(f'{mode} driver history: Driving card shows what the driver receives (98.400)',has(t,'98.400','98,400'),t[:300])
    ck(f'{mode} driver history: never shows the passenger price or fee (123.000/24.600)',not has(t,'123.000','123,000','24.600','24,600'),t[:300])
    ck(f'{mode} driver history: no Refund due badge for the driver',('refund due' not in low(t)),t[:300])
    if mode=='post': ck('post driver history: no money column requested from the ride row',not r['post_money_select'])
    # HOME list (/rides): a driver row shows driver pay, a rider row shows the price paid
    r=run(mode,'rider','done','/rides'); t=r['body']
    ck(f'{mode} rider home list: no crash, never shows driver pay/fee',not r['errs'] and not has(t,'98.400','98,400','24.600','24,600'),(r['errs'],t[:300]))
    r=run(mode,'driver','done','/rides'); t=r['body']
    ck(f'{mode} driver home list: no crash, never shows passenger price/fee',not r['errs'] and not has(t,'123.000','123,000','24.600','24,600'),(r['errs'],t[:300]))
    # RIDE DETAIL still correct (commission5 checks kept)
    for role in ('rider','driver'):
        r=run(mode,role,'done','/rides/r/'+BASE['id']); t=r['body']
        ck(f'{mode} {role} ride detail: rendered no crash',has(t,'Aeropuerto','Parque Lleras') and not r['errs'],(r['errs'],t[:200]))
        if role=='rider': ck(f'{mode} rider ride detail: price paid shown, no driver pay/fee',has(t,'123.000','123,000') and not has(t,'98.400','98,400','24.600','24,600'),t[:300])
        else: ck(f'{mode} driver ride detail: driver pay shown, no passenger price/fee',has(t,'98.400','98,400') and not has(t,'123.000','123,000','24.600','24,600'),t[:300])
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
