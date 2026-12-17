# Real Chromium run of the start-PIN client (rider PIN card + driver PIN entry) with synthetic sessions (no real data, no real server).
# Usage: python3 browser_startpin1.run.py <site dir>   -> prints PASS/FAIL lines, exit 1 on any failure.
import json,sys,time,base64,threading,http.server,socketserver,functools,os,re,urllib.parse
from playwright.sync_api import sync_playwright
SITE=sys.argv[1]; PORT=int(os.environ.get('PORT','8874'))
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # the patched files come from SITE; every other chunk comes from SITE2 (a full production tree), read-only
        p=self.path.split('?')[0]; roots=[SITE]+([os.environ['SITE2']] if os.environ.get('SITE2') else [])
        for r in roots:
            if os.path.isfile(r+p): self.directory=r; return super().do_GET()
        for r in roots:
            if os.path.isfile(r+'/index.html'): self.directory=r; break
        self.path='/index.html'
        return super().do_GET()
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',PORT),functools.partial(H,directory=SITE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
RID='11111111-1111-4111-8111-111111111111'; DRV='22222222-2222-4222-8222-222222222222'; ID='33333333-3333-4333-8333-333333333333'
BASE={'id':ID,'rider_id':RID,'booked_driver_id':DRV,'status':'booked','price_mode':'offer','currency':'COP','pickup':{'label':'Parque Lleras','lat':6.2087,'lng':-75.5671},'dropoff':{'label':'Aeropuerto JMC','lat':6.1645,'lng':-75.4231},'stops':[],'pickup_at':'2026-12-20T15:00:00Z','created_at':'2026-12-18T00:00:00Z','note':'','payment_rail':'card','payment_status':'paid','booked_at':'2026-12-18T00:10:00Z','driver_arrived_at':'2026-12-18T01:00:00Z','offer_amount':100000,'agreed_amount':100000,'paid_amount':100000,'driver_amount':80000}
# behaviour of the two server functions per scenario
# pin_fn: 'ok' (returns the PIN) | 'old' (function missing, PGRST202) | 'fail' (503) | 'fail_then_ok' | 'null' (pin null)
# start_fn: 'old' (no PIN: starts) | 'new' (first call without p_pin -> start pin required; right pin 4821 -> in_progress; else pin_wrong:3)
#           'lock' (pin_locked:15) | 'locked_err' (start pin locked for 14 minutes) | 'far_then_ok' (needs PIN, then too far, then ok with override)
def run(role,pin_fn='ok',start_fn='old',w=390,loc='en-US',dark=False,status='booked',steps=None):
    uid=RID if role=='rider' else DRV; now=int(time.time())
    jwt=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':uid,'aud':'authenticated','role':'authenticated','exp':now+86400,'email':role+'@example.com'})+'.sig'
    user={'id':uid,'aud':'authenticated','role':'authenticated','email':role+'@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
    sess={'access_token':jwt,'refresh_token':'r','expires_in':86400,'expires_at':now+86400,'token_type':'bearer','user':user}
    st={'pin_calls':0,'start_calls':[],'ride':dict(BASE,status=status)}
    def handler(route):
        req=route.request; u=req.url; acc=req.headers.get('accept','')
        h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=h)
        if '/auth/v1/user' in u: return route.fulfill(status=200,headers=h,body=json.dumps(user))
        if 'my_onboarding_status' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'is_required':False,'is_complete':True,'full_name':'Test'}]))
        if 'one_world_products' in u: return route.fulfill(status=200,headers=h,body=json.dumps([{'product':'oneride'}]))
        if '/rest/v1/rpc/ride_my_start_pin' in u:
            st['pin_calls']+=1; n=st['pin_calls']
            if pin_fn=='old': return route.fulfill(status=404,headers=h,body=json.dumps({'code':'PGRST202','message':'Could not find the function public.ride_my_start_pin(p_ride) in the schema cache'}))
            if pin_fn=='fail' or (pin_fn=='fail_then_ok' and n==1): return route.fulfill(status=503,headers=h,body=json.dumps({'message':'upstream unavailable'}))
            if pin_fn=='null': return route.fulfill(status=200,headers=h,body=json.dumps({'pin':None,'status':'in_progress'}))
            return route.fulfill(status=200,headers=h,body=json.dumps({'pin':'4821','status':'booked'}))
        if '/rest/v1/rpc/ride_start' in u:
            try: body=req.post_data_json or {}
            except Exception: body={}
            st['start_calls'].append(body); n=len(st['start_calls']); pin=body.get('p_pin')
            def err(msg): return route.fulfill(status=400,headers=h,body=json.dumps({'code':'55000','message':msg}))
            if start_fn=='old': return route.fulfill(status=200,headers=h,body=json.dumps('in_progress'))
            if start_fn=='lock': return route.fulfill(status=200,headers=h,body=json.dumps('pin_locked:15'))
            if start_fn=='locked_err': return err('start pin locked for 14 minutes')
            if start_fn=='new':
                if pin is None: return err('start pin required')
                return route.fulfill(status=200,headers=h,body=json.dumps('in_progress' if pin=='4821' else 'pin_wrong:3'))
            if start_fn=='far_then_ok':
                if pin is None: return err('start pin required')
                if pin!='4821': return route.fulfill(status=200,headers=h,body=json.dumps('pin_wrong:3'))
                if not body.get('p_override'): return err('too far from pickup (850)')
                return route.fulfill(status=200,headers=h,body=json.dumps('in_progress'))
        if '/rest/v1/ride_requests' in u and req.method=='GET':
            sel=re.search(r'select=([^&]*)',u); cols=[c.strip() for c in urllib.parse.unquote(sel.group(1)).split(',')] if sel else []
            row={c:st['ride'].get(c) for c in cols} if cols and cols!=['*'] else st['ride']
            return route.fulfill(status=200,headers=h,body=json.dumps(row if 'vnd.pgrst.object' in acc else [row]))
        if '/rest/v1/ride_request_drivers' in u and req.method=='GET': return route.fulfill(status=200,headers=h,body=json.dumps([{'request_id':ID,'driver_id':DRV,'state':'won'}]))
        if '/rest/v1/rpc/' in u: return route.fulfill(status=200,headers=h,body='null')
        if '/rest/v1/profiles' in u and 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body=json.dumps({'id':uid,'full_name':'Test','photo_url':None,'job_title':None,'signup_app':'oneride'}))
        if 'vnd.pgrst.object' in acc: return route.fulfill(status=200,headers=h,body='null')
        return route.fulfill(status=200,headers=h,body='[]')
    out={'st':st,'errs':[]}
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(viewport={'width':w,'height':900},locale=loc,is_mobile=True,has_touch=True,geolocation={'latitude':6.2087,'longitude':-75.5671},permissions=['geolocation'])
        init="localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('ow-lang','%s');localStorage.setItem('oneride-mode','%s');"%(json.dumps(json.dumps(sess)),'es' if loc.startswith('es') else 'en','driver' if role=='driver' else 'rider')
        if dark: init+="localStorage.setItem('ow-theme','dark');"
        ctx.add_init_script(init); ctx.route('**/auth.oneworldlabs.ai/**',handler); ctx.route('**/*.supabase.co/**',handler)
        pg=ctx.new_page(); pg.on('pageerror',lambda e:out['errs'].append(str(e)[:160]))
        pg.goto('http://127.0.0.1:%d/rides/r/%s'%(PORT,ID),wait_until='networkidle'); time.sleep(2.5)
        out['pg']=pg
        if steps: steps(pg,out)
        out['body']=pg.inner_text('body')
        out['overflow']=pg.evaluate("document.documentElement.scrollWidth>window.innerWidth")
        b.close()
    return out
