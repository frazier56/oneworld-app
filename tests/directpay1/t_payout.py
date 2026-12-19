import sys; sys.path.insert(0,'/home/claude/dp1/tests/directpay1')
from t_dp1 import *
def run2(page,lang,w,dark,fn,pm=None):
    with sync_playwright() as p:
        e=RE(ROOT,lang=lang,w=w,dark=dark,page=page,role='rider'); e.pm=pm or []; e.start(p); e.pg.wait_for_timeout(1500)
        try: fn(e,lang,w)
        except Exception as x: ck(f'{lang}{w} EXC {page} {x!r}',False)
        finally: e.stop()
def adds(e): return e.pg.locator('[data-add-rail]').evaluate_all('l=>l.map(x=>x.dataset.addRail)')
def ride_payout(e,l,w):
    a=adds(e); ck(f'{l}{w} P1 ride payout offers all five',a==['paypal','wise','zelle','nequi','bancolombia'],a)
    ck(f'{l}{w} P1 optional/no-fee note',e.pg.locator('[data-ow=direct-pay-note]').count()==1)
    noscroll(e,f'{l}{w} P1')
    e.pg.locator('[data-add-rail=nequi]').click(); e.pg.wait_for_timeout(400)
    inp=e.pg.locator('#pay-link-input'); inp.fill('12345'); sv=e.pg.locator('button.btn-primary.mt-4'); 
    ck(f'{l}{w} P2 bad Nequi number: Save disabled',sv.is_disabled())
    inp.fill('300 123 4567'); ck(f'{l}{w} P2 good Nequi number enables Save',not sv.is_disabled())
    sv.click(); e.pg.wait_for_timeout(700)
    w0=[x for x in e.pm_writes if isinstance(x,dict)]
    ck(f'{l}{w} P2 saved as nequi 3001234567',bool(w0) and w0[0].get('method_type')=='nequi' and w0[0].get('handle')=='3001234567',e.pm_writes)
    e.pg.locator('[data-add-rail=paypal]').click(); e.pg.wait_for_timeout(300)
    e.pg.locator('#pay-link-input').fill('https://evil.com/x'); ck(f'{l}{w} P3 hostile PayPal link rejected (Save disabled)',e.pg.locator('button.btn-primary.mt-4').is_disabled())
    e.pg.locator('#pay-link-input').fill('juanp'); ck(f'{l}{w} P3 paypal.me name accepted',not e.pg.locator('button.btn-primary.mt-4').is_disabled())
def events_payout(e,l,w): ck(f'{l}{w} P4 events payout unchanged: no PayPal/Wise/Nequi add buttons',adds(e)==[],adds(e))
def saved(e,l,w):
    b=body(e); ck(f'{l}{w} P5 saved PayPal shows name + Remove',('PayPal' in b) and e.pg.locator('button:has-text("Remove"),button:has-text("Quitar")').count()>=1,b[:500])
for l in ('en','es'):
    for w,dk in ((390,False),(320,True)):
        run2('/rides/payout',l,w,dk,ride_payout)
run2('/events/payout','en',390,False,events_payout)
run2('/rentals/payout','en',390,False,events_payout)
run2('/rides/payout','en',390,False,saved,pm=[{"id":"1","provider":"paypal","method_type":"paypal","handle":"https://paypal.me/juanp","alias":None,"is_primary":False,"created_at":"2026-12-01T00:00:00Z"}])
print('RESULT',sum(R),'/',len(R))
