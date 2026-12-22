from n import *
S1="""(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^ow-(setup|next|claimed|welcome|ob|lk)|onboard|oneride-mode|fp-offer/.test(k))o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()"""
menu=lambda pg:pg.locator(".ow-reveal-menu:visible").first
async def opn(pg): await menu(pg).click();await N(pg,"menu-intro").wait_for(timeout=8000);await pg.wait_for_timeout(350)
async def ex(br,**k):
  c,pg=await ctx(br,APP,**{"native":None,**k});return c,pg
PERM="try{Object.defineProperty(Notification,'permission',{configurable:true,get:()=>window.__perm||'default'});Notification.requestPermission=async()=>{window.__asked=(window.__asked||0)+1;return window.__perm='granted'}}catch(e){}"
async def nx(pg): await N(pg,"next-go").click();await pg.wait_for_timeout(420)
async def quiet(pg):
  for _ in range(4):
    x=pg.locator('[aria-modal="true"]:not([data-ow="next"]) button:visible')
    if not await x.count(): return
    await pg.evaluate("document.querySelectorAll('[aria-labelledby=profile-nudge-title]').forEach(e=>e.remove())");await pg.wait_for_timeout(200)
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  # menu row, footer and sign-out, both languages, both widths, web and Android bars
  for loc,w,h,nat,dark in(("en-US",320,568,None,False),("es-CO",320,640,"24",True),("en-US",390,844,None,False),("es-CO",412,915,"24",False)):
    c,pg=await ex(br,loc=loc,w=w,h=h,native=nat,dark=dark);await pg.goto(U+"/onescore/connect");await pg.wait_for_timeout(3000);await quiet(pg);await opn(pg)
    r=await pg.evaluate("""(()=>{const n=document.querySelector('.ow-drawer-glass'),b=[...n.querySelectorAll('button')].pop(),r=b.getBoundingClientRect(),q=document.querySelector('[data-ow=menu-intro]'),z=q.querySelector('span');const h=document.elementFromPoint(r.x+20,r.y+r.height/2);return{bottom:innerHeight-r.bottom,hit:b.contains(h),row:q.innerText,cut:z.scrollWidth>z.clientWidth+1,h:q.offsetHeight,sib:q.previousElementSibling.offsetHeight,wide:n.scrollWidth>n.clientWidth+1,l:n.getBoundingClientRect().left}})()""")
    ok(f"menu {loc} {w} {'phone bars' if nat else 'web'}: row whole, sign-out reachable",r["hit"] and not r["cut"] and not r["wide"] and r["l"]>=0 and r["h"]==r["sib"] and r["bottom"]>=(48 if nat else 8) and r["row"]==("See the intro again" if loc=="en-US" else "Ver la intro otra vez"),r)
    await pg.screenshot(path=SH+f"menu_{loc}_{w}.png");await c.close()
  # replay, existing member: nothing changes, comes back to the page
  for app,ik,k,lab in(("oneride",{"driver":""},"drive","Open my driver profile"),("oneevent",{"event_host":""},"listevent","Create an event"),("onebusiness",{"business":""},"grow","List a service"),("onejob",{"professional":""},"job","Post what you do"),("onerental",{},"findprop","Explore near me"),(None,{},"look","Explore near me")):
    c,pg=await ex(br,prof={"signup_app":app,"identity_kinds":ik},init=PERM);await pg.goto(U+"/onescore/connect?x=1");await pg.wait_for_timeout(2800);await quiet(pg);a_=await pg.evaluate(S1);n0=len([x for x in pg.calls if x[0]!="GET"]);await opn(pg);await N(pg,"menu-intro").click();await N(pg,"next").wait_for(timeout=9000);await pg.wait_for_timeout(700)
    seq=[]
    for _ in range(6):
      seq.append(await st(pg));bk_=await N(pg,"next-prev").count()
      if seq[-1]!="seen" and not bk_: seq.append("NOBACK")
      if seq[-1]=="role":break
      await nx(pg)
    ok(f"replay {k}: six screens from the start",seq==["seen","notif","all","score","qr","role"],seq);ok(f"replay {k}: role now",(await N(pg,"next").get_attribute("data-k"))==k and await N(pg,"next-main").inner_text()==lab,(await N(pg,"next").get_attribute("data-k"),await N(pg,"next-main").inner_text()))
    await N(pg,"next-prev").click();await pg.wait_for_timeout(420);ok("back from the last",await st(pg)=="qr")
    await N(pg,"next-skip").click();await pg.wait_for_timeout(1500)
    w_=[x for x in pg.calls[n0:] if x[0]!="GET" and re.search("profile|onboard|claim|primary|setup",x[1])]
    ok(f"replay {k}: closes on the same page, nothing written, not asked",await st(pg) is None and pg.url==U+"/onescore/connect?x=1" and await pg.evaluate(S1)==a_ and not w_ and not await pg.evaluate("window.__asked") and not pg.errs and await N(pg,"next-note").count()==0,(pg.url,w_,pg.errs,await pg.evaluate(S1),a_));await c.close()
  # replay: phone back on the first screen closes; reload keeps place; action and return; main; permission only on tap
  c,pg=await ex(br,prof={"signup_app":"oneride","identity_kinds":{"driver":""}},init=PERM);await pg.goto(U+"/score" if 0 else U+"/profile");await pg.wait_for_timeout(3000);await quiet(pg);a_=await pg.evaluate(S1);pr=pg.url
  await opn(pg);await N(pg,"menu-intro").click();await N(pg,"next").wait_for();await pg.wait_for_timeout(600);await pg.evaluate("history.back()");await pg.wait_for_timeout(1200);ok("replay: phone back on the first screen closes",await st(pg) is None and pg.url==pr,pg.url)
  await quiet(pg);await opn(pg);await N(pg,"menu-intro").click();await N(pg,"next").wait_for();await pg.wait_for_timeout(600);await nx(pg);await pg.reload();await N(pg,"next").wait_for(timeout=9000);await pg.wait_for_timeout(500);ok("replay: reload stays",await st(pg)=="notif" and not await pg.evaluate("window.__asked"),await st(pg))
  await nx(pg);await nx(pg);await N(pg,"next-act").click();await pg.wait_for_timeout(2600);ok("replay: connect opens","/onescore/connect" in pg.url and await N(pg,"next-back").count()==1,pg.url);await N(pg,"next-back").click();await pg.wait_for_timeout(2800);ok("replay: returns to the next screen",await st(pg)=="qr",await st(pg));ok("replay: over the page they came from",pg.url==pr,pg.url)
  await nx(pg);await N(pg,"next-main").click();await pg.wait_for_timeout(2500);ok("replay: main opens the driver page, sign-up state untouched","/rides/vehicle" in pg.url and json.loads(await pg.evaluate(S1)).keys()-{"oneride-mode"}==json.loads(a_).keys()-{"oneride-mode"} and not await sup(pg),(pg.url,await pg.evaluate(S1)));await c.close()
  # signed out: no row
  c,pg=await ex(br,signed=False);await pg.goto(U+"/events");await pg.wait_for_timeout(3000);await menu(pg).click();await pg.wait_for_timeout(600);ok("signed out: no row",await N(pg,"menu-intro").count()==0 and await pg.locator(".ow-drawer-glass").count()==1);await c.close()
  # the note: once, after finish and after skip
  FREE="""(()=>{const n=document.querySelector('[data-ow=next-note]');if(!n||n.style.visibility!='visible')return null;const r=n.getBoundingClientRect();const b=[...document.querySelectorAll('button,a[href],input,textarea,select,[role=switch]')].filter(e=>e!==n&&e.offsetParent!==null).filter(e=>{const q=e.getBoundingClientRect();return q.width*q.height<innerWidth*innerHeight*.5&&q.width>1&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top}).map(e=>e.outerHTML.slice(0,90));return{t:n.innerText,top:r.top,b,in:r.bottom<innerHeight,h:r.height}})()"""
  for nm_,loc,w,h,go in(("finish","en-US",390,844,"next-main"),("profile","es-CO",320,640,"next-profile"),("skip","en-US",390,844,"next-skip")):
    c,pg=await seed(br,k="findevent",s="role",loc=loc,w=w,h=h,rec={"n":False},init="setInterval(()=>document.querySelectorAll('[aria-labelledby=profile-nudge-title]').forEach(e=>e.remove()),200);");await up(pg);await N(pg,go).click();v=None
    if nm_=="skip":
      await pg.wait_for_timeout(5000);await pg.screenshot(path=SH+"feed0.png");x=pg.get_by_role("button",name="Skip",exact=True);print("   coach",await x.count())
      if await x.count(): await x.first.click()
    for _ in range(40):
      await pg.wait_for_timeout(400)
      try:v=await pg.evaluate(FREE)
      except Exception:v=None
      if v:break
    ok(f"note after {nm_}: shown, over no button",v and not v["b"] and v["in"] and ("See the intro again" in v["t"] or "Ver la intro otra vez" in v["t"]),(pg.url,v))
    if v: await pg.screenshot(path=SH+f"note_{nm_}.png")
    if nm_=="finish": await N(pg,"next-note").click();await pg.wait_for_timeout(500);ok("note: tap closes",await N(pg,"next-note").count()==0)
    else: await pg.wait_for_timeout(10000);ok("note: closes by itself",await N(pg,"next-note").count()==0)
    await pg.reload();await pg.wait_for_timeout(5000);ok("note: once",await N(pg,"next-note").count()==0);await c.close()
  # connect text
  c=open(APP+"/ConnectScreen-next1b.js").read();o=open(APP+"/ConnectScreen-fuMxBsYo.js").read();ok("connect: only that text changed","Most people" not in c and "La mayoría" not in c and c.count("creator or business account in Instagram")==1 and abs(len(c)-len(o))<260)
  await br.close();done()
asyncio.run(main())