def waitfor(pg,cond,ms=15000):
    t0=time.time()
    while (time.time()-t0)*1000<ms:
        try:
            if cond(): return True
        except Exception: pass
        pg.wait_for_timeout(200)
    return False
ok=0;bad=0
def ck(n,v,extra=''):
    global ok,bad
    if v: ok+=1
    else: bad+=1
    print(('PASS ' if v else 'FAIL ')+n+('' if v else ' | '+str(extra)[:300]))
def box(pg,sel):
    return pg.evaluate("(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right}}",sel)
# ---------- RIDER ----------
for w in (320,360,390):
  for loc in ('en-US','es-CO'):
    for dark in (False,True):
        tag=f'rider {w} {loc} {"dark" if dark else "light"}'
        def snap(pg,o):
            o['card']=box(pg,'[data-ow="ride-start-pin"]'); o['val']=box(pg,'[data-ow="ride-start-pin-value"]')
        o=run('rider','ok','old',w,loc,dark,'booked',snap)
        ck(f'{tag}: PIN card shows 4821',('4821' in o['body']) and not o['errs'],o['errs'])
        ck(f'{tag}: card inside the screen, no sideways overflow',o['card'] is not None and o['card']['x']>=0 and o['card']['r']<=w+0.5 and not o['overflow'],(o['card'],o['overflow']))
        ck(f'{tag}: PIN is one line and readable size',o['val'] is not None and o['val']['h']<60,o['val'])
        ck(f'{tag}: copy in the right language',('Your start PIN' in o['body']) if loc=='en-US' else ('Su PIN de inicio' in o['body']),o['body'][:200])
