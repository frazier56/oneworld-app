import asyncio,json
from playwright.async_api import async_playwright
async def main():
    out=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for lang in ('en-US','es-CO'):
            for scheme in ('light','dark'):
                for w in (320,390):
                    ctx=await b.new_context(viewport={'width':w,'height':760},locale=lang,color_scheme=scheme)
                    pg=await ctx.new_page()
                    await pg.route('**/*supabase*/**',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
                    await pg.route('**/auth.oneworldlabs.ai/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
                    res={}
                    for path in ('/uat','/rentals'):
                        await pg.goto('http://localhost:8931'+path,wait_until='domcontentloaded')
                        await pg.wait_for_timeout(6500)
                        txt=await pg.inner_text('body')
                        res[path]=('looking around as a guest' in txt) or ('mirando como invitado' in txt)
                        ov=await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                        res[path+'_overflow']=ov
                        if path=='/uat': await pg.screenshot(path=f'/tmp/uatt/s_{lang}_{scheme}_{w}.png')
                    out.append((lang,scheme,w,res))
                    await ctx.close()
        await b.close()
    for o in out: print(o)
    bad=[o for o in out if o[3]['/uat'] or o[3]['/uat_overflow']]
    print('uat banner shown or overflow:',len(bad),'of',len(out))
    print('rentals banner still shows:',sum(1 for o in out if o[3]['/rentals']),'of',len(out))
asyncio.run(main())
