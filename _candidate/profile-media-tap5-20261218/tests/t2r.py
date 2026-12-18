import json,sys,re
from harness3 import *
import os
NEW=os.environ.get("T2_BASE","http://127.0.0.1:4202"); OLD=os.environ.get("T2_OLD","http://127.0.0.1:4501")
R=[]
def chk(n,ok,i=""):
    R.append((n,bool(ok),str(i)[:220])); print(("PASS " if ok else "FAIL ")+n,(i if not ok else ""))
def goto_social(pg,base):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView({block:'center'})"); pg.wait_for_timeout(400)
def tile(pg,i): return pg.locator('[data-ow="post-tile"]').nth(i)
def open_tile(pg,i=0):
    tile(pg,i).scroll_into_view_if_needed(); tile(pg,i).click(); pg.wait_for_timeout(800)
def labels(pg): return [b.get_attribute("aria-label") or "" for b in pg.locator('[role="dialog"] button[aria-label]').all()]

# ---- BLOCK 1: embedded build id == manifest, no reload loop
def t_block1(lang):
    def f(pg,st,base,errs):
        navs=[];fetches=[]
        pg.on("framenavigated",lambda fr: navs.append(fr.url) if fr==pg.main_frame else None)
        pg.on("request",lambda r: fetches.append(r.url) if "app-version.json" in r.url else None)
        pg.goto(base+"/profile"); pg.wait_for_timeout(3000)
        n0=len(navs)
        for _ in range(3):
            pg.evaluate("window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('pageshow'))"); pg.wait_for_timeout(700)
        pg.wait_for_timeout(16000)
        banner=pg.locator('[data-ow-nudge="update"]').count()
        chk(f"B1 [{lang}] version checks ran (>=3 fetches)",len(fetches)>=3,len(fetches))
        chk(f"B1 [{lang}] no reload after cold open + 3 focus + 15s timer",len(navs)==n0,navs)
        chk(f"B1 [{lang}] no update banner (embedded == manifest)",banner==0,banner)
        emb=pg.evaluate("fetch('/app-version.json').then(r=>r.json()).then(j=>j.buildId)")
        chk(f"B1 [{lang}] manifest id",emb==os.environ.get("EXPECT_BUILD","20261218410000-mediatap5"),emb)
    return f
def t_block1_warm(pg,st,base,errs):
    # stale tab: manifest newer than embedded -> exactly one auto-reload, then stable
    navs=[]
    pg.on("load",lambda p: navs.append(p.url))
    pg.route("**/app-version.json*",lambda r: r.fulfill(status=200,content_type="application/json",body='{"buildId":"20261218999999-newer"}'))
    pg.goto(base+"/profile"); pg.wait_for_timeout(2500)
    for _ in range(3):
        pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(900)
    pg.wait_for_timeout(17000)
    chk("B1 warm: newer manifest -> exactly one reload (2 document loads), then stable, no loop",len(navs)==2,navs)

# ---- BLOCK 2: chips reachable
def t_block2(lang,width):
    def f(pg,st,base,errs):
        goto_social(pg,base)
        pg.locator('#ow-social [data-ow="filter-bar"] button[aria-expanded]').first.click(); pg.wait_for_timeout(400)
        info=pg.evaluate("""()=>{const c=document.querySelector('[data-ow="topic-filter"]');const bs=[...c.querySelectorAll('button')];
          c.scrollLeft=0;const r0=c.getBoundingClientRect();const f=bs[0].getBoundingClientRect();const left_ok=f.left>=r0.left-0.5;
          c.scrollLeft=c.scrollWidth;const r1=c.getBoundingClientRect();const l=bs[bs.length-1].getBoundingClientRect();const right_ok=l.right<=r1.right+0.5;
          return {n:bs.length,sw:c.scrollWidth,cw:c.clientWidth,left_ok,right_ok,labels:bs.map(b=>b.innerText.trim())}}""")
        tag=f"B2 [{lang} {width}]"
        chk(tag+" first chip (All) reachable at scroll start",info["left_ok"],info)
        chk(tag+" last chip reachable at max scroll",info["right_ok"],info)
        chk(tag+" 6 chips",info["n"]==6,info["labels"])
        # trusted tap: every chip, then back to All
        allc=info["labels"]
        for lab in allc:
            b=pg.locator('[data-ow="topic-filter"] button',has_text=lab).first
            b.scroll_into_view_if_needed(); b.click(); pg.wait_for_timeout(300)
            exp=pg.evaluate("(l)=>[...document.querySelectorAll('[data-ow=topic-filter] button')].find(b=>b.innerText.trim()===l).getAttribute('aria-pressed')",lab)
            chk(tag+f" trusted tap '{lab}' pressed",exp=="true",exp)
            nt=pg.locator('[data-ow="post-tile"]').count(); want=6 if lab in("All","Todo") else 1
            chk(tag+f" '{lab}' shows {want} tile(s)",nt==want,nt)
        first=pg.locator('[data-ow="topic-filter"] button').first; first.scroll_into_view_if_needed(); first.click(); pg.wait_for_timeout(300)
        n=pg.locator('[data-ow="post-tile"]').count(); chk(tag+" reset to All -> 6 tiles",n==6,n)
    return f

