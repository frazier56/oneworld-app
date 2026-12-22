import sys,asyncio;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from m import *
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();bad=0
    for loc,dark in(("en-US",False),("es-CO",True)):
      c,pg=await make(b,loc=loc,w=390,h=844,dark=dark,native="24")
      for path in ("/","/profile","/events","/jobs","/rentals","/rides","/rides/vehicle/","/pay","/settings","/messages","/onescore","/agent"):
        n=len(pg.errs)
        try: await go(pg,path)
        except Exception as e: print("GOTO",path,str(e)[:120])
        t=await pg.evaluate("document.body.innerText.length");er=pg.errs[n:];bad+=(t<40 or bool(er));print(loc,path,"text",t,"errors",er[:2])
    print("BAD",bad)
asyncio.run(main())
