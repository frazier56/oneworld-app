import asyncio
src=open('sweep.py').read().split("async def run")[0]
exec(src)
async def t():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        for lang in("co","en"):
          for w in(320,390):
            ctx=await b.new_context(viewport={"width":w,"height":700})
            await ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('oneworld-lang','%s');sessionStorage.setItem('ow:autoreload-build','NEWBUILD')"%(json.dumps(json.dumps(SESS)),lang))
            pg=await ctx.new_page()
            await pg.route("**/auth.oneworldlabs.ai/**",handler)
            await pg.route("**/app-version.json*",lambda rt:rt.fulfill(status=200,content_type="application/json",body='{"buildId":"NEWBUILD"}'))
            await pg.goto("http://localhost:8765/rides/request?to=d1,d2");await pg.wait_for_timeout(17500)
            on=await pg.evaluate("document.documentElement.dataset.owUpdate||'none'")
            await pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)");await pg.wait_for_timeout(600)
            r=await pg.evaluate("""()=>{const bn=document.querySelector('[data-ow-nudge=update]');if(!bn)return null;const br=bn.getBoundingClientRect();const btns=[...document.querySelectorAll('button')].filter(x=>/Send to|Enviar a/.test(x.textContent));const s=btns[0]?btns[0].getBoundingClientRect():null;return {banner:[br.top,br.bottom],send:s?[s.top,s.bottom]:null,pad:document.body.style.paddingBottom}}""")
            print(lang,w,"banner:",on,r)
            await pg.screenshot(path=f"/tmp/d2bwork/shots/banner_{lang}_{w}.png")
            await ctx.close()
        await b.close()
asyncio.run(t())
