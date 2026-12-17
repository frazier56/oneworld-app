import asyncio,json,base64,re,sys
from playwright.async_api import async_playwright
def b64(o):return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
JWT=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":"me","exp":4102444800,"aud":"authenticated","role":"authenticated","email":"t@x.co"})+".sig"
USER={"id":"me","aud":"authenticated","role":"authenticated","email":"t@x.co","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
SESS={"access_token":JWT,"refresh_token":"r","expires_at":4102444800,"expires_in":3600,"token_type":"bearer","user":USER}
DR=[{"driver_id":"d1","full_name":"Ana Rojas","photo_url":None,"score":62,"year":2020,"make":"Kia","model":"Rio","colour":"Blanco","verified":True,"public_service":False,"ride_rating":4.8,"ride_reviews":12},
{"driver_id":"d2","full_name":"Beto Mejía","photo_url":None,"score":None,"year":2022,"make":"Mercedes-Benz","model":"E 300","colour":"Negro","verified":True,"public_service":False,"ride_rating":None,"ride_reviews":0},
{"driver_id":"d3","full_name":"Carla Ruiz","photo_url":None,"score":40,"year":2019,"make":"Renault","model":"Duster","colour":"Gris","verified":False,"public_service":False,"ride_rating":None,"ride_reviews":0}]
CL=[{"driver_id":"d1","confirmed_class":"regular","suggested_class":"regular","is_luxury":False},{"driver_id":"d2","confirmed_class":"comfort","suggested_class":"comfort","is_luxury":True},{"driver_id":"d3","confirmed_class":None,"suggested_class":"small_suv","is_luxury":False}]
PR=[{"driver_id":"d1","city":"Cali","online":True,"away_until":"2099-01-05"},{"driver_id":"d2","city":"Medellín","online":True,"away_until":None},{"driver_id":"d3","city":"Medellín","online":False,"away_until":None}]
VEH={"id":"v1","year":2022,"make":"Mercedes-Benz","model":"E 300","colour":"Negro","plate":"ABC123","verified_at":None,"service_type":"private","operation_card":None,"vehicle_class":None,"suggested_class":"comfort","is_luxury":True}
def j(rt,data,status=200):return rt.fulfill(status=status,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(data))
async def handler(rt):
    u=rt.request.url;acc=rt.request.headers.get("accept","")
    if rt.request.method=="OPTIONS":return await rt.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
    if "/auth/v1/user" in u:return await j(rt,USER)
    if "/rpc/my_onboarding_status" in u:return await j(rt,[{"is_required":False,"is_complete":True,"full_name":"Test User"}])
    if "/rest/v1/profiles" in u and "pgrst.object" in acc:return await j(rt,{"full_name":"Test User","photo_url":None,"job_title":None,"signup_app":"oneride"})
    if "/rpc/ride_public_drivers" in u:return await j(rt,DR)
    if "/rpc/ride_driver_classes" in u:return await j(rt,CL if not CLFAIL[0] else {"message":"x"},200 if not CLFAIL[0] else 503)
    if "/rest/v1/ride_driver_presence" in u:return await j(rt,PR)
    if "/rest/v1/ride_vehicles" in u and "owner_id" in u:return await j(rt,VEH) if "pgrst.object" in acc else await j(rt,[VEH])
    if "pgrst.object" in acc:return await j(rt,{"code":"PGRST116","message":"none"},406)
    if "/rest/v1/rpc/" in u:return await j(rt,[])
    if "/rest/v1/" in u:return await j(rt,[])
    return await j(rt,{})
CLFAIL=[False]
async def run(lang,theme,w,page,extra="",note=None):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        ctx=await b.new_context(viewport={"width":w,"height":780})
        await ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('oneworld-lang','%s');localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('ow_ride_loc_ok_v1','1')"%(json.dumps(json.dumps(SESS)),lang,theme))
        pg=await ctx.new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:160]))
        await pg.route("**/auth.oneworldlabs.ai/**",handler)
        await pg.goto("http://localhost:8765"+page+extra,wait_until="load");await pg.wait_for_timeout(2500)
        txt=await pg.inner_text("body")
        ov=await pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
        dark=await pg.evaluate("document.documentElement.classList.contains('dark')")
        shot=f"/tmp/d2cwork/shots/{page.strip('/').replace('/','_')}_{lang}_{theme}_{w}.png"
        await pg.screenshot(path=shot,full_page=True)
        await b.close();return txt,ov,dark,errs,shot
async def main():
    import os;os.makedirs("/tmp/d2cwork/shots",exist_ok=True)
    res=[]
    combos=[(l,t,w) for l in("en","co") for t in("light","dark") for w in(390,320)]
    checks={
     "/rides/drivers":{"en":["Luxury only","In Medellín now","Offline","Back "],"co":["Solo lujo","En Medellín ahora","Desconectado","Regresa"]},
     "/rides/request?to=d1,d2":{"en":["Still ask","is away until"],"co":["Pedir igual","fuera hasta el"]},
     "/rides/vehicle":{"en":["Approved by One World"],"co":["Aprobado por One World"]},
     "/rides":{"en":["Where you drive"],"co":["Dónde conduce usted"]},
    }
    bad=0
    for page,ck in checks.items():
        for l,t,w in combos:
            txt,ov,dark,errs,shot=await run(l,t,w,page)
            miss=[s for s in ck[l] if s not in txt]
            if page=="/rides":
                pass
            flag=bool(miss) or ov or errs or (t=="dark")!=dark
            if flag:bad+=1
            print(("FAIL" if flag else "ok  "),page,l,t,w,"missing:",miss,"overflow:",ov,"dark:",dark,errs[:2])
    print("bad",bad)
asyncio.run(main())