# ---- BLOCK 3: whole photo fits the real viewport
def t_block3(width,height):
    def f(pg,st,base,errs):
        goto_social(pg,base)
        for idx,name in [(0,"portrait360x1200"),(1,"wide1200x300"),(2,"square"),(3,"normal300x400")]:
            # tiles are sorted newest first? find the tile whose img src matches pN
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            tl=pg.locator('[data-ow="post-tile"]')
            k=None
            for j in range(tl.count()):
                src=tl.nth(j).locator("img").first.get_attribute("src") or ""
                if f"/p{idx+1}." in src: k=j;break
            if k is None: chk(f"B3 [{width}x{height}] {name} tile found",False); continue
            tl.nth(k).scroll_into_view_if_needed(); tl.nth(k).click(); pg.wait_for_timeout(900)
            info=pg.evaluate("""()=>{const im=document.querySelector('[data-ow="media-nocallout"] img');const r=im.getBoundingClientRect();
              const bar=document.querySelector('[data-ow="media-root"] .bg-gradient-to-t');const b=bar.getBoundingClientRect();
              const nw=im.naturalWidth,nh=im.naturalHeight;const s=Math.min(r.width/nw,r.height/nh);const cw=nw*s,ch=nh*s;
              const cx=r.left+(r.width-cw)/2,cy=r.top+(r.height-ch)/2;
              return {r:[r.left,r.top,r.right,r.bottom],c:[cx,cy,cx+cw,cy+ch],barTop:b.top,W:innerWidth,H:innerHeight,cls:im.className}}""")
            c=info["c"]
            ok=c[0]>=-0.5 and c[2]<=info["W"]+0.5 and c[1]>=0 and c[3]<=info["barTop"]+0.5
            chk(f"B3 [{width}x{height}] {name} content inside frame above bottom controls",ok,info)
            chk(f"B3 [{width}x{height}] {name} object-contain default",("object-contain" in info["cls"]) and "object-cover" not in info["cls"],info["cls"])
            if idx==0 and width==390:
                pg.screenshot(path=f"/tmp/mt5/res/shot_b3_{width}x{height}_{name}.png")
        # fill toggle still works
        pg.get_by_role("button",name=re.compile("Fill the screen|Llenar la pantalla")).click(); pg.wait_for_timeout(300)
        cls=pg.evaluate("document.querySelector('[data-ow=\"media-nocallout\"] img').className"); chk(f"B3 [{width}x{height}] Fill toggle -> object-cover",("object-cover" in cls),cls)
    return f

