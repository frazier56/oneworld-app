# Real-browser test of post management against the built bundle, with a mocked backend. Usage: browser_posts.py <lang> <theme> <width> [shots]
import asyncio,json,base64,sys,time,re
from playwright.async_api import async_playwright
lang=sys.argv[1] if len(sys.argv)>1 else "en";theme=sys.argv[2] if len(sys.argv)>2 else "light";W=int(sys.argv[3]) if len(sys.argv)>3 else 390;SH=len(sys.argv)>4
PORT=8843;U="b0000000-0000-4000-8000-000000000001"
def b64(o):return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
jwt=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":U,"exp":4102444800,"aud":"authenticated","role":"authenticated","email":"t@x.co"})+".sig"
usr={"id":U,"aud":"authenticated","role":"authenticated","email":"t@x.co","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
se={"access_token":jwt,"refresh_token":"r","expires_at":4102444800,"expires_in":3600,"token_type":"bearer","user":usr}
def post(i,vis="public"):return {"id":"c0000000-0000-4000-8000-00000000000%d"%i,"user_id":U,"media_url":"http://localhost:%d/__img/p%d.jpg"%(PORT,i),"thumbnail_url":None,"media_type":"image","caption":"post %d"%i,"likes_count":0,"comments_count":0,"shares_count":0,"source":"upload","source_post_url":None,"created_at":"2026-12-%02dT10:00:00Z"%(20-i),"topic":None,"identity":None,"display_fit":None,"cta_label":None,"cta_kind":None,"cta_target":None,"visibility":vis,"sort_order":None}
S={"posts":[post(i,"archived" if i==3 else "private" if i==5 else "public") for i in range(1,9)],"log":[],"failDel":False,"delCalls":0,"failVis":False,"failOrd":False}
def h():return {"access-control-allow-origin":"*"}
async def ful(rt,d,st=200):await rt.fulfill(status=st,content_type="application/json",headers={**h(),"content-range":"0-0/*"},body=json.dumps(d))
async def handler(rt):
    url=rt.request.url;acc=rt.request.headers.get("accept","");m=rt.request.method
    if m=="OPTIONS":return await rt.fulfill(status=204,headers={**h(),"access-control-allow-headers":"*","access-control-allow-methods":"*"})
    if "/auth/v1/user" in url:return await ful(rt,usr)
    body=json.loads(rt.request.post_data or "{}") if m in("POST","PATCH") and rt.request.post_data else {}
    if "/rest/v1/media_posts" in url:
        if m=="GET":
            q=url.split("?",1)[1] if "?" in url else ""
            if "head=true" in url or "count" in rt.request.headers.get("prefer",""):return await ful(rt,[])
            return await ful(rt,[dict(p) for p in S["posts"]])
        if m=="PATCH":
            S["log"].append("patch:"+body.get("visibility",""))
            if S["failVis"]:return await ful(rt,{"message":"boom"},500)
            import urllib.parse as up;ids=re.search(r"[?&]id=in\.\(([^)]*)\)",up.unquote(url));ids=[x.strip('"') for x in ids.group(1).split(",")] if ids else []
            out=[]
            for p in S["posts"]:
                if p["id"] in ids:p["visibility"]=body["visibility"];out.append({"id":p["id"]})
            return await ful(rt,out)
        if m=="DELETE":
            S["delCalls"]+=1;S["log"].append("delete")
            await asyncio.sleep(0.4)
            if S["failDel"]:return await ful(rt,{"message":"nope"},500)
            i=re.search(r"id=eq\.([^&]*)",url).group(1)
            S["posts"]=[p for p in S["posts"] if p["id"]!=i];return await rt.fulfill(status=204,headers=h())
    if "/rpc/reorder_media_posts" in url:
        S["log"].append("reorder")
        if S["failOrd"]:return await ful(rt,{"message":"boom"},500)
        ids=body["p_ids"];order={x:k for k,x in enumerate(ids)}
        for p in S["posts"]:p["sort_order"]=order.get(p["id"])
        S["posts"].sort(key=lambda p:(p["sort_order"] is not None,p["sort_order"] or 0));return await ful(rt,len(ids))
    if "/storage/v1" in url:return await ful(rt,[])
    if "/rest/v1/profiles" in url:return await ful(rt,{"id":U,"full_name":"Test User","photo_url":None,"signup_app":"onesocial","is_public":True} if "pgrst.object" in acc else [{"id":U,"full_name":"Test User","photo_url":None,"signup_app":"onesocial","is_public":True}])
    if "/rpc/my_onboarding_status" in url:return await ful(rt,[{"is_required":False,"is_complete":True,"full_name":"Test"}])
    if "pgrst.object" in acc:return await ful(rt,{"code":"PGRST116","message":"none"},406)
    return await ful(rt,[])
R=[]
def ok(n,c):R.append((n,bool(c)));print(("ok  " if c else "FAIL"),n)
async def ids(pg):return await pg.eval_on_selector_all("[data-ow=post-tile]","els=>els.map(e=>e.querySelector('button').getAttribute('aria-label'))")
async def hold(pg,sel,ms=420,dx=0,dy=0,to=None):
    el=pg.locator(sel).first;await el.scroll_into_view_if_needed();bb=await el.bounding_box();x=bb["x"]+bb["width"]/2;y=bb["y"]+bb["height"]/2
    await pg.mouse.move(x,y);await pg.mouse.down();await pg.wait_for_timeout(ms)
    if to:
        tb=await pg.locator(to).first.bounding_box();await pg.mouse.move(tb["x"]+tb["width"]/2,tb["y"]+tb["height"]/2,steps=8);await pg.wait_for_timeout(150)
    await pg.mouse.up()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        c=await b.new_context(viewport={"width":W,"height":780},has_touch=False)
        await c.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('oneworld-lang','%s');localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('ow.photoAccess','while')"%(json.dumps(json.dumps(se)),lang,theme))
        await c.route("**/auth.oneworldlabs.ai/**",handler)
        pg=await c.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://localhost:%d/profile"%PORT,wait_until="load");await pg.wait_for_timeout(5000);await pg.add_style_tag(content="[aria-labelledby=profile-nudge-title]{display:none!important}")
        tile="[data-ow=post-tile]"
        n=await pg.locator(tile).count();ok("own grid shows first page incl. archived+private (%d)"%n,n>=6)
        if n==0:
            print((await pg.inner_text("body"))[:400]);await pg.screenshot(path="/tmp/ppo/shots/debug.png")
        await pg.locator(tile).first.scroll_into_view_if_needed()
        ok("archived tile marked",await pg.locator("[data-vis=archived]").count()==1 and "grayscale" in await pg.locator("[data-vis=archived] > div").first.get_attribute("class"))
        ok("private tile badge",(("Private" if lang=="en" else "Privada") in await pg.locator("[data-vis=private]").first.inner_text()))
        tag=f"{lang}_{theme}_{W}"
        if SH:await pg.screenshot(path=f"/tmp/ppo/shots/{tag}_grid.png")
        # tap opens viewer, not select
        await pg.locator(tile+" button").first.click();await pg.wait_for_timeout(500)
        ok("plain tap opens viewer, no bar",await pg.locator("[data-ow=post-select-bar]").count()==0)
        await pg.keyboard.press("Escape");await pg.wait_for_timeout(300)
        if SH:await pg.screenshot(path="/tmp/ppo/shots/dbg_afteresc.png")
        if await pg.locator("[data-ow=post-tile]").count()==0:await pg.reload();await pg.wait_for_timeout(4000)
        # hold -> select mode
        await hold(pg,tile+":nth-child(1)");await pg.wait_for_timeout(300)
        ok("hold enters select mode with bar",await pg.locator("[data-ow=post-select-bar]").count()==1)
        bar=await pg.inner_text("[data-ow=post-select-bar]");ok("bar copy in "+lang+": "+bar.replace("\n"," | "),("Eliminar" in bar and "Archivar" in bar and "Hacer privada" in bar and "Cancelar" in bar) if lang=="es" else ("Delete" in bar and "Archive" in bar and "Make private" in bar and "Cancel" in bar))
        if SH:await pg.screenshot(path=f"/tmp/ppo/shots/{tag}_select.png")
        # drag reorder: hold tile1 and move onto tile3 (positions), release
        order0=await ids(pg)
        await hold(pg,tile+":nth-child(1)",to=tile+":nth-child(4)");await pg.wait_for_timeout(600)
        order1=await ids(pg);ok("drag moved tile 1 to slot 4 (%s -> %s)"%(order0[:5],order1[:5]),order1!=order0 and order1[3]==order0[0])
        ok("order saved once via rpc (log %s)"%S["log"],S["log"].count("reorder")==1)
        await pg.reload();await pg.wait_for_timeout(4500);await pg.add_style_tag(content="[aria-labelledby=profile-nudge-title]{display:none!important}")
        order2=await ids(pg);ok("reload keeps order",order2==order1)
        # failed reorder reverts
        S["failOrd"]=True
        await hold(pg,tile+":nth-child(2)",to=tile+":nth-child(5)");await pg.wait_for_timeout(700)
        ok("failed reorder shows message and reverts",await pg.locator("[data-ow=post-msg]").count()==1 and await ids(pg)==order2)
        S["failOrd"]=False
        # cancel
        await pg.click("[data-ow=post-cancel]");await pg.wait_for_timeout(200)
        ok("cancel leaves select mode",await pg.locator("[data-ow=post-select-bar]").count()==0)
        # archive two
        await hold(pg,tile+":nth-child(1)");await pg.wait_for_timeout(200);await pg.locator(tile+":nth-child(6) button").click();await pg.wait_for_timeout(200)
        await pg.click("[data-ow=post-archive]");await pg.wait_for_timeout(1500)
        ok("archive set 2 posts archived (log %s)"%S["log"][-2:],sum(1 for x in S["posts"] if x["visibility"]=="archived")==3)
        ok("archived remain visible, greyed, on own view",await pg.locator("[data-vis=archived]").count()==3)
        # make private
        await hold(pg,tile+":nth-child(4)");await pg.wait_for_timeout(200)
        await pg.click("[data-ow=post-private]");await pg.wait_for_timeout(1500)
        ok("make private worked",sum(1 for x in S["posts"] if x["visibility"]=="private")==2)
        # failed visibility keeps
        S["failVis"]=True
        await hold(pg,tile+":nth-child(6)");await pg.wait_for_timeout(200);await pg.click("[data-ow=post-archive]");await pg.wait_for_timeout(900)
        ok("failed archive shows error, bar kept",await pg.locator("[data-ow=post-msg]").count()==1 and await pg.locator("[data-ow=post-select-bar]").count()==1)
        S["failVis"]=False;await pg.click("[data-ow=post-cancel]")
        # delete: failed delete
        S["failDel"]=True;before=await pg.locator(tile).count()
        await hold(pg,tile+":nth-child(5)");await pg.wait_for_timeout(200);await pg.click("[data-ow=post-delete]");await pg.wait_for_timeout(300)
        ok("delete asks for confirm first",await pg.locator("[data-ow=post-delete-confirm]").count()==1 and S["delCalls"]==0)
        if SH:await pg.screenshot(path=f"/tmp/ppo/shots/{tag}_confirm.png")
        await pg.click("[data-ow=post-delete-yes]");await pg.wait_for_timeout(1800);await pg.screenshot(path="/tmp/ppo/shots/dbg_fail.png");print("T+1.8",await pg.locator(tile).count());await pg.wait_for_timeout(3000);print("T+4.8",await pg.locator(tile).count(),await pg.locator("[data-ow=post-msg]").count())
        print("DBG",before,await pg.locator(tile).count(),await pg.locator("[data-ow=post-msg]").count(),S["log"][-3:],S["delCalls"]);ok("failed delete: post still in view, message shown",await pg.locator(tile).count()==before and await pg.locator("[data-ow=post-msg]").count()==1)
        # double tap delete once
        S["failDel"]=False;S["delCalls"]=0
        await pg.click("[data-ow=post-delete]");await pg.wait_for_timeout(200)
        await pg.dblclick("[data-ow=post-delete-yes]");await pg.wait_for_timeout(2200)
        ok("double tap deleted once (calls %d)"%S["delCalls"],S["delCalls"]==1)
        ok("post gone after success",len(S["posts"])==7 and "post 5" not in await ids(pg))
        ok("no page errors %s"%errs[:2],not errs)
        await b.close()
    bad=[n for n,c in R if not c];print("RESULT",len(R)-len(bad),"/",len(R),"FAIL:" ,bad)
    sys.exit(1 if bad else 0)
asyncio.run(main())
