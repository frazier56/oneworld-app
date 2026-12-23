from hm import *
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();VC={**CAR,"verified_at":iso(-99)};ON={"city":"Medellín","online":True,"away_until":None,"auto_off_at":None}
    for loc,w,h,dark in(("en-US",360,640,False),("es-CO",320,640,True),("es-CO",412,915,False)):
      for k,u,st in(("A","/rides",S()),("B","/rides/drivers",S(rides=[ride(2,True,"booked",h=1)])),("C","/rides/vehicle",S(car=VC,pres=dict(ON)))):
        import h as HM
        c,pg=await mk(b,st,loc=loc,w=w,h=h,dark=dark,init=CAP%"24")
        await go(pg,u,2500);await pg.add_style_tag(content=":root{--ow-sat:40px!important;--ow-sab:48px!important}")
        await pg.wait_for_timeout(400);await pg.screenshot(path=SH+f"bar_{k}_{w}.png");await pg.evaluate("scrollTo(0,1e6)");await pg.wait_for_timeout(500)
        g=await pg.evaluate("""()=>{const q=[...document.querySelectorAll('#root main a,#root main button')].filter(e=>e.offsetParent&&!e.closest('[inert]')).pop(),n=[...document.querySelectorAll('nav')].filter(e=>getComputedStyle(e).position=='fixed'||getComputedStyle(e.parentElement).position=='fixed').pop();const r=q.getBoundingClientRect(),t=n?n.getBoundingClientRect().top:innerHeight;return[q.innerText.slice(0,30),r.bottom,t,innerHeight]}""")
        ok(f"bars {k} {w}: last control clears the tab bar",g[1]<=g[2]+1,g);ok(f"bars {k} {w}: no errors",not pg.errs,pg.errs);await c.close()
    # Yes/No plain
    for loc,dark in(("en-US",False),("es-CO",True)):
      c,pg=await mk(b,S(),loc=loc,w=360,h=800,dark=dark);await go(pg,"/rides/vehicle",2500);y=pg.locator('[data-ow="ride-hist-yes"]').first
      ok("yes/no there",await y.count()==1)
      if await y.count():
        await y.scroll_into_view_if_needed();g=await y.evaluate("e=>[getComputedStyle(e).borderTopWidth,getComputedStyle(e).backgroundColor,e.getBoundingClientRect().left,e.parentElement.getBoundingClientRect().left,e.offsetHeight]");ok(f"yes/no {loc}: no border, left",g[0]=="0px" and abs(g[2]-g[3])<1 and g[4]>=44,g);await pg.screenshot(path=SH+f"yn_{loc}.png")
      await c.close()
    await b.close();done()
asyncio.run(main())
