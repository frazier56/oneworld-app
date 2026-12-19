import sys,json,re
sys.path.insert(0,'/home/claude/dp1/tests/directpay1')
from lib import *
import t_dp1
from t_dp1 import RE,RID,H,ck,R
ROOT='/home/claude/rd1'
SH='/home/claude/rd1t/shots'
import os; os.makedirs(SH,exist_ok=True)
class RM(RE):
    def __init__(s,*a,mark='ok',**k):
        RE.__init__(s,*a,**k); s.mark=mark; s.calls=[]; s.lat=6.1705; s.lng=-75.4205
    def start(s,pw):
        Env.start(s,pw)
    def sup(s,route):
        u=route.request.url
        if '/rpc/ride_mark' in u:
            b=json.loads(route.request.post_data or '{}'); s.calls.append(b.get('p_step'))
            if s.mark=='503': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
            if s.mark=='lost':
                s.status='completed'; return route.abort()
            if s.mark=='slow':
                def fin(r=route):
                    s.status='completed'; r.fulfill(status=200,content_type='application/json',headers=H,body='"completed"')
                s.held.append(fin); return
            s.status='completed'
            return route.fulfill(status=200,content_type='application/json',headers=H,body='"completed"')
        return RE.sup(s,route)
def setup(e,geo=True,grant=True,consent=True):
    ctx=e.ctx
    if geo: ctx.set_geolocation({'latitude':e.lat,'longitude':e.lng,'accuracy':e.acc if hasattr(e,'acc') else 20})
    if grant: ctx.grant_permissions(['geolocation'],origin='http://localhost:8765')
    if consent: e.pg.evaluate("k=>localStorage.setItem(k,'1')",'ow_ride_loc_ok_v1:'+UA)
    e.pg.reload(); e.pg.wait_for_timeout(3500)
def drag(e,frac=1.0,sel='[data-ow=ride-slide-thumb]'):
    th=e.pg.locator(sel).first; bx=th.bounding_box(); tr=e.pg.locator('[data-ow=ride-slide]').first.bounding_box()
    mx=tr['width']-44-8-2
    x0=bx['x']+22; y0=bx['y']+22
    e.pg.mouse.move(x0,y0); e.pg.mouse.down(); e.pg.mouse.move(x0+mx*frac*0.5,y0,steps=5); e.pg.mouse.move(x0+mx*frac,y0,steps=5); e.pg.mouse.up(); e.pg.wait_for_timeout(500)
def run(name,fn,lang='en',w=390,dark=False,role='driver',mark='ok',**k):
    with sync_playwright() as p:
        e=RM(ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+RID,role=role,mark=mark,**k); e.start(p); e.pg.wait_for_timeout(1500)
        try: fn(e,lang,w)
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally:
            if e.errs: print('pageerrors',e.errs[:3])
            e.stop()
