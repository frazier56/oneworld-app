import sys,json,re,os
sys.path.insert(0,'/home/claude/cf10/repo/tests/ridedone4')
from h2 import *
from playwright.sync_api import sync_playwright
ROOT='/home/claude/cf10/repo'
SH='/tmp/rd4shots'; os.makedirs(SH,exist_ok=True)
URL='http://localhost:8765'
class RM(RE):
    def __init__(s,*a,mark='ok',**k):
        RE.__init__(s,*a,**k); s.mark=mark; s.calls=[]; s.lat=6.1705; s.lng=-75.4205; s.acc=20; s.reread_fail=0
    def sup(s,route):
        u=route.request.url
        if '/rpc/ride_mark' in u:
            b=json.loads(route.request.post_data or '{}'); s.calls.append(b.get('p_step'))
            if s.mark=='503': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
            if s.mark=='lost': s.status='completed'; return route.abort()
            if s.mark=='slow':
                def fin(r=route):
                    s.status='completed'; r.fulfill(status=200,content_type='application/json',headers=H,body='"completed"')
                s.held.append(fin); return
            s.status='completed'; return route.fulfill(status=200,content_type='application/json',headers=H,body='"completed"')
        if s.reread_fail>0 and ('ride_requests' in u or 'ride_participant' in u or 'ride_get' in u) and route.request.method!='OPTIONS':
            s.reread_fail-=1; return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
        return RE.sup(s,route)
def n(e,s): return e.pg.locator(s).count()
def txt(e): return e.pg.inner_text('body')
def fix(e,lat,lng,acc=20,ts=None):
    # inject a geolocation fix through a patched navigator.geolocation (so we control timestamps/order)
    e.pg.evaluate("([la,ln,ac,ts])=>window.__fix(la,ln,ac,ts)",[lat,lng,acc,ts]); e.pg.wait_for_timeout(250)
INIT='''
(()=>{const subs=new Map();let id=0;const st={watch:0,clear:0,max:0,live:0};window.__geo=st;
const g={watchPosition(ok,er){const i=++id;subs.set(i,{ok,er});st.watch++;st.live=subs.size;st.max=Math.max(st.max,st.live);return i},
clearWatch(i){if(subs.delete(i))st.clear++;st.live=subs.size},getCurrentPosition(ok,er){er&&er({code:1})}};
Object.defineProperty(navigator,'geolocation',{get:()=>g,configurable:true});
window.__fix=(la,ln,ac,ts)=>{subs.forEach(s=>s.ok({coords:{latitude:la,longitude:ln,accuracy:ac},timestamp:ts==null?Date.now():ts}))};
window.__err=(c)=>{subs.forEach(s=>s.er&&s.er({code:c}))};
window.__perm={state:'granted',list:[]};
const perms={query:async()=>{const o={state:window.__perm.state,onchange:null};window.__perm.list.push(o);return o}};
if(window.__permMode!=='unsupported')Object.defineProperty(navigator,'permissions',{get:()=>window.__permMode==='none'?undefined:perms,configurable:true});
window.__setPerm=(s)=>{window.__perm.state=s;window.__perm.list.forEach(o=>{o.state=s;o.onchange&&o.onchange({})})};
})();
'''
def mk(p,lang='en',w=390,dark=False,role='driver',mark='ok',perm='granted',consent=True,permMode=None):
    e=RM(ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+RID,role=role,mark=mark)
    e.start0(p,perm,consent,permMode); return e
