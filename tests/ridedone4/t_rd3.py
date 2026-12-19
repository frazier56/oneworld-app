import sys,time
sys.path.insert(0,'/home/claude/cf10/repo/tests/ridedone4')
import t_rd2 as T
from t_rd2 import *
from h2 import ck,R
T.INIT=T.INIT.replace("const o={state:window.__perm.state,onchange:null};window.__perm.list.push(o);return o","const o={state:window.__perm.state,onchange:null};window.__perm.list.push(o);if(window.__qhold){await new Promise(r=>{window.__qrel=r})}return o")
assert 'window.__qhold' in T.INIT
WR={'ride_mark','ride_completion_settle','ride_start','ride_report_problem','ride_not_completed','ride_cancel_with_reason','ride_request_cancel','ride_hold_completion','ride_rider_accept','ride_rider_raise','ride_driver_respond'}
class RM3(RM):
    def __init__(s,*a,**k):
        RM.__init__(s,*a,**k); s.rpcs=[]; s.due=None; s.held_at=None; s.arrived=True; s.outage=False
    def ride(s):
        d=RM.ride(s); d['completion_due_at']=s.due; d['completion_held_at']=s.held_at
        if not s.arrived: d['driver_arrived_at']=None
        return d
    def sup(s,route):
        u=route.request.url; mm=re.search(r'/rpc/([a-z_0-9]+)',u)
        if mm and route.request.method=='POST': s.rpcs.append(mm.group(1))
        if s.outage and route.request.method!='OPTIONS' and ('/rest/v1/ride_requests' in u or 'ride_participant' in u or 'ride_money_for_me' in u or '/rest/v1/ride_refunds' in u or 'ride_get' in u):
            return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
        if mm and mm.group(1)=='ride_start' and route.request.method=='POST':
            s.calls.append('START'); s.status='in_progress'; return route.fulfill(status=200,content_type='application/json',headers=H,body='""')
        return RM.sup(s,route)
    def writes(s): return [x for x in s.rpcs if x in WR]
def mk3(p,lang='en',w=390,dark=False,role='driver',status='in_progress',perm='granted',due=None,held=None,arrived=True,rail='direct'):
    e=RM3(T.ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+RID,role=role,mark='ok',status=status,rail=rail)
    e.due=due;e.held_at=held;e.arrived=arrived
    import os
    if os.environ.get('OVER'): e.over=os.environ['OVER']
    T.RM.start0(e,p,perm,True,None); return e
def run3(name,fn,**k):
    lang=k.get('lang','en')
    with sync_playwright() as p:
        e=mk3(p,**k)
        try: fn(e,lang,k.get('w',390))
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally:
            if e.errs: print('pageerrors',e.errs[:3])
            e.stop()
def go_stale(e,secs=45):
    e.outage=True; e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))")
    for _ in range(secs*2):
        e.pg.wait_for_timeout(500)
        if n(e,'[data-ow=ride-reread-failed]'): return True
    return False
def wait_due(e):
    import datetime
    d=datetime.datetime.strptime(e.due,'%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=datetime.timezone.utc).timestamp()
    e.pg.wait_for_timeout(int(max(0,d-time.time()+4)*1000))
def retry(e,ok=True):
    e.pg.wait_for_function("(()=>{const b=document.querySelector('[data-ow=ride-reread-retry]');return b&&!b.disabled})()",timeout=120000)
    e.outage=not ok
    e.pg.locator('[data-ow=ride-reread-retry]').first.dispatch_event('click'); e.pg.wait_for_timeout(2500)
def iso(sec): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()+sec))
# ---------- A. permission denial gap
def deny_gap(e,l,w):
    fix(e,6.1705,-75.4205); ck(l+' near',slide(e)==1)
    e.pg.evaluate("window.__qhold=true")
    def flip(): e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(200)
    drag(e,1.0,hold=flip)
    ck(l+' held gesture released inside denied re-query gap: NO ride_mark',e.calls==[],e.calls)
    ck(l+' denied: watch stopped immediately',geo(e)['live']==0,geo(e)); ck(l+' denied: plain control back',plain(e) and slide(e)==0)
    e.pg.evaluate("window.__qrel&&window.__qrel();window.__qhold=false"); e.pg.wait_for_timeout(500)
    ck(l+' after re-query resolves: still none',e.calls==[] and slide(e)==0,e.calls)
def deny_gap_kbd(e,l,w):
    fix(e,6.1705,-75.4205); ck(l+' near',slide(e)==1)
    e.pg.locator('[data-ow=ride-slide-thumb]').focus(); e.pg.evaluate("window.__qhold=true")
    e.pg.keyboard.down(' '); e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(200); e.pg.keyboard.up(' '); e.pg.wait_for_timeout(500)
    ck(l+' keyboard held across denial: NO ride_mark',e.calls==[],e.calls)
    e.pg.evaluate("window.__qrel&&window.__qrel();window.__qhold=false")
def deny_after(e,l,w):
    fix(e,6.1705,-75.4205); ck(l+' near',slide(e)==1)
    e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(500); drag(e,1.0) if slide(e) else None
    ck(l+' settled denial: none',e.calls==[],e.calls)
