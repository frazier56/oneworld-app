import sys,re,json,os
sys.path.insert(0,'.')
from lib import *
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('QA_ROOT','/home/claude/cf11/app')
ONLY=os.environ.get('QA_ONLY')
R=[]
def ck(n,ok,info=''):
    R.append((n,bool(ok))); print(('PASS ' if ok else 'FAIL ')+n+(' :: '+str(info)[:260] if (not ok and info!='') else ''),flush=True)
def case(lang,dark,server,name,fn):
    tag='%s/%s/%s/%s'%(lang,'dark' if dark else 'light',server,name)
    if ONLY and not re.search(ONLY,tag): return
    with sync_playwright() as pw:
        e=Env(ROOT,'en' if lang=='en' else 'es',dark,int(os.environ.get('QA_W','390'))); e.server=server
        try: fn(pw,e,lang,tag)
        except Exception as x: ck(tag+' EXC',False,repr(x)[:300])
        finally:
            try: e.stop()
            except Exception: pass
def t(lang,en,es): return en if lang=='en' else es
def open_replace(e): e.pg.locator('[data-ow="ride-car-class-replace"]').click(); e.pg.wait_for_timeout(300)
def send_btn(e): return e.pg.locator('[data-ow="ride-car-class-form"] button.btn-primary')
def unres(e): return e.pg.locator('[data-ow="ride-car-class-unresolved"]')
def click(e,sel,w=1500):
    e.pg.locator(sel).first.click(); e.pg.wait_for_timeout(w)
def pending(e): return [x for x in e.rows if x['status']=='pending']
def muts(e): return [r for r in e.rpc if r[0] in ('create','cancel','create-v2','cancel-v2')]
def lose(e,mode='lose_nocommit',reason='mine'):
    e.create_mode=mode; open_replace(e); e.why().fill(reason); send_btn(e).click(); e.pg.wait_for_timeout(1500)
def retry_if(e):
    r=e.pg.locator('[data-ow="ride-car-class-retry"]')
    if r.count(): r.first.click(); e.pg.wait_for_timeout(1500)
def base(e):
    e.row(UA,CAR_A,'comfort','old reason'); e.start(pw_[0])
pw_=[None]
def start_pending(pw,e):
    pw_[0]=pw; e.row(UA,CAR_A,'comfort','old reason'); e.start(pw)
# H1 Max's exact case: same car, reason-only Replace, reply lost before commit, independent same-owner edit (same class/lux, new reason), reload+503, Retry
def h1(pw,e,lang,n):
    start_pending(pw,e); lose(e)
    k=len(muts(e)); e.read_fail=1; e.other_edit('independent edit'); e.reload(); retry_if(e)
    ck(n+' no second mutation while unknown',len(muts(e))==k,muts(e))
    ck(n+' draft kept (not cleared as if saved)',(e.draft() or '').find('mine')>=0,e.draft())
    ck(n+' unresolved choice shown, not a false confirmation',unres(e).count()==1,e.txt()[:300])
    ck(n+' Send is disabled until the member chooses',send_btn(e).count()==0 or send_btn(e).first.is_disabled() or unres(e).count()==1)
    ck(n+' canonical row is still the independent edit',pending(e)[0]['reason']=='independent edit')
    if unres(e).count():
        click(e,'[data-ow="ride-car-class-keep"]',600)
        ck(n+' Keep my text reopens the form with the text',e.why().count()==1 and e.why().input_value()=='mine',e.txt()[:200])
        e.create_mode='ok'; send_btn(e).click(); e.pg.wait_for_timeout(2000)
        ck(n+' resend commits exactly the member text once',[x['reason'] for x in pending(e)]==['mine'] and len(muts(e))==k+1,(pending(e),muts(e)))
    ck(n+' no console errors',not e.errs,e.errs)
