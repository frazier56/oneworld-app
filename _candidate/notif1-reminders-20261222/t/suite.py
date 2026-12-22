from m import *
PART=(sys.argv+['12'])[1]
async def st(b,path="/jobs",sec=12,**k):
  c,pg=await make(b,**k);await go(pg,path);await run(pg,sec);return c,pg
no=lambda pg:pg.locator(B).get_by_role("button",name=re.compile("^(Not now|Ahora no|Got it|Entendido)$")).click()
yes=lambda pg:pg.locator(B).get_by_role("button",name=re.compile("^(Turn on|Activar|Open settings|Abrir ajustes)$")).click()
txt=lambda pg:pg.locator(B).inner_text()
ck=lambda pg:pg.evaluate("JSON.parse(localStorage.getItem('ow.notif-nudge.clock')||'null')")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    if '1' in PART:
      # 0. what it did before
      c,pg=await st(b,old=True);ok(await vis(pg)==1,"BEFORE web: shows once");await no(pg);await run(pg,3000);ok(await vis(pg)==0,"BEFORE web: 50 minutes later still nothing");await c.close()
      c,pg=await st(b,old=True,app=True);await run(pg,300);ok(await vis(pg)==0,"BEFORE installed app: never shows");await c.close()
      for app in(False,True):
        n="app" if app else "web"
        c,pg=await st(b,app=app);ok(await vis(pg)==1,n+": first reminder shows")
        await no(pg);await run(pg,.5);ok(await vis(pg)==0,n+": Not now closes it")
        await run(pg,570);ok(await vis(pg)==0,n+": quiet at 9.5 minutes");await run(pg,50);ok(await vis(pg)==1,n+": back after 10 minutes of use")
        await pg.locator(B).get_by_role("button",name="Close").click();await run(pg,630);ok(await vis(pg)==1,n+": back again after x")
        await yes(pg);await run(pg,5);ok(await vis(pg)==0 and await pg.evaluate("window.__asks")==1,n+": Turn on asks the phone once and closes")
        await run(pg,1300);ok(await vis(pg)==0,n+": never again once on");ok(not pg.errs,n+": no page errors "+str(pg.errs[:1]));await c.close()
        # reload survives
        c,pg=await st(b,app=app);await no(pg);await run(pg,300);await go(pg,"/events");await run(pg,240);ok(await vis(pg)==0,n+": reload and other app keep the clock (9 min quiet)");await run(pg,90);ok(await vis(pg)==1,n+": and it shows after 10 in total");await c.close()
        # shown, ignored, reload
        c,pg=await st(b,app=app);await go(pg,"/jobs");await run(pg,30);ok(await vis(pg)==0,n+": ignored then reload does not pop at once");await c.close()
        # refused in prompt
        c,pg=await st(b,app=app);await pg.evaluate("window.__ans='denied'");await yes(pg);await run(pg,5);t=await txt(pg);ok("blocked" in t and "Got it" in t,n+": refused -> says how: "+t.replace("\n"," ")[:150]);await no(pg);await run(pg,630);ok("blocked" in await txt(pg),n+": blocked reminder comes back with the how-to, not a dead Turn on")
        await pg.evaluate("sessionStorage.__perm='granted';window.dispatchEvent(new Event('focus'))");await run(pg,2);ok(await vis(pg)==0,n+": allowed in Settings -> closes by itself");await c.close()
        # hidden time
        c,pg=await st(b,app=app);await no(pg);await pg.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>window.__v||'visible'});window.__v='hidden'");await run(pg,1500);await pg.evaluate("window.__v='visible'");await run(pg,30);ok(await vis(pg)==0,n+": 25 hidden minutes do not count");await run(pg,600);ok(await vis(pg)==1,n+": visible minutes do");await c.close()
        # already on / setting off / signed out / admin view
        for m,k in(("already on",dict(perm="granted")),("turned off in Settings",dict(pref=False)),("signed out",dict(signed=False)),("unsupported",dict(nonotif=True) if not app else dict(perm="granted"))):
          c,pg=await st(b,app=app,**k);await run(pg,700);ok(await vis(pg)==0,f"{n}: {m} -> quiet");await c.close()
    if '2' not in PART: print('PASSED',sum(RES),'of',len(RES));return
    # app with settings opener
    c,pg=await st(b,app=True,perm="denied",settings=True);ok("Open settings" in await txt(pg),"app: blocked + opener -> Open settings");await yes(pg);await run(pg,1);ok(await pg.evaluate("window.__opened")==1,"app: opens phone settings");await c.close()
    c,pg=await st(b,app=True,perm="denied",loc="es-CO");t=await txt(pg);ok("Abra los Ajustes" in t and "Entendido" in t,"app es-CO blocked text");await c.close()
    c,pg=await st(b,ua=UA_I,nonotif=True);await run(pg,700);ok(await vis(pg)==0,"iPhone browser without Home Screen: quiet");await c.close()
    c,pg=await st(b,ua=UA_I,perm="denied");ok("iPhone" in await txt(pg),"iPhone Home Screen blocked: iPhone text");await c.close()
    # storage broken
    c,pg=await st(b,init="const G=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/notif-nudge/.test(k))throw new Error('quota');return G.call(this,k,v)};");ok(await vis(pg)==1,"storage refuses: shows");await no(pg);await run(pg,540);ok(await vis(pg)==0,"storage refuses: still waits");await run(pg,100);ok(await vis(pg)==1,"storage refuses: returns after 10");await c.close()
    # rides
    now="new";import datetime as D
    iso=lambda m:(D.datetime.now(D.timezone.utc)+D.timedelta(minutes=m)).isoformat()
    base=dict(created_at=iso(-600),driver_on_way_at=None,updated_at=iso(-600),pickup_at=iso(-6000))
    for m,r,w in(("ride running",{**base,"status":"in_progress","updated_at":iso(-5)},0),("request open",{**base,"status":"open","created_at":iso(-3)},0),("driver on the way",{**base,"status":"booked","driver_on_way_at":iso(-4)},0),("booked, pickup in 40 min",{**base,"status":"booked","pickup_at":iso(40)},0),("booked for tomorrow",{**base,"status":"booked","pickup_at":iso(1500)},1),("old forgotten booking",{**base,"status":"booked"},1)):
      c,pg=await st(b,rides=[r]);ok(await vis(pg)==w,f"{m} -> {'shows' if w else 'waits'}")
      if m=="ride running":
        q=pg.rq;pg.rides=[];await run(pg,80);ok(await vis(pg)==1,"ride ends -> shows");ok(pg.rq-q<=2,f"ride check stays light ({pg.rq-q} reads in 80 s)")
      await c.close()
    c,pg=await st(b,rides="503");ok(await vis(pg)==0,"ride check fails -> stays quiet");await c.close()
    # busy states then show
    BUSY={"dialog":("const d=document.createElement('div');d.id='zz';d.setAttribute('role','dialog');document.body.append(d)","zz.remove()"),
     "typing":("const d=document.createElement('input');d.id='zz';document.body.append(d);d.focus()","zz.blur()"),
     "camera":("const d=document.createElement('video');d.id='zz';d.srcObject=new MediaStream();document.body.append(d)","zz.remove()"),
     "card payment frame":("const d=document.createElement('iframe');d.id='zz';d.src='https://js.stripe.com/x';d.style='position:fixed;top:10px;width:200px;height:200px';document.body.append(d)","zz.remove()"),
     "upload":("const d=document.createElement('p');d.id='zz';d.textContent='Uploading 40%';document.body.append(d)","zz.remove()"),
     "ride alert card":("const d=document.createElement('div');d.id='owal-ask';d.innerHTML='<div class=owal-card>x</div>';document.body.append(d)","document.getElementById('owal-ask').remove()")}
    for m,(on,off) in BUSY.items():
      c,pg=await make(b);await go(pg,"/jobs",100);await pg.evaluate("()=>{"+on+"}");await run(pg,40);a=await vis(pg);await pg.evaluate("()=>{"+off+"}");await run(pg,15);z=await vis(pg)
      await pg.evaluate("()=>{"+on.replace("d.focus()","d.focus()")+"}");await run(pg,2);h=await vis(pg);ok((a,z,h)==(0,1,0),f"{m}: waits, shows after, hides if it starts while open {(a,z,h)}");await c.close()
    # routes that must stay quiet
    for path in("/signin","/join","/reset","/settings","/rides","/rides/vehicle","/rides/r/d0000000-0000-4000-8000-0000000000bb","/drive","/feed/post","/verify","/checkout/x","/contract/x","/charge/x","/pay","/vault","/plans","/jobs/hire/x","/events/e/x/checkout","/events/e/x/apply","/rentals/list","/rentals/r/x/contract","/jobs/c/x","/account/delete","/trip/x"):
      c,pg=await make(b);await go(pg,path,100);await run(pg,40);ok(await vis(pg)==0,"quiet on "+path+" -> "+pg.url[len("https://app.oneworldlabs.ai"):][:40]);await c.close()
    # lock1 screens
    for m,h in(("sign-up choices","<div data-ow=start>x</div>"),("setup step","<div data-ow-step=1>x</div>"),("sign-in screen","<div data-ow-auth=1>x</div>")):
      c,pg=await make(b);await go(pg,"/jobs",100);await pg.evaluate("h=>{const d=document.createElement('div');d.id='zz';d.innerHTML=h;document.body.append(d)}",h);await run(pg,40);a=await vis(pg);await pg.evaluate("zz.remove()");await run(pg,20);z=await vis(pg)
      ok((a,z)==((0,0) if "choices" in m else (0,1)),f"{m}: never over it"+(", and not right after it" if "choices" in m else ", then shows")+f" {(a,z)}")
      if "choices" in m: await run(pg,600);ok(await vis(pg)==1,"10 minutes after the sign-up choices: shows")
      await c.close()
    print("PASSED",sum(RES),"of",len(RES))
asyncio.run(main())
