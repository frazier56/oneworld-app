import asyncio,json,sys
from playwright.async_api import async_playwright
res=[];shots=[]
def ck(n,c):
    res.append((n,bool(c)));print(("PASS " if c else "FAIL ")+n)
async def setup(b,w,lang,dark,S):
    ctx=await b.new_context(viewport={'width':w,'height':900},device_scale_factor=2)
    pg=await ctx.new_page()
    await pg.goto('file:///tmp/drvhist/work/h/page.html')
    await pg.evaluate("s=>Object.assign(window.__S,s)",S)
    if dark: await pg.evaluate("document.documentElement.classList.add('dark');document.body.style.background='#0B0F1A'")
    else: await pg.evaluate("document.body.style.background='#FAFAF8'")
    await pg.evaluate("l=>window.mount(l)",lang)
    return ctx,pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        state={'proofs':[{'platform':'didi','status':'pending_review','reason_code':'ai_not_configured','created_at':'2026-12-18'},{'platform':'rappi','status':'rejected','reason_code':'same_screen','created_at':'2026-12-17'},{'platform':'uber','status':'verified','created_at':'2026-12-16'}],'plats':[{'platform':'uber','rating':4.93,'trips':1204,'member_since':'2021-03-01','status':'verified'}],'since':'2019-05-02'}
        for w in (390,320):
          for lang in ('en','es'):
            for dark in (False,True):
              ctx,pg=await setup(b,w,lang,dark,state)
              await pg.wait_for_selector('[data-ow=ride-driver-extras]')
              await pg.click('[data-ow=proof-open-indrive]')
              n=f"shot_{w}_{lang}_{'dark' if dark else 'light'}.png"
              await pg.screenshot(path=n,full_page=True);shots.append(n)
              if w==390 and lang=='en' and not dark:
                  ck('no number/rating/trips typed inputs',await pg.locator('input[type=number],input[type=text]').count()==0)
                  ck('uber shows verified extracted facts','4.93' in await pg.inner_text('[data-ow=platform-uber-facts]') and '1,204' in await pg.inner_text('[data-ow=platform-uber-facts]'))
                  ck('didi shows In review',await pg.get_attribute('[data-ow=platform-didi]','data-state')=='pending')
                  ck('rappi rejected shows reason',await pg.get_attribute('[data-ow=platform-rappi]','data-state')=='rejected' and 'same screen' in (await pg.inner_text('[data-ow=platform-rappi]')))
                  ck('title Driving history',"Driving history" in await pg.inner_text('[data-ow=ride-driver-extras]'))
                  ck('pending platform has no send form',await pg.locator('[data-ow=proof-open-didi]').count()==0)
              if lang=='es' and w==390 and not dark:
                  tx=await pg.inner_text('[data-ow=ride-driver-extras]')
                  ck('es title + verified label','Historial de manejo' in tx and 'Verificado' in tx and 'En revisión' in tx)
              if w==320:
                  ov=await pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
                  ck(f'no horizontal overflow 320 {lang} {dark}',ov)
              await ctx.close()
        # delayed read
        ctx,pg=await setup(b,390,'en',False,{'delay':800,'since':'2020-01-01'})
        await pg.wait_for_timeout(200)
        ck('late read: nothing shown before load',await pg.locator('[data-ow=ride-driver-extras]').count()==0)
        await pg.wait_for_selector('[data-ow=ride-driver-extras]');ck('late read: shows after',True);await ctx.close()
        # failed read then retry
        ctx,pg=await setup(b,390,'en',False,{'fail':1})
        await pg.wait_for_selector('[data-ow=driver-extras-retry]')
        ck('failed read: error + no save/inputs',await pg.locator('input').count()==0 and await pg.locator('[data-ow=driver-extras-save]').count()==0)
        await pg.evaluate("window.__S.fail=0");await pg.click('[data-ow=driver-extras-retry]')
        await pg.wait_for_selector('[data-ow=driving-since]');ck('retry recovers',True);await ctx.close()
        # date save
        ctx,pg=await setup(b,390,'en',False,{'since':'2020-01-01'})
        await pg.wait_for_selector('[data-ow=driving-since]')
        ck('no save button before change',await pg.locator('[data-ow=driver-extras-save]').count()==0)
        await pg.fill('[data-ow=driving-since]','2018-06-01')
        await pg.click('[data-ow=driver-extras-save]');await pg.wait_for_timeout(300)
        calls=await pg.evaluate("window.__S.calls")
        rp=[c for c in calls if c[0]=='rpc']
        ck('date save: one rpc, empty upsert & remove',len(rp)==1 and rp[0][2]['p_upsert']==[] and rp[0][2]['p_remove']==[] and rp[0][2]['p_since']=='2018-06-01')
        await ctx.close()
        # upload + double tap
        async def up(pg,k):
            await pg.click(f'[data-ow=proof-open-{k}]')
            await pg.set_input_files(f'[data-ow=proof-file-a-{k}]','a.png');await pg.set_input_files(f'[data-ow=proof-file-r-{k}]','a.png')
        ctx,pg=await setup(b,390,'en',False,{})
        await pg.wait_for_selector('[data-ow=platform-uber]');await up(pg,'uber')
        await pg.evaluate("()=>{const b=document.querySelector('[data-ow=proof-send-uber]');b.click();b.click();b.click()}")
        await pg.wait_for_timeout(1500)
        calls=await pg.evaluate("window.__S.calls");fn=[c for c in calls if c[0]=='fn']
        ck('triple tap: one function call',len(fn)==1)
        ck('function body only platform+2 paths (no typed numbers)',set(fn[0][2].keys())=={'platform','account_path','rating_path'} and fn[0][2]['account_path'].startswith('u1/uber/'))
        ck('two uploads',await pg.evaluate("window.__S.uploads")==2)
        await ctx.close()
        # 409
        ctx,pg=await setup(b,390,'en',False,{'invoke':'409'})
        await pg.wait_for_selector('[data-ow=platform-uber]');await up(pg,'uber');await pg.click('[data-ow=proof-send-uber]');await pg.wait_for_timeout(1000)
        ck('409 shows already checking, keeps form',"already checking" in await pg.inner_text('[data-ow=platform-uber]'));await ctx.close()
        # lost response
        ctx,pg=await setup(b,390,'es',False,{'invoke':'net'})
        await pg.wait_for_selector('[data-ow=platform-uber]');await up(pg,'uber');await pg.click('[data-ow=proof-send-uber]');await pg.wait_for_timeout(1000)
        tx=await pg.inner_text('[data-ow=platform-uber]')
        ck('lost response: es message + status re-read',"estado" in tx.lower());await ctx.close()
        # send disabled until both files
        ctx,pg=await setup(b,390,'en',False,{})
        await pg.wait_for_selector('[data-ow=platform-uber]');await pg.click('[data-ow=proof-open-uber]')
        ck('send disabled with no files',await pg.is_disabled('[data-ow=proof-send-uber]'))
        await pg.set_input_files('[data-ow=proof-file-a-uber]','a.png')
        ck('send disabled with one file',await pg.is_disabled('[data-ow=proof-send-uber]'));await ctx.close()
        await b.close()
    f=sum(1 for _,c in res if not c);print(f"{len(res)-f} passed, {f} failed")
asyncio.run(main())
