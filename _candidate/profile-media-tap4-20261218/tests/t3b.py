import json,sys,re,os
from harness3 import *
from t3 import chk,R,goto_social,tile,open_tile,find_tile
NEW=os.environ.get("T3_BASE","http://127.0.0.1:4202")
def t_arch_public(pg,st,base,errs):
    goto_social(pg,base); k=find_tile(pg,"p1"); tile(pg,k).scroll_into_view_if_needed(); tile(pg,k).click(); pg.wait_for_timeout(700)
    pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(800)
    chk("ARCH owner Archive -> visibility archived",any(l[0]=="PATCH" and l[1].get("visibility")=="archived" for l in st["log"]),[l[1] for l in st["log"] if l[0]=="PATCH"])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.goto(base+"/profile"); pg.wait_for_timeout(3000); pg.get_by_text("Public view",exact=True).first.click(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView()"); pg.wait_for_timeout(500)
    n=pg.locator('[data-ow="post-tile"]').count(); chk("ARCH public listing: archived post removed (6 posts, 2 archived -> 4 tiles)",n==4,n)
    pg.goto(base+"/profile"); pg.wait_for_timeout(3000); goto_social(pg,base)
    k=find_tile(pg,"p1"); tile(pg,k).scroll_into_view_if_needed(); tile(pg,k).click(); pg.wait_for_timeout(700)
    pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(800)
    chk("ARCH owner Show on profile -> visibility public again",any(l[0]=="PATCH" and l[1].get("visibility")!="archived" for l in st["log"][1:]),[l[1] for l in st["log"] if l[0]=="PATCH"])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.goto(base+"/profile"); pg.wait_for_timeout(3000); pg.get_by_text("Public view",exact=True).first.click(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView()"); pg.wait_for_timeout(500)
    n=pg.locator('[data-ow="post-tile"]').count(); chk("ARCH public listing: restored post reappears (5 tiles)",n==5,n)
def t_cold(route,lang):
    def f(pg,st,base,errs):
        navs=[]; pg.on("framenavigated",lambda fr: navs.append(fr.url) if fr==pg.main_frame else None)
        pg.goto(base+route); pg.wait_for_timeout(3000); n0=len(navs)
        for _ in range(3): pg.evaluate("window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('pageshow'))"); pg.wait_for_timeout(600)
        pg.wait_for_timeout(15000)
        chk(f"COLD [{route} {lang}] no reload on cold open, 3 focus events, 15s",len(navs)==n0,navs)
        chk(f"COLD [{route} {lang}] no update banner",pg.locator('[data-ow-nudge="update"]').count()==0)
    return f
def t_warm(route):
    def f(pg,st,base,errs):
        loads=[]; pg.on("load",lambda p: loads.append(p.url))
        pg.route("**/app-version.json*",lambda r: r.fulfill(status=200,content_type="application/json",body='{"buildId":"20261218999999-newer"}'))
        pg.goto(base+route); pg.wait_for_timeout(2500)
        for _ in range(3): pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(900)
        pg.wait_for_timeout(17000)
        chk(f"WARM [{route}] stale tab updates exactly once then stays current",len(loads)==2,loads)
    return f
if __name__=="__main__":
    def go(name,fn,**kw):
        r,e,_=run(NEW,fn,**kw); chk(f"{name} no page errors",not e,e[:2])
    which=sys.argv[1] if len(sys.argv)>1 else "all"
    if which in("all","arch"): go("arch public",t_arch_public)
    for route in (("/","/feed","/profile") if which in("all","cold") else (sys.argv[2],) if which=="route" else ()):
        go(f"cold {route} en",t_cold(route,"en")); go(f"cold {route} es",t_cold(route,"es"),lang="es")
        go(f"warm {route}",t_warm(route))
    p=sum(1 for x in R if x[1]); print("TOTAL",p,"/",len(R))
    json.dump(R,open("/tmp/mt4/res/t3b_%s.json"%("_".join(sys.argv[1:]) or "all"),"w"),indent=1)
