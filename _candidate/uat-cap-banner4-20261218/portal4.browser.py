# Real Chromium, signed-in synthetic session, stubbed backend. Usage: python3 portal.browser.py <repo root> <port>
import sys,json,re,time,subprocess,os,threading,http.server,socketserver,functools
sys.path.insert(0,'/tmp')
from r3lib import session,REF,UID
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1];PORT=int(sys.argv[2])
GITDIR=os.environ.get('BASE_GIT','/tmp/relob');BASE=os.environ.get('BASE_REF','ca43d76b')
CT={'.js':'application/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if not os.path.isfile(ROOT+p):
            # not in the overlay dir: serve the untouched file from the base commit (production main) straight from git
            ext=os.path.splitext(p)[1]
            if ext in CT:
                r=subprocess.run(['git','-C',GITDIR,'show',BASE+':'+p.lstrip('/')],capture_output=True)
                if r.returncode==0:
                    self.send_response(200);self.send_header('content-type',CT[ext]);self.send_header('content-length',str(len(r.stdout)));self.end_headers();self.wfile.write(r.stdout);return
            self.path='/index.html'
        return super().do_GET()
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',PORT),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
def now_iso(): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def make_handler(sc,sess,user,log):
    def handler(route):
        req=route.request;u=req.url;acc=req.headers.get('accept','')
        def ok(body,status=200,extra=None):
            h={'content-range':'*/0'}; 
            if extra: h.update(extra)
            route.fulfill(status=status,content_type='application/json',body=json.dumps(body),headers=h)
        if '/auth/v1/user' in u: return ok(user)
        if '/auth/v1/token' in u: return ok(sess)
        if '/rpc/uat_is_tester' in u: return ok(True)
        if '/rpc/uat_start_shift' in u: log.append('start');return ok('shift-1')
        if '/rpc/uat_beat2' in u:
            log.append('beat')
            if sc.get('holdbeat'): sc.setdefault('held',[]).append(route);return
            return ok(30)
        if '/rpc/uat_end_shift' in u:
            log.append('end')
            if log.count('end')<=sc.get('endfail',99): return ok({'message':'down'},status=500)
            return ok(60)
        if 'my_onboarding_status' in u: return ok([{'is_required':False,'is_complete':True,'full_name':'Test Frazier'}])
        if '/rest/v1/uat_sessions' in u:
            if sc['hist']=='err': return ok({'message':'down'},status=500)
            if 'pgrst.object' in acc: return ok({'active_seconds':sc['live'],'ended_at':None,'started_at':now_iso()})
            return ok([{'id':'old','active_seconds':sc['prior']}])
        if '/rest/v1/rpc/' in u: return ok(None)
        if 'pgrst.object' in acc: return ok(None)
        if req.method=='HEAD': return route.fulfill(status=200,headers={'content-range':'*/0'},body='')
        return ok([])
    return handler
def run(b,w,lang,scheme,sc,actions=None):
    sess,user=session();log=[]
    ctx=b.new_context(viewport={'width':w,'height':800},color_scheme=scheme,locale='es-CO' if lang=='es' else 'en-US',has_touch=True)
    ctx.add_init_script("localStorage.setItem('ow-lang','%s');['sb-auth-auth-token','sb-%s-auth-token'].forEach(k=>localStorage.setItem(k,%s));%s"%(lang,REF,json.dumps(json.dumps(sess)),sc.get('init','')))
    h=make_handler(sc,sess,user,log)
    ctx.route('**/auth.oneworldlabs.ai/**',h);ctx.route('**/*.supabase.co/**',h)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:100]))
    pg.goto('http://127.0.0.1:%d/uat'%PORT,wait_until='domcontentloaded')
    try: pg.wait_for_selector('[data-ow="uat-portal"]',timeout=20000)
    except Exception: pass
    pg.wait_for_timeout(2500)
    if actions: actions(pg)
    txt=pg.inner_text('body')
    ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
    guest=('looking around as a guest' in txt) or ('mirando como invitado' in txt)
    res=dict(txt=txt,overflow=ov,guest=guest,errs=errs,log=log,html=pg.content(),pg=pg)
    return ctx,res