# ---------- RIDER states ----------
o=run('rider','old','old'); ck('rider, old server (function missing): no PIN card and no error text','4821' not in o['body'] and 'PIN unavailable' not in o['body'] and 'Start PIN' not in o['body'] and not o['errs'],o['body'][:200])
o=run('rider','null','old'); ck('rider, pin null: no PIN card, no unavailable text','PIN unavailable' not in o['body'] and 'Your start PIN' not in o['body'],o['body'][:200])
o=run('rider','ok','old',status='in_progress'); ck('rider, ride in progress: no PIN card','Your start PIN' not in o['body'] and '4821' not in o['body'],o['body'][:200])
o=run('rider','fail','old'); ck('rider, failed read: says PIN unavailable, never shows digits','PIN unavailable right now' in o['body'] and not re.search(r'\b\d{4}\b',o['body'].split('PIN unavailable')[0][-40:]+o['body'].split('PIN unavailable')[1][:40]) ,o['body'][:300])
ck('rider, failed read: Try again offered','Try again' in o['body'])
def retry(pg,o):
    pg.click('[data-ow="ride-start-pin-retry"]'); time.sleep(1.2); pg.click('[data-ow="ride-start-pin-retry"]') if pg.query_selector('[data-ow="ride-start-pin-retry"]') else None; time.sleep(1.2)
o=run('rider','fail_then_ok','old',steps=retry); ck('rider, retry after a failed read recovers the PIN and shows no stale error','4821' in o['body'] and 'PIN unavailable' not in o['body'],o['body'][:300])
# ---------- DRIVER ----------
def tap_start(pg,o):
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=1); pg.wait_for_timeout(1500)
o=run('driver','ok','old',steps=tap_start)
ck('driver, old server: first tap calls ride_start once WITHOUT p_pin (starts exactly as before)',len(o['st']['start_calls'])==1 and 'p_pin' not in o['st']['start_calls'][0],o['st']['start_calls'])
ck('driver, old server: no PIN entry shown','Ask the rider for their 4-digit PIN' not in o['body'] and not o['errs'],o['body'][:200])
for w in (320,360,390):
  for loc in ('en-US','es-CO'):
    for dark in (False,True):
        tag=f'driver {w} {loc} {"dark" if dark else "light"}'
        def entry(pg,o):
            pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:pg.query_selector('[data-ow="ride-start-pin-input"]') is not None); pg.wait_for_timeout(300)
            o['inp']=box(pg,'[data-ow="ride-start-pin-input"]'); o['go']=box(pg,'[data-ow="ride-start-pin-go"]'); o['ent']=box(pg,'[data-ow="ride-start-pin-entry"]')
            o['go_disabled']=pg.evaluate("document.querySelector('[data-ow=ride-start-pin-go]').disabled")
        o=run('driver','ok','new',w,loc,dark,'booked',entry)
        ck(f'{tag}: PIN entry appears after "start pin required"',o['inp'] is not None and o['go'] is not None,o['body'][:200])
        if o['inp'] and o['go']:
            ck(f'{tag}: input and Start button are on ONE row',abs((o['inp']['y']+o['inp']['h']/2)-(o['go']['y']+o['go']['h']/2))<4,(o['inp'],o['go']))
            ck(f'{tag}: entry inside the screen, no overflow',o['go']['r']<=w+0.5 and o['inp']['x']>=0 and not o['overflow'],(o['go'],o['overflow']))
            ck(f'{tag}: Start disabled until 4 digits',o['go_disabled'] is True)
            ck(f'{tag}: prompt in the right language',('Ask the rider for their 4-digit PIN' in o['body']) if loc=='en-US' else ('Pida al pasajero su PIN' in o['body']),o['body'][:200])
