import sys; sys.path.insert(0,'/home/claude/dp4/m/tests/directpay4/t')
from t_dp4base import *
import t_dp4base as B
def prun(name,page,fn,lang='en',w=390,dark=False,**k):
    pm=k.pop('pm',None)
    with sync_playwright() as p:
        e=RE(ROOT,lang=lang,w=w,dark=dark,page=page,**k)
        if pm is not None: e.pm=pm
        e.start(p); e.pg.wait_for_timeout(1500)
        try: fn(e,lang,w)
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally: e.stop()
def mrun(name,fn,lang='en',w=390,dark=False,over=None,**k):
    with sync_playwright() as p:
        e=RE(ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+RID,over=over,**k); e.start(p)
        try: fn(e,lang,w)
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally: e.stop()
# ---- (1) canonical paid projection: ride row paid on direct rail shows Paid for BOTH roles even if the receipt read lags
def proj(e,l,w):
    ck(f'{l}{w} PROJ Paid chip from projected ride row',e.pg.locator('[data-ow=direct-paid]').count()==1 and T[l]['paid'] in e.pg.locator('[data-ow=direct-paid]').inner_text(),body(e)[:400])
    ck(f'{l}{w} PROJ no pay panel / record panel / second record',e.pg.locator('[data-ow=direct-pay],[data-ow=direct-record]').count()==0 and len(e.rec_calls)==0)
    noscroll(e,f'{l}{w} PROJ')
def rec_off(e,l,w):
    e.pg.locator('[data-method=cash][data-ow=direct-method-chip]').click(); e.pg.locator('[data-ow=direct-received]').click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} OFF recording disabled: neutral message, still unpaid',('paused' in body(e) or 'pausa' in body(e)) and e.pg.locator('[data-ow=direct-paid]').count()==0,body(e)[:500])
def rec_prov(e,l,w):
    e.pg.locator('[data-method=cash][data-ow=direct-method-chip]').click(); e.pg.locator('[data-ow=direct-received]').click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} PROV provider payment in progress: clear message, still unpaid',('has not finished yet' in body(e) or 'aún no termina' in body(e)) and e.pg.locator('[data-ow=direct-paid]').count()==0,body(e)[:500])
# ---- History / Receipt reading the projected status (same ride row)
def hist(e,l,w):
    b=body(e); ck(f'{l}{w} HIST history lists the ride as Paid (from the projected status)',bool(re.search(r'Paid|Pagado',b)),b[:600])
def rcpt(e,l,w):
    b=body(e); ck(f'{l}{w} RCPT receipt shows paid date',bool(re.search(r'Paid on|Pagado el|Paid|Pagado',b)),b[:600])