# ---- BLOCK 4: context menu suppression on every overlay
def t_block4(width):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0)
        pg.evaluate("window.__ctx=[];window.addEventListener('contextmenu',e=>window.__ctx.push([e.clientX,e.clientY,e.defaultPrevented,(e.target.getAttribute&&(e.target.getAttribute('data-ow')||e.target.tagName))]))")
        W=pg.evaluate("innerWidth");H=pg.evaluate("innerHeight")
        pts=[(W*.5,H*.2),(W*.5,H*.5),(W*.5,H*.7),(W*.5,H*.85),(W*.2,H*.4),(W*.8,H*.6),(W*.5,H*.62),(W*.5,H*.95),(W*.1,H*.1)]
        for x,y in pts:
            # skip points that land on a button (buttons are interactive; right-click is still suppressed but avoid side effects)
            pg.mouse.click(x,y,button="right"); pg.wait_for_timeout(120)
        ctx=pg.evaluate("window.__ctx")
        bad=[c for c in ctx if not c[2]]
        chk(f"B4 [{width}] {len(ctx)} trusted right-clicks across swipe/gradient/image/controls all default-prevented",len(ctx)==len(pts) and not bad,bad or ctx)
        # drag start
        d=pg.evaluate("(()=>{const im=document.querySelector('[data-ow=\"media-nocallout\"] img');const e=new Event('dragstart',{bubbles:true,cancelable:true});im.dispatchEvent(e);const e2=new Event('dragstart',{bubbles:true,cancelable:true});document.querySelector('[data-ow=\"media-root\"]').dispatchEvent(e2);return [e.defaultPrevented,e2.defaultPrevented,im.draggable]})()")
        chk(f"B4 [{width}] dragstart prevented (img + root), img not draggable",d[0] and d[1] and d[2] is False,d)
        # caption textarea keeps its native context menu
        pg.get_by_role("button",name=re.compile("Edit caption|Editar")).first.click(); pg.wait_for_timeout(300)
        ta=pg.locator('[data-ow="media-root"] textarea').first; bb=ta.bounding_box()
        pg.evaluate("window.__ctx=[]"); pg.mouse.click(bb["x"]+10,bb["y"]+10,button="right"); pg.wait_for_timeout(150)
        c2=pg.evaluate("window.__ctx"); chk(f"B4 [{width}] textarea right-click NOT blocked (editing still usable)",len(c2)==1 and c2[0][2] is False,c2)
        us=pg.evaluate("getComputedStyle(document.querySelector('[data-ow=\"media-root\"] textarea')).userSelect")
        chk(f"B4 [{width}] textarea user-select text",us=="text",us)
    return f

# ---- focus containment / restore, visible errors
def t_focus(pg,st,base,errs):
    goto_social(pg,base)
    pg.evaluate("document.querySelector('[data-ow=\"post-tile\"]').setAttribute('tabindex','0');document.querySelector('[data-ow=\"post-tile\"]').focus()")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    if pg.locator('[data-ow="media-root"]').count()==0: pg.locator('[data-ow="post-tile"]').first.click(); pg.wait_for_timeout(700)
    inside=lambda: pg.evaluate("(()=>{const r=document.querySelector('[data-ow=\"media-root\"]');return !!r&&r.contains(document.activeElement)})()")
    chk("FOCUS focus moves into dialog on open",inside())
    ok=True
    for i in range(30):
        pg.keyboard.press("Tab")
        if not inside(): ok=False;break
    chk("FOCUS 30 Tabs stay inside dialog",ok)
    ok=True
    for i in range(30):
        pg.keyboard.press("Shift+Tab")
        if not inside(): ok=False;break
    chk("FOCUS 30 Shift+Tabs stay inside dialog",ok)
    pg.evaluate("document.body.focus();document.querySelector('[data-post-tile], [data-ow=\"post-tile\"]').focus()")
    chk("FOCUS programmatic focus to page behind pulled back inside",inside())
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    ae=pg.evaluate("(()=>{const a=document.activeElement;return a&&a.closest&&a.closest('[data-ow=\"post-tile\"]')?'tile':(a&&a.tagName)})()")
    chk("FOCUS Escape restores focus to the opener (inside the tile)",ae=="tile",ae)

