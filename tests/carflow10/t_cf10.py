import sys,re,json
sys.path.insert(0,'.')
from lib import *
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/cf10/repo'
R=[]
def ck(n,ok,info=''):
    R.append((n,bool(ok))); print(('PASS ' if ok else 'FAIL ')+n+(' :: '+str(info) if (not ok and info) else ''),flush=True)
REPL={'en':'Replace request','es':'Cambiar solicitud'}
def case(lang,dark,name,fn):
    with sync_playwright() as pw:
        e=Env(ROOT,'en' if lang=='en' else 'es',dark); 
        try: fn(pw,e,lang,'%s/%s/%s'%(lang,'dark' if dark else 'light',name))
        except Exception as x: ck('%s/%s/%s EXC'%(lang,'dark' if dark else 'light',name),False,repr(x)[:300])
        finally:
            try: e.stop()
            except Exception: pass
def open_replace(e,lang):
    e.pg.locator('[data-ow="ride-car-class-replace"]').click(); e.pg.wait_for_timeout(300)
def send_btn(e,lang): return e.pg.locator('[data-ow="ride-car-class-form"] button.btn-primary')
# T1 same car: Replace changes only reason, reply lost before commit, reload+503, Retry -> edited reason kept
def t1(pw,e,lang,n):
    e.row(UA,CAR_A,'comfort','old reason'); e.start(pw)
    ck(n+' pending shown',e.pg.locator('[data-ow="ride-car-class-pending"]').count()==1,e.txt()[:200])
    open_replace(e,lang); e.why().fill('new reason edited'); e.create_mode='lose_nocommit'
    send_btn(e,lang).click(); e.pg.wait_for_timeout(1500)
    ck(n+' edit still in form after lost reply',e.why().count()==1 and e.why().input_value()=='new reason edited',e.txt()[:300])
    e.read_fail=1; e.reload()
    ck(n+' after reload+503 form keeps edit',e.why().count()==1 and e.why().input_value()=='new reason edited' or e.pg.locator('[data-ow="ride-car-class-retry"]').count()>0,e.txt()[:300])
    if e.pg.locator('[data-ow="ride-car-class-retry"]').count(): e.pg.locator('[data-ow="ride-car-class-retry"]').first.click(); e.pg.wait_for_timeout(1200)
    ck(n+' retry on unchanged row keeps edited reason + form open',e.why().count()==1 and e.why().input_value()=='new reason edited',e.txt()[:300])
    ck(n+' no false confirmation (still old row pending)',[x['reason'] for x in e.rows if x['status']=='pending']==['old reason'])
    ck(n+' draft still stored',e.draft() and 'new reason edited' in e.draft())
    # now resend works and commits
    e.create_mode='ok'; send_btn(e,lang).click(); e.pg.wait_for_timeout(2000)
    ck(n+' resend commits edited reason',[x['reason'] for x in e.rows if x['status']=='pending']==['new reason edited'],e.txt()[:200])
    ck(n+' no console errors',not e.errs,e.errs)
# T1b reply lost AFTER commit: retry confirms via new row id
def t1b(pw,e,lang,n):
    e.row(UA,CAR_A,'comfort','old reason'); e.start(pw)
    open_replace(e,lang); e.why().fill('new reason edited'); e.create_mode='lose_commit'
    send_btn(e,lang).click(); e.pg.wait_for_timeout(1500); e.reload()
    ck(n+' committed edit confirmed, form closed, marker cleared',e.pg.locator('#ride-req-why').count()==0 and e.marker() is None and e.pg.locator('[data-ow="ride-car-class-pending"]').count()==1,(e.txt()[:200],e.marker()))
    ck(n+' pending shows new reason in rows',[x['reason'] for x in e.rows if x['status']=='pending']==['new reason edited'])
# T2 replacement vehicle: marker from car A not cleared by car B's pending row with same class/lux
def t2(pw,e,lang,n):
    e.start(pw)  # no rows: car A, create ambiguous (no commit)
    e.pg.locator('button',has_text=re.compile('Ask for a different car type|Pedir otro tipo')).first.click(); e.pg.wait_for_timeout(300)
    e.pg.locator('[data-ow="ride-car-class-form"] [role="radio"]').nth(1).click(); e.why().fill('reason for car A'); e.create_mode='lose_nocommit'
    send_btn(e,lang).click(); e.pg.wait_for_timeout(1500)
    ck(n+' A marker stored',e.marker() and 'comfort' in e.marker(),e.marker())
    # car B replaces A (same owner), has its own pending request with same class
    e.cars[UA]=CAR_B; e.row(UA,CAR_B,'comfort','car B own reason'); e.reload()
    m=e.marker()
    ck(n+' A marker not applied to B',not m or (CAR_A in m and CAR_B not in m),m)
    ck(n+' B shows its own pending, A draft not in form',e.pg.locator('[data-ow="ride-car-class-pending"]').count()==1 and e.why().count()==0,e.txt()[:200])
    ck(n+' A marker NOT cleared by B row (A entry persists in storage)',(e.marker() or '').count(CAR_A)==1,e.marker())
    ck(n+' A draft persists only under A',CAR_A in (e.draft() or '') and 'reason for car A' in (e.draft() or ''))
    # B replace form must be seeded from B row not A draft
    open_replace(e,lang); ck(n+' B replace form seeded from B',e.why().input_value()=='car B own reason',e.why().input_value())