def start0(s,pw,perm,consent,permMode):
    s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':800}); s.pg=s.ctx.new_page()
    s.pg.on('pageerror',lambda x:s.errs.append(str(x)))
    s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
    s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl).*'),lambda r:r.abort())
    s.pg.route(URL+'/**',s.local)
    init=(("window.__permMode=%s;"%json.dumps(permMode)) if permMode else "")+INIT.replace("window.__perm={state:'granted'","window.__perm={state:%s"%json.dumps(perm))
    s.pg.add_init_script(init)
    s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s);%s}"%(json.dumps(KEY),json.dumps(json.dumps(SA)),json.dumps(s.lang),json.dumps('dark' if s.dark else 'light'),json.dumps(s.lang),("localStorage.setItem('ow_ride_loc_ok_v1:'+%s,'1');"%json.dumps(UA)) if consent else ''))
    s.pg.goto(URL+s.page); s.pg.wait_for_timeout(3500)
RM.start0=start0
def drag(e,frac=1.0,sel='[data-ow=ride-slide-thumb]',hold=None):
    th=e.pg.locator(sel).first; bx=th.bounding_box(); tr=e.pg.locator('[data-ow=ride-slide]').first.bounding_box()
    mx=tr['width']-44-8-2; x0=bx['x']+22; y0=bx['y']+22
    e.pg.mouse.move(x0,y0); e.pg.mouse.down(); e.pg.mouse.move(x0+mx*frac*0.5,y0,steps=5); e.pg.mouse.move(x0+mx*frac,y0,steps=5)
    if hold: hold()
    e.pg.mouse.up(); e.pg.wait_for_timeout(500)
def run(name,fn,lang='en',w=390,dark=False,role='driver',mark='ok',perm='granted',consent=True,permMode=None):
    with sync_playwright() as p:
        e=mk(p,lang,w,dark,role,mark,perm,consent,permMode)
        try: fn(e,lang,w)
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally:
            if e.errs: print('pageerrors',e.errs[:3])
            e.stop()
