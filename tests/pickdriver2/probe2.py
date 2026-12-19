from pdlib import *
import sys
with sync_playwright() as pw:
    e=P(sys.argv[1]); e.start(pw,'/rides/request',clock=False)
    e.pg.clock.install(); e.pg.wait_for_timeout(500)
    e.pg.evaluate("window.__t=0;setInterval(()=>window.__t++,1000)")
    e.pg.clock.run_for(5000)
    print(e.pg.evaluate("window.__t"), e.pg.inner_text('body')[:200].replace('\n',' | '))
    e.stop()
