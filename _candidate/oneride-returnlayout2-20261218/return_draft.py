exec(open('/tmp/rl2t/head.py').read())
import sys
from playwright.sync_api import sync_playwright
PU="Calle 10 #43-50, Medellín"; DR="Aeropuerto José María Córdova, Rionegro"
nowms=int(time.time()*1000)
draft={"label":PU,"vi":{"c":"CO","l":PU,"s":"place"},"since":nowms-5000,"rt":True,"pu":PU,"st":[],"dr":DR,"dt":"2026-12-20","tm":"08:00","no":"","md":"offer","of":"30000","ck":"regular","lx":False,
 "gg":{"pu":{"l":PU,"g":{"id":"pl1","scope":uid,"country":"CO","lat":6.2088,"lng":-75.5671,"cont":None}},"st":[],"dr":{"l":DR,"g":{"id":"pl2","scope":uid,"country":"CO","lat":6.1645,"lng":-75.4231,"cont":None}}},"rd":None,"rk":"08:00","nd":[],"ot":"","pt":{"b":"","w":"","u":"lb","s":"","h":""}}
row={"id":"22222222-2222-2222-2222-222222222222","rider_id":uid,"pickup":{"label":PU},"stops":[],"dropoff":{"label":DR},"created_at":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"status":"open","pickup_at":"2026-12-20T13:00:00Z","currency":"COP","price_mode":"offer","offer_amount":30000}
def h2(route):
    u=route.request.url
    if route.request.method=="GET" and "/rest/v1/ride_requests" in u and "rider_id" in u:
        return route.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=json.dumps([row]))
    return handler(route)
def run(port,label):
    res=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        for w,loc in((390,"en-US"),(320,"es-CO"),(360,"en-US")):
            ctx=b.new_context(viewport={"width":w,"height":900},locale=loc,is_mobile=True,has_touch=True)
            ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('ow_ride_pending_%s',%s);"%(json.dumps(json.dumps(sess)),uid,json.dumps(json.dumps(draft))))
            ctx.route("**/auth.oneworldlabs.ai/**",h2); ctx.route("**/*.supabase.co/**",h2)
            pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:100]))
            pg.goto("http://127.0.0.1:%d/rides/request"%port,wait_until="networkidle"); time.sleep(2.2)
            time.sleep(1.0)
            pg.evaluate("()=>{const b=Array.from(document.querySelectorAll('button')).find(x=>/Check again|Verificar|Comprobar|Revisar de nuevo|Volver a/i.test(x.textContent));if(b)b.click()}")
            time.sleep(2.2)
            for t in ("Send request","Enviar solicitud","Send return request","Enviar solicitud de regreso","Send ride request"):
                bt=pg.query_selector('button:has-text("%s")'%t)
                if bt: bt.evaluate("e=>e.click()"); break
            time.sleep(1.2)
            body=pg.inner_text("body"); vals=pg.evaluate("Array.from(document.querySelectorAll('input')).map(i=>i.value).filter(Boolean)")
            chk=("Checking the pickup country" in body) or ("Revisando el país" in body) or ("We could not confirm the pickup country" in body) or ("No pudimos confirmar el país" in body)
            res.append((w,loc,"returnform:"+str(("Return ride request" in body) or ("regreso" in body.lower())),"first_input_is_old_dropoff:"+str(bool(vals) and DR in vals[0]),"country_msg_shown:"+str(chk),errs[:1]))
            ctx.close()
        b.close()
    print(label); [print(" ",r) for r in res]
run(int(sys.argv[1]),sys.argv[2])
