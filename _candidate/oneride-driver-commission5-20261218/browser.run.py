# Real Chromium run of the commission5 build with synthetic sessions (no real data). Usage: python3 browser.run.py <site dir>
# Serves the built files locally, stubs only the One World data calls, and opens a ride detail as rider and as booked driver in BOTH states (pre / post privacy migration).
import json,sys,time,base64,threading,http.server,socketserver,functools,os,re
from playwright.sync_api import sync_playwright
SITE=sys.argv[1]; PORT=8872
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if not os.path.isfile(SITE+p): self.path='/index.html'
        return super().do_GET()
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',PORT),functools.partial(H,directory=SITE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
RID='11111111-1111-4111-8111-111111111111'; DRV='22222222-2222-4222-8222-222222222222'
MONEY=['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate']
BASE={'id':'33333333-3333-4333-8333-333333333333','rider_id':RID,'booked_driver_id':DRV,'status':'booked','price_mode':'offer','currency':'COP','pickup':{'label':'Parque Lleras','lat':6.2087,'lng':-75.5671},'dropoff':{'label':'Aeropuerto JMC','lat':6.1645,'lng':-75.4231},'stops':[],'pickup_at':'2026-12-20T15:00:00Z','created_at':'2026-12-18T00:00:00Z','note':'','payment_rail':'card','payment_status':'paid','booked_at':'2026-12-18T00:10:00Z'}
FULL=dict(BASE,offer_amount=123000,agreed_amount=123000,paid_amount=123000,driver_amount=98400,platform_fee=24600,fee_rate=0.2,payout_status='pending',payout_failure_message=None)
res_out=[]
def run(mode,role):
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
            row={c:FULL.get(c) for c in cols}
            obj='vnd.pgrst.object' in acc
            return route.fulfill(status=200,headers=h,body=json.dumps(row if obj else [row]))
        if '/rest/v1/rpc/ride_money_for_me' in u:
            reqlog.append(('rpc','ride_money_for_me'))
            if mode=='pre': return route.fulfill(status=404,headers=h,body=json.dumps({'code':'PGRST202','message':'Could not find the function public.ride_money_for_me(p_rides) in the schema cache'}))
            if role=='rider': out=[{'id':BASE['id'],'offer_amount':123000,'agreed_amount':123000,'paid_amount':123000,'payment_status':'paid'}]
            else: out=[{'id':BASE['id'],'driver_amount':98400,'payout_status':'pending','payout_failure_message':None,'agreed_amount':None}]
            return route.fulfill(status=200,headers=h,body=json.dumps(out))
        if '/rest/v1/rpc/' in u: return route.fulfill(status=200,headers=h,body='null')
        if '/rest/v1/profiles' in u and 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body=json.dumps({'id':uid,'full_name':'Test','photo_url':None,'job_title':None,'signup_app':'oneride'}))
        if 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body='null')
        return route.fulfill(status=200,headers=h,body='[]')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(viewport={'width':390,'height':844},locale='en-US',is_mobile=True,has_touch=True)
        ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('ow-lang','en');"%json.dumps(json.dumps(sess)))
        ctx.route('**/auth.oneworldlabs.ai/**',handler); ctx.route('**/*.supabase.co/**',handler)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
        pg.goto('http://127.0.0.1:%d/rides/r/%s'%(PORT,BASE['id']),wait_until='networkidle'); time.sleep(3)
        body=pg.inner_text('body'); os.makedirs('/tmp/c5/shots',exist_ok=True); pg.screenshot(path='/tmp/c5/shots/%s_%s.png'%(mode,role)); b.close()
    sels=[c for k,c in reqlog if k=='select']
    return dict(mode=mode,role=role,body=body,errs=errs,rpc=any(k=='rpc' for k,_ in reqlog),post_money_select=any(any(x in MONEY for x in c) for c in sels))
ok=0;bad=0
def ck(n,v,extra=''):
    global ok,bad
    (ok:=ok+1) if v else (bad:=bad+1); print(('PASS ' if v else 'FAIL ')+n+('' if v else ' '+str(extra)[:300]))
has=lambda t,*nums: any(n in t for n in nums)
for mode in ('pre','post'):
    for role in ('rider','driver'):
        r=run(mode,role); t=r['body']
        loaded=has(t,'Aeropuerto','Parque Lleras')
        ck(f'{mode} {role}: ride detail opened (real page, no crash)',loaded and not r['errs'],(r['errs'],t[:200]))
        if role=='rider':
            ck(f'{mode} rider: sees the price paid (123.000 / 123,000)',has(t,'123.000','123,000'),t[:300])
            ck(f'{mode} rider: never sees driver payout or fee (98.400/24.600)',not has(t,'98.400','98,400','24.600','24,600'),t[:300])
        else:
            ck(f'{mode} driver: sees what the driver receives (98.400 / 98,400)',has(t,'98.400','98,400'),t[:300])
            ck(f'{mode} driver: never sees the passenger price or fee (123.000/24.600)',not has(t,'123.000','123,000','24.600','24,600'),t[:300])
        if mode=='post': ck('post: the page never asks for a money column from the ride row',not r['post_money_select'])
        if mode=='post': ck(f'post {role}: used the role-checked rpc',r['rpc'])
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
