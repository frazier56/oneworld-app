"""Screens of look A (bare) and B (light outline on text controls). env VA = bundle patched with look A."""
import asyncio as _a;_r=_a.run;_a.run=lambda c:c.close()
from med5 import *
from PIL import Image
VA=os.environ.get('VA','/home/claude/med5/va/index-WguBc3sX.js')
async def v():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for L,o in(("A",VA),("B",None)):
      fs=[]
      for loc,br in(("en-US",False),("es-CO",True)):
        c,pg=await mk5(b,old=o,loc=loc,bright=br,music=[0]);await go(pg,"/jobs/profile",4500);await tap(pg,0);f=S+f"variant_{L}_{loc[:2]}";await pg.screenshot(path=f+"1.png")
        await B(pg,"fill-screen").click();await pg.wait_for_timeout(400);await pg.screenshot(path=f+"2.png");await B(pg,"post-private").click();await pg.wait_for_timeout(700);await pg.screenshot(path=f+"3.png");fs+=[f+f"{i}.png" for i in(1,2,3)];await c.close()
      im=[Image.open(x).convert("RGB") for x in fs];im=[im[i] for i in(0,1,4,5)];s=Image.new("RGB",(4*390+36,844),"#777")
      for i,x in enumerate(im): s.paste(x,(i*402,0))
      s.save(S+f"VARIANT_{L}.png")
    await b.close()
_r(v())
