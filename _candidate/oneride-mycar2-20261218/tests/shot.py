from playwright.sync_api import sync_playwright
cases=[('car','en','light',390,'pending=1&open=1'),('car','es','dark',320,'pending=1'),('car','es','dark',320,'open=1'),('admin','en','light',390,'open=1&fail=1'),('admin','es','dark',320,'open=1&fail=1'),('admin','en','dark',390,'open=1')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    for i,(v,l,m,w,x) in enumerate(cases):
        pg=b.new_page(viewport={'width':w,'height':900})
        pg.goto(f'file:///tmp/mycar2t/page.html?view={v}&lang={l}&mode={m}&{x}');pg.wait_for_timeout(1200)
        ov=pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth')
        pg.screenshot(path=f'/tmp/mycar2t/shots/{v}_{l}_{m}_{w}_{i}.png',full_page=True);print(v,l,m,w,x,'overflowX=',ov)
    b.close()
