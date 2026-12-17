import sys,os,json,time;sys.path.insert(0,'/tmp/rf4h')
from h4 import *
TXT=dict(en=dict(wait="Checking the ride time",unav="We could not work out the ride time",rtu="We could not price the return trip",retry="Try again",calc="Calculating the return price",rdate="Return pickup date"),
         es=dict(wait="Calculando el tiempo del viaje",unav="No pudimos calcular el tiempo del viaje",rtu="No pudimos calcular el precio del regreso",retry="Intentar de nuevo",calc="Calculando el precio del regreso",rdate="Fecha de recogida del regreso"))
def draft(**kw):
    d={"since":"__NOW__","pu":"Poblado, Medellin","st":[],"dr":"Aeropuerto JMC","dt":"2026-12-20","tm":"10:15","rt":True,"no":"","md":"offer","of":None,"dc":"COP","ck":"regular","lx":False,"ak":{},"gg":{"pu":{"l":"Poblado, Medellin","g":{"id":"p1","scope":ME,"country":"CO","lat":6.2,"lng":-75.57,"cont":"SA"}},"st":[],"dr":{"l":"Aeropuerto JMC","g":{"id":"p2","scope":ME,"country":"CO","lat":6.17,"lng":-75.42,"cont":"SA"}}}}
    d.update(kw);return json.dumps(d).replace('"__NOW__"','__NOW__')
def seed(pg,dj):
    pg.evaluate("([k,v])=>sessionStorage.setItem(k,v)",["ow_ride_draft_"+ME,dj.replace('__NOW__',str(int(time.time()*1000)))])
    pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