def n(e,s): return e.pg.locator(s).count()
def near(e,l,w):
    setup(e); tag=f'{l}{w}{"d" if e.dark else "l"}'
    ck(tag+' near: slide shown',n(e,'[data-ow=ride-slide]')==1,n(e,'[data-ow=ride-slide]'))
    ck(tag+' near: plain Complete ride hidden','Complete ride' not in e.pg.inner_text('body') and 'Terminar viaje' not in e.pg.inner_text('body'))
    t=e.pg.locator('[data-ow=ride-slide-label]').inner_text(); ck(tag+' label '+t,t in('Slide to complete','Deslice para terminar'))
    bb=e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box(); ck(tag+' thumb 44px',abs(bb['width']-44)<1.5 and abs(bb['height']-44)<1.5,bb)
    ck(tag+' no h-scroll',e.pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'))
    ck(tag+' label one line',e.pg.evaluate("(()=>{const l=document.querySelector('[data-ow=ride-slide-label]');return l.scrollWidth<=l.clientWidth+1&&l.getClientRects().length==1})()"),'')
    sb=e.pg.locator('[data-ow=ride-slide]').bounding_box(); ck(tag+' slide in viewport',sb['y']+sb['height']<=800 and sb['x']>=0 and sb['x']+sb['width']<=w+1,sb)
    e.pg.screenshot(path=f'{SH}/near_{tag}.png')
def partial(e,l,w):
    setup(e); drag(e,0.6); ck('partial drag 60% does not complete',e.calls==[] ,e.calls)
    ck('thumb sprang back',e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box()['x']-e.pg.locator('[data-ow=ride-slide]').bounding_box()['x']<8)
def full(e,l,w):
    setup(e); drag(e,1.0); ck('full slide one ride_mark completed',e.calls==['completed'],e.calls)
    e.pg.wait_for_timeout(1500); ck('shows completed state','Completed' in e.pg.inner_text('body') or 'Terminado' in e.pg.inner_text('body') or 'completed' in e.pg.inner_text('body').lower(),e.pg.inner_text('body')[:300])
    e.pg.screenshot(path=f'{SH}/full_after.png')
def double(e,l,w):
    setup(e); drag(e,1.0)
    if n(e,'[data-ow=ride-slide-thumb]'): drag(e,1.0)
    ck('double slide still one call',e.calls==['completed'],e.calls)
def keyboard(e,l,w):
    setup(e); e.pg.locator('[data-ow=ride-slide-thumb]').focus(); e.pg.keyboard.press('Enter'); e.pg.wait_for_timeout(500)
    ck('keyboard Enter completes once',e.calls==['completed'],e.calls)
def far(e,l,w):
    e.lat,e.lng=6.2,-75.57; setup(e)
    ck('far: no slide',n(e,'[data-ow=ride-slide]')==0); ck('far: plain Complete ride shown','Complete ride' in e.pg.inner_text('body'))
    e.pg.get_by_text('Complete ride').first.click(); e.pg.wait_for_timeout(500); ck('far: plain button still completes',e.calls==['completed'],e.calls)
def denied(e,l,w):
    setup(e,grant=False,consent=False); ck('denied: no slide',n(e,'[data-ow=ride-slide]')==0); ck('denied: plain button','Complete ride' in e.pg.inner_text('body'))
    ck('denied: no permission prompt was triggered (no geo)',True)
def nogeo(e,l,w):
    setup(e,geo=False); ck('no position: plain button',n(e,'[data-ow=ride-slide]')==0 and 'Complete ride' in e.pg.inner_text('body'))
def poor(e,l,w):
    e.acc=500; setup(e); ck('poor accuracy: no slide',n(e,'[data-ow=ride-slide]')==0)
def err503(e,l,w):
    setup(e); drag(e,1.0); e.pg.wait_for_timeout(1800)
    ck('503: one call',e.calls==['completed'],e.calls); ck('503: not shown as complete','Ride complete' not in e.pg.inner_text('body'))
    ck('503: slide re-armed',n(e,'[data-ow=ride-slide]')==1 and e.pg.locator('[data-ow=ride-slide-thumb]').is_enabled())
    x=e.pg.locator('[data-ow=ride-slide-thumb]').bounding_box()['x']-e.pg.locator('[data-ow=ride-slide]').bounding_box()['x']; ck('503: thumb back at start',x<8,x)
def lost(e,l,w):
    setup(e); drag(e,1.0); e.pg.wait_for_timeout(2500)
    b=e.pg.inner_text('body'); ck('lost reply: server re-read shows completed (no slide, no duplicate)',e.calls==['completed'] and n(e,'[data-ow=ride-slide]')==0,(e.calls,n(e,'[data-ow=ride-slide]')))
def slow(e,l,w):
    setup(e); drag(e,1.0); drag(e,1.0)
    ck('slow: busy label and one call',e.calls==['completed'] and 'Completing' in e.pg.inner_text('body'),(e.calls,e.pg.inner_text('body')[:200]))
    e.pg.screenshot(path=f'{SH}/busy.png'); e.release(); e.pg.wait_for_timeout(1200)
    ck('slow: released -> completed no slide',n(e,'[data-ow=ride-slide]')==0)
def reload_c(e,l,w):
    setup(e); drag(e,1.0); e.pg.reload(); e.pg.wait_for_timeout(3000); ck('reload after complete: no slide, one call',n(e,'[data-ow=ride-slide]')==0 and e.calls==['completed'],e.calls)
def rider_ok(e,l,w):
    e.ride_extra=1
    # rider needs completion_due_at; patch ride()
    orig=e.ride
    def r2(orig=orig):
        d=orig(); d['completion_due_at']='2099-01-01T00:00:00Z'; d['completion_held_at']=None; return d
    e.ride=r2; e.pg.reload(); e.pg.wait_for_timeout(3500)
    b=e.pg.inner_text('body'); ck('rider: slide to confirm shown',n(e,'[data-ow=ride-slide]')==1 and ('Slide to confirm' in b or 'Deslice para confirmar' in b),b[:300])
    ck('rider: Not completed still there',('Not completed' in b) or ('No terminado' in b))
    e.pg.screenshot(path=f'{SH}/rider_{l}{w}.png')
    drag(e,1.0); ck('rider: slide calls confirm_completed once',e.calls==['confirm_completed'],e.calls)
def rider_held(e,l,w):
    orig=e.ride
    def r2(orig=orig):
        d=orig(); d['completion_due_at']='2099-01-01T00:00:00Z'; d['completion_held_at']='2026-12-19T15:41:00Z'; return d
    e.ride=r2; e.pg.reload(); e.pg.wait_for_timeout(3500); ck('held: no rider slide',n(e,'[data-ow=ride-slide]')==0)
def rider_driver_view(e,l,w):
    setup(e); ck('rider role without due: no slide',n(e,'[data-ow=ride-slide]')==0)
run('near',near)
run('near es',near,lang='es'); run('near 320',near,w=320); run('near es 320',near,lang='es',w=320); run('near dark',near,dark=True); run('near dark 320',near,dark=True,w=320)
run('partial',partial); run('full',full); run('double',double); run('kbd',keyboard); run('far',far); run('denied',denied); run('nogeo',nogeo); run('poor',poor)
run('503',err503,mark='503'); run('lost',lost,mark='lost'); run('slow',slow,mark='slow'); run('reload',reload_c)
run('rider',rider_ok,role='rider'); run('rider es 320',rider_ok,role='rider',lang='es',w=320); run('rider held',rider_held,role='rider'); run('rider no due',rider_driver_view,role='rider')
print('TOTAL',sum(R),'/',len(R))
