from hm import *
ON={"city":"Medellín","online":True,"away_until":None,"auto_off_at":None}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def t(n,st,path,**k):
      c,pg=await mk(b,st,**k);await go(pg,path,2500);print(n,pg.url,pg.errs);await pg.add_style_tag(content="#owal-ask,.owal-card{display:none!important}");await pg.screenshot(path=SH+n+".png",full_page=False);await pg.screenshot(path=SH+n+"_f.png",full_page=True);await c.close()
    await t("a",S(),"/rides");await t("b",S(rides=[ride(2,True,"booked",h=1)]),"/rides/drivers");await t("b0",S(),"/rides/drivers")
    await t("c",S(car={**CAR,"verified_at":iso(-99)},pres=dict(ON),rides=[ride(1,False,h=2)],state={"11111111-1111-4111-8111-%012d"%1:"sent"}),"/rides/vehicle")
    await t("c0",S(),"/rides/vehicle",dark=True,loc="es-CO")
asyncio.run(main())
