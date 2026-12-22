from n import *
from PIL import Image
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch();rows=[]
  for o in(dict(),dict(loc="es-CO",dark=True),dict(loc="es-CO",w=320,h=640,native="24")):
    c,pg=await seed(br,s="score",k="listevent",rec={"n":True},**o);await up(pg);ims=[]
    for t in(.09,.33,.53,.62,.70,1):
      await pg.evaluate("t=>{document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*9500});}",t);await pg.wait_for_timeout(120)
      # the counter follows the same clock
      await pg.evaluate("t=>{const b=t=>{if(t<=0)return 0;if(t>=1)return 1;let a=0,b=1;for(let i=0;i<22;i++){const k=(a+b)/2,q=1-k;3*q*q*k*.16+3*q*k*k*.3+k*k*k<t?a=k:b=k}const k=(a+b)/2,q=1-k;return 3*q*q*k+3*q*k*k+k*k*k},v=78*b((t-.64)/.2);document.querySelector('.owx-n').textContent=Math.floor(v+1e-6);document.querySelector('.owx-d').textContent='.'+Math.floor((v+1e-6)%1*10)}",t)
      f=SH+"z.png";await pg.screenshot(path=f);ims.append(Image.open(f).convert("RGB"))
    W=Image.new("RGB",(sum(i.width+12 for i in ims),ims[0].height),"#888");x=0
    for i in ims:W.paste(i,(x,0));x+=i.width+12
    rows.append(W);await c.close()
  rows[0].crop((0,0,rows[0].width,520)).save(SH+"b0.png");W=Image.new("RGB",(max(r.width for r in rows),sum(r.height+12 for r in rows)),"#888");y=0
  for r in rows:W.paste(r,(0,y));y+=r.height+12
  W.save(SH+"birth.png");await br.close()
asyncio.run(main())