def slide(e): return n(e,'[data-ow=ride-slide]')
def plain(e): return 'Complete ride' in txt(e) or 'Terminar viaje' in txt(e)
def geo(e): return e.pg.evaluate('window.__geo')
# ---- tests
def near(e,l,w):
    fix(e,6.1705,-75.4205); tag=f'{l}{w}{"d" if e.dark else "l"}'
    ck(tag+' near(granted,fresh,70m): slide',slide(e)==1,slide(e)); ck(tag+' plain hidden',not plain(e))
    t=e.pg.locator('[data-ow=ride-slide-label]').inner_text(); ck(tag+' label '+t,t in('Slide to complete','Deslice para terminar'))
    bb=e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box(); ck(tag+' thumb 44',abs(bb['width']-44)<1.5)
    ck(tag+' no h-scroll',e.pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'))
    sb=e.pg.locator('[data-ow=ride-slide]').bounding_box(); ck(tag+' in viewport',sb['y']+sb['height']<=800 and sb['x']>=0 and sb['x']+sb['width']<=w+1,sb)
    e.pg.screenshot(path=f'{SH}/near_{tag}.png')
def perm_prompt(e,l,w):
    ck('prompt+stored consent: NO watch started',geo(e)['watch']==0,geo(e)); ck('prompt: plain control',slide(e)==0 and plain(e))
    fix(e,6.1705,-75.4205); ck('prompt: still plain after a fix',slide(e)==0)
def perm_denied(e,l,w):
    ck('denied+stored consent: NO watch',geo(e)['watch']==0,geo(e)); ck('denied: plain',slide(e)==0 and plain(e))
def perm_unsupported(e,l,w):
    ck('Permissions API unsupported + stored consent: NO watch',geo(e)['watch']==0,geo(e)); ck('unsupported: plain',slide(e)==0 and plain(e))
def no_consent_granted(e,l,w):
    fix(e,6.1705,-75.4205); ck('granted w/o stored consent: live permission is what counts -> slide',slide(e)==1,geo(e))
def grant_later(e,l,w):
    ck('start prompt: no watch',geo(e)['watch']==0)
    e.pg.evaluate("window.__setPerm('granted')"); e.pg.wait_for_timeout(300); ck('after grant: exactly one watch',geo(e)['live']==1,geo(e))
    fix(e,6.1705,-75.4205); ck('after grant+fix: slide',slide(e)==1)
def revoke(e,l,w):
    fix(e,6.1705,-75.4205); ck('granted+near: slide',slide(e)==1)
    e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(400)
    ck('revoke: watch cleared',geo(e)['live']==0,geo(e)); ck('revoke: slide gone, plain back',slide(e)==0 and plain(e))
    fix(e,6.1705,-75.4205); ck('revoke: later fix ignored',slide(e)==0)
    e.pg.evaluate("window.__setPerm('prompt')"); e.pg.wait_for_timeout(300); fix(e,6.1705,-75.4205); ck('prompt after revoke: plain',slide(e)==0)
def revoke_poll(e,l,w):
    # no change event: replace the list's onchange so only polling can see it
    fix(e,6.1705,-75.4205); ck('near',slide(e)==1)
    e.pg.evaluate("window.__perm.state='denied';window.__perm.list.forEach(o=>{o.state='denied';o.onchange=null})"); e.pg.wait_for_timeout(3800)
    ck('revoke without event: poll resets within 4s',slide(e)==0 and geo(e)['live']==0,(slide(e),geo(e)))
def exact150(e,l,w):
    # point 150 m north of dropoff vs just outside
    import math
    la,ln=6.17,-75.42; dl=150/111195.0
    fix(e,la+dl*0.995,ln); ck('~149 m: near',slide(e)==1)
    fix(e,la+dl*1.02,ln); ck('~153 m: not near',slide(e)==0 and plain(e))
    fix(e,la+dl*0.99,ln); ck('back to 148 m: near',slide(e)==1)
def far_beats_old_near(e,l,w):
    t=__import__('time').time()*1000
    fix(e,6.2,-75.57,20,t); ck('newer far: plain',slide(e)==0)
    fix(e,6.1705,-75.4205,20,t-5000); ck('OLDER near after newer far ignored',slide(e)==0 and plain(e),slide(e))
    fix(e,6.1705,-75.4205,20,t+1000); ck('truly newer near accepted',slide(e)==1)
    fix(e,6.2,-75.57,20,t+500); ck('older far after newer near ignored',slide(e)==1)
def stale(e,l,w):
    t=__import__('time').time()*1000
    fix(e,6.1705,-75.4205,20,t-61000); ck('61 s old fix: not near',slide(e)==0)
    fix(e,6.1705,-75.4205,20,t-30000); ck('30 s old fix: near',slide(e)==1)
    fix(e,6.1705,-75.4205,20,t+60000); ck('future-dated fix: not near',slide(e)==0)
def expire(e,l,w):
    t=__import__('time').time()*1000
    fix(e,6.1705,-75.4205,20,t-57000); ck('57 s old: near',slide(e)==1)
    e.pg.wait_for_timeout(4500); ck('expires after 60 s total without new fix',slide(e)==0 and plain(e),slide(e))
def poor(e,l,w):
    fix(e,6.1705,-75.4205,101); ck('accuracy 101 m: no slide',slide(e)==0); fix(e,6.1705,-75.4205,100,__import__('time').time()*1000+10); ck('accuracy 100 m: slide',slide(e)==1)
def geoerr(e,l,w):
    fix(e,6.1705,-75.4205); ck('near',slide(e)==1); e.pg.evaluate('window.__err(1)'); e.pg.wait_for_timeout(300); ck('geolocation error resets',slide(e)==0 and plain(e))
def scope_ride(e,l,w):
    fix(e,6.1705,-75.4205); ck('near on ride A',slide(e)==1)
    # navigate to another ride id (same mock returns same data, different id) -> near must reset and not leak
    e.pg.evaluate("history.pushState({},'','/rides/r/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');window.dispatchEvent(new PopStateEvent('popstate'))"); e.pg.wait_for_timeout(2500)
    ck('scope change: no slide leaks to other ride',slide(e)==0,slide(e))
def scope_status(e,l,w):
    fix(e,6.1705,-75.4205); ck('near',slide(e)==1)
    e.status='completed'; e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(9500)
    ck('ride completed by server: slide gone',slide(e)==0,slide(e))
def gesture_scope(e,l,w):
    fix(e,6.1705,-75.4205); ck('near',slide(e)==1)
    def flip():
        e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(500)
    drag(e,1.0,hold=flip)
    ck('permission revoked mid-gesture: no mark call',e.calls==[],e.calls); ck('plain back',plain(e) and slide(e)==0)
def partial(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,0.6); ck('60% does not complete',e.calls==[],e.calls)
    ck('sprang back',e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box()['x']-e.pg.locator('[data-ow=ride-slide]').bounding_box()['x']<8)
def full(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0); ck('full slide: one ride_mark completed',e.calls==['completed'],e.calls)
    e.pg.wait_for_timeout(1500); ck('completed state',slide(e)==0)
def double(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0)
    if slide(e): drag(e,1.0)
    ck('double slide: one call',e.calls==['completed'],e.calls)
def kbd(e,l,w):
    fix(e,6.1705,-75.4205); e.pg.locator('[data-ow=ride-slide-thumb]').focus(); e.pg.keyboard.press('Enter'); e.pg.wait_for_timeout(500)
    ck('Enter once',e.calls==['completed'],e.calls)
def far(e,l,w):
    fix(e,6.2,-75.57); ck('far: plain',slide(e)==0 and plain(e)); e.pg.get_by_text('Complete ride').first.click(); e.pg.wait_for_timeout(500); ck('far: plain completes',e.calls==['completed'],e.calls)
def e503(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0); e.pg.wait_for_timeout(1800); ck('503: one call',e.calls==['completed'],e.calls)
    ck('503: not complete',slide(e)==1 and e.pg.locator('[data-ow=ride-slide-thumb]').is_enabled())
    x=e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box()['x']-e.pg.locator('[data-ow=ride-slide]').bounding_box()['x']; ck('503: thumb back',x<8,x)
def lost(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0); e.pg.wait_for_timeout(2500); ck('lost reply: reread shows completed, one call',e.calls==['completed'] and slide(e)==0,(e.calls,slide(e)))
def slow(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0); drag(e,1.0)
    ck('slow: busy label, one call',e.calls==['completed'] and 'Completing' in txt(e) or 'Terminando' in txt(e),(e.calls,))
    e.release(); e.pg.wait_for_timeout(1200); ck('slow released: completed',slide(e)==0)
def reload_c(e,l,w):
    fix(e,6.1705,-75.4205); drag(e,1.0); e.pg.reload(); e.pg.wait_for_timeout(3500); ck('reload: no slide, one call',slide(e)==0 and e.calls==['completed'],e.calls)
def reread_fail(e,l,w):
    fix(e,6.1705,-75.4205); ck('near',slide(e)==1)
    e.mark='lost'; e.reread_fail=99; drag(e,1.0)
    for _ in range(40):
        e.pg.wait_for_timeout(1000)
        if n(e,'[data-ow=ride-reread-failed]'): break
    e.pg.wait_for_timeout(500)
    b=txt(e); ck('reread failed: ride NOT hidden as unavailable',('not available to you' not in b) and ('no está disponible' not in b),b[:200])
    ck('reread failed: read-only status shown',n(e,'[data-ow=ride-reread-failed]')==1 and n(e,'[data-ow=ride-reread-retry]')==1)
    ck('reread failed: status words',('Showing the last saved view' in b) or ('última vista guardada' in b))
    ck('reread failed: no second mark (writes locked)',e.calls==['completed'],e.calls)
    ck('reread failed: ride still visible',n(e,'[data-ow=ride-slide]')==1 or plain(e) or 'Aeropuerto' in b)
    th=e.pg.locator('[data-ow=ride-slide-thumb]')
    if th.count(): ck('reread failed: slide disabled',not th.first.is_enabled())
    e.pg.screenshot(path=f'{SH}/rereadfail_{l}{w}.png')
    e.reread_fail=0; e.pg.locator('[data-ow=ride-reread-retry]').first.click(); e.pg.wait_for_timeout(2500)
    ck('Retry reread ok: status gone, completed shown',n(e,'[data-ow=ride-reread-failed]')==0 and slide(e)==0,(n(e,'[data-ow=ride-reread-failed]'),slide(e)))
    ck('Retry is read-only: still one mark',e.calls==['completed'],e.calls)
def rider_ok(e,l,w):
    orig=e.ride
    def r2(orig=orig):
        d=orig(); d['completion_due_at']='2099-01-01T00:00:00Z'; d['completion_held_at']=None; return d
    e.ride=r2; e.pg.reload(); e.pg.wait_for_timeout(3500)
    b=txt(e); ck('rider: slide to confirm',slide(e)==1 and ('Slide to confirm' in b or 'Deslice para confirmar' in b),b[:300]); ck('rider: Not completed',('Not completed' in b) or ('No terminado' in b))
    drag(e,1.0); ck('rider: confirm_completed once',e.calls==['confirm_completed'],e.calls)
def rider_held(e,l,w):
    orig=e.ride
    def r2(orig=orig):
        d=orig(); d['completion_due_at']='2099-01-01T00:00:00Z'; d['completion_held_at']='2026-12-19T15:41:00Z'; return d
    e.ride=r2; e.pg.reload(); e.pg.wait_for_timeout(3500); ck('held: no slide',slide(e)==0)
def rider_nodue(e,l,w):
    ck('rider w/o due: no slide',slide(e)==0)
def stamp(e,l,w):
    # same-build smoke: app-version.json equals host stamp -> no reload, no banner
    e.pg.evaluate("window.__mark=Math.random()"); m0=e.pg.evaluate("window.__mark")
    e.pg.wait_for_timeout(3000); ck('same build: no self-reload',e.pg.evaluate("window.__mark")==m0)
    ck('same build: no update banner',not re.search(r'new version|nueva versi',txt(e),re.I))
if __name__=='__main__':
    run('near',near); run('near es',near,lang='es'); run('near 320',near,w=320); run('near es 320',near,lang='es',w=320); run('near dark',near,dark=True); run('near dark es 320',near,dark=True,lang='es',w=320)
    run('prompt',perm_prompt,perm='prompt'); run('denied',perm_denied,perm='denied'); run('unsupported',perm_unsupported,permMode='none')
    run('prompt es',perm_prompt,perm='prompt',lang='es'); run('denied es',perm_denied,perm='denied',lang='es'); run('unsupported es',perm_unsupported,permMode='none',lang='es')
    run('noconsent',no_consent_granted,consent=False); run('grantlater',grant_later,perm='prompt')
    run('revoke',revoke); run('revoke es',revoke,lang='es'); run('revoke poll',revoke_poll)
    run('150',exact150); run('order',far_beats_old_near); run('order es',far_beats_old_near,lang='es'); run('stale',stale); run('expire',expire); run('poor',poor); run('geoerr',geoerr)
    run('scope ride',scope_ride); run('scope status',scope_status); run('gesture',gesture_scope)
    run('partial',partial); run('full',full); run('double',double); run('kbd',kbd); run('far',far)
    run('503',e503,mark='503'); run('lost',lost,mark='lost'); run('slow',slow,mark='slow'); run('reload',reload_c)
    run('reread fail',reread_fail); run('reread fail es 320',reread_fail,lang='es',w=320)
    run('rider',rider_ok,role='rider'); run('rider es 320',rider_ok,role='rider',lang='es',w=320); run('rider held',rider_held,role='rider'); run('rider nodue',rider_nodue,role='rider')
    run('stamp en',stamp); run('stamp es',stamp,lang='es')
    print('TOTAL',sum(R),'/',len(R))
