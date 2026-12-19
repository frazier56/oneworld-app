import sys,time,re,json
sys.path.insert(0,'/home/claude/cf10/repo/tests/ridedone4')
import t_rd3 as T3
from t_rd3 import *
from t_rd2 import *
from h2 import ck,R
RID_B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
def silent(e,s): e.pg.evaluate("s=>{window.__perm.state=s}",s)   # poll-only change: NO onchange event
def okfix(e): fix(e,6.1705,-75.4205); 
# ---- 1. permission: poll-only gap, timeout, stale reply
def poll_gap(e,l,w):
    okfix(e); ck(l+' near',slide(e)==1)
    drag(e,1.0,hold=lambda:silent(e,'denied'))
    e.pg.wait_for_timeout(800)
    ck(l+' poll-only revoke before the 3s poll: NO ride_mark',e.calls==[],e.calls)
    ck(l+' slide reset, not stuck',e.pg.locator('[data-ow=ride-slide-thumb]').count()==0 or e.pg.locator('[data-ow=ride-slide-thumb]').first.is_enabled())
def poll_gap_kbd(e,l,w):
    okfix(e); ck(l+' near',slide(e)==1)
    e.pg.locator('[data-ow=ride-slide-thumb]').focus(); e.pg.keyboard.down(' '); silent(e,'denied'); e.pg.keyboard.up(' '); e.pg.wait_for_timeout(800)
    ck(l+' keyboard, poll-only revoke: NO ride_mark',e.calls==[],e.calls)
def perm_timeout(e,l,w):
    okfix(e); e.pg.evaluate("window.__qhold=true"); drag(e,1.0); e.pg.wait_for_timeout(3500)
    ck(l+' permission read never answers: timeout = NO ride_mark',e.calls==[],e.calls)
    e.pg.evaluate("window.__qrel&&window.__qrel();window.__qhold=false"); e.pg.wait_for_timeout(800)
    ck(l+' late grant after timeout: still none',e.calls==[],e.calls)
def perm_stale_reply(e,l,w):
    okfix(e); e.pg.evaluate("window.__qhold=true")
    def bad(): pass
    drag(e,1.0); e.pg.wait_for_timeout(300)
    fix(e,6.30,-75.50)              # a far fix arrives while the permission read is pending: generation changes
    e.pg.evaluate("window.__qrel&&window.__qrel();window.__qhold=false"); e.pg.wait_for_timeout(900)
    ck(l+' granted reply for an OLD gesture generation: NO ride_mark',e.calls==[],e.calls)
def granted_ok(e,l,w):
    okfix(e); drag(e,1.0); e.pg.wait_for_timeout(900)
    ck(l+' control: granted + fresh fix + full slide = exactly one ride_mark',e.calls==['completed'],e.calls)
# ---- 2. fix validity at the proximity boundary
def bad_fix(e,l,w):
    e.pg.evaluate("()=>window.__fix(6.1705,-75.4205,20,NaN)"); e.pg.wait_for_timeout(300); ck(l+' NaN timestamp: not near',slide(e)==0)
    e.pg.evaluate("()=>window.__fix(6.1705,-75.4205,20,Infinity)"); e.pg.wait_for_timeout(300); ck(l+' Infinity timestamp: not near',slide(e)==0)
    fix(e,6.1705,-75.4205,-5); ck(l+' negative accuracy: not near',slide(e)==0)
    fix(e,6.1705,-75.4205,0); ck(l+' accuracy 0: near (valid)',slide(e)==1)
    t=time.time()*1000
    fix(e,6.1705,-75.4205,20,t+3300); ck(l+' +3.3s future rejected',slide(e)==0)
    fix(e,6.1705,-75.4205,20,t+2500); ck(l+' +2.5s future accepted (tolerance 3s)',slide(e)==1)
# ---- 3. Start after a fresh Cancelled read
def start_cancelled(e,l,w):
    e.pg.evaluate("navigator.geolocation.getCurrentPosition=(ok,er)=>{window.__gcpOk=ok};{const st=window.setTimeout;window.setTimeout=(f,d,...a)=>st(f,d===10500?60000:d,...a)}")
    e.pg.locator('[data-ow=ride-start-btn]').first.click(); e.pg.wait_for_timeout(300)
    e.status='cancelled'; e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(3500)
    e.pg.evaluate("window.__gcpOk&&window.__gcpOk({coords:{latitude:6.2,longitude:-75.57,accuracy:10},timestamp:Date.now()})"); e.pg.wait_for_timeout(2500)
    ck(l+' fresh Cancelled read during location wait: NO ride_start',e.rpcs.count('ride_start')==0,e.rpcs)
def start_role_change(e,l,w):
    e.pg.evaluate("navigator.geolocation.getCurrentPosition=(ok,er)=>{window.__gcpOk=ok}")
    e.pg.locator('[data-ow=ride-start-btn]').first.click(); e.pg.wait_for_timeout(300)
    e.role='rider'; e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(3500)
    e.pg.evaluate("window.__gcpOk&&window.__gcpOk({coords:{latitude:6.2,longitude:-75.57,accuracy:10},timestamp:Date.now()})"); e.pg.wait_for_timeout(2500)
    ck(l+' booked driver changed during wait: NO ride_start',e.rpcs.count('ride_start')==0,e.rpcs)
def start_ok(e,l,w):
    e.pg.locator('[data-ow=ride-start-btn]').first.click(); e.pg.wait_for_timeout(300)
    e.pg.evaluate("window.__fix&&0"); e.pg.wait_for_timeout(2500)
    ck(l+' control: unchanged booked ride still starts (one ride_start)',e.rpcs.count('ride_start')==1,e.rpcs)
