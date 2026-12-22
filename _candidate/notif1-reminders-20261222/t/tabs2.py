from m import *
ck=lambda pg:pg.evaluate("JSON.parse(localStorage.getItem('ow.notif-nudge.clock')||'null')")
# Playwright has ONE clock per browser context: each run_for moves both tabs, so one step below is 10 seconds of use in both tabs at once
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c,pg=await make(b);await go(pg,"/jobs");await run(pg,12)
    await pg.locator(B).get_by_role("button",name="Not now").click();p2=await c.new_page();await p2.clock.install(time=await pg.evaluate("Date.now()")/1000);await p2.goto("https://app.oneworldlabs.ai/events",wait_until="domcontentloaded")
    for _ in range(8): await pg.clock.run_for(300);await p2.clock.run_for(300);await asyncio.sleep(.25)
    s0=(await ck(pg))["a"]
    async def step(n):
      for _ in range(n): await pg.clock.run_for(5000);await asyncio.sleep(.15);await p2.clock.run_for(5000);await asyncio.sleep(.15)
    await step(30);d=(await ck(pg))["a"]-s0;ok(270e3<=d<=330e3,f"two open tabs for 5 minutes count 5 minutes, not 10 ({d/1000:.0f} s)")
    m=0
    for _ in range(80):
      await step(1);m=max(m,await vis(pg)+await vis(p2))
    ok(m==1,f"at most one of the two tabs shows it ({m})")
asyncio.run(main())
