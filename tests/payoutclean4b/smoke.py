import sys,re,json
sys.path.insert(0,'/home/claude/pc4t/s')
from lib import *
ROOT=sys.argv[1]
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
host=open(ROOT+'/index-WguBc3sX.js').read()
const=re.search(r'const u2="([^"]+)"',host).group(1); man=json.load(open(ROOT+'/app-version.json'))['buildId']
ck('host constant == manifest build ID',const==man,(const,man)); print('BUILD',man)
class S(Env):
    pass
def probe(e):
    e.loads=0; e.nav=[]
    e.pg.on('load',lambda *_:setattr(e,'loads',e.loads+1))
    e.pg.on('framenavigated',lambda f:e.nav.append(f.url) if f==e.pg.main_frame else None)
def banner(e): return e.pg.locator('[data-ow-nudge="update"]').count()
for lang in ['en','es']:
    L='EN' if lang=='en' else 'es-CO'
    # A same build: no reload/banner on own version, payout page + SavedPlaces ride request page
    for page in ['/events/payout','/rides/request']:
        with sync_playwright() as p:
            e=S(ROOT,lang=lang,page='/blank-x'); 
            e.page='/blank-x'
            try:
                e.start(p); probe(e); e.pg.goto('http://localhost:8765'+page); e.pg.wait_for_timeout(1500); e.loads=0; e.nav=[]; e.pg.evaluate('window.__sent=1')
                e.pg.wait_for_timeout(24000)
                ck(f'{L} same-build {page} no reload (document kept)',e.loads==0 and e.pg.evaluate('window.__sent')==1,(e.loads,e.nav))
                ck(f'{L} same-build {page} no update banner',banner(e)==0)
                ck(f'{L} same-build {page} no page errors',not e.errs,e.errs[:2])
                body=e.pg.inner_text('body')
                if page=='/events/payout': ck(f'{L} payout page renders switch',e.sw().count()>0,body[:120])
                else: ck(f'{L} ride request page renders (SavedPlaces route chunk loads)',len(body)>80 and 'isn\'t here' not in body and 'no está' not in body.lower(),body[:120])
            finally: e.stop()
    # B genuine update, clean page -> auto reload / banner
    with sync_playwright() as p:
        e=S(ROOT,lang=lang,page='/events/payout')
        try:
            e.start(p); probe(e)
            e.pg.route('**/app-version.json*',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({"buildId":"29991231000000-genuine-update","builtAt":"2999-12-31T00:00:00Z"})))
            e.pg.wait_for_timeout(26000)
            ck(f'{L} genuine update, clean page: reloaded or banner',e.loads>=1 or banner(e)>0,(e.loads,banner(e)))
        finally: e.stop()
    # C genuine update with dirty form: no reload, banner shown, text kept
    with sync_playwright() as p:
        e=S(ROOT,lang=lang,page='/events/payout',acct=False)
        try:
            e.start(p); probe(e)
            inp=e.pg.locator('[data-ow="local-payout-form"] input:visible').first
            ok=inp.count()>0
            ck(f'{L} dirty-form: payout form input exists',ok)
            if ok:
                inp.click(); inp.type('Mi nombre 123',delay=20); e.loads=0; e.nav=[]; e.pg.evaluate('window.__sent=1')
                e.pg.route('**/app-version.json*',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({"buildId":"29991231000000-genuine-update","builtAt":"2999-12-31T00:00:00Z"})))
                e.pg.wait_for_timeout(26000)
                ck(f'{L} dirty-form: no reload (document kept)',e.loads==0 and e.pg.evaluate('window.__sent')==1,(e.loads,e.nav))
                ck(f'{L} dirty-form: banner offered',banner(e)>0,banner(e))
                ck(f'{L} dirty-form: typed text kept',inp.input_value()=='Mi nombre 123',inp.input_value())
        finally: e.stop()
print('TOTAL',len(R),'PASS',sum(R))