# T3 inherited unsent draft on car A does not enable Send on car B
def t3(pw,e,lang,n):
    e.start(pw)
    e.pg.locator('button',has_text=re.compile('Ask for a different car type|Pedir otro tipo')).first.click(); e.pg.wait_for_timeout(300)
    e.pg.locator('[data-ow="ride-car-class-form"] [role="radio"]').nth(2).click(); e.why().fill('unsent A reason'); e.pg.wait_for_timeout(300)
    ck(n+' draft saved for A',CAR_A in (e.draft() or ''),e.draft())
    e.cars[UA]=CAR_B; e.reload()
    ck(n+' B form closed, empty',e.pg.locator('#ride-req-why').count()==0,e.txt()[:200])
    e.pg.locator('button',has_text=re.compile('Ask for a different car type|Pedir otro tipo')).first.click(); e.pg.wait_for_timeout(300)
    ck(n+' B textarea empty',e.why().input_value()=='',e.why().input_value())
    ck(n+' B no class pre-selected',e.pg.locator('[data-ow="ride-car-class-form"] [role="radio"][aria-checked="true"]').count()==0)
# T3b legacy unbound draft/marker (old format) is ignored
def t3b(pw,e,lang,n):
    e.start(pw)
    e.pg.evaluate("sessionStorage.setItem('ow-ride-car-req-draft',JSON.stringify({open:true,to:'van',lx:false,why:'legacy text'}));sessionStorage.setItem('ow-ride-car-req-pend',JSON.stringify({o:%s,m:{k:'c',to:'van',lx:false}}))"%json.dumps(UA))
    e.reload()
    ck(n+' legacy draft not shown',e.pg.locator('#ride-req-why').count()==0 or e.why().input_value()=='',e.txt()[:200])
# T4 cancel ambiguity: reply lost no commit -> pending stays; lost commit -> settles
def t4(pw,e,lang,n):
    e.row(UA,CAR_A,'comfort','r1'); e.start(pw)
    e.cancel_mode='lose_commit'
    e.pg.locator('[data-ow="ride-car-class-pending"] button').nth(1).click(); e.pg.wait_for_timeout(1500); e.reload()
    ck(n+' cancel committed + lost reply settles',e.pg.locator('[data-ow="ride-car-class-pending"]').count()==0 and e.marker() is None,(e.txt()[:200],e.marker()))
# T5 late read from account A must not touch account B
def t5(pw,e,lang,n):
    e.row(UA,CAR_A,'comfort','A pending'); e.start(pw)
    e.hold_reads=True; e.reload() if False else None
    e.switch(SB); e.pg.wait_for_timeout(500)
    e.hold_reads=False; e.release(); e.pg.wait_for_timeout(800)
    ck(n+' account B does not show A request',e.pg.locator('[data-ow="ride-car-class-pending"]').count()==0 and 'A pending' not in e.pg.content(),e.txt()[:200])
# T6 write preflight: row changed under us -> no write
def t6(pw,e,lang,n):
    e.row(UA,CAR_A,'comfort','r1'); e.start(pw)
    open_replace(e,lang); e.why().fill('mine')
    e.rows[0]['rev']=2; e.rows[0]['id']='req-9'   # server changed meanwhile
    k=len(e.rpc); send_btn(e,lang).click(); e.pg.wait_for_timeout(1500)
    ck(n+' no create sent when shown request is stale',len(e.rpc)==k,e.rpc[k:])
    ck(n+' edit kept',e.why().count()==1 and e.why().input_value()=='mine',e.txt()[:200])
for lang in (('en',) if len(sys.argv)>2 else ('en','es')):
    for dark in ((False,) if len(sys.argv)>2 else (False,True)):
        for nm,fn in (('t1',t1),('t1b',t1b),('t2',t2),('t3',t3),('t3b',t3b),('t4',t4),('t5',t5),('t6',t6)):
            if dark and nm not in ('t1','t3'): continue
            case(lang,dark,nm,fn)
f=[n for n,o in R if not o]
print('TOTAL %d pass %d fail %d'%(len(R),len(R)-len(f),len(f)))
sys.exit(1 if f else 0)
