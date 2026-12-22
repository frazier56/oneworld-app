from hm import *
ON={"city":"Medellín","online":True,"away_until":None,"auto_off_at":None};OFF={**ON,"online":False}
rid=lambda i:"11111111-1111-4111-8111-%012d"%i
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();want=sys.argv[1:]
    async def T(name,st,fn,path="/rides",**k):
      if want and not any(w in name for w in want):return
      c,pg=await mk(b,st,**k)
      try:
        if path:await go(pg,path)
        await fn(pg,st);ok(name+": no page errors",not pg.errs,pg.errs)
      except Exception as e:ok(name+": ran",False,repr(e))
      await c.close()
    tx=lambda pg:pg.locator("main,#root").first.inner_text()
    async def f(pg,st):
      t=await tx(pg);ok("passenger only: passenger page, no switch",await side(pg)=="passenger" and not await B(pg,"ride-side").count())
      ok("passenger only: nothing about driving but one quiet line",not await B(pg,"driver-online-card").count() and not await B(pg,"driver-presence-card").count() and await B(pg,"ride-become-driver").count()==1 and "Where you drive" not in t)
      m,l=B(pg,"pdm-entry"),B(pg,"ride-see-list");a,z=await m.bounding_box(),await l.bounding_box()
      ok("map first and highlighted, list second",a["y"]<z["y"] and "btn-primary" in await m.get_attribute("class") and "btn-ghost" in await l.get_attribute("class") and (await m.inner_text(),await l.inner_text())==("Pick on map","See the list"))
      cs=[await x.evaluate("e=>getComputedStyle(e).borderRadius") for x in(m,l)];ok("both buttons same size and shape",abs(a["height"]-z["height"])<1 and a["width"]==z["width"] and cs[0]==cs[1] and a["height"]>=48,(a,z,cs))
      await m.click();await pg.wait_for_timeout(900);ok("map button opens the map","/rides/map" in pg.url,pg.url)
      await pg.go_back();await pg.wait_for_timeout(1200);await B(pg,"ride-see-list").click();await pg.wait_for_timeout(900);ok("list button opens the list","/rides/drivers" in pg.url,pg.url)
    await T("passenger",S(),f)
    async def f(pg,st):
      ok("driver: opens on the driver side",await side(pg)=="driver");ok("driver: no passenger things",not await B(pg,"need-a-ride").count() and "How a ride works" not in await tx(pg))
      y=[(await B(pg,q).bounding_box())["y"] for q in("ride-side","driver-online-card","driver-presence-card")];s0=(await pg.locator("text=Drive with OneRide").first.bounding_box())["y"]
      ok("driver order: switch, online, city, application",y==sorted(y) and s0>y[2],(y,s0))
      ok("online line",await B(pg,"presence-line").inner_text()=="Passengers can see you and ask you for rides.")
      await B(pg,"presence-online").click();await pg.wait_for_timeout(700);ok("goes offline, true line",st.pres["online"] is False and await B(pg,"presence-line").inner_text()=="Passengers can't see you." and await B(pg,"presence-state").inner_text()=="Offline",st.pres)
      await B(pg,"presence-online").click();await pg.wait_for_timeout(700);ok("goes online again, same call as before",st.pres["online"] is True and [w for w in st.w if w[0]=="ride_presence_set"][-1][1]=={"p_city":"Medellín","p_online":True,"p_away_until":None},st.w[-1])
      ok("saved note sits in the online card",await B(pg,"driver-online-card").locator('[data-ow="presence-saved"]').count()==1)
      await pg.locator('[role=tab]').first.click();await pg.wait_for_timeout(500);ok("switch to passenger",await side(pg)=="passenger" and await B(pg,"need-a-ride").count()==1 and not await B(pg,"ride-become-driver").count())
      await go(pg);ok("remembered after reload",await side(pg)=="passenger")
      await pg.locator('[role=tab]').last.click();await pg.wait_for_timeout(300);await go(pg);ok("and back",await side(pg)=="driver")
      await pg.locator('[role=tab]').last.focus();await pg.keyboard.press("ArrowLeft");await pg.wait_for_timeout(400);ok("keyboard moves the switch",await side(pg)=="passenger")
    await T("driver",S(car=CAR,pres=dict(ON)),f)
    async def f(pg,st):
      ok("active passenger ride: opens on passenger",await side(pg)=="passenger" and await B(pg,"rides-active").count()==1)
      ok("request on the driver side is named and counted",await B(pg,"side-waiting").inner_text()=="1 ride request is waiting for your answer." and (await B(pg,"side-count").inner_text())=="1")
      await B(pg,"side-waiting").click();await pg.wait_for_timeout(500);ok("tap goes there, request shown first",await side(pg)=="driver" and "REQUESTS FOR YOU" in (await tx(pg)).upper());ok("the passenger ride is named from the driver side",await B(pg,"side-waiting").inner_text()=="You have an active ride as a passenger.")
      y=[(await x.bounding_box())["y"] for x in(B(pg,"driver-online-card"),pg.locator('text=/requests for you/i').first,B(pg,"driver-presence-card"))];ok("online, then requests, then city",y==sorted(y),y)
    await T("both",S(car=CAR,pres=dict(ON),rides=[ride(1,False,h=2),ride(2,True,"booked",h=1)],state={rid(1):"sent"}),f)
    async def f(pg,st):ok("driving a ride: named on the passenger side",await side(pg)=="passenger" and "You have a ride to drive." in await B(pg,"side-waiting").inner_text())
    await T("drives",S(car=CAR,pres=dict(ON),rides=[ride(3,False,"in_progress",h=0)],state={rid(3):"won"}),f,path="/rides?side=passenger")
    async def f(pg,st):ok("reserved passenger ride named on the driver side",await side(pg)=="driver" and "reserved ride as a passenger" in await B(pg,"side-waiting").inner_text())
    await T("reserved",S(car=CAR,pres=dict(ON),rides=[ride(4,True,"booked",h=40)]),f)
    async def f(pg,st):ok("open request named",await side(pg)=="passenger");await pg.locator('[role=tab]').last.click();await pg.wait_for_timeout(400);ok("open request line","request as a passenger is still open" in await B(pg,"side-waiting").inner_text())
    await T("openreq",S(car=CAR,pres=dict(ON),rides=[ride(5,True,"open",h=1)]),f)
    async def f(pg,st):ok("link ?side=driver opens driver",await side(pg)=="driver")
    await T("deep driver",S(car=CAR,pres=dict(OFF)),f,path="/rides?side=driver",init="localStorage.setItem('oneride-mode-chosen:%s','rider');"%UID)
    async def f(pg,st):ok("link for a driver without a driver side is safe",await side(pg)=="driver" and "Add my car" in await tx(pg) and await B(pg,"presence-line").inner_text()=="Add your car so passengers can see you.",await B(pg,"presence-line").inner_text())
    await T("deep nocar",S(),f,path="/rides?side=driver")
    async def f(pg,st):
      await pg.goto(U+"/rides/r/"+rid(1),wait_until="domcontentloaded");await pg.wait_for_timeout(3000);v=await pg.evaluate("sessionStorage.getItem('ow-ride-side')");ok("an opened request marks its side",v=="driver",v)
      await go(pg);ok("then the home opens on that side",await side(pg)=="driver" and await pg.evaluate("sessionStorage.getItem('ow-ride-side')") is None);await go(pg);ok("and the member's own choice is kept",await side(pg)=="passenger")
    await T("detail",S(car=CAR,pres=dict(ON),rides=[ride(1,False,h=2)],state={rid(1):"sent"}),f,path=None,init="localStorage.setItem('oneride-mode-chosen:%s','rider');"%UID)
    async def f(pg,st):ok("started application, no car: has the switch",await side(pg)=="driver" and await B(pg,"ride-side").count()==1)
    await T("started",S(app={"status":"draft","missing":["me","id","bg","cd","ac","seats","car","hist"]}),f)
    async def f(pg,st):
      ok("never online: says Offline and what to do",await B(pg,"presence-state").inner_text()=="Offline" and "tap Save to go online" in await B(pg,"presence-line").inner_text())
      await B(pg,"presence-online").click();await pg.wait_for_timeout(500);ok("no city: error by the switch and by the city, city focused",await B(pg,"presence-error").count()==2 and await pg.evaluate("document.activeElement.dataset.ow")=="presence-city" and not [w for w in st.w if w[0]=="ride_presence_set"])
      await B(pg,"presence-city").fill("Envigado");await B(pg,"presence-save").click();await pg.wait_for_timeout(700);ok("save goes online as before",st.pres and st.pres["online"] and st.pres["city"]=="Envigado" and await B(pg,"presence-state").inner_text()=="Online" and await B(pg,"presence-error").count()==0,st.pres)
      ok("saved note sits by the city",await B(pg,"driver-presence-card").locator('[data-ow="presence-saved"]').count()==1)
    await T("new driver",S(car=CAR),f)
    async def f(pg,st):
      ok("set offline by the app: notice kept",await B(pg,"presence-auto-off").count()==1);st.fail["ride_presence_set"]=1;await B(pg,"presence-back-online").click();await pg.wait_for_timeout(600);ok("503 on going online: stays offline, says so",await B(pg,"presence-state").inner_text()=="Offline" and "did not save" in await B(pg,"driver-online-card").inner_text());await B(pg,"presence-back-online").click();await pg.wait_for_timeout(600);ok("then works",await B(pg,"presence-state").inner_text()=="Online" and not await B(pg,"presence-auto-off").count())
    await T("autooff",S(car=CAR,pres={**OFF,"auto_off_at":iso(-1)}),f)
    async def f(pg,st):
      ok("rides 503: page up, says so",await B(pg,"rides-load-error").count()==1 and await B(pg,"need-a-ride").count()==1);st.fail={};await B(pg,"rides-load-error").locator("button").click();await pg.wait_for_timeout(900);ok("try again brings the ride",await B(pg,"rides-active").count()==1 and not await B(pg,"rides-load-error").count())
    await T("503 rides",S(rides=[ride(2,True,"booked",h=1)],fail={"ride_requests":-1}),f)
    async def f(pg,st):
      try:await pg.wait_for_selector('[data-ow="presence-load-error"]',timeout=15000)
      except Exception:pass
      ok("presence 503: retry shown, no false Online",await B(pg,"presence-load-error").count()==1 and not await B(pg,"presence-state").count())
      st.fail={};await B(pg,"presence-load-error").locator("button").click();await pg.wait_for_timeout(800);ok("presence retry works",await B(pg,"presence-state").inner_text()=="Online")
    await T("503 presence",S(car=CAR,pres=dict(ON),fail={"ride_driver_presence":-1}),f)
    async def f(pg,st):ok("car 503: passenger page works",await side(pg)=="passenger" and await B(pg,"need-a-ride").count()==1)
    await T("503 car",S(car=CAR,fail={"ride_vehicles":-1}),f)
    async def f(pg,st):
      await pg.goto(U+"/rides",wait_until="domcontentloaded");await pg.wait_for_selector('[data-ow="rides-loading"]',timeout=20000);ok("slow answers: waits, never flashes the wrong side",not await B(pg,"rides-passenger").count());await pg.wait_for_selector('[data-ow="rides-driver"]',timeout=12000);ok("slow answers: then driver",True)
    await T("slow",S(car=CAR,pres=dict(ON),slow=1.5),f,path=None)
    async def f(pg,st):ok("signed out: passenger page",await side(pg)=="passenger" and not await B(pg,"ride-side").count())
    await T("signed out",S(),f,signed=False)
    async def f(pg,st):
      t=await tx(pg);ok("es-CO driver words",all(x in t for x in("Pasajero","Conductor","En línea","Los pasajeros pueden verlo y pedirle viajes.")) and not re.search(r"\b(Passenger|Driver|rider)s?\b",t));await pg.locator('[role=tab]').first.click();await pg.wait_for_timeout(400);t=await tx(pg);ok("es-CO passenger words","Elegir en el mapa" in t and "Ver la lista" in t)
    await T("es",S(car=CAR,pres=dict(ON)),f,loc="es-CO",dark=True)
    for w in(320,360,390,412):
      for loc,dark in(("en-US",False),("es-CO",True),("en-US",True),("es-CO",False)):
        async def f(pg,st):
          g=await pg.evaluate("()=>({sx:document.documentElement.scrollWidth>innerWidth,tabs:[...document.querySelectorAll('[role=tab]')].map(e=>[e.getBoundingClientRect().height,e.scrollWidth>e.clientWidth+1])})");n=f"{w}_{loc[:2]}_{'d' if dark else 'l'}"
          ok(n+": fits",not g["sx"] and all(h>=43.5 and not o for h,o in g["tabs"]),g)
          await pg.add_style_tag(content="#owal-ask,.owal-card{display:none!important}");await pg.screenshot(path=SH+"drv_"+n+".png",full_page=True);await pg.locator('[role=tab]').first.click();await pg.wait_for_timeout(500);g=await pg.evaluate("document.documentElement.scrollWidth>innerWidth");ok(n+": passenger fits",not g);await pg.screenshot(path=SH+"pax_"+n+".png",full_page=True)
        await T("grid",S(car=CAR,pres=dict(ON),rides=[ride(1,False,h=2)],state={rid(1):"sent"}),f,w=w,loc=loc,dark=dark)
    await b.close();done()
asyncio.run(main())
