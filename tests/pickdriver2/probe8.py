from pdlib import *
with sync_playwright() as pw:
    e=P('HEAD'); e.country=('US','United States'); e.start(pw,'/rides',clock=False)
    e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(2500); seed_sel(e); e.pg.wait_for_timeout(600)
    i=e.pg.locator('input[aria-label=Pickup]').first; i.click(); i.fill('Carrera 43'); e.pg.wait_for_timeout(2500)
    print(e.pg.locator('[role=option]').all_inner_texts(), e.pg.evaluate("window.__gm"))
    print(e.pg.inner_text('body')[100:600].replace('\n',' | '))
    e.stop()