def t_errors(pg,st,base,errs):
    pg.on("dialog",lambda d:d.accept())
    goto_social(pg,base); open_tile(pg,0)
    toast=lambda: pg.evaluate("(document.querySelector('[data-ow=\"viewer-toast\"]')||{}).innerText||''")
    # caption save fails -> visible error, stays editing, retry works
    pg.get_by_role("button",name=re.compile("Edit caption|Editar")).first.click(); pg.wait_for_timeout(300)
    ta=pg.locator('[data-ow="media-root"] textarea').first; ta.fill("New caption"); st["fail"]={"PATCH"}
    pg.get_by_role("button",name=re.compile(r"^(Save|Guardar)")).first.click(); pg.wait_for_timeout(900)
    chk("ERR caption save failure shows visible message",("save" in toast().lower()) or ("guardar" in toast().lower()),toast())
    chk("ERR caption still in edit mode with text kept",pg.locator('[data-ow="media-root"] textarea').count()==1 and pg.locator('[data-ow="media-root"] textarea').first.input_value()=="New caption")
    st["fail"]=set(); pg.wait_for_timeout(3600)
    pg.get_by_role("button",name=re.compile(r"^(Save|Guardar)")).first.click(); pg.wait_for_timeout(900)
    chk("ERR caption retry succeeds (editor closes)",pg.locator('[data-ow="media-root"] textarea').count()==0)
    # delete fails -> visible error, viewer stays; retry succeeds
    st["fail"]={"DELETE"}; pg.get_by_role("button",name=re.compile("^(Delete|Eliminar)$")).first.click(); pg.wait_for_timeout(900)
    chk("ERR delete failure shows visible message",("delete" in toast().lower()) or ("eliminar" in toast().lower()),toast())
    chk("ERR viewer stays open after failed delete",pg.locator('[data-ow="media-root"]').count()==1)
    st["fail"]=set(); pg.wait_for_timeout(3600)
    pg.get_by_role("button",name=re.compile("^(Delete|Eliminar)$")).first.click(); pg.wait_for_timeout(1000)
    chk("ERR delete retry closes viewer",pg.locator('[data-ow="media-root"]').count()==0)
    dels=[1 for _ in []]
def t_archive_fail(pg,st,base,errs):
    goto_social(pg,base); open_tile(pg,0)
    st["fail"]={"PATCH"}; pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(900)
    txt=pg.evaluate("(document.querySelector('[data-ow=\"viewer-toast\"]')||{}).innerText||''")
    chk("ERR archive failure shows visible message, state unchanged",("update" in txt.lower() or "actualizar" in txt.lower()) and pg.locator('[data-ow="post-archived-note"]').count()==0,txt)
    st["fail"]=set(); pg.wait_for_timeout(2300)
    pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(900)
    chk("ERR archive retry works",pg.locator('[data-ow="post-archived-note"]').count()==1)
    n=len([l for l in st["log"] if l[0]=="PATCH"]); chk("ERR archive retry produced exactly 1 PATCH",n==1,n)

# ---- old vs new parity: nothing that worked was lost
def parity(base,tag):
    def f(pg,st,b,errs):
        goto_social(pg,base); 
        # single photo (post 3 = index of p3) via first tile
        open_tile(pg,0); lab=" | ".join(labels(pg)).lower()
        need=["edit","delete","share","comment","like","close"] if pg.evaluate("localStorage.getItem('ow.lang')")!="es" else ["edit","elimin","compart","comentari","gusta","cerrar"]
        chk(f"PARITY[{tag}] single photo has Edit/Delete/Share/Comments/Like/Close",all(n in lab for n in need),lab)
        chk(f"PARITY[{tag}] toolbar counter + fill toggle present",pg.evaluate("document.body.innerText").count(" / ")>=1 and pg.locator('[role="dialog"] button',has_text=re.compile("Whole photo|Fill the screen|Foto completa|Llenar la pantalla")).count()==1)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        # album (post with 2 items = index of p2)
        tl=pg.locator('[data-ow="post-tile"]'); k=None
        for j in range(tl.count()):
            if "/p2." in (tl.nth(j).locator("img").first.get_attribute("src") or ""): k=j;break
        tl.nth(k).scroll_into_view_if_needed(); tl.nth(k).click(); pg.wait_for_timeout(800)
        cnt=lambda: re.search(r"(\d+) / (\d+)",pg.evaluate("document.querySelector('[role=dialog]').innerText"))
        m0=cnt(); n0=int(m0.group(1)); tot=int(m0.group(2))
        pg.get_by_role("button",name=re.compile("^(Next|Siguiente)$")).click(); pg.wait_for_timeout(500)
        m1=cnt(); chk(f"PARITY[{tag}] Next advances counter {n0}/{tot} -> {n0+1}/{tot}",m1 and int(m1.group(1))==n0+1 and int(m1.group(2))==tot,m1 and m1.group(0))
        pg.get_by_role("button",name=re.compile("^(Previous|Anterior)$")).click(); pg.wait_for_timeout(400)
        m2=cnt(); chk(f"PARITY[{tag}] Previous returns to {n0}",m2 and int(m2.group(1))==n0,m2 and m2.group(0))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        # archived tile (post 6 = p6)
        k=None
        for j in range(tl.count()):
            if "/p6." in (tl.nth(j).locator("img").first.get_attribute("src") or ""): k=j;break
        tl.nth(k).scroll_into_view_if_needed(); tl.nth(k).click(); pg.wait_for_timeout(800)
        lab=" | ".join(labels(pg)).lower(); chk(f"PARITY[{tag}] archived tile viewer still offers Delete",("delete" in lab or "elimin" in lab),lab)
        if tag=="new":
            chk("PARITY[new] archived tile viewer offers Show on profile in action row",("show on profile" in lab or "mostrar en el perfil" in lab),lab)
            chk("PARITY[new] archived note visible",pg.locator('[data-ow="post-archived-note"]').count()==1)
    return f
