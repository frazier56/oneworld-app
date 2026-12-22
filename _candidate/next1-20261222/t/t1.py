from n import *
import re
P=lambda pg:re.sub(r"https://[^/]+","",pg.url)
async def nx(pg): await N(pg,"next-go").click();await pg.wait_for_timeout(420)
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  # ---- real end of sign-up, then the whole walk
  for loc,cat,item,k in(("en-US","rides","drive","drive"),("es-CO","events","listevent","listevent")):
    c,pg=await ctx(br,APP,loc=loc,native=None,complete=False,prof={"location":None})
    await ready(pg);await pg.wait_for_timeout(800)
    l=pg.locator('.ow-onboarding input[type=text]:visible').first;await l.fill("Medellín")
    for x in await pg.locator('.ow-onboarding input[type=checkbox]').all(): await x.check(force=True)
    await pg.locator('.ow-onboarding .btn-primary').last.click();await pg.wait_for_timeout(1500)
    r=await rec(pg);ok(k+": sign-up done puts only the mark",r and r["st"]=="new" and await st(pg) is None,r)
    for _ in range(12):
      x=pg.locator('[data-ow="start"] .btn-ghost')
      if await x.count(): await x.first.click()
      await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(900)
    print("   intent",[x for x in await pg.locator('.ow-onboarding [data-ow]').evaluate_all("e=>e.map(x=>x.dataset.ow)")][:14])
    for w in(cat,item):
      x=pg.locator(f'[data-ow$="-{w}"]')
      if await x.count(): await x.first.click();await pg.wait_for_timeout(500)
    print("   tiles",[x for x in await pg.locator('.ow-onboarding [data-ow]').evaluate_all("e=>e.map(x=>x.dataset.ow)")][:14])
    if await st(pg) is None: 
      b_=pg.locator('.ow-onboarding .btn-primary:visible').last
      if await b_.count(): await b_.click()
    try: await N(pg,"next").wait_for(timeout=9000)
    except Exception: await pg.screenshot(path=SH+"dbg.png")
    ok(k+": shows after the choice",await st(pg)=="seen" and (await N(pg,"next").get_attribute("data-k"))==k,(await st(pg),P(pg)))
    await pg.wait_for_timeout(700);seq=[]
    for _ in range(7):
      seq.append(await st(pg))
      if seq[-1]=="role":break
      await nx(pg)
    ok(k+": order, notifications left out (just asked or blocked)",seq in(["seen","all","score","qr","role"],["seen","notif","all","score","qr","role"]),seq);print("   seq",seq)
    await N(pg,"next-main").click();await pg.wait_for_timeout(2500);s=await sup(pg)
    ok(k+": main opens the creation page",("/rides/vehicle" if k=="drive" else "/events") in P(pg) and s and s["step"]=="flow" and s["sel"][0]==k,(P(pg),s))
    ok(k+": done",(await rec(pg))["st"]=="done");await pg.goto(U+"/");await pg.wait_for_timeout(2500);ok(k+": never again",await st(pg) is None);ok("no errors",not pg.errs,pg.errs);await c.close()
  # ---- roles
  exp={"reagent":"/rentals/list","grow":"/business/services","job":"/feed/post","findevent":"/events","findprop":"/rentals","other":"/feed","ride":"/rides/request","hire":"/job","agent":"/agent/partner","score":"/onescore","social":"/match",None:"/feed"}
  for k,to in exp.items():
    c,pg=await seed(br,k=k,s="role",rec={"n":False});await up(pg);t=(await N(pg,"next-main").inner_text(),await N(pg,"next-profile").inner_text());await N(pg,"next-main").click();await pg.wait_for_timeout(1700)
    s=await sup(pg);mk=k in("reagent","hire");ok(f"role {k}: {t[0]!r} -> {to}",P(pg).startswith(to) and t[1]=="See my profile" and ((s or {}).get("step")=="flow")==mk and (mk or not s),(P(pg),s));await c.close()
  for k in("drive","findevent"):
    c,pg=await seed(br,k=k,s="role",rec={"n":False});await up(pg);await N(pg,"next-profile").click();await pg.wait_for_timeout(1700);s=await sup(pg);ok(f"profile {k}",P(pg).startswith("/profile") and bool(s)==(k=="drive"),(P(pg),s));await c.close()
  c,pg=await seed(br,k="reagent",s="role",rec={"n":False,"sd":"sale"});await up(pg);await N(pg,"next-main").click();await pg.wait_for_timeout(1700);ok("agent, for sale",P(pg).startswith("/sales/list") and (await sup(pg))["side"]=="sale",P(pg));await c.close()
  c,pg=await seed(br,k="findevent",R=["ride"],s="role",rec={"n":False});await up(pg);await N(pg,"next-main").click();await pg.wait_for_timeout(1700);s=await sup(pg);ok("second choice kept",s and s["step"]=="setupNext" and s["sel"]==["ride"],s);await c.close()
  # ---- skip, back, swipe, double tap, reload, resume
  c,pg=await seed(br);await up(pg);await N(pg,"next-skip").click();await pg.wait_for_timeout(450);ok("skip goes to the last screen",await st(pg)=="role")
  await N(pg,"next-prev").click();await pg.wait_for_timeout(450);ok("back",await st(pg)=="qr")
  await pg.evaluate("history.back()");await pg.wait_for_timeout(600);ok("phone back = one screen",await st(pg)=="score" and P(pg)=="/",(await st(pg),P(pg)))
  await pg.reload();await N(pg,"next").wait_for();await pg.wait_for_timeout(700);ok("reload resumes",await st(pg)=="score")
  await N(pg,"next-go").dblclick();await pg.wait_for_timeout(600);ok("double tap moves one",await st(pg)=="qr",await st(pg))
  await N(pg,"next-go").dblclick();await pg.wait_for_timeout(1200);ok("double tap never fires the last button",await st(pg)=="role" and P(pg)=="/",P(pg))
  sw="(d)=>{const e=document.querySelector('.owx-tx'),t=x=>new Touch({identifier:1,target:e,clientX:x,clientY:300});e.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[t(200)],changedTouches:[t(200)]}));e.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[t(200+d)]}))}"
  await pg.evaluate(sw,120);await pg.wait_for_timeout(500);a_=await st(pg);await pg.evaluate(sw,-120);await pg.wait_for_timeout(500);ok("swipe both ways",(a_,await st(pg))==("qr","role"),(a_,await st(pg)))
  await N(pg,"next-skip").click();await pg.wait_for_timeout(1800);ok("skip on the last closes",(await rec(pg))["st"]=="done" and not await sup(pg) and await st(pg) is None,(P(pg),await sup(pg)));await c.close()
  # ---- actions return to the next screen
  c,pg=await seed(br);await up(pg);await N(pg,"next-act").click();await pg.wait_for_timeout(2500);ok("add a post opens the composer",P(pg).startswith("/feed/post?mode=photo") and await st(pg) is None and await N(pg,"next-back").count()==1,P(pg));await pg.screenshot(path=SH+"pill1.png")
  await pg.evaluate("history.pushState({},'','/feed');dispatchEvent(new PopStateEvent('popstate',{state:{}}))");await pg.wait_for_timeout(2500);ok("after posting: next screen",await st(pg)=="notif",(await st(pg),P(pg)))
  await nx(pg);await nx(pg);await N(pg,"next-act").click();await pg.wait_for_timeout(2500);ok("connect opens",P(pg).startswith("/onescore/connect") and await st(pg) is None,P(pg));await pg.screenshot(path=SH+"pill2.png")
  await pg.reload();await pg.wait_for_timeout(2500);await N(pg,"next-back").click();await pg.wait_for_timeout(2500);ok("return button: next screen",await st(pg)=="qr",await st(pg));await c.close()
  c,pg=await seed(br);await up(pg);await N(pg,"next-act").click();await pg.wait_for_timeout(2500);await pg.go_back();await pg.wait_for_timeout(3000);ok("browser back from the composer: next screen",await st(pg)=="notif",(await st(pg),P(pg)));await c.close()
  # ---- notifications
  c,pg=await seed(br,perm="granted");await up(pg);await nx(pg);ok("already on: skipped",await st(pg)=="all",await st(pg));await c.close()
  c,pg=await seed(br,init="localStorage.setItem('ow.push-asked',String(Date.now()));");await up(pg);await nx(pg);ok("just asked: skipped",await st(pg)=="all",await st(pg));await c.close()
  c,pg=await seed(br,s="notif");await up(pg);await N(pg,"next-act").dblclick();await pg.wait_for_timeout(700);await pg.screenshot(path=SH+"on.png");await pg.wait_for_timeout(1300);ok("ask: on, then moves on, asked once",await st(pg)=="all" and await pg.evaluate("__asked")==1,(await st(pg),await pg.evaluate("window.__asked")));await c.close()
  c,pg=await seed(br,s="notif",init="window.__ans='denied';");await up(pg);await N(pg,"next-act").click();await pg.wait_for_timeout(900);m_=await pg.locator(".owx-msg").inner_text();await nx(pg);ok("said no: told plainly, Next works","blocked" in m_ and await st(pg)=="all",m_);await c.close()
  # ---- faults
  c,pg=await seed(br)
  async def f5(r): await r.fulfill(status=503,body="{}") if "/rest/v1/" in r.request.url else await r.fallback()
  await c.route("**/*",f5);await up(pg);
  for _ in range(5): await nx(pg)
  ok("503 everywhere: all screens still work",await st(pg)=="role" and not pg.errs,(await st(pg),pg.errs));await c.close()
  c,pg=await seed(br,k="drive")
  async def f6(r): await r.abort() if "OwNext-next1" in r.request.url else await r.fallback()
  await c.route("**/*",f6);await pg.goto(U+"/",wait_until="domcontentloaded");await pg.wait_for_timeout(6500);ok("screens can't load: goes on as before",P(pg).startswith("/rides/vehicle") and (await rec(pg))["st"]=="done",P(pg));await c.close()
  # ---- who never sees it
  c,pg=await ctx(br,APP,native=None);await pg.goto(U+"/");await pg.wait_for_timeout(3500);q=await pg.evaluate("performance.getEntriesByType('resource').some(e=>/next1/.test(e.name))");ok("existing member: nothing, no download",await st(pg) is None and not q and await rec(pg) is None);await c.close()
  c,pg=await ctx(br,APP,native=None,setup={"step":"intent","sel":["findevent"]});await ready(pg);await pg.wait_for_timeout(800);x=pg.locator('.ow-onboarding .btn-primary:visible').last;await x.click();await pg.wait_for_timeout(3000);ok("older unfinished sign-up: goes where it went",P(pg).startswith("/events") and await st(pg) is None,P(pg));await c.close()
  c,pg=await seed(br);await pg.goto(U+"/rides/r/abc",wait_until="domcontentloaded");await pg.wait_for_timeout(3500);ok("a tapped link is not covered",await st(pg) is None);await c.close()
  c,pg=await seed(br,native="24",dark=True,w=320,h=640);await pg.emulate_media(reduced_motion="reduce");await up(pg);z=await pg.evaluate("[innerHeight-document.querySelector('[data-ow=next-go]').getBoundingClientRect().bottom,getComputedStyle(document.querySelector('.owx-pg')).animationName,Math.min(...[...document.querySelectorAll('.owx button')].map(b=>b.getBoundingClientRect().height))]");ok("Android buttons clear, 44 px targets",z[0]>=48 and z[2]>=44,z);await c.close()
  await br.close();done()
asyncio.run(main())
