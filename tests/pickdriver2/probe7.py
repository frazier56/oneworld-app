from pdlib import *
with sync_playwright() as pw:
    e=P('HEAD'); e.start(pw,'/rides/map',clock=False)
    e.clock(); a=e.pg.evaluate("Date.now()"); e.pg.wait_for_timeout(2000); b=e.pg.evaluate("Date.now()")
    print(b-a)
    print(e.pg.inner_text('body')[:300].replace('\n',' | '), e.n('ride_driver_map_nearby'))
    e.stop()