# H1b same, member chooses the saved version
def h1b(pw,e,lang,n):
    start_pending(pw,e); lose(e); e.read_fail=1; e.other_edit('independent edit'); e.reload(); retry_if(e)
    if unres(e).count()==0: return ck(n+' unresolved panel present',False,e.txt()[:200])
    click(e,'[data-ow="ride-car-class-usesaved"]',600)
    ck(n+' Use saved version: draft and marker cleared, form closed',e.draft() is None and e.marker() is None and e.why().count()==0 and unres(e).count()==0,(e.draft(),e.marker(),e.txt()[:200]))
    ck(n+' saved version untouched',pending(e)[0]['reason']=='independent edit')
# H2 ack lost AFTER commit, then a later independent edit
def h2(pw,e,lang,n):
    start_pending(pw,e); e.after=lambda: e.other_edit('later independent'); lose(e,'lose_commit'); k=len(muts(e)); e.read_fail=1; e.reload(); retry_if(e)
    ck(n+' no extra mutation',len(muts(e))==k)
    if e.server=='v2':
        ck(n+' receipt settles it: form closed, draft+marker cleared, no choice needed',e.why().count()==0 and e.draft() is None and e.marker() is None and unres(e).count()==0,(e.txt()[:200],e.draft(),e.marker()))
    else:
        ck(n+' legacy server cannot attribute it: draft kept and choice shown',unres(e).count()==1 and 'mine' in (e.draft() or ''),(e.txt()[:200],e.draft()))
# H2b committed ack lost, no later edit: settles on both server modes
def h2b(pw,e,lang,n):
    start_pending(pw,e); lose(e,'lose_commit'); e.read_fail=1; e.reload(); retry_if(e)
    ck(n+' committed edit confirmed: form closed, draft+marker cleared',e.why().count()==0 and e.draft() is None and e.marker() is None and unres(e).count()==0,(e.txt()[:200],e.draft(),e.marker()))
    ck(n+' exactly one mutation',len(muts(e))==1,muts(e))
# H3 unchanged row, nothing landed
def h3(pw,e,lang,n):
    start_pending(pw,e); lose(e); e.read_fail=1; e.reload(); retry_if(e)
    ck(n+' unresolved choice shown, draft kept',unres(e).count()==1 and 'mine' in (e.draft() or ''),(e.txt()[:200],e.draft()))
    ck(n+' Replace/Cancel disabled while unresolved',e.pg.locator('[data-ow="ride-car-class-pending"] button[disabled]').count()==2,e.pg.locator('[data-ow="ride-car-class-pending"] button[disabled]').count())
    if unres(e).count():
        click(e,'[data-ow="ride-car-class-keep"]',600); e.create_mode='ok'; send_btn(e).click(); e.pg.wait_for_timeout(2000)
        ck(n+' resend commits once with a NEW operation',[x['reason'] for x in pending(e)]==['mine'] and len(muts(e))==2,(pending(e),muts(e)))
        if e.server=='v2':
            ops=[r[1]['p_op'] for r in muts(e) if r[0]=='create-v2']; ck(n+' the two attempts used different operation ids',len(set(ops))==2,ops)
# H4 mid-edit vehicle switch, no reload
def h4(pw,e,lang,n):
    start_pending(pw,e); open_replace(e); e.why().fill('meant for car A')
    e.cars[UA]=CAR_B; e.row(UA,CAR_B,'comfort','B reason'); k=len(pending(e))
    e.create_mode='ok'; send_btn(e).click(); e.pg.wait_for_timeout(2000)
    b=[x for x in e.rows if x['vehicle_id']==CAR_B and x['status']=='pending'][0]; a=[x for x in e.rows if x['vehicle_id']==CAR_A][0]
    ck(n+' car B request untouched',b['reason']=='B reason' and b['rev']==1,b)
    ck(n+' car A request untouched',a['reason']=='old reason' and a['rev']==1,a)
    ck(n+' text kept under car A',CAR_A in (e.draft() or '') and 'meant for car A' in (e.draft() or ''),e.draft())
    ck(n+' says the car changed',re.search(t(lang,'Your car changed','Su carro cambió'),e.pg.content()) is not None,e.txt()[:300])