def regrant(e,l,w):
    fix(e,6.1705,-75.4205); e.pg.evaluate("window.__setPerm('denied')"); e.pg.wait_for_timeout(400); ck(l+' denied: live 0',geo(e)['live']==0)
    e.pg.evaluate("window.__setPerm('granted')"); e.pg.wait_for_timeout(600); ck(l+' regrant: exactly one watch',geo(e)['live']==1 and geo(e)['max']<=1,geo(e))
    ck(l+' regrant: not near until a fresh fix',slide(e)==0); fix(e,6.1705,-75.4205); ck(l+' fresh fix: slide',slide(e)==1)
    drag(e,1.0); ck(l+' regrant+fix+full slide: one mark',e.calls==['completed'],e.calls)
def future(e,l,w):
    t=time.time()*1000
    fix(e,6.1705,-75.4205,20,t+3300); ck(l+' +3.3 s future: rejected',slide(e)==0)
    fix(e,6.1705,-75.4205,20,t+2000); ck(l+' +2 s skew: accepted',slide(e)==1)
    fix(e,6.1705,-75.4205,20,t+4000); ck(l+' +4 s future after near: rejected, plain back',slide(e)==0 and plain(e))
def err_fence(e,l,w):
    fix(e,6.1705,-75.4205); ck(l+' near',slide(e)==1)
    e.pg.evaluate("window.__err(1)"); e.pg.wait_for_timeout(500); ck(l+' error: near cleared',slide(e)==0)
    ck(l+' error: never more than one live watch',geo(e)['max']<=1,geo(e))
# ---------- B. freshness gate
def timer_gate(e,l,w):
    ck(l+' rider timer shown',('Not completed' in txt(e)) or ('No terminado' in txt(e)))
    ck(l+' stale reached',go_stale(e))
    wait_due(e)
    ck(l+' expired timer + stale: NO ride_completion_settle',e.rpcs.count('ride_completion_settle')==0,e.rpcs)
    ck(l+' stale: Not completed disabled',all(not b.is_enabled() for b in e.pg.get_by_role('button',name=re.compile('Not completed|No terminado')).all()))
    ck(l+' stale: QR still available',n(e,'[data-ow=ride-qr-open]')==1)
    r0=len(e.rpcs); retry(e,False)
    ck(l+' failed Retry: still stale, only reads',n(e,'[data-ow=ride-reread-failed]')==1 and not [x for x in e.rpcs[r0:] if x in WR],e.rpcs[r0:])
    retry(e,True); e.pg.wait_for_timeout(2500)
    ck(l+' Retry ok (still due): exactly one settle',e.rpcs.count('ride_completion_settle')==1,e.rpcs)
def timer_completed(e,l,w):
    go_stale(e); wait_due(e); e.status='completed'; e.due=None
    retry(e,True)
    ck(l+' canonical completed after Retry: no settle',e.rpcs.count('ride_completion_settle')==0 and slide(e)==0,e.rpcs)
def timer_held(e,l,w):
    go_stale(e); wait_due(e); e.held_at=iso(-1)
    retry(e,True); ck(l+' canonical held: no settle',e.rpcs.count('ride_completion_settle')==0,e.rpcs)
def timer_cancelled(e,l,w):
    go_stale(e); wait_due(e); e.status='cancelled'; e.due=None
    retry(e,True); ck(l+' canonical cancelled: no settle',e.rpcs.count('ride_completion_settle')==0,e.rpcs)
def timer_normal(e,l,w):
    e.pg.wait_for_timeout(9000); ck(l+' normal: one settle at expiry',e.rpcs.count('ride_completion_settle')==1,e.rpcs)
def start_gate(e,l,w):
    ck(l+' booked: Start visible',n(e,'[data-ow=ride-start-btn]')==1)
    ck(l+' stale reached',go_stale(e))
    b=e.pg.locator('[data-ow=ride-start-btn]')
    ck(l+' stale: Start disabled',b.count()==0 or not b.first.is_enabled())
    if b.count(): b.first.click(force=True)
    e.pg.wait_for_timeout(1500); ck(l+' stale: NO ride_start',e.rpcs.count('ride_start')==0,e.rpcs)
    ck(l+' stale: QR available',n(e,'[data-ow=ride-qr-open]')==1)
    retry(e,True); ck(l+' after Retry: Start enabled',e.pg.locator('[data-ow=ride-start-btn]').first.is_enabled())
    e.pg.locator('[data-ow=ride-start-btn]').first.click(); e.pg.wait_for_timeout(2500); ck(l+' after Retry: exactly one ride_start',e.rpcs.count('ride_start')==1,e.rpcs)