def wrong_then_right(pg,o):
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:pg.query_selector('[data-ow="ride-start-pin-input"]') is not None)
    waitfor(pg,lambda:pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-pin-input]');return !!e&&!e.disabled})()")); pg.locator('[data-ow="ride-start-pin-input"]').press_sequentially('abc12x34 9'); o['typed']=pg.input_value('[data-ow="ride-start-pin-input"]')
    pg.fill('[data-ow="ride-start-pin-input"]','1111'); pg.click('[data-ow="ride-start-pin-go"]'); waitfor(pg,lambda:'tries left' in pg.inner_text('body')); pg.wait_for_timeout(500)
    o['after_wrong']=pg.inner_text('body'); o['cleared']=pg.input_value('[data-ow="ride-start-pin-input"]')
    pg.fill('[data-ow="ride-start-pin-input"]','4821'); pg.click('[data-ow="ride-start-pin-go"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=3); pg.wait_for_timeout(1500)
o=run('driver','ok','new',steps=wrong_then_right)
sc=o['st']['start_calls']
ck('driver: input keeps digits only, max 4 (typed abc12x34 9 -> 1234)',o['typed']=='1234',o['typed'])
ck('driver: wrong PIN shows "3 tries left" and clears the box','That PIN is wrong. 3 tries left.' in o['after_wrong'] and o['cleared']=='',o['after_wrong'][-300:])
ck('driver: the wrong and the right PIN were each sent as p_pin',[c.get('p_pin') for c in sc]==[None,'1111','4821'],sc)
ck('driver: right PIN accepted, no error text left','wrong' not in o['body'].lower().split('tries left')[-1] and not o['errs'],o['body'][-300:])
def lock_flow(start_fn):
    def f(pg,o):
        pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:'Try again in' in pg.inner_text('body')); pg.wait_for_timeout(500)
        o['dis']=pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-pin-input]');return e?e.disabled:null})()")
    return f
# 'lock' scenario needs the first call to demand a PIN: use a server that locks on the 2nd call
o=run('driver','ok','lock',steps=lambda pg,o:(pg.click('[data-ow="ride-start-btn"]'),waitfor(pg,lambda:'Try again in' in pg.inner_text('body')),pg.wait_for_timeout(500),o.__setitem__('dis',pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-pin-input]');return e?e.disabled:null})()"))))
ck('driver, server answers pin_locked:15 right away: shows the lock message, no crash','Too many wrong PINs. Try again in 15 minutes.' in o['body'] and not o['errs'],o['body'][-300:])
o=run('driver','ok','locked_err',steps=lock_flow('locked_err'))
ck('driver, "start pin locked for 14 minutes": lock message with 14, input disabled','Try again in 14 minutes.' in o['body'] and o['dis'] is True,(o['body'][-300:],o['dis']))
def far(pg,o):
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:pg.query_selector('[data-ow="ride-start-pin-input"]') is not None); pg.fill('[data-ow="ride-start-pin-input"]','4821'); pg.click('[data-ow="ride-start-pin-go"]')
    waitfor(pg,lambda:pg.query_selector('[data-ow="ride-start-far"]') is not None)
    o['far']=pg.query_selector('[data-ow="ride-start-far"]') is not None
    if o['far']: pg.click('[data-ow="ride-start-yes"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=3); pg.wait_for_timeout(1000)
o=run('driver','ok','far_then_ok',steps=far); sc=o['st']['start_calls']
ck('driver: right PIN then too far shows the far dialog',o['far'],o['body'][-300:])
ck('driver: "Start anyway" resends the SAME PIN with p_override true',len(sc)>=3 and sc[-1].get('p_pin')=='4821' and sc[-1].get('p_override') is True,sc)
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
