import json,re,sys,time,base64
from playwright.sync_api import sync_playwright
UID="11111111-1111-4111-8111-111111111111"
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).rstrip(b'=').decode()
JWT=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":UID,"role":"authenticated","aud":"authenticated","exp":4102444800,"email":"t@example.com"})+".sig"
USER={"id":UID,"aud":"authenticated","role":"authenticated","email":"t@example.com","app_metadata":{"provider":"email"},"user_metadata":{"full_name":"Test Owner"},"created_at":"2026-01-01T00:00:00Z"}
SESSION={"access_token":JWT,"refresh_token":"r","token_type":"bearer","expires_in":999999,"expires_at":4102444800,"user":USER}
def post(i,topic=None,identity=None,vis="public",likes=0,cap=None):
    return {"id":f"00000000-0000-4000-8000-00000000000{i}","user_id":UID,"media_url":f"https://img.test/p{i}.svg","thumbnail_url":f"https://img.test/p{i}.svg","media_type":"image","caption":cap or f"Post {i}","likes_count":likes,"comments_count":0,"shares_count":0,"source":"upload","source_post_url":None,"created_at":f"2026-12-1{i}T10:00:00Z","topic":topic,"identity":identity,"display_fit":"fit","cta_label":None,"cta_kind":None,"cta_target":None,"visibility":vis,"sort_order":None}
def make_state(kind="full"):
    posts=[post(1,"event",None,likes=3),post(2,None,"business"),post(3,None,"professional",likes=1),post(4,"home_sale"),post(5,"job"),post(6,None,None,vis="archived")]
    if kind=="plain": posts=[post(1),post(2)]
    items=[{"id":f"i{p['id'][-1]}","post_id":p["id"],"media_url":p["media_url"],"media_type":"image","thumbnail_url":p["media_url"],"position":0} for p in posts]
    if kind!="plain": items.append({"id":"i22","post_id":posts[1]["id"],"media_url":"https://img.test/p7.svg","media_type":"image","thumbnail_url":"https://img.test/p7.svg","position":1})
    return {"posts":posts,"items":items,"log":[],"fail":set(),"cfail":set(),"hold":set(),"held":[],"comments":[{"id":"c1","content":"Great shot","created_at":"2026-12-17T12:00:00Z","user_id":UID,"media_item_id":posts[0]["id"]},{"id":"c2","content":"Second comment","created_at":"2026-12-17T13:00:00Z","user_id":UID,"media_item_id":posts[0]["id"]}]}
