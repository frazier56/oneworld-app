from harness import *
import json
R=[]
def chk(n,ok,i=""): R.append((n,bool(ok),str(i)[:200])); print(("PASS " if ok else "FAIL ")+n,i if not ok else "")
def openv(pg):
    pg.goto("http://127.0.0.1:4181/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social').scrollIntoView({block:'center'})")
    pg.locator('[data-ow="post-tile"]').first.click(); pg.wait_for_timeout(700)
def dbl(pg,st,base,errs):
    openv(pg); pg.evaluate("()=>{const b=document.querySelector('[data-ow=\"post-archive\"]');b.click();b.click();b.click()}"); pg.wait_for_timeout(1200)
    n=len([l for l in st["log"] if l[0]=="PATCH"]); chk("triple rapid tap archive -> exactly 1 PATCH",n==1,n)
def fail(pg,st,base,errs):
    def bad(route):
        if route.request.method=="PATCH": return route.fulfill(status=503,headers={"access-control-allow-origin":"*","content-type":"application/json"},body='{"message":"x"}')
        route.fallback()
    pg.context.route("**/rest/v1/media_posts*",bad)
    openv(pg); pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(1000)
    txt=pg.evaluate("document.body.innerText"); chk("failed archive shows 'Couldn't update'","Couldn’t update" in txt or "Couldn't update" in txt,txt[-200:])
    chk("failed archive leaves state unchanged (no archived note)",pg.locator('[data-ow="post-archived-note"]').count()==0)
    st["x"]=1
def pub(pg,st,base,errs):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.get_by_text("Public view",exact=True).first.click(); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView()"); pg.wait_for_timeout(500)
    n=pg.locator('[data-ow="post-tile"]').count()
    chk("public view hides archived post (5 tiles)",n==5,n)
    pg.locator('[data-ow="post-tile"]').first.click(); pg.wait_for_timeout(700)
    chk("public view has no Archive button",pg.locator('[data-ow="post-archive"]').count()==0)
    chk("public view tile still opens viewer",pg.locator('[data-ow="media-nocallout"]').count()>=1)
def scroll(pg,st,base,errs):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500)
    y0=pg.evaluate("scrollY"); bb=pg.locator('#ow-social').bounding_box()
    pg.mouse.move(200,600); pg.mouse.wheel(0,500); pg.wait_for_timeout(400)
    chk("page still scrolls with media tiles present",pg.evaluate("scrollY")>y0,pg.evaluate("scrollY"))
for f in [dbl,fail,pub,scroll]:
    r,e,_=run("http://127.0.0.1:4181",f); chk(f.__name__+" no page errors",not e,e[:2])
json.dump(R,open("e2e2_results.json","w"),indent=1); print(sum(x[1] for x in R),"/",len(R))
