from playwright.sync_api import sync_playwright
import sys,json,urllib.request
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []))
def post(p,o=None):
    r=urllib.request.Request("http://127.0.0.1:56123"+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
H="file:///tmp/p11/h/index.html";OUT="/tmp/p11/res/shots"
import os;os.makedirs(OUT,exist_ok=True)
PART={"en":"Your profile was saved","co":"Su perfil se guardó"}
RETRY={"en":"could not save the category","co":"no pudimos guardar la categoría"}
HINT={"en":"Your profile stays in Other until you pick a better-fit category.","co":"Su perfil queda en Otro hasta que elija una categoría que encaje mejor."}
UNC={"en":"Category not confirmed","co":"Categoría sin confirmar"}
RESET={"readErr":None,"bCommit":None,"lateDelay":0,"denyReadCat":False,"denyWriteCat":False,"clsFail":False,"readDelay":0,"cls":{"category":"wellness","confidence":0.9}}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    def page(lang,dark,errs,mode="std"):
        ctx=b.new_context(viewport={"width":390,"height":640});pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" and "favicon" not in m.text else None)
        pg.goto(f"{H}?lang={lang}&mode={mode}"+("&dark=1" if dark else ""));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(300);return ctx,pg
    sel=lambda pg:pg.eval_on_selector("select","e=>e.value")
    fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
    for lang,title,want in (("en","Photographer","photo"),("co","Fotógrafo","photo")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}";errs=[]
        def reset(): post("/ctl",RESET)
        # M1/U6: existing Electrician+Food (manual after migration backfill): title-only partial save, fresh device
        reset();post("/seed",{"title":"Electrician","cat":"food","man":True});post("/ctl",{"denyReadCat":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="food" and row["man"] and not row["stale"] and PART[lang] in pg.inner_text("#msg") and fits(pg),f"UM1a {tag} existing Electrician+Food: title-only save under denied reads keeps Food, partial message fits 390px",row,pg.inner_text("#msg"))
        pg.screenshot(path=f"{OUT}/m1a_{tag}.png");ctx.close()
        post("/ctl",{"denyReadCat":False});ctx,pg=page(lang,dark,errs);chk(sel(pg)=="food",f"UM1b {tag} fresh device shows Food",sel(pg))
        pg.click("#save");pg.wait_for_timeout(500);row=post("/row");chk(row["cat"]=="food" and sel(pg)=="food",f"UM1c {tag} ordinary Save keeps Food shown==persisted",row);pg.screenshot(path=f"{OUT}/m1c_{tag}.png");ctx.close()
        # M2: explicit Home for Electrician
        reset();post("/seed",{"title":"Electrician","cat":"food"});ctx,pg=page(lang,dark,errs)
        pg.select_option("select","home");pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="home" and row["man"] is True,f"UM2a {tag} explicit Home for Electrician saved as manual",row);ctx.close()
        post("/ctl",{"denyReadCat":True});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="home" and row["man"] and not row["stale"],f"UM2b {tag} partial title change leaves Home manual, not stale",row);ctx.close()
        post("/ctl",{"denyReadCat":False});ctx,pg=page(lang,dark,errs);chk(sel(pg)=="home",f"UM2c {tag} fresh device shows Home (not Photography)",sel(pg));pg.screenshot(path=f"{OUT}/m2c_{tag}.png");ctx.close()
        # M3: Food + Save while marker read pending
        reset();post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"readDelay":1500})
        ctx,pg=page(lang,dark,errs);pg.select_option("select","food");pg.click("#save");pg.wait_for_timeout(2200);row=post("/row")
        chk(row["cat"]=="food" and row["man"] is True,f"UM3a {tag} Food + Save while marker read pending: manual written",row);ctx.close()
        post("/ctl",{"readDelay":0,"denyReadCat":True});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row")
        chk(row["cat"]=="food" and row["man"],f"UM3b {tag} later title-only save keeps Food",row);ctx.close()
        # M5: blank category, partial first title save, fresh contexts
        reset();post("/seed",{"title":"","cat":None});post("/ctl",{"denyReadCat":True});ctx,pg=page(lang,dark,errs)
        pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row");chk(row["title"]==title and row["stale"] is True and row["cat"] is None,f"UM5a {tag} blank category + title: server stale",row);ctx.close()
        post("/ctl",{"denyReadCat":False});ctx,pg=page(lang,dark,errs);chk(sel(pg)==want,f"UM5b {tag} fresh device shows {want}",sel(pg));pg.screenshot(path=f"{OUT}/m5b_{tag}.png")
        pg.click("#save");pg.wait_for_timeout(500);row=post("/row");chk(row["cat"]==want and row["stale"] is False,f"UM5c {tag} Save repairs",row);ctx.close()
        ctx,pg=page(lang,dark,errs);chk(sel(pg)==want,f"UM5d {tag} reopen shows {want}",sel(pg));ctx.close()
        # standalone regression: stale auto Home -> photo recovery (v8 U1)
        reset();post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"denyReadCat":True});ctx,pg=page(lang,dark,errs)
        pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);row=post("/row");chk(PART[lang] in pg.inner_text("#msg") and row["stale"] is True,f"UR1 {tag} auto row partial save marks stale",row);ctx.close()
        post("/ctl",{"denyReadCat":False});ctx,pg=page(lang,dark,errs);chk(sel(pg)==want,f"UR2 {tag} fresh device shows {want}",sel(pg));ctx.close()
        reset();post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"denyWriteCat":True});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500)
        chk(RETRY[lang] in pg.inner_text("#msg") and fits(pg),f"UR3 {tag} category write refused: retry message fits",pg.inner_text("#msg"));ctx.close()
        # M4 + M6 guided
        reset();post("/seed",{"title":"Chef","cat":"food","man":True});ctx,pg=page(lang,dark,errs,"guided")
        chk(sel(pg)=="food","UM4a "+tag+" guided loads manual Food that matches the title",sel(pg));pg.fill("#ow-prof",title);pg.click("#cont");pg.wait_for_timeout(600);row=post("/row")
        chk(row["cat"]=="food" and row["man"] and row["title"]==title and pg.inner_text("#adv")=="1",f"UM4b {tag} guided title-only edit: Food stays, step advances",row,pg.inner_text("#adv"));pg.screenshot(path=f"{OUT}/m4_{tag}.png");ctx.close()
        reset();post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"denyReadCat":True});ctx,pg=page(lang,dark,errs,"guided")
        pg.fill("#ow-prof",title);pg.click("#cont");pg.wait_for_timeout(600);m=pg.inner_text("#msg");row=post("/row")
        chk(PART[lang] in m and pg.inner_text("#adv")=="0" and fits(pg),f"UM6a {tag} guided: unconfirmed read shows localized partial-save message, stays",m,pg.inner_text("#adv"));pg.screenshot(path=f"{OUT}/m6_{tag}.png")
        chk(row["title"]==title and row["stale"] is True,f"UM6b {tag} title saved, server stale",row)
        pg.click("#cont");pg.wait_for_timeout(600);chk(pg.inner_text("#adv")=="1",f"UM6c {tag} second Continue advances",pg.inner_text("#adv"));ctx.close()
        reset();post("/seed",{"title":"Electrician","cat":"home"});ctx,pg=page(lang,dark,errs,"guided");pg.fill("#ow-prof",title);pg.click("#cont");pg.wait_for_timeout(600);row=post("/row")
        chk(pg.inner_text("#adv")=="1" and row["cat"]==want and not row["stale"],f"UM6d {tag} guided healthy: advances, writes {want}",row);ctx.close()
        # ---- v10: explicit blank survives a title-only edit (fresh page), standalone and guided
        reset();post("/seed",{"title":"Electrician","cat":None,"man":True});ctx,pg=page(lang,dark,errs);chk(sel(pg)=="","UB0 "+tag+" fresh editor shows the explicit blank",sel(pg))
        pg.fill("#ow-prof",title);chk(sel(pg)=="","UB1a "+tag+" typing does not infer a category",sel(pg));pg.click("#save");pg.wait_for_timeout(600);row=post("/row")
        chk(row["cat"] is None and row["man"] is True and row["title"]==title and not row["stale"] and sel(pg)=="","UB1 "+tag+" title-only edit keeps the blank (server + screen)",row,sel(pg));pg.screenshot(path=f"{OUT}/ub1_{tag}.png");ctx.close()
        ctx,pg=page(lang,dark,errs);chk(sel(pg)=="","UB1c "+tag+" fresh session still blank",sel(pg));ctx.close()
        reset();post("/seed",{"title":"Electrician","cat":None,"man":True});ctx,pg=page(lang,dark,errs,"guided");pg.fill("#ow-prof",title);pg.click("#cont");pg.wait_for_timeout(700);row=post("/row")
        chk(row["cat"] is None and row["man"] is True and pg.inner_text("#adv")=="1" and sel(pg)=="","UB2 "+tag+" guided title-only edit keeps the blank and advances",row,pg.inner_text("#adv"));ctx.close()
        # ---- v10: another device commits Food while this device saves (A/B overlap)
        for where in ("category","title"):
            reset();post("/seed",{"title":"Electrician","cat":"home"});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);post("/ctl",{"bCommit":{"cat":"food","when":where}});pg.click("#save");pg.wait_for_timeout(900);row=post("/row")
            chk(row["cat"]=="food" and row["man"] is True and row["title"]==title and sel(pg)=="food","UA1 "+tag+f" A/B overlap before the {where} write: Food stays, screen shows Food",row,sel(pg));pg.screenshot(path=f"{OUT}/ua1_{where}_{tag}.png");ctx.close()
        reset();post("/seed",{"title":"Electrician","cat":"home"});ctx,pg=page(lang,dark,errs,"guided");pg.fill("#ow-prof",title);post("/ctl",{"bCommit":{"cat":"food","when":"category"}});pg.click("#cont");pg.wait_for_timeout(900);row=post("/row")
        chk(row["cat"]=="food" and row["man"] is True and pg.inner_text("#adv")=="1" and sel(pg)=="food","UA2 "+tag+" guided A/B overlap: Food stays, advances",row,pg.inner_text("#adv"));ctx.close()
        # ---- v10: the first (Food) read is answered late, after Home was saved
        reset();post("/seed",{"title":"Electrician","cat":"food","man":True});post("/ctl",{"lateDelay":1500});ctx,pg=page(lang,dark,errs)
        pg.select_option("select","home");pg.click("#save");pg.wait_for_timeout(500);post("/ctl",{"lateDelay":0});row=post("/row")
        chk(row["cat"]=="home" and row["man"] is True and sel(pg)=="home","UL1 "+tag+" Home saved while the Food read is still in flight",row,sel(pg));pg.wait_for_timeout(1500)
        chk(sel(pg)=="home","UL2 "+tag+" old Food read arrives afterwards: editor still shows Home",sel(pg));pg.screenshot(path=f"{OUT}/ul2_{tag}.png");ctx.close()
        ctx,pg=page(lang,dark,errs);chk(sel(pg)=="home","UL3 "+tag+" fresh editor shows Home",sel(pg));ctx.close()
        # ---- v11 (Max v10 hold 1): explicit Other is a MANUAL pick; classifier not involved; hint copy
        reset();post("/seed",{"title":"Electrician","cat":"food","man":True});post("/ctl",{"cls":{"category":"photo","confidence":0.95},"readDelay":900})
        ctx,pg=page(lang,dark,errs);pg.select_option("select","other");pg.fill("#ow-prof","Notary Public")
        chk(HINT[lang] in pg.inner_text("body") and "when you save" not in pg.inner_text("body") and fits(pg),f"UV1a {tag} Other hint copy (no re-filing promise), fits 390px",pg.inner_text("body"))
        pg.screenshot(path=f"{OUT}/v1a_{tag}.png");pg.click("#save");pg.wait_for_timeout(1700);row=post("/row")
        chk(row["cat"]=="other" and row["man"] is True and sel(pg)=="other" and pg.inner_text("#saved")=="1",f"UV1b {tag} Other picked while the marker read is pending: stored MANUAL, screen shows Other, saved",row,sel(pg));ctx.close()
        post("/ctl",{"readDelay":0});ctx,pg=page(lang,dark,errs);chk(sel(pg)=="other",f"UV1c {tag} fresh editor shows Other",sel(pg))
        pg.fill("#ow-prof","Notary");pg.click("#save");pg.wait_for_timeout(700);row=post("/row");chk(row["cat"]=="other" and row["man"] is True and sel(pg)=="other",f"UV1d {tag} title-only edit keeps manual Other",row,sel(pg));ctx.close()
        # ---- v11 (hold 2): refused automatic write + read-back down => localized 'not confirmed', never the guess
        reset();post("/seed",{"title":"Electrician","cat":"home"});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title)
        post("/ctl",{"bCommit":{"cat":"food","when":"category","then":{"readErr":{"code":"503","message":"down"}}}});pg.click("#save");pg.wait_for_timeout(1500);row=post("/row")
        chk(row["cat"]=="food" and row["man"] is True and UNC[lang] in pg.inner_text("#msg") and pg.inner_text("#saved")=="" and fits(pg),f"UV2 {tag} newer manual Food kept; unconfirmed message, no Saved tick, fits",row,pg.inner_text("#msg"),pg.inner_text("#saved"));pg.screenshot(path=f"{OUT}/v2_{tag}.png");ctx.close()
        # ---- v11 (hold 3): title-only shortcut shows the committed Music, not the pre-read Food
        reset();post("/seed",{"title":"Odd Job","cat":"food","man":True});post("/ctl",{"denyReadCat":True});ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title)
        post("/ctl",{"denyReadCat":False,"bCommit":{"cat":"music","when":"title"}});pg.click("#save");pg.wait_for_timeout(1200);row=post("/row")
        chk(row["cat"]=="music" and row["man"] is True and sel(pg)=="music" and pg.inner_text("#saved")=="1",f"UV3 {tag} shortcut save: committed Music shown and saved",row,sel(pg));pg.screenshot(path=f"{OUT}/v3_{tag}.png");ctx.close();reset()
        chk(not errs,f"no page errors {tag}",errs)
    b.close()
print(f"UI RESULT {n-bad}/{n} pass, {bad} fail");sys.exit(1 if bad else 0)
