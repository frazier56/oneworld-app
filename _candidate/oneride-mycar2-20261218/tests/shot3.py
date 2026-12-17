from playwright.sync_api import sync_playwright
import itertools,json
sc=[('admin','held',['open']),('admin','imgfail',['open','wait']),('admin','imgfail',['open','wait','retry']),('admin','signfail',['open']),('admin','stale',['open','wait','approve']),('vehicle','pending',['fillsend'])]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    for (v,s,steps),l,m,w in itertools.product(sc,['en','es'],['light','dark'],[320,390]):
        pg=b.new_page(viewport={'width':w,'height':900})
        pg.goto(f'file:///tmp/mycar3t/page.html?view={v}&lang={l}&mode={m}&scen={s}');pg.wait_for_timeout(700)
        for st in steps:
            if st=='wait':pg.wait_for_timeout(500)
            else:pg.evaluate(f"window.__step('{st}')");pg.wait_for_timeout(900 if st!='fillsend' else 1500)
        ov=pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth')
        txt=pg.evaluate('document.body.innerText')
        name=f"{v}_{s}{'_retry' if 'retry' in steps else ''}_{l}_{m}_{w}"
        pg.screenshot(path=f'/tmp/mycar3t/shots/{name}.png',full_page=True)
        res.append((name,ov,txt))
        pg.close()
    b.close()
bad=[r[0] for r in res if r[1]];print('shots',len(res),'overflowX:',bad)
for n,_,t in res:
    if n.endswith('_en_light_390') or n.endswith('_es_dark_320'):
        import re
        k=[x for x in re.split(r'\n',t) if re.search(r'Usable|Usables|failed|falló|Loading|Cargando|Out of date|Desactualizado|Retry|Reintentar|sent your photos|Enviamos|Check again|Revisar|Approve is off|Aprobar está',x)]
        print(n,'|',' / '.join(k)[:260])
