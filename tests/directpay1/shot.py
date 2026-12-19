import sys; sys.path.insert(0,'/home/claude/dp1/tests/directpay1')
from t_dp1 import *
def sh(e,l,w):
    e.pg.screenshot(path=f'/tmp/dp1_{sys.argv[1]}_{l}{w}{"d" if e.dark else "l"}.png',full_page=True)
    print(body(e)[:900])
which=sys.argv[1]
with sync_playwright() as p:
    e=RE(ROOT,lang=sys.argv[2],w=int(sys.argv[3]),dark=sys.argv[4]=='d',page='/rides/r/'+RID,role=('rider' if which=='r' else 'driver'),methods=ALL); e.start(p); sh(e,sys.argv[2],int(sys.argv[3])); e.stop()
