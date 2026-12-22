from n import *
import re
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  # work seeker through the real "what you do" screen
  c,pg=await ctx(br,APP,native=None,setup={"step":"setupMe","sel":["job"]},prof={"job_title":"Carpenter","bio":"I build and repair wooden furniture in Medellin."},init="if(!localStorage.getItem('ow-next:%s'))localStorage.setItem('ow-next:%s',JSON.stringify({st:'new',t:Date.now()}));"%(UID,UID))
  await ready(pg);await pg.wait_for_timeout(1500);await pg.locator('.ow-onboarding .btn-primary:visible').last.click()
  try: await N(pg,"next").wait_for(timeout=9000)
  except Exception: await pg.screenshot(path=SH+"dbg.png")
  r=await rec(pg);ok("job: shows after 'what you do'",await st(pg)=="seen" and r["k"]=="job",r)
  await pg.wait_for_timeout(600);await N(pg,"next-act").click();await pg.wait_for_timeout(2500);ok("composer reachable mid-setup","/feed/post" in pg.url and not await pg.locator(".ow-onboarding").count(),pg.url)
  await N(pg,"next-back").click();await pg.wait_for_timeout(2500);ok("back at next",await st(pg) in("notif","all"),await st(pg))
  await N(pg,"next-skip").click();await pg.wait_for_timeout(500);await N(pg,"next-main").click();await pg.wait_for_timeout(2000);ok("job main: composer, setup closed","/feed/post" in pg.url and not await sup(pg),(pg.url,await sup(pg)));await c.close()
  # ad skipped
  c,pg=await ctx(br,APP,native=None,setup={"step":"setupAd","sel":["grow"]},init="if(!localStorage.getItem('ow-next:%s'))localStorage.setItem('ow-next:%s',JSON.stringify({st:'new',t:Date.now()}));"%(UID,UID))
  await ready(pg);await pg.wait_for_timeout(1500);x=pg.locator('.ow-onboarding [data-ow*="skip"]:visible');print(await x.evaluate_all("e=>e.map(x=>x.dataset.ow)"));await x.last.click();await pg.wait_for_timeout(2500);ok("business, ad skipped: shows",await st(pg)=="seen" and (await rec(pg))["k"]=="grow",await rec(pg));await c.close()
  # agent picks sale
  c,pg=await ctx(br,APP,native=None,setup={"step":"setupSide","sel":["reagent"]},init="if(!localStorage.getItem('ow-next:%s'))localStorage.setItem('ow-next:%s',JSON.stringify({st:'new',t:Date.now()}));"%(UID,UID))
  await ready(pg);await pg.wait_for_timeout(1200);await N(pg,"side-sale").click();await pg.wait_for_timeout(2500);r=await rec(pg);ok("agent side kept",await st(pg)=="seen" and r.get("sd")=="sale",r);await c.close()
  # same QR address as the profile's own QR
  c,pg=await seed(br,k="drive",s="qr",rec={"n":False});await up(pg);a_=await N(pg,"next-qr").get_attribute("src");open(SH+"qr.txt","w").write(a_)
  await pg.evaluate("localStorage.removeItem('ow-next:%s');localStorage.removeItem('ow-setup:%s')"%(UID,UID));await pg.goto(U+"/profile");await pg.wait_for_timeout(3500);await N(pg,"my-qr-open").evaluate("e=>e.click()");await pg.wait_for_timeout(1500);print("   profile QR:",re.findall(r"app\.oneworldlabs\.ai/\S+",await N(pg,"my-qr-sheet").inner_text()));print("   mine:",await pg.evaluate("1"));await c.close()
  # one-switch off
  c,pg=await seed(br)
  src=open(APP+"/index-WguBc3sX.js").read();assert src.count("OW_NEXT=!0")==1
  async def off(r): await r.fulfill(status=200,content_type="application/javascript",body=src.replace("OW_NEXT=!0","OW_NEXT=!1")) if "index-WguBc3sX" in r.request.url else await r.fallback()
  await c.route("**/*",off);await pg.goto(U+"/");await pg.wait_for_timeout(3500);ok("switch off: nothing shows",await st(pg) is None and not pg.errs);await c.close()
  await br.close();done()
asyncio.run(main())
