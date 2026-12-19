import sys,json
sys.path.insert(0,'/home/claude/pc4t/s')
from lib import *
ROOT=sys.argv[1]; OVA=sys.argv[2]; only=sys.argv[3:]
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
class E4(Env):
    def __init__(s,*a,**k):
        Env.__init__(s,*a,**k); s.hold_reads=False; s.held_reads=[]; s.drop=0; s.read_log=[]
    def sup(s,route):
        u=route.request.url; h=route.request.headers; sub=sub_of(h.get('authorization',''))
        if '/rpc/my_payout_daily' in u and route.request.method=='POST':
            if s.hold_reads:
                s.reads.append(sub); snap=bool(s.vals.get(sub,False)); s.read_log.append(('held',sub,snap))
                def fin(r=route,snap=snap):
                    r.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps(snap))
                s.held_reads.append(fin); return
            if s.read_fail<=0: s.read_log.append(('read',sub,bool(s.vals.get(sub,False))))
        if '/rpc/set_payout_daily' in u and route.request.method=='POST' and s.drop>0 and not s.hold:
            s.drop-=1; v=json.loads(route.request.post_data or '{}').get('p_daily'); s.vals[sub]=v; s.writes.append((sub,v,'dropped')); return route.abort('failed')
        return Env.sup(s,route)
    def rel_read(s,i=None):
        if i is None:
            while s.held_reads: s.held_reads.pop(0)()
        elif s.held_reads: s.held_reads.pop(i)()
        s.pg.wait_for_timeout(400)
def nav(e,path):
    e.pg.evaluate("p=>{history.pushState({},'',p);dispatchEvent(new PopStateEvent('popstate'))}",path); e.pg.wait_for_timeout(2500)
def tog(e):
    e.sw().first.click(timeout=4000); e.pg.wait_for_timeout(250)
def en(e): return e.sw().count()>0 and e.sw().first.is_enabled()
def stale_on(e): return en(e) and e.checked()=='true'
def run(name,lang,fn,over=None,vals=None):
    if only and name not in only: return
    with sync_playwright() as p:
        e=E4(ROOT,lang=lang,over=over,vals=vals or {UA:True,UB:False}); e.start(p)
        try: fn(e,lang)
        except Exception as x: ck(f'{lang} {name} no harness exception',False,repr(x)[:200])
        finally:
            try: e.hold=False; e.hold_reads=False; e.release(); e.rel_read(); e.stop()
            except Exception: pass
def setup_pending(e):
    """A stored ON; tap OFF with write held; reopen Payout with delayed read taking the still-ON snapshot."""
    ck('setup starts on',e.checked()=='true',e.checked())
    e.hold=True; tog(e); ck('setup shows off pending',e.checked()=='false',e.checked())
    nav(e,'/events/wallet'); e.hold_reads=True; nav(e,'/events/payout'); e.pg.wait_for_timeout(800)
# H1a: write settles, THEN the stale delayed read delivers
def h1a(e,l):
    setup_pending(e)
    e.hold=False; e.release(); e.pg.wait_for_timeout(500)       # write stores OFF
    ck(f'{l} H1a durable OFF after write',e.vals[UA] is False,e.vals)
    e.rel_read(0)                                                # earlier (stale ON) read delivers
    e.pg.wait_for_timeout(600)
    ck(f'{l} H1a no enabled stale ON after stale read delivers',not stale_on(e),(e.checked(),en(e)))
    e.hold_reads=False; e.rel_read(); e.pg.wait_for_timeout(1200)
    ck(f'{l} H1a final confirmed UI == durable',e.checked()==str(e.vals[UA]).lower() and en(e),(e.checked(),e.vals,en(e)))
    e.pg.reload(); e.pg.wait_for_timeout(3500)
    ck(f'{l} H1a reload agrees',e.checked()==str(e.vals[UA]).lower(),(e.checked(),e.vals))
# H1b: stale delayed read delivers first, then write settles
def h1b(e,l):
    setup_pending(e)
    e.rel_read(0); e.pg.wait_for_timeout(600)
    ck(f'{l} H1b no enabled stale ON before write settles',not stale_on(e),(e.checked(),en(e)))
    e.hold_reads=False; e.hold=False; e.release(); e.pg.wait_for_timeout(1800); e.rel_read(); e.pg.wait_for_timeout(800)
    ck(f'{l} H1b final confirmed UI == durable',e.checked()==str(e.vals[UA]).lower() and en(e),(e.checked(),e.vals,en(e)))
