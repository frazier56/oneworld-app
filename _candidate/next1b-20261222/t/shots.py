from n import *
from PIL import Image
STEPS=["seen","notif","all","score","qr","role"]
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  sets=[("en",dict(loc="en-US",w=390,h=844)),("es",dict(loc="es-CO",w=390,h=844,dark=True))]
  if len(sys.argv)>1: sets=[("s320",dict(loc="es-CO",w=320,h=640,native="24")),("w412",dict(loc="en-US",w=412,h=915,dark=True,native="24"))]
  for n,o in sets:
    ims=[]
    for s in STEPS:
      c,pg=await seed(br,k="listevent" if n in("en","s320") else "drive",s=s,rec={"n":True},**o);await up(pg);await pg.wait_for_timeout(900)
      f=SH+f"{n}_{s}.png";await pg.screenshot(path=f);ims.append(Image.open(f).convert("RGB"));print(n,s,await st(pg),pg.errs,await pg.evaluate("(()=>{const t=document.querySelector('.owx-tx'),h=document.querySelector('.owx-hero').getBoundingClientRect(),f=document.querySelector('.owx-ft').getBoundingClientRect();return [Math.round(h.height),Math.round(innerHeight-f.bottom),[...document.querySelectorAll('.owx *')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline'&&!e.closest('.owx-hero')).length]})()"));await c.close()
    W=Image.new("RGB",(sum(i.width+16 for i in ims),ims[0].height),"#888");x=0
    for i in ims: W.paste(i,(x,0));x+=i.width+16
    W.save(SH+n+".png")
  await br.close()
asyncio.run(main())
