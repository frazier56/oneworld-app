from hm import *
ON={"city":"Medellín","online":True,"away_until":None,"auto_off_at":None};OFF={**ON,"online":False}
VC={**CAR,"verified_at":iso(-99)};rid=lambda i:"11111111-1111-4111-8111-%012d"%i;D0=DRV[0]["driver_id"]
sets=lambda st:[w[1] for w in st.w if w[0]=="ride_presence_set"]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();want=sys.argv[1:]
    async def T(name,st,fn,path="/rides",**k):
      if want and not any(w in name for w in want):return
      c,pg=await mk(b,st,**k)
      try:
        if path:await go(pg,path)
        await fn(pg,st);ok(name+": no page errors",not pg.errs,pg.errs)
      except Exception as e:ok(name+": ran",False,repr(e));await pg.screenshot(path=SH+"err_"+name.replace(" ","_")+".png")
      await c.close()
    tx=lambda pg:pg.locator("#root").first.inner_text()
    async def y(pg,o):return (await B(pg,o).first.bounding_box())["y"]
    # A
    async def f(pg,st):
      t=await tx(pg);ok("A: short how it works, then two choices",await B(pg,"ride-how").locator("li").count()==3 and await B(pg,"rides-start").locator("a").count()==2 and await y(pg,"ride-how")<await y(pg,"ride-find")<await y(pg,"ride-drive"))
      ok("A: still counts as being here for the 24 hour rule",any(w[0]=="ride_presence_touch" for w in st.w))
      ok("A: nothing else",not any(x in t for x in("Switch to driving","See ride history","Need a ride","Where you drive","Away until","Online","Passenger","Pick on map")),t)
      ok("A: Find a ride is the highlighted one","btn-primary" in await B(pg,"ride-find").get_attribute("class") and "btn-primary" not in await B(pg,"ride-drive").get_attribute("class"))
      ok("A: Become a driver without a driver side","Become a driver" in t and "Drive and earn" not in t)
      await B(pg,"ride-find").click();await pg.wait_for_timeout(1200);ok("A: find goes to the drivers",pg.url.endswith("/rides/drivers"),pg.url)
      await pg.go_back();await pg.wait_for_timeout(1000);await B(pg,"ride-drive").click();await pg.wait_for_timeout(1500);ok("A: drive goes to the driver page","/rides/vehicle" in pg.url and await B(pg,"driver-online-card").count()==1,pg.url)
      await pg.locator('a[aria-label="Back"]').first.click();await pg.wait_for_timeout(900);ok("C: Back goes to the start page",await B(pg,"rides-start").count()==1,pg.url)
    await T("start",S(),f)
    async def f(pg,st):
      ok("A: Drive and earn with a driver side","Drive and earn" in await tx(pg) and not await B(pg,"ride-now").count())
    await T("start driver",S(car=VC,pres=dict(ON)),f)
    for nm,kw,txt,url in (("request",dict(car=VC,pres=dict(ON),rides=[ride(1,False,h=2),ride(2,True,"booked",h=1)],state={rid(1):"sent"}),"1 ride request is waiting for your answer.","/rides/r/"+rid(1)),
      ("two requests",dict(car=VC,pres=dict(ON),rides=[ride(1,False,h=2),ride(6,False,h=2)],state={rid(1):"sent",rid(6):"sent"}),"2 ride requests are waiting for your answer.","/rides/vehicle"),
      ("active",dict(rides=[ride(2,True,"booked",h=1)]),"You have an active ride as a passenger.","/rides/r/"+rid(2)),
      ("open",dict(rides=[ride(5,True,"open",h=1)]),"Your ride request as a passenger is still open.","/rides/r/"+rid(5)),
      ("driving",dict(car=VC,pres=dict(ON),rides=[ride(3,False,"in_progress",h=0)],state={rid(3):"won"}),"You have a ride to drive.","/rides/r/"+rid(3))):
      async def f(pg,st):
        n=B(pg,"ride-now");ok(f"A now {nm}: one line",await n.count()==1 and (await n.inner_text()).strip()==txt,await n.all_inner_texts());await n.click();await pg.wait_for_timeout(900);ok(f"A now {nm}: goes there",url in pg.url,pg.url)
      await T("now "+nm,S(**kw),f)
    async def f(pg,st):ok("A: a ride for another day needs nothing now",not await B(pg,"ride-now").count())
    await T("now reserved",S(rides=[ride(4,True,"booked",h=40)]),f)
    async def f(pg,st):
      await seen(pg,"rides-load-error");ok("A 503: says so, both choices work",await B(pg,"rides-load-error").count()==1 and await B(pg,"ride-find").count()==1);st.fail={};await B(pg,"rides-load-error").locator("button").click();await pg.wait_for_timeout(900);ok("A: try again brings the line",await B(pg,"ride-now").count()==1 and not await B(pg,"rides-load-error").count())
    await T("503 start",S(rides=[ride(2,True,"booked",h=1)],fail={"ride_requests":-1}),f)
    async def f(pg,st):ok("A signed out",await B(pg,"ride-find").count()==1 and "Become a driver" in await tx(pg))
    await T("start signed out",S(),f,signed=False)
    # links
    for q,u,w in(("driver","/rides/vehicle","driver-online-card"),("passenger","/rides/drivers","ride-step1"),("rider","/rides/drivers","ride-step1")):
      async def f(pg,st):ok(f"?side={q} opens its page",pg.url.endswith(u) and await B(pg,w).count()==1,pg.url)
      await T("side "+q,S(car=VC,pres=dict(ON)),f,path="/rides?side="+q)
    # pop-up
    async def f(pg,st):
      await B(pg,"tab-primary").click();await pg.wait_for_timeout(500);h=[await pg.locator(f'[data-ow-action={k}]').get_attribute("href") for k in("ride","drive")];ok("pop-up targets",h==["/rides/drivers","/rides/vehicle"],h)
      await pg.locator('[data-ow-action=ride]').click();await pg.wait_for_timeout(1000);ok("pop-up: ride lands on the drivers, pop-up closed",pg.url.endswith("/rides/drivers") and not await B(pg,"product-actions").count())
      await B(pg,"tab-primary").click();await pg.wait_for_timeout(500);await pg.locator('[data-ow-action=drive]').click();await pg.wait_for_timeout(1500);ok("pop-up: drive lands on the driver page",await B(pg,"driver-online-card").count()==1)
    await T("popup",S(car=VC,pres=dict(ON)),f)
    # B
    async def f(pg,st):
      ok("B: exact words",await B(pg,"ride-step1").inner_text()=="Step 1: Choose your driver; the price depends on the driver.\nTap a driver to see their passport. Select them to request a ride." and await B(pg,"ride-step1").evaluate("e=>e.tagName")=="P")
      t=await tx(pg);ok("B: old line gone, no switch","or select them to request" not in t and not await pg.locator("[role=tab]").count())
      yy=[await y(pg,o) for o in("ride-step1","drivers-map-open","drivers-filter")]+[(await pg.locator("[data-driver-row]").first.bounding_box())["y"]];ok("B: text, map, filter, list; no history without rides",yy==sorted(yy) and not await B(pg,"rides-see-history").count() and "btn-primary" in await B(pg,"drivers-map-open").get_attribute("class"),yy)
      await B(pg,"drivers-map-open").click();await pg.wait_for_timeout(1500);ok("B: map opens",await pg.evaluate("!!document.querySelector('[data-ow^=pdm]')"));await pg.keyboard.press("Escape");await go(pg,"/rides/drivers")
      await B(pg,"driver-open").first.click();await pg.wait_for_timeout(900);ok("B: tap opens the passport",await B(pg,"driver-passport").count()==1);await B(pg,"driver-passport-choose").click();await pg.wait_for_timeout(2500)
      ok("B: select goes on with the request",f"/rides/request?to={D0}" in pg.url and not await B(pg,"ride-driver-first").count() and "Carlos" in await tx(pg),pg.url)
      ch=B(pg,"ride-drivers-change");await ch.click();await pg.wait_for_timeout(1500);ok("changing the driver: list","/rides/drivers?to=" in pg.url and await B(pg,"ride-step1").count()==1 and not await B(pg,"rides-see-history").count(),pg.url)
      await pg.locator("[data-driver-row]").nth(1).locator('[data-ow="driver-choose"]').click();await pg.wait_for_timeout(2000);ok("changed","Laura" in await tx(pg) and "/rides/request?to=" in pg.url)
    await T("passenger",S(),f,path="/rides/drivers")
    async def f(pg,st):
      yy=[await y(pg,o) for o in("rides-active","rides-reserved","rides-see-history","ride-step1")];ok("B: active, reserved, history, then step 1",yy==sorted(yy),yy)
      await B(pg,"rides-see-history").click();await pg.wait_for_timeout(900);ok("B: history opens",pg.url.endswith("/rides/history"))
    await T("passenger rides",S(car=VC,pres=dict(ON),rides=[ride(1,False,h=2),ride(2,True,"booked",h=1),ride(4,True,"booked",h=40)],state={rid(1):"sent"}),f,path="/rides/drivers")
    async def f(pg,st):await seen(pg,"rides-load-error");ok("B 503 rides: list still there",await B(pg,"rides-load-error").count()==1 and await pg.locator("[data-driver-row]").count()==4)
    await T("503 passenger",S(fail={"ride_requests":-1}),f,path="/rides/drivers")
    async def f(pg,st):ok("B 503 list: retry",await pg.locator('[data-lookup=error]').count()==1);st.fail={};await pg.locator('[data-lookup=error] button').click();await pg.wait_for_timeout(900);ok("B: list back",await pg.locator("[data-driver-row]").count()==4)
    await T("503 list",S(fail={"ride_public_drivers":-1}),f,path="/rides/drivers")
    async def f(pg,st):ok("B signed out: list, no history",await pg.locator("[data-driver-row]").count()==4 and not await B(pg,"rides-see-history").count())
    await T("passenger signed out",S(),f,path="/rides/drivers",signed=False)
    # request entries
    async def f(pg,st):ok("/rides/request without a driver goes to the drivers",pg.url.endswith("/rides/drivers") and await B(pg,"ride-step1").count()==1,pg.url)
    await T("request bare",S(),f,path="/rides/request")
    async def f(pg,st):
      await pg.goto(U+"/rides/request?to="+D0,wait_until="domcontentloaded");await pg.wait_for_selector('[data-ow="ride-drivers-change"]',timeout=25000);await pg.wait_for_timeout(1500);ok("link with a driver opens the request",f"to={D0}" in pg.url and "Carlos" in await tx(pg))
      await pg.reload();await pg.wait_for_selector('[data-ow="ride-drivers-change"]',timeout=25000);ok("reload stays",f"to={D0}" in pg.url)
    await T("request link",S(),f,path=None)
    async def f(pg,st):
      k="ow_ride_draft_"+UID;await pg.evaluate("k=>sessionStorage.setItem(k,JSON.stringify({since:Date.now(),pu:'',st:[],dr:'',no:'Gate 4',md:'offer'}))",k);await spa(pg,"/rides/request");await pg.wait_for_timeout(2500)
      v=await pg.evaluate("k=>sessionStorage.getItem(k)",k);ok("what was typed is kept on the way to the drivers",pg.url.endswith("/rides/drivers") and bool(v) and "Gate 4" in v,(pg.url,v))
      await pg.locator('[data-ow="driver-choose"]').first.click();await pg.wait_for_timeout(2500);ok("and is back after choosing",await pg.evaluate("[...document.querySelectorAll('textarea,input')].some(e=>e.value.includes('Gate 4'))"))
      await pg.go_back();await pg.wait_for_timeout(900);await pg.go_back();await pg.wait_for_timeout(900);ok("Back never gets stuck","/rides/request" not in pg.url,pg.url)
    await T("draft",S(),f,path="/rides")
    async def f(pg,st):
      await pg.goto(U+"/rides/r/"+rid(2),wait_until="domcontentloaded");await pg.wait_for_timeout(3000);a=B(pg,"ride-request-again");ok("ride again is there",await a.count()==1)
      if await a.count():await a.click();await pg.wait_for_timeout(1500);ok("ride again goes to the drivers",pg.url.endswith("/rides/drivers"),pg.url)
    await T("again",S(rides=[ride(2,True,"cancelled",h=1,cancelled_by=UID,booked_driver_id=None)]),f,path=None)
    # C
    async def f(pg,st):
      yy=[await y(pg,o) for o in("driver-online-card","rides-requests","ride-step-me","driver-presence-card","ride-step-2")];ok("C: online, requests, profile with city inside",yy==sorted(yy),yy)
      ok("C: exact line",await B(pg,"presence-line").inner_text()=="Passengers can see you and ask you for rides.")
      ok("C: no switch, no history",not await pg.locator("[role=tab]").count() and not await B(pg,"rides-see-history").count())
      await B(pg,"presence-online").click();await pg.wait_for_timeout(700);ok("C: goes offline",sets(st)[-1]=={"p_city":"Medellín","p_online":False,"p_away_until":None} and await B(pg,"presence-line").inner_text()=="Passengers can't see you.",st.w)
      await B(pg,"presence-online").click();await pg.wait_for_timeout(700);ok("C: goes online",sets(st)[-1]["p_online"] is True and await B(pg,"presence-state").inner_text()=="Online")
      await B(pg,"presence-city").fill("Envigado");await B(pg,"presence-save").click();await pg.wait_for_timeout(700);ok("C: city saved, still online",sets(st)[-1]=={"p_city":"Envigado","p_online":True,"p_away_until":None} and await B(pg,"driver-presence-card").locator('[data-ow="presence-saved"]').count()==1)
      await go(pg,"/rides/vehicle");ok("C: reload keeps it",await B(pg,"presence-city").input_value()=="Envigado" and await B(pg,"presence-state").inner_text()=="Online")
    await T("driver",S(car=VC,pres=dict(ON),rides=[ride(1,False,h=2),ride(2,True,"booked",h=1)],state={rid(1):"sent"}),f,path="/rides/vehicle")
    async def f(pg,st):
      sw=B(pg,"presence-online");ok("C applicant: switch there, off, says why",await sw.count()==1 and await sw.is_disabled() and await B(pg,"presence-state").inner_text()=="Offline" and (await B(pg,"presence-line").inner_text()).startswith("Not available yet. Finish your driver application"),await B(pg,"presence-line").inner_text())
      ok("C applicant: no city link in the switch card",not await B(pg,"presence-go-city").count());await B(pg,"presence-city").fill("Medellín");await B(pg,"presence-save").click();await pg.wait_for_timeout(700);ok("C applicant: saving a city never goes online",sets(st)==[{"p_city":"Medellín","p_online":False,"p_away_until":None}] and await B(pg,"presence-state").inner_text()=="Offline",sets(st))
      await go(pg,"/rides/vehicle");ok("C applicant: same after reload",await B(pg,"presence-online").is_disabled() and await B(pg,"presence-city").input_value()=="Medellín")
    await T("applicant",S(),f,path="/rides/vehicle")
    await T("applicant with a car",S(car=CAR),f,path="/rides/vehicle")
    async def f(pg,st):
      ok("C unfinished but online: can go offline",await B(pg,"presence-online").is_enabled());await B(pg,"presence-online").click();await pg.wait_for_timeout(700);ok("then not available",sets(st)[-1]["p_online"] is False and await B(pg,"presence-online").is_disabled())
    await T("unfinished online",S(car=CAR,pres=dict(ON)),f,path="/rides/vehicle")
    async def f(pg,st):
      ok("C no city: says so, links to it",await B(pg,"presence-go-city").count()==1 and "Add your city" in await B(pg,"presence-line").inner_text());await B(pg,"presence-online").click();await pg.wait_for_timeout(400);ok("C no city: not sent, error in both places",not sets(st) and await B(pg,"presence-error").count()==2)
      await B(pg,"presence-go-city").click();await pg.wait_for_timeout(700);bx=await B(pg,"presence-city").bounding_box();ok("C: link goes to the field",await pg.evaluate("document.activeElement.dataset.ow")=="presence-city" and 60<bx["y"]<740,bx)
      await pg.keyboard.type("Envigado");await B(pg,"presence-save").click();await pg.wait_for_timeout(700);ok("C: save goes online as before",sets(st)[-1]=={"p_city":"Envigado","p_online":True,"p_away_until":None} and await B(pg,"presence-state").inner_text()=="Online" and not await B(pg,"presence-go-city").count())
    await T("no city",S(car=VC),f,path="/rides/vehicle")
    async def f(pg,st):
      ok("C locked application: car locked, city is not",await pg.locator('[data-ow="ride-app-lock"][data-on="1"]').count()>0 and await B(pg,"presence-city").evaluate("e=>!e.closest('[inert]')"));ok("C locked: switch works",await B(pg,"presence-online").is_enabled())
      await B(pg,"presence-city").fill("Itagüí");await B(pg,"presence-save").click();await pg.wait_for_timeout(600);ok("C locked: city saves",sets(st)[-1]["p_city"]=="Itagüí")
    for s_ in("submitted","approved"):await T("locked "+s_,S(car=CAR,pres=dict(OFF),app={"status":s_,"locked":True,"approved_at":iso(-9) if s_=="approved" else None,"submitted_at":iso(-10),"missing":[],"version":2}),f,path="/rides/vehicle")
    async def f(pg,st):
      ok("C set offline by the app: notice",await B(pg,"presence-auto-off").count()==1);st.fail["ride_presence_set"]=1;await B(pg,"presence-back-online").click();await pg.wait_for_timeout(600);ok("C 503 going online: stays offline, says so",await B(pg,"presence-state").inner_text()=="Offline" and "did not save" in await B(pg,"driver-online-card").inner_text());await B(pg,"presence-back-online").click();await pg.wait_for_timeout(600);ok("C then works",await B(pg,"presence-state").inner_text()=="Online")
    await T("autooff",S(car=VC,pres={**OFF,"auto_off_at":iso(-1)}),f,path="/rides/vehicle")
    async def f(pg,st):
      await seen(pg,"presence-load-error");ok("C presence 503: retry, no false Online, profile still there",await B(pg,"presence-load-error").count()==1 and not await B(pg,"presence-state").count() and await B(pg,"ride-step-me").count()==1);st.fail={};await B(pg,"presence-load-error").locator("button").click();await pg.wait_for_timeout(800);ok("C presence retry works",await B(pg,"presence-state").inner_text()=="Online")
    await T("503 presence",S(car=VC,pres=dict(ON),fail={"ride_driver_presence":-1}),f,path="/rides/vehicle")
    async def f(pg,st):await seen(pg,"ride-car-load-err");ok("C car 503: switch not taken away",await B(pg,"presence-online").is_enabled() and await B(pg,"ride-car-load-err").count()==1)
    await T("503 car",S(car=VC,pres=dict(ON),fail={"ride_vehicles":-1}),f,path="/rides/vehicle")
    async def f(pg,st):
      await pg.goto(U+"/rides/vehicle",wait_until="domcontentloaded");await pg.wait_for_timeout(4000);ok("C signed out: sign in, no switch",not await B(pg,"driver-online-card").count() and "Sign in" in await tx(pg))
    await T("driver signed out",S(),f,path=None,signed=False)
    async def f(pg,st):
      t="";
      for u in("/rides","/rides/drivers","/rides/vehicle"):await go(pg,u);t+=await tx(pg)
      ok("es-CO words",all(x in t for x in("Buscar un viaje","Conducir y ganar","Paso 1: Elija su conductor; el precio depende del conductor.","Elegir en el mapa","Ver historial de viajes","Los pasajeros pueden verlo y pedirle viajes.","Dónde conduce usted")) and not re.search(r"\b(Passengers?|Drivers?|riders?|Find|Choose)\b",t),re.findall(r".*\b(?:Passengers?|Drivers?|riders?|Find|Choose)\b.*",t))
    await T("es",S(car=VC,pres=dict(ON),rides=[ride(4,True,"booked",h=40)]),f,loc="es-CO",dark=True)
    for w in(320,360,390,412):
      for loc,dark in(("en-US",False),("es-CO",True),("en-US",True),("es-CO",False)):
        n=f"{w}_{loc[:2]}_{'d' if dark else 'l'}"
        async def f(pg,st):
          for k,u in(("A","/rides"),("B","/rides/drivers"),("C","/rides/vehicle")):
            await go(pg,u,1500);await pg.add_style_tag(content="#owal-ask,.owal-card{display:none!important}")
            g=await pg.evaluate("""()=>({sx:document.documentElement.scrollWidth>innerWidth+1,bad:[...document.querySelectorAll('[data-ow=ride-find],[data-ow=ride-drive],[data-ow=drivers-map-open],[data-ow=ride-now],[data-ow=presence-online-row],[data-ow=rides-see-history],[data-ow=presence-go-city]')].filter(e=>{const r=e.getBoundingClientRect();return r.height<43.5||r.right>innerWidth||e.scrollWidth>e.clientWidth+1}).map(e=>e.dataset.ow)})""");ok(f"{k} {n}: fits",not g["sx"] and not g["bad"],g)
            if k=="A":
              q=await B(pg,"ride-drive").bounding_box();
              if w>=360:ok(f"A {n}: both choices on the first screen",q["y"]+q["height"]<844-78,q)
            await pg.screenshot(path=SH+f"{k}_{n}.png");await pg.screenshot(path=SH+f"{k}_{n}_f.png",full_page=True)
        await T("grid "+n,S(car=VC,pres=dict(ON),rides=[ride(1,False,h=2),ride(2,True,"booked",h=1)],state={rid(1):"sent"}),f,path=None,w=w,loc=loc,dark=dark)
    await b.close();done()
asyncio.run(main())