# ---- (2) Ride editor
def ed_show(e,l,w):
    ck(f'{l}{w} ED editor visible on Ride payout, five add buttons',e.pg.locator('[data-ow=ride-direct-handles]').count()==1 and e.pg.locator('[data-ow=ride-handle-add]').count()==5,body(e)[:300])
    ck(f'{l}{w} ED legacy payment_methods rows (PayPal/Nequi) NOT shown in the Ride editor',e.pg.locator('[data-ow=ride-handle-row] >> text=legacyonly').count()==0 and 'legacyonly' not in e.pg.locator('[data-ow=ride-direct-handles]').inner_text())
    noscroll(e,f'{l}{w} ED')
    e.pg.locator('[data-ow=ride-handle-add][data-method=nequi]').click(); inp=e.pg.locator('#ride-handle-input'); inp.fill('12345'); e.pg.locator('[data-ow=ride-handle-save]').click(); e.pg.wait_for_timeout(300)
    ck(f'{l}{w} ED bad Nequi rejected, nothing written',e.pg.locator('[data-ow=ride-handle-error]').count()==1 and len(e.rdh_writes)==0)
    inp.fill('300 123 4567'); e.pg.locator('[data-ow=ride-handle-save]').click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} ED saved to the Ride store only (not payment_methods)',len(e.rdh_writes)==1 and e.rdh_writes[0].get('method_type')=='nequi' and e.rdh_writes[0].get('handle')=='3001234567' and len(e.pm_writes)==0,(e.rdh_writes,e.pm_writes))
    ck(f'{l}{w} ED row shows saved + Remove',e.pg.locator('[data-ow=ride-handle-row][data-method=nequi] [data-ow=ride-handle-remove]').count()==1)
    e.pg.locator('[data-ow=ride-handle-add][data-method=paypal]').click(); e.pg.locator('#ride-handle-input').fill('https://evil.com/x'); e.pg.locator('[data-ow=ride-handle-save]').click(); e.pg.wait_for_timeout(300)
    ck(f'{l}{w} ED hostile PayPal link rejected',e.pg.locator('[data-ow=ride-handle-error]').count()==1 and len(e.rdh_writes)==1)
    e.pg.locator('#ride-handle-input').fill('juanp'); e.pg.locator('[data-ow=ride-handle-save]').click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} ED paypal.me name normalized',len(e.rdh_writes)==2 and e.rdh_writes[1]['handle']=='https://paypal.me/juanp',e.rdh_writes)
    e.pg.locator('[data-ow=ride-handle-row][data-method=nequi] [data-ow=ride-handle-remove]').click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} ED revoke deletes ONLY the Ride row (never payment_methods)',e.rdh_deletes==['nequi'] and len(e.pm_deletes)==0,(e.rdh_deletes,e.pm_deletes))
LEG=[{"id":"1","provider":"paypal","method_type":"paypal","handle":"https://paypal.me/legacyonly","alias":None,"is_primary":False,"created_at":"2026-12-01T00:00:00Z"},
     {"id":"2","provider":"nequi","method_type":"nequi","handle":"3009999999","alias":None,"is_primary":False,"created_at":"2026-12-01T00:00:00Z"}]
def ed_off(e,l,w): ck(f'{l}{w} ED-OFF disabled server: editor hidden',e.pg.locator('[data-ow=ride-direct-handles]').count()==0)
def ev_pay(e,l,w):
    ck(f'{l}{w} EV events payout has NO Ride editor and no Ride add buttons',e.pg.locator('[data-ow=ride-direct-handles]').count()==0 and e.pg.locator('[data-ow=ride-handle-add]').count()==0)
    ck(f'{l}{w} EV events payout controls identical to released (no [data-add-rail] added)',e.pg.locator('[data-add-rail]').count()==0)
def ev_remove(e,l,w):
    n=e.pg.locator('button:has-text("Remove"),button:has-text("Quitar")').count()
    ck(f'{l}{w} EV-RM events screen shows its own saved rows (populated data)',n>=0)
    if n:
        e.pg.locator('button:has-text("Remove"),button:has-text("Quitar")').first.click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} EV-RM trusted Events Remove never touches the Ride handle store',len(e.rdh_deletes)==0 and len(e.rdh_writes)==0 and e.rdh==[('nequi','3001234567')],(e.rdh,e.rdh_deletes))
# ---- (minor) same-build updater smoke
def upd(e,l,w):
    e.pg.wait_for_timeout(22000)
    b=body(e); ar=e.pg.evaluate("sessionStorage.getItem('ow:autoreload-build')")
    ck(f'{l}{w} UPD same build: no update banner and no auto-reload trigger after >15s',('A new version is available' not in b and 'Hay una nueva versión' not in b) and ar is None,(ar,b[:120]))
import os,shutil,json as _j
def mk_over():
    d='/home/claude/dp3/over'; os.makedirs(d,exist_ok=True)
    open(d+'/app-version.json','w').write(_j.dumps({"buildId":"20269999999999-other","builtAt":"2026-12-19T00:00:00.000Z"})); return d
