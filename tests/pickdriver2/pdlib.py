import json,re,subprocess,mimetypes,sys,os,time
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','carflow10'))
import importlib.util as _u
_sp=_u.spec_from_file_location("cf10lib",os.path.join(os.path.dirname(__file__),"..","carflow10","lib.py")); L=_u.module_from_spec(_sp); _sp.loader.exec_module(L)
SA,SB,UA,UB,KEY=L.SA,L.SB,L.UA,L.UB,L.KEY
from playwright.sync_api import sync_playwright
REPO=os.environ.get('PD_REPO','/home/claude/pd2/app')
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
LAT,LNG=6.2442,-75.5812
class P(L.Env):
    """Serves one git revision straight from the object store (no checkout). Mocks the pick-driver RPCs."""
    def __init__(s,rev,lang='en',dark=False,w=390,flag=True,uid=None):
        super().__init__('',lang,dark,w); s.rev=rev; s.flag=flag; s.cache={}
        s.calls=[]; s.nearby=lambda b:[]; s.card=lambda b:{}; s.lease_n=0
        s.beat_reply=lambda b:{"ok":True,"shows_until":None}; s.start_reply=lambda b:{"ok":True,"lease_id":"L%d"%s.lease_n,"seq":0}
        s.stop_fail=False; s.create_reply=lambda b:{"ok":True,"request_id":"REQ1","replayed":False}
        s.create_raise=None; s.hold={}; s.held=[]; s.reqs=[]; s.drivers=[]
        s.geo=True
    def blob(s,u):
        if u in s.cache: return s.cache[u]
        try:
            d=subprocess.run(['git','-C',REPO,'cat-file','blob','%s:%s'%(s.rev,u)],capture_output=True,check=True).stdout
        except Exception: d=None
        s.cache[u]=d; return d
    def local(s,route):
        u=re.sub(r'^https?://[^/]+','',route.request.url).split('?')[0]
        p=u.lstrip('/'); d=s.blob(p) if p and not u.endswith('/') else None
        if d is None: p='index.html'; d=s.blob(p)
        route.fulfill(status=200,body=d,content_type=mimetypes.guess_type(p)[0] or 'text/html',headers={'cache-control':'no-store'})
    def js(s,route,o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
    def sup(s,route):
        u=route.request.url; m=route.request.method
        mm=re.search(r'/rest/v1/rpc/([a-z_0-9]+)',u)
        if mm and m=='POST':
            n=mm.group(1); b=json.loads(route.request.post_data or '{}')
            if n.startswith('ride_driver_map_') or n=='ride_request_create_preferred' or n=='ride_request_create':
                s.calls.append((n,b,time.time()))
                if n in s.hold:
                    s.held.append((n,b,route)); return
                return s.answer(route,n,b)
            if n=='ride_public_drivers': return s.js(route,s.drivers)
        return super().sup(route)
    def answer(s,route,n,b):
        try:
            if n=='ride_driver_map_nearby': r=s.nearby(b)
            elif n=='ride_driver_map_card': r=s.card(b)
            elif n=='ride_driver_map_lease_start': s.lease_n+=1; r=s.start_reply(b)
            elif n=='ride_driver_map_beat': r=s.beat_reply(b)
            elif n=='ride_driver_map_stop':
                if s.stop_fail: return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
                r={"ok":True}
            elif n=='ride_driver_map_consent_set': r={"ok":True}
            elif n=='ride_request_create_preferred':
                if s.create_raise=='503': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
                r=s.create_reply(b)
            elif n=='ride_request_create': r="REQ-ANY"
            else: r=None
        except Exception as e:
            return route.fulfill(status=500,content_type='application/json',headers=H,body=json.dumps({"message":str(e)}))
        if isinstance(r,dict) and r.get('__err'):
            return route.fulfill(status=r.get('st',400),content_type='application/json',headers=H,body=json.dumps({"code":r['__err'],"message":"x"}))
        return s.js(route,[r] if isinstance(r,dict) else r)
    def release(s,name=None):
        k=[h for h in s.held if name is None or h[0]==name]
        for h in k:
            s.held.remove(h); s.answer(h[2],h[0],h[1])
        s.pg.wait_for_timeout(300)
    def clock(s):
        s.pg.clock.install(); s.pg.wait_for_timeout(300)
    def run(s,ms): s.pg.clock.run_for(ms); s.pg.wait_for_timeout(250)
    def n(s,name): return len([c for c in s.calls if c[0]==name])
    def start(s,pw,page='/rides',acct=SA,perm='granted',clock=True,geo=True):
        s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':900},geolocation={'latitude':LAT,'longitude':LNG,'accuracy':20},permissions=['geolocation'] if geo else [])
        s.pg=s.ctx.new_page()
        s.pg.on('pageerror',lambda e:s.errs.append(str(e)))
        s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
        s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl).*'),lambda r:r.abort())
        s.pg.route('http://localhost:8765/**',s.local)
        fl="localStorage.setItem('ow-pdm-preview','1');" if s.flag else ""
        s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s);%s}"%(json.dumps(KEY),json.dumps(json.dumps(acct)),json.dumps(s.lang),json.dumps('dark' if s.dark else 'light'),json.dumps(s.lang),fl))
        s.pg.goto('http://localhost:8765'+page); s.pg.wait_for_timeout(4500)
