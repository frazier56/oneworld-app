exec(open('/tmp/rl2t/head.py').read())
import itertools,sys
from playwright.sync_api import sync_playwright
out=[];fails=[]
def chk(name,ok,info=""):
    out.append((name,ok,info))
    if not ok: fails.append((name,info))
JS_ROW="""()=>{const row=document.querySelector('[data-ow=ride-pickup-fields] [data-ow=ride-time-row]');if(!row)return null;
 const kids=[...row.querySelectorAll(':scope > div > button, :scope > div [data-ow=ampm-toggle] button, :scope > div > span')];
 const r=[...row.querySelectorAll(':scope > div > button, :scope > div > [data-ow=ampm-toggle]')].map(e=>e.getBoundingClientRect());
 const tops=r.map(x=>Math.round(x.top)); const vw=document.documentElement.clientWidth;
 return {n:r.length,tops,right:Math.max(...r.map(x=>x.right)),vw,h:r.map(x=>Math.round(x.width))}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for w,loc,dark in itertools.product([320,360,390],["en-US","es-CO"],[False,True]):
        tag=f"{w}/{loc}/{'dark' if dark else 'light'}"
        ctx=b.new_context(viewport={"width":w,"height":800},locale=loc,color_scheme="dark" if dark else "light",is_mobile=True,has_touch=True,geolocation={"latitude":6.2442,"longitude":-75.5812},permissions=["geolocation"])
        init="localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);"%json.dumps(json.dumps(sess))
        if dark: init+="localStorage.setItem('ow-theme','dark');"
        ctx.add_init_script(init)
        ctx.route("**/auth.oneworldlabs.ai/**",handler); ctx.route("**/*.supabase.co/**",handler)
        pg=ctx.new_page(); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:150]))
        pg.goto("http://127.0.0.1:8931/rides/request",wait_until="networkidle"); time.sleep(2.5)
        en = loc=="en-US"
        tog=pg.query_selector("text=/Is there a return trip|¿Hay viaje de regreso/")
        chk(tag+" toggle present",tog is not None)
        # default: No -> no pickup fields, no date/time inputs
        chk(tag+" No hides pickup fields",pg.query_selector("[data-ow=ride-pickup-fields]") is None)
        chk(tag+" No hides return fields",pg.query_selector("[data-ow=ride-return-fields]") is None)
        chk(tag+" no Pickup date label in No",pg.query_selector("text=/Pickup date|Fecha de recogida/") is None)
        # click Yes
        yes=pg.get_by_role("button",name="Yes" if en else "Sí",exact=True) if pg.get_by_role("button",name="Yes" if en else "Sí",exact=True).count() else pg.query_selector("text=/^(Yes|Sí)$/")
        (yes.first if hasattr(yes,'first') else yes).click(); time.sleep(.8)
        pf=pg.query_selector("[data-ow=ride-pickup-fields]")
        chk(tag+" Yes shows pickup fields",pf is not None)
        chk(tag+" Yes shows return fields",pg.query_selector("[data-ow=ride-return-fields]") is not None)
        # order: toggle above pickup fields above return fields
        ty=tog.bounding_box()["y"] if tog else -1
        py=pf.bounding_box()["y"] if pf else -1
        ry=pg.query_selector("[data-ow=ride-return-fields]").bounding_box()["y"]
        chk(tag+" order toggle<pickup<return",ty<py<ry,f"{ty:.0f},{py:.0f},{ry:.0f}")
        # one row
        row=pg.evaluate(JS_ROW)
        chk(tag+" pickup time one row",bool(row) and row["n"]==3 and max(row["tops"])-min(row["tops"])<=2 and row["right"]<=row["vw"]+0.5,str(row))
        rrow=pg.evaluate(JS_ROW.replace("ride-pickup-fields","ride-return-fields"))
        chk(tag+" return time one row",bool(rrow) and rrow["n"]==3 and max(rrow["tops"])-min(rrow["tops"])<=2 and rrow["right"]<=rrow["vw"]+0.5,str(rrow))
        # no sideways overflow
        chk(tag+" no overflow",not pg.evaluate("document.documentElement.scrollWidth>window.innerWidth"))
        # AM/PM no jump, time stays
        pg.evaluate("document.querySelector('[data-ow=ride-pickup-fields] [data-ow=ampm-toggle]').scrollIntoView({block:'center'})"); time.sleep(.3)
        POS="()=>{const t=document.querySelector('[data-ow=ride-pickup-fields] [data-ow=ampm-toggle] button:nth-child(2)');return [Math.round(t.getBoundingClientRect().top),window.scrollY]}"
        am=pg.query_selector("[data-ow=ride-pickup-fields] [data-ow=ampm-toggle] button:nth-child(1)"); pm=pg.query_selector("[data-ow=ride-pickup-fields] [data-ow=ampm-toggle] button:nth-child(2)")
        sy1=pg.evaluate(POS)
        pm.click(); time.sleep(.5); am.click(); time.sleep(.3); pm.click(); time.sleep(.5)
        sy2=pg.evaluate(POS)
        hr=pg.query_selector("[data-ow=ride-pickup-fields] [data-ow=ride-time-row] > div > button").inner_text().strip()
        chk(tag+" AM/PM no jump",sy1==sy2,f"{sy1}->{sy2}")
        chk(tag+" hour stays 08 after AM/PM",hr.startswith("08"),hr)
        # Yes -> No hides again -> Yes again
        no=pg.query_selector("text=/^No$/"); no.click(); time.sleep(.6)
        chk(tag+" back to No hides",pg.query_selector("[data-ow=ride-pickup-fields]") is None and pg.query_selector("[data-ow=ride-return-fields]") is None)
        chk(tag+" no page errors",not errs,str(errs[:1]))
        if w==390 and not dark: 
            pg.screenshot(path=f"/tmp/rl1t/no_{loc}.png",full_page=False)
        ctx.close()
    b.close()
bad=0
for n,o,i in out:
    if not o: bad+=1
    print(("PASS " if o else "FAIL ")+n+(" "+i if (not o and i) else ""))
print("TOTAL",len(out),"FAILS",len(fails))
sys.exit(1 if fails else 0)
