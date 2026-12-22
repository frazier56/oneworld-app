from n import *
import cv2,base64,numpy as np
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for k in("drive","listevent","reagent","grow","job","agent","pay","social",None):
    c,pg=await seed(br,k=k,s="qr",rec={"n":False});await up(pg);b_=await N(pg,"next-qr").get_attribute("src");await c.close()
    u=cv2.QRCodeDetector().detectAndDecode(cv2.imdecode(np.frombuffer(base64.b64decode(b_.split(",")[1]),np.uint8),1))[0]
    c,pg=await ctx(br,APP,native=None,signed=False);await pg.goto(u);await pg.wait_for_timeout(3000);t=await pg.inner_text("body");ok(f"QR {k} opens a page signed out",u.endswith(UID) and "isn't here" not in t and "Ana Test" in t,(u,t[:200]));await c.close()
  await br.close();done()
asyncio.run(main())
