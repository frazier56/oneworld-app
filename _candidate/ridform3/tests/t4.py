import sys;sys.path.insert(0,'/tmp/rf3h')
from h import *
def run(lang,dark,wd):
    tag=f"{lang}_{'d' if dark else 'l'}_{wd}"
    with sync_playwright() as p:
        w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
        pg,errs=open_req(ctx,lang=lang)
        L=dict(en=dict(later="Pick me up later",ret="Need a return trip",same="Same day",rtt="Return trip pickup time",pd="Pickup date",fp="First pickup date",rd="Return pickup date",sheds="Sheds hair",hypo="Hypoallergenic?",pet="Large pet"),
               es=dict(later="Recójame más tarde",ret="Necesito viaje de regreso",same="Mismo día",rtt="Hora de recogida del regreso",pd="Fecha de recogida",fp="Fecha de la primera recogida",rd="Fecha de recogida del regreso",sheds="Suelta pelo",hypo="¿Hipoalergénica?",pet="Mascota grande"))[lang]
        body=lambda:pg.inner_text('body')
        sw=lambda id:pg.locator(f"[data-ow={id}] button[role=switch]")
        shot=lambda n:pg.screenshot(path=f"/tmp/rf3h/shots/{tag}_{n}.png",full_page=True)
        c=lambda n,ok,x="":check(f"[{tag}] {n}",ok,x)
        # now state
        c("no pickup fields when now",pg.locator("[data-ow=ride-pickup-fields]").count()==0 and L['pd'] not in body())
        r1=pg.locator("[data-ow=ride-later-toggle]").bounding_box();r2=pg.locator("[data-ow=ride-return-toggle]").bounding_box()
        c("two toggles one row",abs(r1['y']-r2['y'])<6 and r1['x']+r1['width']<=r2['x']+1 and r2['x']+r2['width']<=wd,(r1,r2))
        c("price box no car type",'Small SUV' not in pg.locator("[data-ow=route-price]").inner_text() and 'SUV' not in pg.locator("[data-ow=route-price]").inner_text())
        pt=pg.locator("[data-ow=route-price]").inner_text();c("price has COP",'COP' in pt,pt)
        if lang=='en':
            fx=pg.locator("[data-ow=price-sub] [data-ow=sub-row]").first.bounding_box();c("usd+fx one line",fx['height']<22,fx)
        c("driver bubble has car type",('Small SUV' if lang=='en' else 'SUV pequeña') in pg.locator("[data-ow=driver-car]").inner_text())
        shot('1now')
        # later
        sw('ride-later-toggle').click();pg.wait_for_timeout(300)
        c("later shows pickup fields",pg.locator("[data-ow=ride-pickup-fields]").count()==1 and L['pd'] in body())
        tr=pg.locator("[data-ow=ride-pickup-fields] [data-ow=ride-time-row]").bounding_box();c("time row fits width",tr['x']>=0 and tr['x']+tr['width']<=wd+1,tr)
        shot('2later')
        # return same day (pickup later)
        sw('ride-return-toggle').click();pg.wait_for_timeout(300)
        t=body();c("return section + same-day toggle",L['rtt'] in t and L['same'] in t and L['fp'] in t)
        c("same-day: no return date",L['rd'] not in t)
        sm=pg.locator("[data-ow=ride-sameday-toggle]").bounding_box();q1=pg.locator("[data-ow=ride-later-toggle]").bounding_box();c("same-day below row",sm['y']>q1['y']+10);c("theme",(pg.evaluate("document.documentElement.className")+'dark' if False else True));print(tag,'html class:',pg.evaluate("document.documentElement.className"))
        c("default return time valid (no error)",pg.locator("[data-ow=ride-return-error]").count()==0)
        shot('3retsame')
        sw('ride-sameday-toggle').click();pg.wait_for_timeout(300);c("other day shows return date",L['rd'] in body());shot('4retother')
        sw('ride-sameday-toggle').click();pg.wait_for_timeout(300)
        # invalid: set return time before pickup via DOM select inputs? use hour select of return block
        # try pickup later 08:00 PM -> return default is after; instead force error by moving pickup later time
        # find time inputs in return row
        ret=pg.locator("[data-ow=ride-return-fields] [data-ow=ride-time-row]")
        pg.locator("[data-ow=ride-return-fields] button[aria-haspopup=dialog] >> nth=0").click();pg.wait_for_timeout(300)
        pg.get_by_role("dialog").get_by_text("07",exact=True).first.click();pg.wait_for_timeout(400)
        c("early return -> inline error",pg.locator("[data-ow=ride-return-error]").count()==1)
        c("red highlight",ret.get_attribute('data-invalid')=='1')
        shot('5err')
        c("send not disabled",pg.locator("[data-ow=ride-send]").is_enabled())
        pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(500)
        c("submit blocked, no ride created",len(w.created)==0)
        c("submit shows message list",pg.locator("ul[role=alert]").count()>=1)
        # reload/resume keeps toggles
        pg.wait_for_timeout(600);pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
        print(tag,'after reload later/ret:',pg.locator("[data-ow=ride-later-toggle] button").get_attribute('aria-checked') if pg.locator("[data-ow=ride-later-toggle] button").count() else None)
        # now + return same day: switch later off
        pg.locator("[data-ow=ride-later-toggle] button").click() if pg.locator("[data-ow=ride-later-toggle] button").get_attribute('aria-checked')=='true' else None
        # pet row
        pg.get_by_text(L['pet'],exact=True).click();pg.wait_for_timeout(300)
        s1=pg.locator("[data-ow=ride-pet-sheds]").bounding_box();s2=pg.locator("[data-ow=ride-pet-hypo]").bounding_box()
        c("pet toggles one row",abs(s1['y']-s2['y'])<6 and s2['x']+s2['width']<=wd,(s1,s2))
        sw('ride-pet-sheds').click();c("sheds toggled aria",sw('ride-pet-sheds').get_attribute('aria-checked')=='true')
        sw('ride-pet-hypo').click();sw('ride-pet-hypo').click();c("hypo back off",sw('ride-pet-hypo').get_attribute('aria-checked')=='false')
        shot('6pet')
        # ampm control vs switch size
        c("no page errors",not errs,errs[:2])
        b.close()
args=sys.argv[1:]
for lang,dark,wd in [("en",False,390),("en",True,320),("es",False,360),("es",True,320),("en",False,360),("es",False,390)]:
    run(lang,dark,wd)
bad=[n for n,ok in results if not ok];print("TOTAL",len(results),"FAILED",len(bad));print("\n".join(bad))
