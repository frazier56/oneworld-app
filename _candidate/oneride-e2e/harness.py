import json, base64, time, sys
from playwright.sync_api import sync_playwright
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
uid="11111111-2222-3333-4444-555555555555"
exp=int(time.time())+86400
jwt=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":uid,"role":"authenticated","aud":"authenticated","exp":exp,"email":"t@example.com"})+".sig"
user={"id":uid,"aud":"authenticated","role":"authenticated","email":"t@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
sess={"access_token":jwt,"refresh_token":"r","expires_at":exp,"expires_in":86400,"token_type":"bearer","user":user}
catalog=[{"tag":t,"positive":p,"sort":i} for i,(t,p) in enumerate([("clean_car",True),("safe_driving",True),("late_pickup",False),("unsafe_driving",False),("rude",False),("other",False)])]
prompt=[{"prompt_id":"p1","app":"oneride","source_kind":"ride","source_id":"r1","about_role":"driver","reviewee_id":"d1","reviewee_name":"Rodrigo De Jesus","reviewee_photo":None,"created_at":"2026-12-15T00:00:00Z"}]
posted=[]
def run(url, shots):
    p=sync_playwright().start()
    if True:
        b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}); 
        ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token', %s)" % json.dumps(json.dumps(sess)))
        pg=ctx.new_page()
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        def h(route):
            u=route.request.url
            def ok(body,st=200): route.fulfill(status=st,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(body))
            if route.request.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
            if "/auth/v1/user" in u: return ok(user)
            if "rpc/my_review_prompts" in u: return ok(prompt)
            if "rpc/submit_member_review" in u: posted.append(route.request.post_data); return ok("rev1")
            if "review_tag_catalog" in u: return ok(catalog)
            if "ride_requests" in u and "select=dropoff" in u.replace("%2C",",").replace("%20"," "): return ok({"dropoff":{"label":"Bancolombia ATMs, Medellín"},"pickup_at":"2026-12-15T15:00:00Z"})
            if "rpc/my_onboarding_status" in u: return ok([{"is_required":False,"is_complete":True,"full_name":"Test Rider","location":"Medellin"}])
            if "/rest/v1/profiles" in u: return ok([{"full_name":"Test Rider","photo_url":None,"job_title":"","signup_app":"oneride","id":uid}])
            if "/rest/v1/" in u: return ok([])
            return ok({})
        ctx.route("**/auth.oneworldlabs.ai/**",h)
        pg.goto(url); pg.wait_for_timeout(2500)
        return b,pg,errs
if __name__=="__main__":
    b,pg,errs=run("http://localhost:8791/rides","")
    pg.wait_for_timeout(1500)
    pg.screenshot(path="/home/claude/e2e/s1.png")
    print("dialog:",pg.locator('[role=dialog]').count(), errs[:3])
    if pg.locator('[role=dialog]').count():
        print(pg.locator('[role=dialog]').inner_text()[:300])
        sub=pg.get_by_role("button",name="Submit")
        print("submit disabled before star:",sub.is_disabled())
        pg.get_by_role("radio").nth(2).click(); pg.wait_for_timeout(300)   # 3 stars
        print("3 stars -> disabled:",sub.is_disabled(), "hint:",pg.get_by_text("Pick at least one reason.").count())
        pg.screenshot(path="/home/claude/e2e/s2.png")
        pg.get_by_role("button",name="Late pickup").click(); pg.wait_for_timeout(200)
        print("with reason -> disabled:",sub.is_disabled())
        pg.get_by_role("radio").nth(3).click(); pg.wait_for_timeout(200)
        print("4 stars -> disabled:",sub.is_disabled())
        pg.get_by_role("radio").nth(4).click(); pg.wait_for_timeout(200)
        print("5 stars -> disabled:",sub.is_disabled())
        sub.click(); pg.wait_for_timeout(500); print("posted:",posted)
    b.close()