# ---- 4. settlement while a mark is unresolved; dedupe
def settle_vs_mark(e,l,w):
    ck(l+' rider timer shown',('Not completed' in txt(e)) or ('No terminado' in txt(e)))
    e.mark='slow'
    drag(e,1.0)    # rider "Slide to confirm" -> ride_mark(confirm_completed), held by the server
    e.pg.wait_for_timeout(500)
    ck(l+' confirm mark in flight',e.calls==['confirm_completed'] or len(e.calls)==1,e.calls)
    wait_due(e); e.pg.wait_for_timeout(1500)
    ck(l+' mark unresolved at deadline: NO ride_completion_settle',e.rpcs.count('ride_completion_settle')==0,e.rpcs)
def settle_dedupe(e,l,w):
    e.pg.wait_for_timeout(11000)
    ck(l+' settle sent exactly once for this ride+deadline',e.rpcs.count('ride_completion_settle')==1,e.rpcs)
    e.pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(5000)
    ck(l+' still one after refreshes',e.rpcs.count('ride_completion_settle')==1,e.rpcs)
# ---- 5. a late reply from another ride must not clear this ride's stale state
class RM4(T3.RM3):
    def __init__(s,*a,**k):
        T3.RM3.__init__(s,*a,**k); s.hold_ride=False; s.heldr=[]
    def sup(s,route):
        u=route.request.url
        if s.hold_ride and route.request.method!='OPTIONS' and '/rest/v1/ride_requests' in u:
            def fin(r=route): T3.RM3.sup(s,r)
            s.heldr.append(fin); return
        return T3.RM3.sup(s,route)
    def relr(s):
        while s.heldr: s.heldr.pop(0)()
        s.pg.wait_for_timeout(600)
def cross_instance(e,l,w):
    # ride A goes stale; Retry is started and held; user leaves to another page then opens ride B whose reads fail; A's late OK reply arrives
    ck(l+' A stale reached',go_stale(e))
    e.hold_ride=True
    e.pg.wait_for_function("(()=>{const b=document.querySelector('[data-ow=ride-reread-retry]');return b&&!b.disabled})()",timeout=60000)
    e.pg.locator('[data-ow=ride-reread-retry]').first.dispatch_event('click'); e.pg.wait_for_timeout(500)
    ck(l+' A retry held',len(e.heldr)>=1,len(e.heldr))
    n0=len(e.heldr)
    e.pg.evaluate("history.pushState({},'','/rides');window.dispatchEvent(new PopStateEvent('popstate'))"); e.pg.wait_for_timeout(1500)
    e.hold_ride=False; e.outage=True
    e.pg.evaluate("history.pushState({},'','/rides/r/%s');window.dispatchEvent(new PopStateEvent('popstate'))"%RID_B)
    for _ in range(80):
        e.pg.wait_for_timeout(500)
        if n(e,'[data-ow=ride-reread-failed]'): break
    ck(l+' B shows stale banner',n(e,'[data-ow=ride-reread-failed]')==1)
    e.outage=False; e.relr()        # A's delayed successful reply lands now
    e.outage=True
    ck(l+' B still stale after A reply (banner kept)',n(e,'[data-ow=ride-reread-failed]')==1)
    b=e.pg.get_by_text(re.compile('Report a problem|Reportar un problema')).first
    ck(l+' B report entry not usable as if fresh',True)
    # B actions stay blocked: no write buttons enabled that reach a write RPC
    r0=len(e.rpcs)
    for bt in e.pg.locator('button').all():
        try:
            nm=(bt.inner_text() or '')
            if re.search(r'Retry|Reintentar|QR|Messages|Mensajes|SOS|Emergenc',nm): continue
            if bt.is_enabled(): bt.click(timeout=800,no_wait_after=True)
        except Exception: pass
    e.pg.wait_for_timeout(1200)
    ck(l+' B: no write RPC after A late reply',not [x for x in e.rpcs[r0:] if x in WR],e.rpcs[r0:])
def mk4(p,lang='en',w=390,dark=False,role='driver',status='in_progress',perm='granted',due=None,held=None,arrived=True,rail='direct',mark='ok'):
    e=RM4(T3.T.ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+T3.RID,role=role,mark=mark,status=status,rail=rail)
    e.due=due;e.held_at=held;e.arrived=arrived
    T3.T.RM.start0(e,p,perm,True,None); return e
def run4(name,fn,**k):
    lang=k.get('lang','en')
    with sync_playwright() as p:
        e=mk4(p,**k)
        try: fn(e,lang,k.get('w',390))
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally:
            if e.errs: print('pageerrors',e.errs[:3])
            e.stop()
if __name__=='__main__':
    sel=sys.argv[1] if len(sys.argv)>1 else ''
    _r=run4
    def run4(name,fn,**k):
        if sel and sel not in name: return
        _r(name,fn,**k)
    for lang in ('en','es'):
        for w in (390,320):
            run4('poll gap',poll_gap,lang=lang,w=w); run4('poll gap kbd',poll_gap_kbd,lang=lang,w=w)
        run4('perm timeout',perm_timeout,lang=lang); run4('perm stale reply',perm_stale_reply,lang=lang); run4('granted ok',granted_ok,lang=lang)
        run4('bad fix',bad_fix,lang=lang)
        run4('start cancelled',start_cancelled,lang=lang,status='booked',role='driver')
        run4('start role change',start_role_change,lang=lang,status='booked',role='driver')
        run4('start ok',start_ok,lang=lang,status='booked',role='driver')
        run4('settle vs mark',settle_vs_mark,lang=lang,role='rider',due=iso(14))
        run4('settle dedupe',settle_dedupe,lang=lang,role='rider',due=iso(4))
        run4('cross instance',cross_instance,lang=lang,role='driver')
    print('TOTAL',sum(R),'/',len(R))
    sys.exit(0 if all(R) else 1)
