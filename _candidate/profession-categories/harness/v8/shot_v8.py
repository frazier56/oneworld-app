from playwright.sync_api import sync_playwright
import sys,json,urllib.request
bad=0
def chk(ok,n,*x):
    global bad
    bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+n,*x)
def post(p,o=None):
    r=urllib.request.Request("http://127.0.0.1:55500"+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
H="file:///tmp/p8h/h/index.html"
MSGX={"en":"We could not confirm your category yet","es":"Aún no pudimos confirmar su categoría"}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
    def page(lang,dark,errs):
        ctx=b.new_context(viewport={"width":390,"height":560});pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(f"{H}?lang={lang}"+("&dark=1" if dark else ""));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(250);return ctx,pg
    for lang,title,want in (("en","Photographer","photo"),("es","Odontólogo","dental")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}";errs=[]
        post("/ctl",{"denyReadCat":False,"denyWriteCat":False,"clsFail":False,"cls":{"category":"wellness","confidence":0.9}})
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"denyReadCat":True})
        ctx,pg=page(lang,dark,errs)
        pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500)
        msg=pg.inner_text("#msg");row=post("/row")
        chk(MSGX[lang] in msg and msg not in("Saved","Guardado"),f"U1a {tag} first save under denied reads: partial-save message, not Saved",msg)
        chk(row["title"]==title and row["cat"]=="home" and row["stale"] is True,f"U1b {tag} server marked stale",row)
        ov=pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
        chk(ov,f"U1c {tag} message fits 390px, no sideways scroll")
        pg.screenshot(path=f"/tmp/p8h/h/u1a_{tag}.png");ctx.close()
        post("/ctl",{"denyReadCat":False})
        ctx,pg=page(lang,dark,errs)   # FRESH device: new context, empty localStorage
        sel=pg.eval_on_selector("select","e=>e.value")
        chk(sel==want,f"U1d {tag} FRESH device shows {want} after reads restored",sel)
        pg.screenshot(path=f"/tmp/p8h/h/u1d_{tag}.png")
        pg.click("#save");pg.wait_for_timeout(500);row=post("/row");sel=pg.eval_on_selector("select","e=>e.value")
        chk(row["cat"]==want and row["stale"] is False and row["man"] is False and sel==want and pg.inner_text("#msg") in("Saved","Guardado"),f"U1e {tag} ordinary Save on fresh device repairs: persisted=shown={want}",row,sel)
        ctx.close()
        ctx,pg=page(lang,dark,errs);sel=pg.eval_on_selector("select","e=>e.value");chk(sel==want,f"U1f {tag} reopen on yet another device shows {want}",sel);ctx.close()
        # manual Food across devices
        post("/seed",{"title":"Odd Job","cat":"food","man":True});post("/ctl",{"denyReadCat":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="food" and row["man"] is True and row["stale"] is False and MSGX[lang] in pg.inner_text("#msg"),f"U2a {tag} manual Food kept on the server through a title-only save",row);ctx.close()
        post("/ctl",{"denyReadCat":False});ctx,pg=page(lang,dark,errs);sel=pg.eval_on_selector("select","e=>e.value")
        chk(sel=="food",f"U2b {tag} fresh device shows manual Food",sel);pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="food" and row["man"] is True and pg.eval_on_selector("select","e=>e.value")=="food",f"U2c {tag} Save keeps Food, shown==persisted",row);ctx.close()
        # write refused after title
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"denyWriteCat":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);m=pg.inner_text("#msg");row=post("/row")
        chk(("could not save the category" in m or "no pudimos guardar" in m) and row["stale"] is True,f"U3a {tag} category write refused: retry message + server stale",m,row);pg.screenshot(path=f"/tmp/p8h/h/u3_{tag}.png");ctx.close()
        post("/ctl",{"denyWriteCat":False});ctx,pg=page(lang,dark,errs);chk(pg.eval_on_selector("select","e=>e.value")==want,f"U3b {tag} other device recovers {want}");ctx.close()
        # Other -> classifier
        post("/seed",{"title":"Plumber","cat":"transport"});ctx,pg=page(lang,dark,errs)
        pg.select_option("select","other");pg.fill("#ow-prof","Therapist")
        hint=pg.inner_text("p.text-\\[12px\\]") if pg.query_selector("p.text-\\[12px\\]") else ""
        chk(("best-fit" in hint) if lang=="en" else ("mejor encaje" in hint),f"U4a {tag} Other copy calls out classification",hint)
        pg.click("#save");pg.wait_for_timeout(500);row=post("/row");sel=pg.eval_on_selector("select","e=>e.value")
        chk(row["cat"]=="wellness" and row["man"] is False and sel=="wellness",f"U4b {tag} Other replaced by accepted classifier result and shown",row,sel);ctx.close()
        chk(not errs,f"no page errors {tag}",errs)
    b.close()
print("UI FAILURES",bad);sys.exit(1 if bad else 0)