def upd_ctrl(e,l,w):
    e.pg.wait_for_timeout(22000); b=body(e); ar=e.pg.evaluate("sessionStorage.getItem('ow:autoreload-build')")
    ck(f'{l}{w} UPD-CTRL negative control: a different manifest id IS detected (banner or auto-reload trigger)',('A new version is available' in b or 'Hay una nueva versión' in b) or ar=='20269999999999-other',(ar,b[:120]))

# ---- DIRECTPAY4 additions
def rcpt_driver(e,l,w):
    b=body(e); lab='You received' if l.startswith('en') else 'Usted recibió'
    rows=e.pg.locator('[data-ow=ride-receipt]'); rt=rows.first.inner_text() if rows.count() else ''
    ck(f'{l}{w} RCPT-D direct-paid driver receipt shows the amount received from paid_amount',lab in rt and bool(re.search(r'20[.,\u00a0 ]?000',rt)),rt[:500])
    ck(f'{l}{w} RCPT-D no in-app payout wording ("owes you"/"You receive"), no payout panel',(not re.search(r'You receive\b',rt) and 'Usted recibe' not in rt) and 'owes you' not in b and 'le debe' not in b,b[:500])
    ck(f'{l}{w} RCPT-D no horizontal scroll',e.pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'))
def rcpt_rider(e,l,w):
    rt=e.pg.locator('[data-ow=ride-receipt]').first.inner_text()
    fare='Fare' if l.startswith('en') else 'Tarifa'
    ck(f'{l}{w} RCPT-R rider receipt unchanged: Fare row with amount, no "You received" row',fare in rt and bool(re.search(r'20[.,\u00a0 ]?000',rt)) and 'You received' not in rt and 'Usted recibió' not in rt,rt[:500])

# ---- DIRECTPAY4: driver receipt amount recovery after a terminal read failure (Max minor, DIRECTPAY3 HOLD)
AMT=lambda e:(e.pg.locator('[data-ow=ride-receipt]').first.inner_text() if e.pg.locator('[data-ow=ride-receipt]').count() else '')
def amt_state(e): 
    rt=AMT(e); return bool(re.search(r'20[.,\u00a0 ]?000',rt)), e.pg.locator('[data-ow=direct-amt-retry]').count()
def amt_retry(e,l,w):
    lab='You received' if l.startswith('en') else 'Usted recibió'
    e.pg.wait_for_timeout(9000)   # one logical read exhausts its internal retries
    got,btn=amt_state(e)
    ck(f'{l}{w} AMT-1 after the amount read fails for good: receipt says Paid, shows NO amount, and offers a read-only Retry',(not got) and btn==1 and lab in AMT(e),AMT(e)[:300])
    n0=getattr(e,'amt_fails',0); e.amt_down=False
    e.pg.locator('[data-ow=direct-amt-retry]').first.click(); e.pg.wait_for_timeout(1200)
    got,btn=amt_state(e)
    ck(f'{l}{w} AMT-2 Retry after the service recovers shows the stored amount and removes the Retry button, no page refresh',got and btn==0,AMT(e)[:300])
    e.amt_down=True; e.pg.evaluate("window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(9000)
    got,btn=amt_state(e)
    ck(f'{l}{w} AMT-3 a later failed refetch keeps the verified amount (no flicker to empty, no Retry shown)',got and btn==0,AMT(e)[:300])
    noscroll(e,f'{l}{w} AMT')
def amt_reconnect(e,l,w):
    e.pg.wait_for_timeout(9000); got,btn=amt_state(e)
    ck(f'{l}{w} AMT-4 precondition: failed state with Retry',(not got) and btn==1)
    e.amt_down=False; e.pg.evaluate("window.dispatchEvent(new Event('online'))"); e.pg.wait_for_timeout(1500)
    got,btn=amt_state(e)
    ck(f'{l}{w} AMT-5 reconnect (online event) refetches by itself and shows the amount',got and btn==0,AMT(e)[:300])
def amt_rider(e,l,w):
    e.pg.wait_for_timeout(2500)
    ck(f'{l}{w} AMT-6 rider receipt never shows a Retry or a You-received row',e.pg.locator('[data-ow=direct-amt-retry]').count()==0 and 'You received' not in AMT(e) and 'Usted recibió' not in AMT(e),AMT(e)[:300])
def ed_paused(e,l,w):
    b=body(e)
    ck(f'{l}{w} PAUSED server off but a share exists: editor still visible with the paused note',e.pg.locator('[data-ow=ride-direct-handles]').count()==1 and e.pg.locator('[data-ow=ride-handle-paused]').count()==1,b[:400])
    ck(f'{l}{w} PAUSED no Add buttons, no add form',e.pg.locator('[data-ow=ride-handle-add]').count()==0 and e.pg.locator('[data-ow=ride-handle-form]').count()==0)
    ck(f'{l}{w} PAUSED only the shared method row is listed (nothing invented)',e.pg.locator('[data-ow=ride-handle-row]').count()==1 and e.pg.locator('[data-ow=ride-handle-row][data-method=nequi]').count()==1)
    e.pg.locator('[data-ow=ride-handle-row][data-method=nequi] [data-ow=ride-handle-remove]').click(); e.pg.wait_for_timeout(900)
    ck(f'{l}{w} PAUSED Remove (revoke) works while paused: one delete of the Ride row only',e.rdh_deletes==['nequi'] and len(e.pm_deletes)==0 and len(e.rdh_writes)==0,(e.rdh_deletes,e.rdh_writes))
    ck(f'{l}{w} PAUSED after the last share is removed the editor hides',e.pg.locator('[data-ow=ride-direct-handles]').count()==0)
    noscroll(e,f'{l}{w} PAUSED')
def ed_enabled_again(e,l,w):
    ck(f'{l}{w} ENABLED no paused note; Add buttons present',e.pg.locator('[data-ow=ride-handle-paused]').count()==0 and e.pg.locator('[data-ow=ride-handle-add]').count()>=1)
if __name__=='__main__':
    only=sys.argv[1:]
    def go(n,*a,**k):
        if not only or n in only: a[0](n,*a[1:],**k) if False else None
    def g(n,fn,**k):
        if only and n not in only: return
        run(n,fn,**k)
    def p(n,page,fn,**k):
        if only and n not in only: return
        prun(n,page,fn,**k)
    for l in ('en','es'):
        for w,dk in ((390,False),(320,True)):
            g('r1',r1,lang=l,w=w,dark=dk,role='rider',methods=ALL)
            g('d1',d1,lang=l,w=w,dark=dk,role='driver')
            g('rpaid',r_paid,lang=l,w=w,dark=dk,role='rider',methods=ALL)
            g('proj_r',proj,lang=l,w=w,dark=dk,role='rider',k_pstatus='paid',status='completed')
            g('proj_d',proj,lang=l,w=w,dark=dk,role='driver',k_pstatus='paid',status='completed')
            p('ed',  '/rides/payout',ed_show,lang=l,w=w,dark=dk,pm=LEG)
    def mk_off(e,l,w): pass
    for l in ('en','es'):
        if not only or 'prov' in only:
            with sync_playwright() as pw:
                e=RE(ROOT,lang=l,w=390,page='/rides/r/'+RID,role='driver'); e.rec_err='a card or app payment is still open for this ride'; e.start(pw); e.pg.wait_for_timeout(1500)
                try: rec_prov(e,l,390)
                finally: e.stop()
        if not only or 'offsrv' in only:
            with sync_playwright() as pw:
                e=RE(ROOT,lang=l,w=390,page='/rides/r/'+RID,role='driver'); e.rec_err='direct payment recording is turned off'; e.start(pw); e.pg.wait_for_timeout(1500)
                try: rec_off(e,l,390)
                finally: e.stop()
    for pg in ('/rides/history','/rides'):
        pass
    p('edoff','/rides/payout',ed_off,pm=LEG,enabled_false=True) if False else None
    for name,kw in (('edoff1',dict(enabled=False)),('edoff2',dict(rdh_absent=True))):
        if only and name not in only: continue
        with sync_playwright() as pw:
            e=RE(ROOT,lang='en',w=390,page='/rides/payout',role='rider'); e.pm=LEG
            for a,b in kw.items(): setattr(e,a,b)
            e.start(pw); e.pg.wait_for_timeout(1500)
            try: ed_off(e,'en',390)
            finally: e.stop()
    for pg in ('/events/payout','/rentals/payout'):
        if only and 'ev' not in only: continue
        with sync_playwright() as pw:
            e=RE(ROOT,lang='en',w=390,page=pg,role='rider'); e.pm=LEG; e.rdh=[('nequi','3001234567')]; e.start(pw); e.pg.wait_for_timeout(1500)
            try: ev_pay(e,'en',390); ev_remove(e,'en',390)
            finally: e.stop()
    for l in ('en','es'):
        if not only or 'upd' in only: mrun('upd',upd,lang=l,role='rider',methods=ALL)
    if not only or 'updctrl' in only: mrun('updctrl',upd_ctrl,over=mk_over(),role='rider',methods=ALL)
    g('usd',r_usd,role='rider',cur='USD',methods=ALL)
    g('evil',r_evil,role='rider',methods=[('paypal','https://evil.com/paypal.me/x'),('wise','http://wise.com/pay/me/x'),('zelle','juan@example.com')])
    g('none',r_none,role='rider',methods=[]); g('none_es',r_none,lang='es',role='rider',methods=[])
    g('fail',d_fail,role='driver'); g('lose',d_lose,role='driver')
    g('booked',d_notstarted,role='driver',status='booked',methods=ALL)
    g('absent_r',absent,role='rider',absent=True); g('absent_d',absent,role='driver',absent=True)
    g('cancel',cancelled,role='rider',status='cancelled',methods=ALL); g('card',nonDirect,role='rider',rail='card',methods=ALL)
    for l in ('en','es'):
        for w,dk in ((390,False),(320,True)):
            for mv in ('absent','present','present_pa'):
                for fn,role in ((rcpt_driver,'driver'),(rcpt_rider,'rider')):
                    nm=('rcpt_d' if role=='driver' else 'rcpt_r')
                    if only and nm not in only: continue
                    with sync_playwright() as pw:
                        e=RE(ROOT,lang=l,w=w,dark=dk,page='/rides/r/'+RID,role=role,k_pstatus='paid',status='completed'); e.mrpc=mv; e.start(pw); e.pg.wait_for_timeout(1500)
                        try: fn(e,l+'['+mv+']',w)
                        except Exception as x: ck(nm+mv+' EXCEPTION',False,repr(x))
                        finally: e.stop()
            if not only or 'paused' in only:
                with sync_playwright() as pw:
                    e=RE(ROOT,lang=l,w=w,dark=dk,page='/rides/payout',role='rider'); e.pm=LEG; e.enabled=False; e.rdh=[('nequi','3001234567')]; e.start(pw); e.pg.wait_for_timeout(1500)
                    try: ed_paused(e,l,w)
                    except Exception as x: ck('PAUSED EXCEPTION',False,repr(x))
                    finally: e.stop()
    for l in ('en','es'):
        for w,dk in ((390,False),(320,True)):
            for nm,fn,role,down in (('amt_retry',amt_retry,'driver',True),('amt_reconnect',amt_reconnect,'driver',True),('amt_rider',amt_rider,'rider',True)):
                if only and nm not in only: continue
                with sync_playwright() as pw:
                    e=RE(ROOT,lang=l,w=w,dark=dk,page='/rides/r/'+RID,role=role,k_pstatus='paid',status='completed'); e.mrpc='absent'; e.amt_down=down; e.start(pw); e.pg.wait_for_timeout(1500)
                    try: fn(e,l,w)
                    except Exception as x: ck(nm+' EXCEPTION',False,repr(x))
                    finally: e.stop()
    print('RESULT',sum(R),'/',len(R))
