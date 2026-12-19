import json,base64,os,re,mimetypes,time
from playwright.sync_api import sync_playwright
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
UA='11111111-1111-4111-8111-111111111111'; UB='22222222-2222-4222-8222-222222222222'
def mk(uid,email):
    jwt=b64({"alg":"HS256","typ":"JWT"})+'.'+b64({"sub":uid,"role":"authenticated","exp":4102444800,"aud":"authenticated","email":email})+'.sig'
    user={"id":uid,"aud":"authenticated","role":"authenticated","email":email,"app_metadata":{},"user_metadata":{"full_name":"T "+email},"created_at":"2026-01-01T00:00:00Z"}
    return {"access_token":jwt,"refresh_token":"r"+uid[:2],"expires_at":4102444800,"expires_in":999999,"token_type":"bearer","user":user}
SA=mk(UA,'a@example.com'); SB=mk(UB,'b@example.com')
KEY='sb-wseblryyqxawvbjmylbo-auth-token'
def sub_of(auth):
    try:
        t=auth.split('Bearer ')[1].split('.')[1]; t+='='*(-len(t)%4)
        return json.loads(base64.urlsafe_b64decode(t))['sub']
    except Exception: return None
class Env:
    def __init__(s,root,lang='en',dark=False,w=390,page='/events/payout',acct=True,vals=None,over=None):
        s.over=over;s.root=root;s.lang=lang;s.dark=dark;s.w=w;s.page=page;s.acct=acct
        s.vals=vals or {UA:False,UB:False}   # stored preference per user
        s.writes=[]      # (sub, value, status)
        s.held=[]        # routes held
        s.hold=False; s.fail=0; s.read_fail=0; s.reads=[]
        s.errs=[]
    def start(s,pw):
        s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':800}); s.pg=s.ctx.new_page()
        s.pg.on('pageerror',lambda e:s.errs.append(str(e)))
        s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
        s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl).*'),lambda r:r.abort())
        s.pg.route('http://localhost:8765/**',s.local)
        s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s)}"%(json.dumps(KEY),json.dumps(json.dumps(SA)),json.dumps(s.lang),json.dumps('dark' if s.dark else 'light'),json.dumps(s.lang)))
        s.pg.goto('http://localhost:8765'+s.page); s.pg.wait_for_timeout(4000)
    def stop(s): s.b.close()
    def local(s,route):
        u=re.sub(r'^https?://[^/]+','',route.request.url).split('?')[0]
        f=os.path.join(s.root,u.lstrip('/')) if u!='/' else os.path.join(s.root,'index.html')
        if s.over and u!='/' and os.path.isfile(os.path.join(s.over,u.lstrip('/'))): f=os.path.join(s.over,u.lstrip('/'))
        if u!='/' and not u.endswith('/') and not os.path.isfile(f):
            import subprocess
            r=subprocess.run(['git','-C','/home/claude/dp3/dp2','show','FETCH_HEAD:'+u.lstrip('/')],capture_output=True)
            if r.returncode==0 and r.stdout:
                os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'wb').write(r.stdout)
        if not os.path.isfile(f) or u.endswith('/'): f=os.path.join(s.root,'index.html')
        route.fulfill(status=200,body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/html')
    def sup(s,route):
        u=route.request.url;m=route.request.method;h=route.request.headers
        H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
        def js(o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
        if m=='OPTIONS': return route.fulfill(status=204,headers=H)
        sub=sub_of(h.get('authorization',''))
        cur=SA if sub in (UA,None) else SB
        if '/auth/v1/user' in u: return js(cur['user'])
        if '/auth/v1/token' in u: return js(cur)
        if '/rpc/set_payout_daily' in u:
            body=json.loads(route.request.post_data or '{}'); v=body.get('p_daily')
            def finish(r=route,sub=sub,v=v):
                if s.fail>0:
                    s.fail-=1; s.writes.append((sub,v,503)); return r.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
                s.vals[sub]=v; s.writes.append((sub,v,200)); r.fulfill(status=200,content_type='application/json',headers=H,body='null')
            if s.hold: s.held.append(finish); return
            return finish()
        if '/rpc/my_payout_daily' in u:
            s.reads.append(sub)
            if s.read_fail>0:
                s.read_fail-=1; return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
            return js(bool(s.vals.get(sub,False)))
        if '/rpc/my_local_payout_id_type' in u: return js(None)
        if '/rpc/my_local_payout' in u:
            return js([{"kind":"bank","bank_name":"Bancolombia","account_type":"savings","last4":"9847","display":"Bancolombia ••9847","id_type":"CC"}] if s.acct else [])
        if '/functions/v1/stripe-connect-status' in u: return js({"connected":True,"ready":True,"bank_name":"Chase","bank_last4":"4118","default_currency":"usd"})
        if 'my_onboarding_status' in u: return js([{"is_required":False,"is_complete":True}])
        if '/rest/v1/rpc/' in u: return js(None)
        if '/rest/v1/profiles' in u:
            o={"id":sub or UA,"full_name":"Rider","onboarding_complete":True,"onboarded":True,"signup_app":"onesocial"}
            return js(o if 'pgrst.object' in h.get('accept','') else [o])
        if '/rest/v1/' in u: return js([])
        return js({})
    def release(s,i=None):
        if i is None:
            while s.held: s.held.pop(0)()
        else: s.held.pop(i)()
        s.pg.wait_for_timeout(300)
    def switch(s,S):
        s.pg.evaluate("([k,v,ev])=>{localStorage.setItem(k,v);const bc=new BroadcastChannel(k);bc.postMessage({event:ev,session:JSON.parse(v)});}",[KEY,json.dumps(S),'SIGNED_IN'])
        s.pg.wait_for_timeout(600)
    def signout(s):
        s.pg.evaluate("([k])=>{localStorage.removeItem(k);const bc=new BroadcastChannel(k);bc.postMessage({event:'SIGNED_OUT',session:null});}",[KEY]); s.pg.wait_for_timeout(600)
    def sw(s): return s.pg.locator('[data-ow="daily-payout"] button[role="switch"]')
    def checked(s): return s.sw().first.get_attribute('aria-checked')
    def status(s):
        l=s.pg.locator('[data-ow="payout-schedule"]'); return l.first.inner_text() if l.count() else ''