fails=[];total=[0]
def chk(name,cond):
    total[0]+=1
    if not cond: fails.append(name)
    print('PASS' if cond else 'FAIL',name)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    for lang in ('en','es'):
        for scheme in ('light','dark'):
            for w in (320,360,390):
                tag='%s %s %d'%(lang,scheme,w)
                # entry: stopped view shows real daily total 0:45 of 2:00
                ctx,r=run(b,w,lang,scheme,{'prior':2700,'hist':'ok','live':0})
                want=('Today: 0:45 of 2:00' if lang=='en' else 'Hoy: 0:45 de 2:00')
                chk('entry total ['+tag+']',want in r['txt'])
                chk('no guest banner on /uat ['+tag+']',not r['guest'])
                chk('no overflow ['+tag+']',not r['overflow'])
                chk('no page errors ['+tag+']',not r['errs'])
                ctx.close()
    # scenario checks (360 wide, both languages)
    for lang in ('en','es'):
        ctx,r=run(b,360,lang,'light',{'prior':7200,'hist':'ok','live':0})
        capmsg="You've reached today's 2 hours" if lang=='en' else 'Ya completó sus 2 horas'
        chk('cap notice shown ['+lang+']',capmsg in r['txt'])
        btn=r['pg'].locator('button',has_text=('Start shift' if lang=='en' else 'Empezar turno'))
        chk('Start disabled at cap ['+lang+']',btn.count()>0 and btn.first.is_disabled())
        chk('no start call at cap ['+lang+']','start' not in r['log'])
        ctx.close()
        ctx,r=run(b,360,lang,'light',{'prior':100,'hist':'err','live':0})
        hm="Couldn't load today's time" if lang=='en' else 'No pudimos cargar el tiempo de hoy'
        chk('history error notice ['+lang+']',hm in r['txt'])
        pg=r['pg'];pg.locator('button',has_text=('Start shift' if lang=='en' else 'Empezar turno')).first.click();pg.wait_for_timeout(1500)
        t2=pg.inner_text('body');rm="Couldn't check today's time" if lang=='en' else 'No pudimos revisar el tiempo de hoy'
        chk('Start refused with retry message on history error ['+lang+']',rm in t2 and 'start' not in r['log'])
        ctx.close()
        # running shift, End fails: pending state kept and shown
        ctx,r=run(b,360,lang,'light',{'prior':100,'hist':'ok','live':60,'init':"localStorage.setItem('ow-uat-shift','shift-1');"})
        pg=r['pg'];endb=pg.locator('button',has_text=('End shift' if lang=='en' else 'Terminar turno'))
        chk('resume shows running shift ['+lang+']',endb.count()>0)
        endb.first.click();pg.wait_for_timeout(2500)
        t3=pg.inner_text('body');em="Ending your shift" if lang=='en' else 'Cerrando su turno'
        chk('End failure: pending message shown and shift kept ['+lang+']',em in t3 and pg.evaluate("localStorage.getItem('ow-uat-shift')")=='shift-1')
        ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1');chk('no overflow in pending state ['+lang+']',not ov)
        ctx.close()
    # uatcap4: End copy, reload with a pending End, no pause copy while ending
    for lang in ('en','es'):
        ctx,r=run(b,360,lang,'light',{'prior':100,'hist':'ok','live':60,'endfail':2,'init':"localStorage.setItem('ow-uat-shift','shift-1');"})
        pg=r['pg'];endb=pg.locator('button',has_text=('End shift' if lang=='en' else 'Terminar turno'))
        endb.first.click();pg.wait_for_timeout(1800)
        t=pg.inner_text('body');em='Ending your shift' if lang=='en' else 'Cerrando su turno'
        pz='Paused: no activity' if lang=='en' else 'En pausa: sin actividad'
        old="We couldn't end your shift yet" if lang=='en' else 'Aún no pudimos cerrar su turno'
        chk('ending: live Ending line shown ['+lang+']',em in t)
        chk('ending: no inactivity-pause copy while Ending ['+lang+']',pz not in t)
        chk('ending: no stale failed-End message ['+lang+']',old not in t)
        chk('ending: pending intent persisted ['+lang+']',pg.evaluate("localStorage.getItem('ow-uat-end')") is not None)
        pg.reload(wait_until='domcontentloaded')
        try: pg.wait_for_selector('[data-ow="uat-portal"]',timeout=20000)
        except Exception: pass
        pg.wait_for_timeout(2500);t=pg.inner_text('body')
        chk('reload: still ending, shift not restarted ['+lang+']',em in t and pg.locator('button',has_text=('Start shift' if lang=='en' else 'Empezar turno')).count()==0 and 'start' not in r['log'])
        chk('reload: no pause copy ['+lang+']',pz not in t)
        pg.wait_for_timeout(9500);t=pg.inner_text('body')
        saved='Shift ended and saved.' if lang=='en' else 'Turno terminado y guardado.'
        chk('retry saved: Ending line gone and saved message shown ['+lang+']',em not in t and saved in t)
        chk('retry saved: stored shift and pending intent cleared ['+lang+']',pg.evaluate("localStorage.getItem('ow-uat-shift')") is None and pg.evaluate("localStorage.getItem('ow-uat-end')") is None)
        chk('retry saved: Start offered again ['+lang+']',pg.locator('button',has_text=('Start shift' if lang=='en' else 'Empezar turno')).count()>0)
        chk('retry saved: no failed-End message left ['+lang+']',old not in t)
        ctx.close()
    for lang in ('en','es'):
        for scheme in ('light','dark'):
            for w in (320,360,390):
                ctx,r=run(b,w,lang,scheme,{'prior':100,'hist':'ok','live':60,'init':"localStorage.setItem('ow-uat-shift','shift-1');"})
                pg=r['pg'];pg.locator('button',has_text=('End shift' if lang=='en' else 'Terminar turno')).first.click();pg.wait_for_timeout(1800)
                ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                chk('ending state no overflow [%s %s %d]'%(lang,scheme,w),not ov and not r['errs'])
                ctx.close()
    # uatcap4: held heartbeat + reload: the stop intent is stored at the click, before any request answers
    for lang in ('en','es'):
        ctx,r=run(b,360,lang,'light',{'prior':100,'hist':'ok','live':60,'endfail':0,'holdbeat':True,'init':"localStorage.setItem('ow-uat-shift','shift-1');"})
        pg=r['pg'];sc_log=r['log']
        em='Ending your shift' if lang=='en' else 'Cerrando su turno'
        pg.locator('button',has_text=('End shift' if lang=='en' else 'Terminar turno')).first.click();pg.wait_for_timeout(700)
        chk('held beat: intent stored right after the click ['+lang+']',pg.evaluate("localStorage.getItem('ow-uat-end')") is not None)
        chk('held beat: Ending line shown while the beat is held ['+lang+']',em in pg.inner_text('body'))
        chk('held beat: no End call yet, final report still waiting ['+lang+']','end' not in sc_log)
        beats0=sc_log.count('beat')
        pg.reload(wait_until='domcontentloaded')
        try: pg.wait_for_selector('[data-ow="uat-portal"]',timeout=20000)
        except Exception: pass
        pg.wait_for_timeout(2500);t=pg.inner_text('body')
        saved='Shift ended and saved.' if lang=='en' else 'Turno terminado y guardado.'
        chk('held beat + reload: shift not restarted, End sent and saved ['+lang+']','end' in sc_log and 'start' not in sc_log and (saved in t or pg.locator('button',has_text=('Start shift' if lang=='en' else 'Empezar turno')).count()>0))
        chk('held beat + reload: no new heartbeat, no extra credit ['+lang+']',sc_log.count('beat')==beats0)
        chk('held beat + reload: stored shift and intent cleared ['+lang+']',pg.evaluate("localStorage.getItem('ow-uat-shift')") is None and pg.evaluate("localStorage.getItem('ow-uat-end')") is None)
        ctx.close()
    for lang in ('en','es'):
        for scheme in ('light','dark'):
            for w in (320,360,390):
                ctx,r=run(b,w,lang,scheme,{'prior':100,'hist':'ok','live':60,'endfail':0,'holdbeat':True,'init':"localStorage.setItem('ow-uat-shift','shift-1');"})
                pg=r['pg'];pg.locator('button',has_text=('End shift' if lang=='en' else 'Terminar turno')).first.click();pg.wait_for_timeout(900)
                ov=pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                chk('held-beat ending state no overflow [%s %s %d]'%(lang,scheme,w),not ov and not r['errs'])
                ctx.close()
    # banner still shown elsewhere
    ctx=b.new_context(viewport={'width':390,'height':760});pg=ctx.new_page()
    pg.route('**/*supabase*/**',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'));pg.route('**/auth.oneworldlabs.ai/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
    pg.goto('http://127.0.0.1:%d/rentals'%PORT,wait_until='domcontentloaded');pg.wait_for_timeout(6500)
    chk('guest banner still shown on /rentals',('looking around as a guest' in pg.inner_text('body')))
    ctx.close();b.close()
print('failures',len(fails),'of',total[0]);[print(' -',f) for f in fails]
sys.exit(1 if fails else 0)
