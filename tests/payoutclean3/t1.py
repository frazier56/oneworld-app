import sys
sys.path.insert(0,'/home/claude/pc3/t')
from lib import *
ROOT='/home/claude/pc3/app'; BASE='/home/claude/pc3/base_over'
which=sys.argv[1]; over=None if which=='new' else BASE
only=sys.argv[2:] 
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
def toggle(e):
    e.sw().first.click(); e.pg.wait_for_timeout(250)
def nav(e,path):
    e.pg.evaluate("p=>{history.pushState({},'',p);dispatchEvent(new PopStateEvent('popstate'))}",path); e.pg.wait_for_timeout(2500)
def fin(e):
    e.hold=False; e.release(); e.stop()
def run(name,lang,fn):
    if only and name not in only: return
    with sync_playwright() as p:
        e=Env(ROOT,lang=lang,over=over); e.start(p)
        try: fn(e,lang)
        finally:
            try: fin(e)
            except Exception: pass
def s1(e,l):
    e.hold=True; toggle(e); toggle(e); e.switch(SB); e.pg.wait_for_timeout(1500)
    ck(f'{l} S1 app switched to B (reads include B)',UB in e.reads,e.reads)
    bb=e.vals.get(UB); e.hold=False; e.release(); e.pg.wait_for_timeout(1200)
    bad=[w for w in e.writes if w[0]!=UA]
    ck(f'{l} S1 A->B queued A write never sent as B',not bad,e.writes)
    ck(f'{l} S1 B stored value unchanged',e.vals.get(UB)==bb,e.vals)
    ck(f'{l} S1 B switch shows B value',e.checked()=='false',e.checked())
def s1b(e,l):
    e.hold=True; toggle(e); toggle(e); e.signout(); e.hold=False; e.release(); e.pg.wait_for_timeout(1200)
    after=[w for w in e.writes if w[1] is False]
    ck(f'{l} S1b sign-out: queued second write never dispatched',not after,e.writes)
def s2(e,l):
    e.hold=True; toggle(e); toggle(e)            # true held, false queued(older)
    nav(e,'/events/wallet'); e.hold=False
    nav(e,'/events/payout')
    ck(f'{l} S2 reopened',e.sw().count()>0)
    toggle(e)                                   # newest choice
    e.pg.wait_for_timeout(300); e.release(); e.pg.wait_for_timeout(1500)
    val=e.vals.get(UA); shown=e.checked()
    ck(f'{l} S2 newest choice durable == shown',str(val).lower()==shown,(val,shown,e.writes))
    e.pg.reload(); e.pg.wait_for_timeout(3500)
    ck(f'{l} S2 reload agrees with durable',e.checked()==str(e.vals.get(UA)).lower(),(e.checked(),e.vals,e.writes))
def s3(e,l):
    e.hold=True; toggle(e); toggle(e); e.switch(SB); e.switch(SA); e.pg.wait_for_timeout(1200)
    e.hold=False; e.release(); e.pg.wait_for_timeout(1500)
    bad=[w for w in e.writes if w[0]!=UA]
    ck(f'{l} S3 A->B->A no B-bearer write',not bad,e.writes)
    ck(f'{l} S3 A->B->A stale queued intent not dispatched',len([w for w in e.writes if w[0]==UA])<=1,e.writes)
    ck(f'{l} S3 durable==shown',e.checked()==str(e.vals.get(UA)).lower(),(e.checked(),e.vals))
def s5(e,l):
    e.hold=True; toggle(e); e.switch(SB); e.pg.wait_for_timeout(1500)
    toggle(e); e.pg.wait_for_timeout(600)
    e.hold=False; e.release(); e.pg.wait_for_timeout(1500)
    subs=[w[0] for w in e.writes]
    ck(f'{l} S5 A write under A bearer, B write under B bearer',sorted(subs)==sorted([UA,UB]),e.writes)
    ck(f'{l} S5 B value matches B action only',e.vals.get(UB) is True,e.vals)
def s5b(e,l):
    e.hold=True; toggle(e); e.switch(SB); e.pg.wait_for_timeout(1500)
    e.hold=False; toggle(e); e.pg.wait_for_timeout(1500)
    ck(f'{l} S5b B write not blocked behind held A write',any(w[0]==UB for w in e.writes),e.writes)
def s6(e,l):
    e.hold=True; toggle(e); toggle(e)
    e.pg.evaluate("([k,v])=>{const bc=new BroadcastChannel(k);bc.postMessage({event:'TOKEN_REFRESHED',session:JSON.parse(v)});bc.postMessage({event:'SIGNED_IN',session:JSON.parse(v)})}",[KEY,json.dumps(SA)])
    e.pg.wait_for_timeout(600); e.hold=False; e.release(); e.pg.wait_for_timeout(1500)
    ck(f'{l} S6 same-login refresh keeps both ordered writes',[w[1] for w in e.writes]==[True,False],e.writes)
def s7(e,l):
    for _ in range(3): toggle(e)
    e.pg.wait_for_timeout(1500)
    ck(f'{l} S7 rapid ordered writes',[w[1] for w in e.writes]==[True,False,True],e.writes)
    ck(f'{l} S7 durable==shown',e.checked()=='true' and e.vals[UA] is True,(e.checked(),e.vals))
    exp='Payout preference saved.' if l=='en' else 'Preferencia de pago guardada.'
    ck(f'{l} S7 saved copy',exp in e.status(),e.status())
def s8(e,l):
    e.fail=1; toggle(e); e.pg.wait_for_timeout(800)
    rb=e.pg.locator('[data-ow="payout-pref-retry-write"]')
    ck(f'{l} S8 write error shows Retry',rb.count()==1)
    rb.click(); e.pg.wait_for_timeout(1200)
    foc=e.pg.evaluate("document.activeElement&&document.activeElement.getAttribute('data-ow')")
    ck(f'{l} S8 focus kept on status after write Retry',foc=='payout-schedule',foc)
    role=e.pg.locator('[data-ow="payout-schedule"]').get_attribute('role')
    ck(f'{l} S8 live region announces success',role=='status' and ('saved' in e.status().lower() or 'guardada' in e.status().lower()),(role,e.status()))
    e.read_fail=1; e.pg.reload(); e.pg.wait_for_timeout(3500)
    rr=e.pg.locator('[data-ow="payout-pref-retry-read"]')
    ck(f'{l} S8 read error shows Retry',rr.count()==1)
    rr.click(); e.pg.wait_for_timeout(1500)
    foc=e.pg.evaluate("document.activeElement&&document.activeElement.getAttribute('data-ow')")
    ck(f'{l} S8 focus kept after read Retry',foc=='payout-schedule',foc)
    sr=e.pg.locator('[data-ow="payout-schedule"] .sr-only')
    ann=sr.inner_text() if sr.count() else ''
    ck(f'{l} S8 read Retry success announced',('loaded' in ann.lower() or 'cargada' in ann.lower()),ann)
    ck(f'{l} S8 switch usable after read retry',e.sw().first.is_enabled())
for l in ['en','es']:
    run('s1',l,s1); run('s1b',l,s1b); run('s2',l,s2); run('s3',l,s3); run('s5',l,s5); run('s5b',l,s5b); run('s6',l,s6); run('s7',l,s7); run('s8',l,s8)
print('TOTAL',len(R),'PASS',sum(R))
