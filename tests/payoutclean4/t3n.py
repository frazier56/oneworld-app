import sys
sys.path.insert(0,'/home/claude/pc3/t')
from lib import *
ROOT='/home/claude/pc3b'
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
for lang in ['en','es']:
  for daily in [True,False]:
    with sync_playwright() as p:
        e=Env(ROOT,lang=lang,over='/home/claude/pc4t/over_active_new',vals={UA:daily,UB:False}); e.read_fail=1; e.start(p)
        try:
            helper=lambda: e.pg.locator('[data-ow="payout-helper"]').first.inner_text()
            lab=lambda: e.sw().first.get_attribute('aria-label')
            inactive='Your choice is saved for when automatic payouts start.' if lang=='en' else 'Su elección se guarda para cuando comiencen los pagos automáticos.'
            ck(f'{lang} active-flag unconfirmed: helper uses inactive copy',helper()==inactive,helper())
            ck(f'{lang} active-flag unconfirmed: accessible name neutral',lab() in('Payout preference','Preferencia de pago'),lab())
            ck(f'{lang} active-flag unconfirmed: no schedule line',not any(x in e.status() for x in ['5 AM','5 a. m.','Paid after','Se paga']),e.status())
            e.pg.locator('[data-ow="payout-pref-retry-read"]').click(); e.pg.wait_for_timeout(1500)
            ck(f'{lang} active-flag confirmed: helper uses active copy',helper()!=inactive,helper())
            ck(f'{lang} active-flag confirmed: accessible name active',lab() in('Get paid once a day','Recibir un pago al día'),lab())
            ck(f'{lang} active-flag confirmed: schedule line matches stored value '+str(daily),(('5 AM' in e.status() or '5 a. m.' in e.status())==daily),e.status())
        finally: e.stop()
print('TOTAL',len(R),'PASS',sum(R))
