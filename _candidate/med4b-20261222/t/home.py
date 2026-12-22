from m import *
R=[]
def ok(c,m): R.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
B=lambda pg,k: pg.locator(f'[data-ow="{k}"]')
NM=re.compile("Open full screen|Abrir en pantalla")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    c,pg=await make(b,old=BASE,idn="agent");await go(pg,"/rentals/profile",5000);await pg.get_by_role("button",name=NM).first.click();await pg.wait_for_timeout(1700);print("BEFORE OneHome archive",await B(pg,"post-archive").count(),"delete",await pg.locator('[data-ow="media-root"] button[aria-label="Delete"]').count());await c.close()
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True)):
      T=f"home_{loc[:2]}{w}";c,pg=await make(b,idn="agent",loc=loc,w=w,h=h,dark=dark);await go(pg,"/rentals/profile",5000)
      ph=pg.get_by_role("button",name=NM);n=await ph.count();await ph.first.click();await pg.wait_for_timeout(1700)
      ok(await B(pg,"post-archive").count()==1 and await B(pg,"viewer-delete").count()==1 and await B(pg,"post-feed").count()==1,f"{T} controls present, {n} tiles")
      await pg.screenshot(path=S+T+"_view.png");await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);ok(await B(pg,"post-restore").count()==1,T+" archived, viewer stays")
      await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await pg.wait_for_timeout(1700);ok(await pg.get_by_role("button",name=NM).count()==n-(1 if n<6 else 0),T+" tile gone")
      await pg.get_by_role("tab",name=re.compile("^(Archive|Archivo)")).click();await pg.wait_for_timeout(1800);ok(await B(pg,"post-tile").count()==2,T+" Archive tab lists 2");await pg.screenshot(path=S+T+"_archive.png")
      await B(pg,"post-tile").first.locator("button").click();await pg.wait_for_timeout(1700);await B(pg,"post-restore").click();await B(pg,"restore-private").click();await pg.wait_for_timeout(1700);await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await B(pg,"archive-back").click();await pg.wait_for_timeout(1500);ok(await pg.get_by_role("button",name=NM).count()>=min(n,6),T+" restored tile returns")
      await go(pg,"/rentals/settings",4000);await B(pg,"settings-archive").click();await pg.wait_for_timeout(5000);ok(await B(pg,"archive-title").count()==1,T+" Settings row opens Archive "+pg.url);ok(not pg.errs,T+" no errors "+str(pg.errs));await c.close()
    await b.close();print(sum(R),"of",len(R))
asyncio.run(main())