def public_view(pg,st,base,errs):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.get_by_text("Public view",exact=True).first.click(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView()"); pg.wait_for_timeout(500)
    n=pg.locator('[data-ow="post-tile"]').count(); chk("PUBLIC archived post hidden from public listing (5 tiles)",n==5,n)
    srcs=[pg.locator('[data-ow="post-tile"]').nth(j).locator("img").first.get_attribute("src") for j in range(n)]
    chk("PUBLIC archived image (p6) not in public grid",not any("/p6." in (s or "") for s in srcs),srcs)
    pg.locator('[data-ow="post-tile"]').first.click(); pg.wait_for_timeout(700)
    chk("PUBLIC viewer opens, no Archive / Delete / Edit for visitors",pg.locator('[data-ow="post-archive"]').count()==0 and pg.get_by_role("button",name=re.compile("^(Delete|Eliminar)$")).count()==0)

def hold(pg,st,base,errs):
    goto_social(pg,base); tl=tile(pg,0); tl.scroll_into_view_if_needed(); bb=tl.bounding_box()
    pg.mouse.move(bb["x"]+20,bb["y"]+20); pg.mouse.down(); pg.wait_for_timeout(1000); pg.mouse.up(); pg.wait_for_timeout(500)
    sel=pg.evaluate("window.getSelection().toString().length"); chk("HOLD long-press: no text selection",sel==0,sel)
    chk("HOLD long-press: no selection bar / delete-selected",pg.locator('text=/selected|seleccionad/i').count()==0)
    if pg.locator('[data-ow="media-root"]').count()==0: pass
    else: chk("HOLD long-press release acts as a tap -> viewer",True)

if __name__=="__main__":
    which=sys.argv[1] if len(sys.argv)>1 else "all"
    def go(name,base,fn,**kw):
        r,e,_=run(base,fn,**kw); chk(f"{name} no page errors",not e,e[:2])
    if which in("all","b4"):
        for w in (390,1280): go(f"b4 {w}",NEW,t_block4(w),width=w,height=800 if w<800 else 900)
    if which in("all","b2"):
        for lang in ("en","es"):
            for w in (320,390): go(f"b2 {lang} {w}",NEW,t_block2(lang,w),lang=lang,width=w)
    if which in("all","b3"):
        for w,h in [(320,568),(360,640),(390,800),(768,1024),(1280,720)]: go(f"b3 {w}x{h}",NEW,t_block3(w,h),width=w,height=h)
    if which in("all","focus"): go("focus",NEW,t_focus)
    if which in("all","err"):
        go("err",NEW,t_errors); go("err archive",NEW,t_archive_fail)
        go("err es",NEW,t_archive_fail,lang="es")
    if which in("all","parity"):
        go("parity old",OLD,parity(OLD,"old")); go("parity new",NEW,parity(NEW,"new"))
        go("parity new es 320",NEW,parity(NEW,"new"),lang="es",width=320,dark=True)
    if which in("all","pub"): go("public",NEW,public_view)
    if which in("all","hold"): go("hold",NEW,hold)
    if which in("all","b1"):
        go("b1 en",NEW,t_block1("en")); go("b1 es",NEW,t_block1("es"),lang="es"); go("b1 warm",NEW,t_block1_warm)
    p=sum(1 for x in R if x[1]); print("TOTAL",p,"/",len(R))
    json.dump(R,open(f"/tmp/mt5/res/t2r_{which}.json","w"),indent=1)
