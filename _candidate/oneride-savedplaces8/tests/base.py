import json,re,sys,os,mimetypes,time,base64,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('ROOT','/tmp/sp7'); CACHE=os.environ.get('CACHE','/tmp/sp7c'); OVER=os.environ.get('OVER',''); MAPS=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),os.environ.get('MAPSFILE','maps11.js'))).read()
UID="11111111-1111-4111-8111-111111111111"; D1="22222222-2222-4222-8222-222222222222"; D2="33333333-3333-4333-8333-333333333333"
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).rstrip(b'=').decode()
JWT=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":UID,"role":"authenticated","aud":"authenticated","exp":4102444800,"email":"t@example.com"})+".sig"
USER={"id":UID,"aud":"authenticated","role":"authenticated","email":"t@example.com","app_metadata":{"provider":"email"},"user_metadata":{"full_name":"Rider"},"created_at":"2026-01-01T00:00:00Z"}
SESSION={"access_token":JWT,"refresh_token":"r","token_type":"bearer","expires_in":999999,"expires_at":4102444800,"user":USER}
DR=[dict(driver_id=D1,full_name="Ana Driver",vehicle_class="small_suv",is_luxury=False,year=2019,make="Kia",model="Sportage",colour="White",score=80),
    dict(driver_id=D2,full_name="Beto Driver",vehicle_class="regular",is_luxury=False,year=2018,make="Kia",model="Rio",colour="Grey",score=70)]
WRAP="""(()=>{const of=window.fetch;window.fetch=async function(u,o){const url=String(u&&u.url?u.url:u),m=String((o&&o.method)||(u&&u.method)||'GET').toUpperCase();const r=await of.apply(this,arguments);if(url.includes('ride_saved_places')){const d=m==='GET'?window.__getDelay:m==='POST'?window.__postDelay:0;if(d)await new Promise(s=>setTimeout(s,d))}return r}})();"""
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        p=s.path.split('?')[0]
        if OVER and os.path.isfile(OVER+p): s.directory=OVER
        elif os.path.isfile(ROOT+p): s.directory=ROOT
        else:
            # sparse test tree: fetch the blob from main on demand, cache it
            cp=CACHE+p
            if not os.path.isfile(cp) and p.count('/')==1 and p.endswith(('.js','.css','.json','.svg','.png','.webp','.woff2','.html')):
                import subprocess
                r=subprocess.run(['git','-C',ROOT,'show','main:'+p[1:]],capture_output=True)
                if r.returncode==0 and r.stdout: os.makedirs(CACHE,exist_ok=True); open(cp,'wb').write(r.stdout)
            if os.path.isfile(cp): s.directory=CACHE
            else: s.path='/index.html'
        super().do_GET()
def serve():
    socketserver.TCPServer.allow_reuse_address=True
    srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); return srv
CORS={"access-control-allow-origin":"*","content-type":"application/json"}
HOOK=[None]
def run(fn,lang="en",dark=False,w=390,init=None):
    srv=serve(); base="http://127.0.0.1:%d"%srv.server_address[1]; log=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(viewport={'width':w,'height':844},is_mobile=True,has_touch=True,color_scheme='dark' if dark else 'light',locale='en-US' if lang=='en' else 'es-CO')
        ctx.add_init_script(WRAP)
        ctx.add_init_script(init) if init else None
        ctx.add_init_script("try{localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);for(const k of ['ow-lang','ow.lang','lang','oneworld-lang','onesocial-lang'])localStorage.setItem(k,%s);localStorage.setItem('oneworld-theme-chosen','1');for(const k of ['oneworld-theme','ow-theme','theme','vite-ui-theme'])localStorage.setItem(k,%s)}catch(e){}"%(json.dumps(json.dumps(SESSION)),json.dumps(lang),json.dumps('dark' if dark else 'light')))
        def h(route):
            req=route.request;url=req.url;m=req.method
            if HOOK[0] and HOOK[0](route,req,log): return
            if m=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
            if "/auth/v1/user" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps(USER))
            if "/auth/v1/token" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps(SESSION))
            if "ride_public_drivers" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps(DR))
            if "ride_driver_classes" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps([{"driver_id":D1,"confirmed_class":"small_suv","suggested_class":"small_suv","is_luxury":False}]))
            if "ride_request_create" in url:
                log.append(json.loads(req.post_data or "{}")); return route.fulfill(status=200,headers=CORS,body=json.dumps("44444444-4444-4444-8444-444444444444"))
            if "payment_methods" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps([{"id":"pm1","brand":"visa","last4":"4242","alias":None,"handle":None,"method_type":"card","is_primary":True}]))
            if "my_onboarding_status" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps([{"is_required":False,"is_complete":True}]))
            mm=re.search(r"/rest/v1/([a-z_]+)",url)
            if mm:
                if mm.group(1)=="profiles":
                    o={"id":UID,"full_name":"Rider","onboarding_complete":True,"onboarded":True,"signup_app":"onesocial"}
                    return route.fulfill(status=200,headers=CORS,body=json.dumps(o if "pgrst.object" in req.headers.get("accept","") else [o]))
                return route.fulfill(status=200,headers=CORS,body="[]")
            route.fulfill(status=200,headers=CORS,body="null" if "/rpc/" in url else "{}")
        ctx.route(re.compile(r".*(supabase\.co|auth\.oneworldlabs\.ai).*"),h)
        ctx.route("**/maps.googleapis.com/**",lambda r,q:r.fulfill(status=200,content_type='application/javascript',body=MAPS))
        for pat in ["**/*.stripe.com/**","**/challenges.cloudflare.com/**","**/googletagmanager.com/**","**/google-analytics.com/**"]: ctx.route(pat,lambda r,q:r.abort())
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        try: res=fn(pg,base,errs,log,lang)
        finally: b.close(); srv.shutdown()
    return res,errs
def pick(pg,label,text,sugg):
    inp=pg.locator("input[aria-label='%s']"%label).first
    inp.click();inp.fill(text);pg.wait_for_timeout(900)
    pg.get_by_text(sugg).first.click();pg.wait_for_timeout(900)
def go(pg,base,url,wait=2500):
    pg.goto(base+url,wait_until="networkidle");pg.wait_for_timeout(wait)
def vis(pg,sel): 
    l=pg.locator(sel); return l.count()>0 and l.first.is_visible()
