from playwright.sync_api import sync_playwright
import sys,json
res=[];bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
    for lang,title in (("en","Photographer"),("es","Odontólogo")):
      for dark in (0,1):
        for order in ("release-after-typing","release-before-typing"):
            pg=b.new_page(viewport={"width":390,"height":520})
            errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
            pg.goto(f"file:///tmp/prof_h6/index.html?lang={lang}&hold=1&sc=transport&st=Odd%20Job"+("&dark=1" if dark else ""))
            if order=="release-before-typing": pg.evaluate("__release()"); pg.wait_for_timeout(100)
            pg.fill("#ow-prof",title)
            if order=="release-after-typing": pg.evaluate("__release()")
            pg.wait_for_timeout(150)
            sel=pg.eval_on_selector("select","e=>e.value")
            bg=pg.evaluate("getComputedStyle(document.body).backgroundColor")
            pg.click("#save");pg.wait_for_timeout(300)
            db=pg.evaluate("__db");msg=pg.inner_text("#msg")
            ok=(sel=="transport" and db["cat"]=="transport" and msg=="saved" and not errs and (("11, 15, 26" in bg) if dark else ("250, 250, 248" in bg)))
            bad+=0 if ok else 1
            n=f"{lang}_{'dark' if dark else 'light'}_{order}";pg.screenshot(path=f"/tmp/prof_h6/{n}.png")
            print(("PASS " if ok else "FAIL ")+n,sel,db,msg,bg,errs)
            pg.close()
    b.close()
print("UI FAILURES",bad);sys.exit(1 if bad else 0)