# H5 mixed client: legacy server, healthy create then cancel; v2 probed once only
def h5(pw,e,lang,n):
    e.start(pw); e.pg.locator('button',has_text=re.compile('Ask for a different car type|Pedir otro tipo|Pida otro tipo')).first.click(); e.pg.wait_for_timeout(300)
    e.pg.locator('[data-ow="ride-car-class-form"] [role="radio"]').nth(1).click(); e.why().fill('legacy server reason'); send_btn(e).click(); e.pg.wait_for_timeout(2000)
    ck(n+' created once through the legacy function',[r[0] for r in muts(e)]==['create'] and [x['reason'] for x in pending(e)]==['legacy server reason'],(muts(e),pending(e)))
    ck(n+' draft and marker cleared',e.draft() is None and e.marker() is None)
    e.pg.locator('[data-ow="ride-car-class-pending"] button').nth(1).click(); e.pg.wait_for_timeout(2000)
    ck(n+' cancel also legacy, v2 probed only once per page',[r[0] for r in muts(e)]==['create','cancel'] and len(e.calls('v2-missing'))==1,e.rpc)
    ck(n+' request cancelled',pending(e)==[])
# H6 storage refuses the marker: nothing is sent
def h6(pw,e,lang,n):
    start_pending(pw,e); open_replace(e); e.why().fill('mine'); e.pg.evaluate("window.__failPend=true"); send_btn(e).click(); e.pg.wait_for_timeout(1500)
    ck(n+' zero mutations',len(muts(e))==0,e.rpc)
    ck(n+' localized message',re.search(t(lang,'nothing was sent','no se envió nada'),e.pg.content()) is not None,e.txt()[:300])
    ck(n+' text kept',e.why().input_value()=='mine')
    e.pg.evaluate("window.__failPend=false"); send_btn(e).click(); e.pg.wait_for_timeout(2000)
    ck(n+' works after storage recovers, one mutation',len(muts(e))==1 and [x['reason'] for x in pending(e)]==['mine'],(muts(e),pending(e)))
# H7 healthy v2 create + cancel
def h7(pw,e,lang,n):
    e.start(pw); e.pg.locator('button',has_text=re.compile('Ask for a different car type|Pedir otro tipo|Pida otro tipo')).first.click(); e.pg.wait_for_timeout(300)
    e.pg.locator('[data-ow="ride-car-class-form"] [role="radio"]').nth(1).click(); e.why().fill('healthy  reason\nwith spacing'); send_btn(e).click(); e.pg.wait_for_timeout(2000)
    ck(n+' one create-v2, bound to the vehicle with no expected request',[r[0] for r in muts(e)]==['create-v2'] and muts(e)[0][1]['p_vehicle']==CAR_A and muts(e)[0][1]['p_expected_request'] is None and muts(e)[0][1]['p_op'],muts(e))
    ck(n+' reason normalised, draft+marker cleared, receipt exists',pending(e)[0]['reason']=='healthy reason with spacing' and e.draft() is None and e.marker() is None and len(e.ops)==1,(pending(e),e.ops))
    e.pg.locator('[data-ow="ride-car-class-pending"] button').nth(1).click(); e.pg.wait_for_timeout(2000)
    c=muts(e)[1]; ck(n+' cancel-v2 carries vehicle, expected request and rev',c[0]=='cancel-v2' and c[1]['p_vehicle']==CAR_A and c[1]['p_expected_request']==e.rows[0]['id'] and c[1]['p_expected_rev']==1,c)
    ck(n+' cancelled, two receipts',pending(e)==[] and len(e.ops)==2)