def sw(pg,id): return pg.locator(f"[data-ow={id}] button[role=switch]")
def run(lang,dark,wd,tag0):
    tag=f"{tag0}_{lang}_{'d' if dark else 'l'}"
    c=lambda n,ok,x="":check(f"[{tag}] {n}",ok,x)
    L=TXT[lang]
    P,Dd=("Pickup","Drop-off") if lang=='en' else ("Recogida","Destino")
    with sync_playwright() as p:
        # ---- (a) older round-trip draft, no lt/sm
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto("https://app.oneworldlabs.ai/rides/request?to=%s"%D1,wait_until="networkidle");pg.wait_for_timeout(1500)
        pg.evaluate("window.__x=1");seed(pg,draft(rd="2026-12-22",rk="15:30"))
        t=pg.inner_text('body')
        c("(a) return date field visible after resume (Same day off)",L['rdate'] in t and sw(pg,'ride-sameday-toggle').get_attribute('aria-checked')=='false')
        log=pg.evaluate("window.__dirLog||[]")
        c("(a) reverse directions asked for Dec 22 not Dec 20",any(x['rev'] and x['t'].startswith('2026-12-22') for x in log) and not any(x['rev'] and x['t'].startswith('2026-12-20') for x in log),log[-3:])
        # same-day saved draft stays same-day
        b.close()
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg=ctx.new_page();pg.goto("https://app.oneworldlabs.ai/rides/request?to=%s"%D1,wait_until="networkidle");pg.wait_for_timeout(1500)
        seed(pg,draft(rd="2026-12-20",rk="15:30"))
        c("(a) same-date old draft keeps Same day on",sw(pg,'ride-sameday-toggle').get_attribute('aria-checked')=='true' and L['rdate'] not in pg.inner_text('body'))
        b.close()
        # ---- (b) later-only draft survives reload (empty request)
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg=ctx.new_page();pg.goto("https://app.oneworldlabs.ai/rides/request?to=%s"%D1,wait_until="networkidle");pg.wait_for_timeout(2500)
        sw(pg,'ride-later-toggle').click();pg.wait_for_timeout(600)
        c("(b) later on",sw(pg,'ride-later-toggle').get_attribute('aria-checked')=='true')
        pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
        c("(b) later still on after reload",sw(pg,'ride-later-toggle').count()==1 and sw(pg,'ride-later-toggle').get_attribute('aria-checked')=='true')
        sw(pg,'ride-later-toggle').click();pg.wait_for_timeout(600);pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
        c("(b) later off stays off after reload (no phantom draft)",sw(pg,'ride-later-toggle').get_attribute('aria-checked')=='false')
        b.close()
        # ---- (c) pending / stale / unavailable outbound estimate with same-day return
        for mode,key in [('hangOut','wait'),('zero','unav')]:
            w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
            pg,errs=open_req(ctx,lang=lang);pg.wait_for_timeout(1200)
            pg.evaluate("window.__dirMode=%s"%json.dumps(mode))
            sw(pg,'ride-later-toggle').click();pg.wait_for_timeout(300)   # new key -> outbound stale/pending/unavailable
            sw(pg,'ride-return-toggle').click();pg.wait_for_timeout(1500)
            bt=pg.inner_text('body')
            c(f"(c/{mode}) inline message shown",L[key] in bt,bt[-300:] if L[key] not in bt else '')
            if mode=='zero':
                c(f"(c/{mode}) field red + alert",pg.locator("[data-ow=ride-return-fields] [data-ow=ride-time-row]").get_attribute('data-invalid')=='1' and pg.locator("[data-ow=ride-return-error]").count()>=1)
            pg.screenshot(path=f"/tmp/rf4h/shots/{tag}_c_{mode}.png",full_page=True)
            n0=len(w.created)
            pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(500);pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(1500)
            c(f"(c/{mode}) two Send taps -> zero creates",len(w.created)==n0,len(w.created)-n0)
            b.close()
        # (c) recovery: estimate settles -> message gone
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg,errs=open_req(ctx,lang=lang);pg.wait_for_timeout(1200)
        pg.evaluate("window.__dirMode='zero'");sw(pg,'ride-later-toggle').click();pg.wait_for_timeout(300);sw(pg,'ride-return-toggle').click();pg.wait_for_timeout(1500)
        c("(c) unavailable shown first",L['unav'] in pg.inner_text('body'))
        # a >24h later return does not need the estimate
        sw(pg,'ride-sameday-toggle').click();pg.wait_for_timeout(500)
        c("(c) other-day return (>24h) not blocked by unavailable estimate",L['unav'] not in pg.inner_text('body'),pg.inner_text('body')[-200:])
        b.close()
        # ---- (d) return quote after terminal ZERO_RESULTS settles with recovery
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg,errs=open_req(ctx,lang=lang);pg.wait_for_timeout(1500)
        pg.evaluate("window.__dirMode='zeroRev'")
        sw(pg,'ride-return-toggle').click();pg.wait_for_timeout(5500)
        un=pg.locator("[data-ow=ride-rt-total-unavailable]")
        bt=pg.inner_text('body')
        c("(d) 'Calculating the return price' gone after 5s",L['calc'] not in bt)
        c("(d) unavailable block present, not aria-busy",un.count()==1 and un.get_attribute('aria-busy')!='true',un.count())
        c("(d) no element stuck aria-busy",pg.locator("[aria-busy=true]").count()==0)
        c("(d) message text",L['rtu'] in bt)
        c("(d) retry button visible",pg.get_by_role("button",name=L['retry']).count()>=1)
        pg.screenshot(path=f"/tmp/rf4h/shots/{tag}_d_unavail.png",full_page=True)
        n0=len(w.created);pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(500);pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(1200)
        c("(d) Send blocked while return quote unavailable (zero creates)",len(w.created)==n0,len(w.created)-n0)
        # retry still failing -> settles again (not stuck busy)
        (pg.get_by_role("button",name=L['retry']).first.click() if pg.get_by_role("button",name=L['retry']).count() else None);pg.wait_for_timeout(2500)
        c("(d) retry fails again -> settled again",pg.locator("[data-ow=ride-rt-total-unavailable]").count()==1 and pg.locator("[aria-busy=true]").count()==0)
        # retry succeeds
        pg.evaluate("window.__dirMode='ok'");(pg.get_by_role("button",name=L['retry']).first.click() if pg.get_by_role("button",name=L['retry']).count() else None);pg.wait_for_timeout(2500)
        c("(d) retry succeeds -> round trip total shown",pg.locator("[data-ow=ride-rt-total]").count()==1 and pg.locator("[data-ow=ride-rt-total-unavailable]").count()==0,pg.inner_text('body')[-250:])
        # generic failure (not ZERO_RESULTS) on reverse also settles
        pg.evaluate("window.__dirMode='fail'");sw(pg,'ride-sameday-toggle').click();pg.wait_for_timeout(500);sw(pg,'ride-sameday-toggle').click();pg.wait_for_timeout(5000)
        c("(d) generic failure -> not stuck busy past 5s+",pg.locator("[aria-busy=true]").count()==0 or pg.locator("[data-ow=ride-rt-total-unavailable]").count()==1,pg.locator("[aria-busy=true]").count())
        c("no page errors",not errs,errs[:2])
        b.close()
tag0=sys.argv[1] if len(sys.argv)>1 else 'new'
cfg=[("en",False,390),("es",True,360)] if os.environ.get('QUICK') else [("en",False,390),("en",True,320),("es",False,360),("es",True,320)]
for lang,dark,wd in cfg: run(lang,dark,wd,tag0)
bad=[n for n,ok in results if not ok];print("TOTAL",len(results),"FAILED",len(bad));print("\n".join(bad))
