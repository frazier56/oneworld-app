from playwright.sync_api import sync_playwright
import sys
bad=0
def chk(ok,n,*x):
    global bad
    bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+n,*x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
    for lang,title,want,orig in (("en","Photographer","photo","Electrician"),("es","Odontólogo","dental","Electrician")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}"
        pg=b.new_page(viewport={"width":390,"height":520});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(f"file:///tmp/prof_h7/index.html?lang={lang}&fail=1&sc=home&st={orig}"+("&dark=1" if dark else ""))
        pg.wait_for_timeout(150)
        pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(250)
        db=pg.evaluate("({...__db})")
        chk(db["title"]==title and db["cat"]=="home" and pg.inner_text("#msg")=="saved",f"U1a {tag} first save under 403: title only, category kept",db)
        pg.evaluate("__fail=false");pg.click("#save");pg.wait_for_timeout(250)
        db=pg.evaluate("({...__db})");sel=pg.eval_on_selector("select","e=>e.value")
        chk(db["cat"]==want and sel==want,f"U1b {tag} retry persisted+shown = {want}",db,sel)
        pg.evaluate("__mount()");pg.wait_for_timeout(250)
        sel2=pg.eval_on_selector("select","e=>e.value")
        chk(sel2==want,f"U1c {tag} reopen shows {want}",sel2)
        pg.screenshot(path=f"/tmp/prof_h7/u1_{tag}.png")
        # manual Food survives; display==persisted
        pg.evaluate("localStorage.clear()")
        pg.goto(f"file:///tmp/prof_h7/index.html?lang={lang}&fail=1&sc=food&st=Odd%20Job"+("&dark=1" if dark else ""))
        pg.evaluate("try{localStorage.clear()}catch(e){}");pg.reload();pg.wait_for_timeout(150)
        pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(250)
        pg.evaluate("__fail=false");pg.click("#save");pg.wait_for_timeout(250)
        db=pg.evaluate("({...__db})");sel=pg.eval_on_selector("select","e=>e.value")
        chk(db["cat"]=="food" and sel=="food",f"U2 {tag} manual Food kept, shown==persisted",db,sel)
        # Other -> classifier shown after write + copy
        pg.goto(f"file:///tmp/prof_h7/index.html?lang={lang}&sc=transport&st=Plumber"+("&dark=1" if dark else ""));pg.wait_for_timeout(150)
        pg.select_option("select","other");pg.fill("#ow-prof","Therapist")
        hint=pg.inner_text("p.text-\\[12px\\]") if pg.query_selector("p.text-\\[12px\\]") else ""
        chk(("best-fit" in hint) if lang=="en" else ("mejor encaje" in hint),f"U3a {tag} Other copy calls out classification",hint)
        pg.click("#save");pg.wait_for_timeout(250)
        db=pg.evaluate("({...__db})");sel=pg.eval_on_selector("select","e=>e.value")
        chk(db["cat"]=="wellness" and sel=="wellness",f"U3b {tag} Other replaced by accepted classifier result and shown",db,sel)
        pg.screenshot(path=f"/tmp/prof_h7/u3_{tag}.png")
        chk(not errs,f"no page errors {tag}",errs)
        pg.close()
    b.close()
print("UI FAILURES",bad);sys.exit(1 if bad else 0)