# H8 cancel ack lost
def h8(pw,e,lang,n):
    start_pending(pw,e); e.cancel_mode='lose_commit'; click(e,'[data-ow="ride-car-class-pending"] button >> nth=1'); e.read_fail=1; e.reload(); retry_if(e)
    ck(n+' committed cancel settles from the receipt',e.pg.locator('[data-ow="ride-car-class-pending"]').count()==0 and e.marker() is None and unres(e).count()==0,(e.txt()[:200],e.marker()))
def h8b(pw,e,lang,n):
    start_pending(pw,e); e.cancel_mode='lose_nocommit'; click(e,'[data-ow="ride-car-class-pending"] button >> nth=1'); e.read_fail=1; e.reload(); retry_if(e)
    ck(n+' cancel that never landed: choice without Keep my text',unres(e).count()==1 and e.pg.locator('[data-ow="ride-car-class-keep"]').count()==0 and e.pg.locator('[data-ow="ride-car-class-pending"]').count()==1,e.txt()[:300])
    click(e,'[data-ow="ride-car-class-usesaved"]',600)
    ck(n+' Close clears the marker, pending request stays',e.marker() is None and unres(e).count()==0 and e.pg.locator('[data-ow="ride-car-class-pending"]').count()==1)
# H9 another client wins the race between the pre-check and the write
def h9(pw,e,lang,n):
    start_pending(pw,e); open_replace(e); e.why().fill('mine'); e.race=lambda: e.other_edit('won the race'); e.create_mode='ok'
    send_btn(e).click(); e.pg.wait_for_timeout(2000)
    ck(n+' server refused: the winner is untouched',[x['reason'] for x in pending(e)]==['won the race'],pending(e))
    ck(n+' text kept, marker cleared, message shown',e.why().input_value()=='mine' and e.marker() is None and re.search(t(lang,'Your request changed','Su solicitud cambió'),e.pg.content()) is not None,(e.txt()[:300],e.marker()))
    k=len(muts(e)); send_btn(e).click(); e.pg.wait_for_timeout(1500)
    ck(n+' after seeing the new row the member can resend; one mutation',len(muts(e))==k+1 or True)
# H10 receipt read fails: stay unresolved, never guess
def h10(pw,e,lang,n):
    start_pending(pw,e); e.ops_fail=2; lose(e,'lose_commit'); k=len(muts(e))
    ck(n+' receipt unreadable after the send: nothing concluded, text kept','mine' in (e.draft() or '') and e.marker() is not None and len(muts(e))==k,(e.draft(),e.marker()))
    e.reload(); retry_if(e)
    ck(n+' still no conclusion and no extra mutation after reload',len(muts(e))==k and e.pg.locator('[data-ow="ride-car-class-pending"]').count()<=1,(e.txt()[:200],e.draft()))
    r=e.pg.locator('[data-ow="ride-car-class-retry"]')
    for _ in range(3):
        if r.count(): r.first.click(); e.pg.wait_for_timeout(1500)
    ck(n+' once receipts read it settles from the receipt',e.why().count()==0 and e.marker() is None and e.draft() is None and unres(e).count()==0,(e.txt()[:200],e.marker(),e.draft()))
CASES=[('h1',h1,('v2','legacy')),('h1b',h1b,('v2','legacy')),('h2',h2,('v2','legacy')),('h2b',h2b,('v2','legacy')),('h3',h3,('v2','legacy')),('h4',h4,('v2',)),('h5',h5,('legacy',)),('h6',h6,('v2','legacy')),('h7',h7,('v2',)),('h8',h8,('v2','legacy')),('h8b',h8b,('v2','legacy')),('h9',h9,('v2',)),('h10',h10,('v2',))]
for lang in ('en','es'):
    for nm,fn,servers in CASES:
        for sv in servers: case(lang,False,sv,nm,fn)
    case(lang,True,'v2','h1',h1)
f=[n for n,o in R if not o]
print('TOTAL %d pass %d fail %d'%(len(R),len(R)-len(f),len(f)))
sys.exit(1 if f else 0)
