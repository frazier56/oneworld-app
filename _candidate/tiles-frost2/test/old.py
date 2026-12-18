from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(); pg.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
    for f in ('WorldFeed-PUDt8xLx.js','WorldFeed-TfFrost2.js'):
        print(f,pg.evaluate("f=>import('/'+f).then(m=>Object.keys(m).length+' exports').catch(e=>'FAIL '+e)",f))
    b.close()
