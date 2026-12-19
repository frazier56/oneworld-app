import sys
from pdlib import *
rev=sys.argv[1]; page=sys.argv[2]
with sync_playwright() as pw:
    e=P(rev); e.start(pw,page,clock=(len(sys.argv)<4))
    e.pg.wait_for_timeout(3000)
    print(e.pg.url); print(e.errs[:3]); print(e.pg.inner_text('body')[:600])
    print([c[0] for c in e.calls])
    e.stop()