def start_gate_midflight(e,l,w):
    e.pg.evaluate("navigator.geolocation.getCurrentPosition=(ok,er)=>{window.__gcpEr=er};{const st=window.setTimeout;window.setTimeout=(f,d,...a)=>st(f,d===10500?60000:d,...a)}")
    e.pg.locator('[data-ow=ride-start-btn]').first.click(); e.pg.wait_for_timeout(300)
    e.outage=True; e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))")
    for _ in range(90):
        e.pg.wait_for_timeout(500)
        if n(e,'[data-ow=ride-reread-failed]'): break
    ck(l+' midflight: stale reached',n(e,'[data-ow=ride-reread-failed]')==1)
    e.pg.evaluate("window.__gcpEr&&window.__gcpEr({code:1})"); e.pg.wait_for_timeout(2500)
    ck(l+' stale during location wait: NO ride_start',e.rpcs.count('ride_start')==0,e.rpcs)
def report_gate(e,l,w):
    e.pg.get_by_text(re.compile('Report a problem|Reportar un problema')).first.click(); e.pg.wait_for_timeout(500)
    e.pg.locator('[role=radio]').first.click(); e.pg.locator('textarea').fill('Something went wrong here')
    ck(l+' report ready',e.pg.get_by_role('button',name=re.compile('Send report|Enviar reporte')).first.is_enabled())
    ck(l+' stale reached',go_stale(e))
    sb=e.pg.get_by_role('button',name=re.compile('Send report|Enviar reporte')).first
    ck(l+' stale: Send disabled',not sb.is_enabled()); sb.click(force=True); e.pg.wait_for_timeout(1500)
    ck(l+' stale: NO report write',e.rpcs.count('ride_report_problem')==0,e.rpcs)
    retry(e,True); sb=e.pg.get_by_role('button',name=re.compile('Send report|Enviar reporte')).first
    ck(l+' after Retry: Send enabled, draft kept',sb.is_enabled() and e.pg.locator('textarea').input_value()=='Something went wrong here')
    sb.click(); e.pg.wait_for_timeout(2000); ck(l+' after Retry: exactly one report',e.rpcs.count('ride_report_problem')==1,e.rpcs)
def slide_gate(e,l,w):
    fix(e,6.1705,-75.4205); ck(l+' near',slide(e)==1); ck(l+' stale reached',go_stale(e))
    drag(e,1.0) if slide(e) else None
    ck(l+' stale: slide gives NO ride_mark',e.calls==[],e.calls)
    retry(e,True); fix(e,6.1705,-75.4205); drag(e,1.0) if slide(e) else None
    ck(l+' after Retry (fresh fix): one ride_mark',e.calls==['completed'],e.calls)
def cross_ride(e,l,w):
    go_stale(e)
    e.pg.evaluate("history.pushState({},'','/rides/r/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');window.dispatchEvent(new PopStateEvent('popstate'))"); e.outage=False; e.pg.wait_for_timeout(3500)
    ck(l+' other ride: no stale banner leaks',n(e,'[data-ow=ride-reread-failed]')==0,n(e,'[data-ow=ride-reread-failed]'))
def stale_class_sweep(e,l,w):
    ck(l+' stale reached',go_stale(e)); r0=len(e.rpcs)
    for b in e.pg.locator('button').all():
        try:
            nm=(b.inner_text() or '')
            if re.search(r'Retry|Reintentar|QR|Messages|Mensajes|SOS|Emergenc|Report|Reportar',nm): continue
            if b.is_enabled(): b.click(timeout=800,no_wait_after=True)
        except Exception: pass
    e.pg.wait_for_timeout(1500)
    ck(l+' stale: no write RPC from any button',not [x for x in e.rpcs[r0:] if x in WR],e.rpcs[r0:])
if __name__=='__main__':
    sel=sys.argv[1] if len(sys.argv)>1 else ''
    _r=run3
    def run3(name,fn,**k):
        if sel and sel not in name: return
        _r(name,fn,**k)
    for lang in('en','es'):
        for w in(390,320):
            run3('deny gap',deny_gap,lang=lang,w=w); run3('deny gap kbd',deny_gap_kbd,lang=lang,w=w)
        run3('deny after',deny_after,lang=lang); run3('regrant',regrant,lang=lang); run3('future',future,lang=lang); run3('err fence',err_fence,lang=lang)
        run3('slide gate',slide_gate,lang=lang)
        run3('timer gate rider',timer_gate,lang=lang,role='rider',due=iso(32))
        run3('timer completed',timer_completed,lang=lang,role='rider',due=iso(32))
        run3('timer held',timer_held,lang=lang,role='rider',due=iso(32))
        run3('timer cancelled',timer_cancelled,lang=lang,role='rider',due=iso(32))
        run3('timer normal',timer_normal,lang=lang,role='rider',due=iso(4))
        run3('start gate',start_gate,lang=lang,status='booked',role='driver')
        run3('start midflight',start_gate_midflight,lang=lang,status='booked',role='driver')
        run3('report gate driver',report_gate,lang=lang,role='driver'); run3('report gate rider',report_gate,lang=lang,role='rider')
        run3('cross ride',cross_ride,lang=lang)
        run3('sweep rider in_progress',stale_class_sweep,lang=lang,role='rider'); run3('sweep driver booked',stale_class_sweep,lang=lang,role='driver',status='booked')
    print('TOTAL',sum(R),'/',len(R))