# H1c: write settles; re-read held; stale read delivers; re-read delivers afterwards
def h1c(e,l):
    setup_pending(e)
    e.hold=False; e.release(); e.pg.wait_for_timeout(600)
    e.rel_read(0); e.pg.wait_for_timeout(500)
    ck(f'{l} H1c no enabled stale ON mid-flight',not stale_on(e),(e.checked(),en(e),e.read_log))
    e.hold_reads=False; e.rel_read(); e.pg.wait_for_timeout(1200)
    ck(f'{l} H1c final == durable OFF',e.checked()=='false' and e.vals[UA] is False and en(e),(e.checked(),e.vals,en(e)))
# H2: newer intent before delayed re-read
def h2(e,l):
    setup_pending(e)
    e.hold=False; e.release(); e.pg.wait_for_timeout(700)       # re-read (snap OFF) now held
    e.hold_reads=False
    if e.sw().first.is_enabled(): tog(e)                          # newer intent ON
    e.pg.wait_for_timeout(1200); e.rel_read(); e.pg.wait_for_timeout(1200)
    ck(f'{l} H2 newer intent not overwritten by delayed re-read',e.checked()=='true' and e.vals[UA] is True,(e.checked(),e.vals,e.writes))
    ck(f'{l} H2 writes ordered OFF then ON',[w[1] for w in e.writes]==[False,True],e.writes)
# H3: concurrent unrelated B while A pending+delayed read
def h3(e,l):
    setup_pending(e)
    e.hold_reads=False; e.hold=False; e.switch(SB); e.pg.wait_for_timeout(1500)
    if en(e): tog(e)
    e.pg.wait_for_timeout(800)
    ck(f'{l} H3 B write under B bearer, not blocked by A',any(w[0]==UB and w[1] is True for w in e.writes),e.writes)
    e.release(); e.rel_read(); e.pg.wait_for_timeout(800)
    e.switch(SA); e.pg.wait_for_timeout(2500)
    ck(f'{l} H3 back as A: shows durable OFF enabled',e.checked()=='false' and en(e) and e.vals[UA] is False,(e.checked(),e.vals,e.writes))
    ck(f'{l} H3 B value untouched by A',e.vals[UB] is True and all(w[0]!=UB or w[1] is True for w in e.writes),e.writes)
# H4: A->B->A with delayed read
def h4(e,l):
    setup_pending(e)
    e.switch(SB); e.switch(SA); e.pg.wait_for_timeout(800)
    e.hold=False; e.release(); e.pg.wait_for_timeout(600); e.hold_reads=False; e.rel_read(); e.pg.wait_for_timeout(2200)
    ck(f'{l} H4 A->B->A converges to durable',e.checked()==str(e.vals[UA]).lower() and en(e) and not stale_on(e),(e.checked(),e.vals,en(e)))
    ck(f'{l} H4 no B-bearer write',all(w[0]==UA for w in e.writes),e.writes)
# H5: sign-out while read delayed
def h5(e,l):
    setup_pending(e)
    e.signout(); e.hold=False; e.release(); e.hold_reads=False; e.rel_read(); e.pg.wait_for_timeout(1200)
    ck(f'{l} H5 sign-out: no page error',not e.errs,e.errs[:2])
    e.switch(SA); e.pg.wait_for_timeout(2500)
    ck(f'{l} H5 sign back in shows durable',e.checked()==str(e.vals[UA]).lower() and en(e),(e.checked(),e.vals))
# H6: same-login refresh while read delayed
def h6(e,l):
    setup_pending(e)
    e.pg.evaluate("([k,v])=>{const bc=new BroadcastChannel(k);bc.postMessage({event:'TOKEN_REFRESHED',session:JSON.parse(v)});bc.postMessage({event:'SIGNED_IN',session:JSON.parse(v)})}",[KEY,json.dumps(SA)])
    e.pg.wait_for_timeout(600); e.hold=False; e.release(); e.hold_reads=False; e.rel_read(); e.pg.wait_for_timeout(2200)
    ck(f'{l} H6 refresh converges to durable',e.checked()==str(e.vals[UA]).lower() and en(e),(e.checked(),e.vals,en(e)))