SVG='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#2a6"/><circle cx="150" cy="200" r="90" fill="#fff"/></svg>'
def run(base,fn,lang="en",dark=False,width=390,kind="full",uid_ok=True,height=800):
    st=make_state(kind)
    with sync_playwright() as p:
        b=p.chromium.launch()
        ctx=b.new_context(viewport={"width":width,"height":height},has_touch=True,is_mobile=True,device_scale_factor=2)
        ctx.add_init_script(f"""try{{localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',{json.dumps(json.dumps(SESSION))});localStorage.setItem('ow.lang','{lang}');localStorage.setItem('oneworld-lang','{lang}');localStorage.setItem('oneworld-theme','{'dark' if dark else 'light'}');localStorage.setItem('ow.photoAccess','while')}}catch(e){{}}""")
        pg=ctx.new_page(); errs=[]; pg.on("console",lambda m:print("CONSOLE",m.text[:200]) if "RFERR" in m.text else None)
        pg.on("pageerror",lambda e:errs.append(str(e)))
        def h(route):
            req=route.request; url=req.url; m=req.method
            if "img.test" in url:
                mi=re.search(r"p(\d)",url); k=int(mi.group(1)) if mi else 0
                dim={1:(360,1200),2:(1200,300),3:(800,800)}.get(k,(300,400)); sv=f'<svg xmlns="http://www.w3.org/2000/svg" width="{dim[0]}" height="{dim[1]}" viewBox="0 0 {dim[0]} {dim[1]}"><rect width="{dim[0]}" height="{dim[1]}" fill="#2a6"/><rect x="4" y="4" width="{dim[0]-8}" height="{dim[1]-8}" fill="none" stroke="#fff" stroke-width="8"/></svg>'
                return route.fulfill(status=200,content_type="image/svg+xml",body=sv,headers={"access-control-allow-origin":"*"})
            fl=st.get("fail",set())
            if fl and re.search(r"/rest/v1/media_posts",url) and m in fl: return route.fulfill(status=503,headers={"access-control-allow-origin":"*","content-type":"application/json"},body='{"message":"x"}')
            if fl and "/rpc/" in url and "rpc" in fl: return route.fulfill(status=503,headers={"access-control-allow-origin":"*","content-type":"application/json"},body='{"message":"x"}')
            if "/auth/v1/user" in url: return route.fulfill(status=200,content_type="application/json",body=json.dumps(USER))
            if "/auth/v1/token" in url: return route.fulfill(status=200,content_type="application/json",body=json.dumps(SESSION))
            if "my_onboarding_status" in url: return route.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=json.dumps([{"is_required":False,"is_complete":True}]))
            mm=re.search(r"/rest/v1/([a-z_]+)",url)
            if mm:
                t=mm.group(1); hd={"access-control-allow-origin":"*","content-type":"application/json"}
                if m=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
                if t=="media_comments":
                    def fin(status,body):
                        if m in st["hold"]:
                            st["held"].append((m,route,status,body))
                            if st.get("once",True): st["hold"].discard(m)
                            return
                        route.fulfill(status=status,headers=hd,body=body)
                    cf=st.get("cfail",set())
                    if m=="POST":
                        body=json.loads(req.post_data or "{}")
                        if m in cf: return fin(503,'{"message":"x"}')
                        st["comments"].append({"id":"c%d"%(len(st["comments"])+10),"content":body.get("content"),"created_at":"2026-12-18T12:%02d:00Z"%len(st["comments"]),"user_id":body.get("user_id",UID),"media_item_id":body.get("media_item_id")}); st["log"].append(("CPOST",body,url)); return fin(201,"")
                    if m=="DELETE":
                        if m in cf: return fin(503,'{"message":"x"}')
                        q=re.search(r"id=eq\.([\w-]+)",url); st["comments"]=[c for c in st["comments"] if not q or c["id"]!=q.group(1)]; st["log"].append(("CDEL",q.group(1) if q else None,url)); return fin(204,"")
                    if m=="GET":
                        if m in cf: return fin(503,'{"message":"x"}')
                        q=re.search(r"media_item_id=eq\.([\w-]+)",url)
                        rows_=[c for c in st["comments"] if not q or c["media_item_id"]==q.group(1)]
                        st["log"].append(("CGET",q.group(1) if q else None,url))
                        return fin(200,json.dumps(rows_))
                if t=="media_posts":
                    if m=="PATCH":
                        body=json.loads(req.post_data or "{}"); q=re.search(r"id=eq\.([0-9a-f-]+)",url); st["log"].append(("PATCH",body,url))
                        if q:
                            for r in st["posts"]:
                                if r["id"]==q.group(1): r.update(body)
                            return route.fulfill(status=200,headers=hd,body=json.dumps([{"id":q.group(1)}]))
                        return route.fulfill(status=200,headers=hd,body="[]")
                    if m=="GET":
                        if st.get("cntfail") and "select=comments_count" in url: return route.fulfill(status=503,headers=hd,body='{"message":"x"}')
                        for r_ in st["posts"]: r_["comments_count"]=len([c for c in st["comments"] if c["media_item_id"]==r_["id"]])
                        q=re.search(r"id=eq\.([0-9a-f-]+)",url)
                        if q and "pgrst.object" in req.headers.get("accept",""):
                            one=[r_ for r_ in st["posts"] if r_["id"]==q.group(1)]
                            return route.fulfill(status=200,headers=hd,body=json.dumps(one[0] if one else None)) if one else route.fulfill(status=406,headers=hd,body="{}")
                        q2=re.search(r"[?&]id=eq\.([0-9a-f-]+)",url)
                        if q2 and "pgrst.object" not in req.headers.get("accept",""): return route.fulfill(status=200,headers=hd,body=json.dumps([r_ for r_ in st["posts"] if r_["id"]==q2.group(1)]))
                        return route.fulfill(status=200,headers=hd,body=json.dumps(st["posts"]))
                if t=="media_post_items": return route.fulfill(status=200,headers=hd,body=json.dumps(st["items"]))
                if t=="profiles":
                    o={"id":UID,"full_name":"Test Owner","photo_url":None,"job_title":"Tester","signup_app":"onesocial","username":"tester","onboarding_complete":True,"onboarded":True}
                    return route.fulfill(status=200,headers=hd,body=json.dumps(o if "pgrst.object" in req.headers.get("accept","") else [o]))
                if "pgrst.object" in (req.headers.get("accept","")): return route.fulfill(status=200,headers=hd,body="null") if False else route.fulfill(status=406,headers=hd,body=json.dumps({"code":"PGRST116","message":"none"}))
                return route.fulfill(status=200,headers=hd,body="[]")
            if "/rpc/" in url or "/functions/v1/" in url: return route.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body="null")
            if "supabase.co" in url or "auth.oneworldlabs.ai" in url: return route.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body="{}")
            route.continue_()
        ctx.route(re.compile(r".*(supabase\.co|auth\.oneworldlabs\.ai|img\.test).*"),h)
        res=fn(pg,st,base,errs)
        b.close(); return res,errs,st
def release(st,i=0):
    m,route,status,body=st["held"].pop(i)
    route.fulfill(status=status,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=body)
if __name__=="__main__":
    def t(pg,st,base,errs):
        pg.goto(base+"/profile"); pg.wait_for_timeout(4000); pg.screenshot(path="/tmp/mt5/res/shot_profile.png",full_page=False)
        return pg.evaluate("document.body.innerText.slice(0,600)")
    r,e,_=run("http://127.0.0.1:4181",t)
    print(r); print(e[:3])