# H7: authoritative re-read unavailable -> no enabled stale preference; regular retry recovers
def h7(e,l):
    setup_pending(e)
    e.rel_read(0); e.hold_reads=False; e.read_fail=1
    e.hold=False; e.release(); e.pg.wait_for_timeout(2000)
    rr=e.pg.locator('[data-ow="payout-pref-retry-read"]')
    ck(f'{l} H7 unavailable re-read: no enabled stale ON',not stale_on(e),(e.checked(),en(e)))
    ck(f'{l} H7 unavailable re-read offers read Retry',rr.count()==1,rr.count())
    if rr.count(): rr.click(); e.pg.wait_for_timeout(1500)
    ck(f'{l} H7 regular retry recovers durable OFF',e.checked()=='false' and en(e) and e.vals[UA] is False,(e.checked(),en(e),e.vals))
# H8: committed write, response dropped, read reconciles
def h8(e,l):
    e.vals[UA]=False; e.pg.reload(); e.pg.wait_for_timeout(3500)
    e.drop=1; tog(e); e.pg.wait_for_timeout(2500)
    ck(f'{l} H8 dropped-response write: UI stays ON (committed)',e.checked()=='true',(e.checked(),e.vals,e.writes))
    ck(f'{l} H8 no false failure/Retry shown',e.pg.locator('[data-ow="payout-pref-retry-write"]').count()==0,e.status())
    ck(f'{l} H8 switch stays usable',en(e))
    e.pg.reload(); e.pg.wait_for_timeout(3500)
    ck(f'{l} H8 reload agrees ON',e.checked()=='true',(e.checked(),e.vals))
# H9: dropped response AND read unavailable -> read-only, no revert-to-old, no claim of failure
def h9(e,l):
    e.vals[UA]=False; e.pg.reload(); e.pg.wait_for_timeout(3500)
    e.drop=1; e.read_fail=1; tog(e); e.pg.wait_for_timeout(2500)
    ck(f'{l} H9 unknown completion: not an enabled stale OFF',not (en(e) and e.checked()=='false'),(e.checked(),en(e)))
    ck(f'{l} H9 no write-failure Retry',e.pg.locator('[data-ow="payout-pref-retry-write"]').count()==0)
    rr=e.pg.locator('[data-ow="payout-pref-retry-read"]'); ck(f'{l} H9 read Retry offered',rr.count()==1,rr.count())
    if rr.count(): rr.click(); e.pg.wait_for_timeout(1500)
    ck(f'{l} H9 retry confirms ON',e.checked()=='true' and en(e),(e.checked(),en(e),e.vals))
# H10: plain failed write still reverts + Retry (regression)
def h10(e,l):
    e.fail=1; tog(e); e.pg.wait_for_timeout(1500)
    rb=e.pg.locator('[data-ow="payout-pref-retry-write"]')
    ck(f'{l} H10 failed write shows Retry',rb.count()==1,e.status())
    ck(f'{l} H10 display reverted to durable ON',e.checked()=='true' and e.vals[UA] is True,(e.checked(),e.vals))
    if rb.count(): rb.click(); e.pg.wait_for_timeout(1500)
    ck(f'{l} H10 retry succeeds durable==shown',e.checked()==str(e.vals[UA]).lower(),(e.checked(),e.vals))
# H11: flag-on: helper + switch name gated on confirmed write state
def h11(e,l):
    neutral=('Payout preference','Preferencia de pago'); active=('Get paid once a day','Recibir un pago al día')
    inactive='Your choice is saved for when automatic payouts start.' if l=='en' else 'Su elección se guarda para cuando comiencen los pagos automáticos.'
    helper=lambda: e.pg.locator('[data-ow="payout-helper"]').first.inner_text()
    lab=lambda: e.sw().first.get_attribute('aria-label')
    ck(f'{l} H11 confirmed: active name+helper',lab() in active and helper()!=inactive,(lab(),helper()))
    e.hold=True; tog(e); e.pg.wait_for_timeout(300)
    ck(f'{l} H11 pending: neutral name+helper',lab() in neutral and helper()==inactive,(lab(),helper()))
    e.hold=False; e.release(); e.pg.wait_for_timeout(1000)
    ck(f'{l} H11 confirmed again: active',lab() in active and helper()!=inactive,(lab(),helper()))
    e.fail=1; tog(e); e.pg.wait_for_timeout(1500)
    ck(f'{l} H11 failed: neutral name+helper',lab() in neutral and helper()==inactive,(lab(),helper(),e.status()))
for l in ['en','es']:
    for nm,fn in [('h1a',h1a),('h1b',h1b),('h1c',h1c),('h2',h2),('h3',h3),('h4',h4),('h5',h5),('h6',h6),('h7',h7),('h8',h8),('h9',h9),('h10',h10)]:
        run(nm,l,fn)
    run('h11',l,h11,over=OVA)
print('TOTAL',len(R),'PASS',sum(R))
