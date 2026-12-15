import json,re,sys,os,base64
from playwright.sync_api import sync_playwright
MODE=os.environ.get("MODE","v3")
OUT="/tmp/v3t/out/"; os.makedirs(OUT,exist_ok=True)
if MODE=="v3":
    SRC="/tmp/v3/"; import subprocess
    NAMES=("index.html","404.html","app-version.json","index-DpAwH6VP.js")+tuple(x for x in subprocess.run(["git","-C","/tmp/v3","ls-files","--others","--exclude-standard","--","*.js"],capture_output=True,text=True).stdout.split() if "/" not in x)
else:
    SRC="/tmp/v2ov/"; NAMES=("index.html","404.html","app-version.json","index-DpAwH6VP.js")
CH={n:open(SRC+n,"rb").read() for n in NAMES}
if MODE!="v3":
    for n in ("Drivers-Bs6Ipg1X.js","Request-OWv9x01a.js"): CH[n]=open("/tmp/v2t/v2/"+n,"rb").read()
CT={"html":"text/html","js":"application/javascript","json":"application/json"}
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
UID="aaaaaaaa-0000-4000-8000-000000000001"
tok=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":UID,"aud":"authenticated","role":"authenticated","exp":4102444800,"email":"rider@example.com"})+".sig"
user={"id":UID,"aud":"authenticated","role":"authenticated","email":"rider@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
sess={"access_token":tok,"refresh_token":"r","token_type":"bearer","expires_in":999999,"expires_at":4102444800,"user":user}
NAD="bbbbbbbb-0000-4000-8000-000000000002"; ESN="22f15c21-2d4d-4d54-bea4-dfe546b22e7e"; DEAD="deadbeef-0000-4000-8000-000000000000"
def drv(i,n,sc): return {"driver_id":i,"full_name":n,"photo_url":None,"score":sc,"year":2020,"make":"Lexus","model":"TX","colour":"Black","verified":True,"public_service":False,"ride_rating":None,"ride_reviews":0}
DRV=[drv(NAD,"Nader Haddad",72.5),drv(ESN,"Esneyder Angarita",None)]
res=[]
def rec(n,ok,i=""): res.append(bool(ok)); print(("PASS " if ok else "FAIL ")+n+" "+str(i)[:200],flush=True)
def mk(b,loc,scheme,w,fail):
    ctx=b.new_context(viewport={"width":w,"height":844},is_mobile=True,locale=loc,timezone_id="America/Bogota",color_scheme=scheme)
    st={"created":[],"fail":fail,"calls":0}
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);try{localStorage.setItem('oneworld-ride-country','CO');%s}catch(e){}"%(json.dumps(json.dumps(sess)),"localStorage.setItem('oneworld-theme','dark');localStorage.setItem('oneworld-theme-chosen','1')" if scheme=="dark" else ""))
    pg=ctx.new_page(); pg.set_default_timeout(4000)
    def api(route):
        u=route.request.url; m=route.request.method; H={"access-control-allow-origin":"*"}
        if m=="OPTIONS": return route.fulfill(status=204,headers={**H,"access-control-allow-headers":"*","access-control-allow-methods":"*"})
        if "/auth/v1/user" in u: return route.fulfill(status=200,json=user,headers=H)
        if "/rpc/ride_public_drivers" in u:
            st["calls"]+=1
            if st["fail"]>0: st["fail"]-=1; return route.fulfill(status=503,json={"message":"down"},headers=H)
            return route.fulfill(status=200,json=DRV,headers=H)
        if "/rpc/ride_request_create" in u:
            st["created"].append(json.loads(route.request.post_data or "{}")); return route.fulfill(status=200,json="99999999-9999-4999-8999-999999999999",headers=H)
        if "/rest/v1/payment_methods" in u: return route.fulfill(status=200,json=[{"id":"pm1","brand":"visa","last4":"4242","alias":None,"handle":None,"method_type":"card","is_primary":True}],headers=H)
        if "/rest/v1/rpc/" in u: return route.fulfill(status=200,json={},headers=H)
        return route.fulfill(status=200,json=[],headers=H)
    pg.route("https://auth.oneworldlabs.ai/**",api); pg.route("https://wseblryyqxawvbjmylbo.supabase.co/**",api)
    def app(route):
        u=route.request.url.split("?")[0]; bn=u.rsplit("/",1)[-1]
        if bn in CH: return route.fulfill(status=200,body=CH[bn],content_type=CT[bn.rsplit(".",1)[-1]],headers={"cache-control":"no-store"})
        if route.request.resource_type=="document": return route.fulfill(status=200,body=CH["index.html"],content_type="text/html",headers={"cache-control":"no-store"})
        return route.continue_()
    pg.route("https://app.oneworldlabs.ai/**",app)
    return ctx,pg,st
def go(pg,url,w=3500): pg.goto(url,wait_until="domcontentloaded",timeout=45000); pg.wait_for_timeout(w); dis(pg)
def dis(pg):
    for sel in ('[data-ow-nudge=notifications] button','[data-ow=intro] button'):
        try:
            n=pg.locator(sel)
            if n.count(): n.last.click(timeout=2500); pg.wait_for_timeout(300)
        except Exception: pass
B="https://app.oneworldlabs.ai/rides"
def txt(pg): return pg.inner_text("body")
def fill(pg):
    try:
        pg.locator('#ride-pickup').fill("Calle 10 #40-20, Medellín"); pg.locator('#ride-dropoff').fill("Parque Lleras, Medellín")
    except Exception as ex: pass
def run():
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
  for lang,loc in (("en","en-US"),("es","es-CO")):
   for sch in ("light","dark"):
    t=f"[{lang}/{sch}] "
    # 1 stale-only: Request then Choose drivers must not carry the dead id nor count it
    ctx,pg,st=mk(b,loc,sch,390,0); go(pg,B+"/request?to="+DEAD)
    ch=pg.get_by_role("link",name=re.compile("Choose drivers|Elegir conductores"))
    href=ch.first.get_attribute("href") if ch.count() else ""
    rec(t+"stale-only: Choose drivers link does not carry dead id",DEAD not in (href or ""),href)
    ch.first.click(); pg.wait_for_timeout(2500); dis(pg)
    rec(t+"stale-only: directory URL has no dead id",DEAD not in pg.url,pg.url)
    cta=pg.get_by_role("button",name=re.compile("Request a ride|Pedir un viaje"))
    rec(t+"stale-only: no Request CTA with zero pressed rows",cta.count()==0 and pg.locator('button[aria-pressed="true"]').count()==0,cta.count())
    # select one then request works
    pg.get_by_text(re.compile("Esneyder")).first.click(); pg.wait_for_timeout(600)
    rec(t+"stale-only: selecting a driver afterwards counts exactly one",pg.locator('button[aria-pressed="true"]').count()==1 and bool(re.search(r"· 1|1\b",cta.first.inner_text())) ,cta.first.inner_text() if cta.count() else "none")
    ctx.close()
    # 1b directory opened directly with dead id + valid
    ctx,pg,st=mk(b,loc,sch,390,0); go(pg,B+"/drivers?to=%s,%s"%(DEAD,ESN))
    cta=pg.get_by_role("button",name=re.compile("Request a ride|Pedir un viaje"))
    rec(t+"directory drops dead id, count = pressed rows",pg.locator('button[aria-pressed="true"]').count()==1 and cta.count()==1 and cta.first.inner_text().strip().endswith("1") and DEAD not in pg.url,pg.url+" "+(cta.first.inner_text() if cta.count() else ""))
    ctx.close()
    # 2 mixed stale: Send must not create until explicit confirm of final set
    ctx,pg,st=mk(b,loc,sch,390,0); go(pg,B+"/request?to=%s,%s"%(NAD,DEAD))
    fill(pg); pg.wait_for_timeout(2500)
    send=pg.get_by_role("button",name=re.compile("Send request|Enviar solicitud|Send to|Enviar a"))
    if send.count(): send.last.click(); pg.wait_for_timeout(1500)
    rec(t+"mixed stale: first Send creates nothing",len(st["created"])==0,len(st["created"]))
    body=txt(pg)
    rec(t+"mixed stale: confirmation lists final recipient by name","Nader" in (pg.locator('[data-ow=ride-confirm-set]').inner_text() if pg.locator('[data-ow=ride-confirm-set]').count() else ""),body[-200:].replace("\n"," | "))
    conf=pg.locator('[data-ow=ride-confirm-set] button.btn-primary')
    if conf.count(): conf.click(); pg.wait_for_timeout(2500)
    rec(t+"mixed stale: after confirm exactly one request to only the valid driver",len(st["created"])==1 and st["created"][0].get("p_driver_ids",st["created"][0].get("driverIds",[NAD]))==[NAD] if st["created"] else False,st["created"])
    ctx.close()

    # 4 focus into confirmation panel, trapped, Escape cancels and returns focus to Send
    ctx,pg,st=mk(b,loc,sch,390,0); go(pg,B+"/request?to=%s,%s"%(NAD,DEAD)); fill(pg); pg.wait_for_timeout(2500)
    send=pg.get_by_role("button",name=re.compile("Send request|Enviar solicitud|Send to|Enviar a"))
    if send.count(): send.last.click(); pg.wait_for_timeout(900)
    inpanel=pg.evaluate("()=>{const p=document.querySelector('[data-ow=ride-confirm-set]');return !!p&&(document.activeElement===p||p.contains(document.activeElement))}")
    rec(t+"focus moves into confirmation panel on open",inpanel,pg.evaluate("()=>document.activeElement&&document.activeElement.tagName"))
    pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.wait_for_timeout(200)
    rec(t+"Tab stays trapped inside panel",pg.evaluate("()=>{const p=document.querySelector('[data-ow=ride-confirm-set]');return !!p&&p.contains(document.activeElement)}"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    rec(t+"Escape cancels, creates nothing, focus returns to Send",len(st["created"])==0 and pg.locator('[data-ow=ride-confirm-set]').count()==0 and pg.evaluate("()=>{const a=document.activeElement;return !!a&&a.getAttribute('data-ow')==='ride-send'}"),pg.evaluate("()=>document.activeElement&&(document.activeElement.getAttribute('data-ow')||document.activeElement.tagName)"))
    ctx.close()
    # 5 loading shimmer announces status, both screens (hold lookup 2.5s)
    for path,nm in (("/drivers","directory"),("/request?to="+NAD,"request")):
        ctx,pg,st=mk(b,loc,sch,390,0)
        def slow(route,pg=pg):
            import time; time.sleep(2.5); return route.fallback()
        pg.route("**/rpc/ride_public_drivers",slow)
        pg.goto(B+path,wait_until="domcontentloaded",timeout=45000); pg.wait_for_timeout(1800)
        sc,busy=pg.evaluate("()=>{const e=[...document.querySelectorAll('[role=status]')].filter(x=>/Loading drivers|Cargando conductores/.test(x.textContent));return [e.length,document.querySelectorAll('[aria-busy=true]').length]}")
        rec(t+"loading shimmer has localized status ("+nm+")",sc>=1 and busy>=1,(sc,busy))
        ctx.close()
    # 3 lookup 503 -> visible error + Retry, recovers without reload (directory)
    ctx,pg,st=mk(b,loc,sch,390,1); go(pg,B+"/drivers",4500)
    er=pg.locator('[data-lookup=error]')
    rec(t+"503 directory: visible error + Retry (no endless loading)",er.count()==1 and pg.locator(".ow-shimmer").count()==0,txt(pg)[:100].replace("\n"," | "))
    if er.count(): er.locator("button").click(); pg.wait_for_timeout(2500)
    rec(t+"503 directory: Retry recovers without reload",pg.locator('[data-driver-row]').count()>=2 and pg.locator('[data-lookup=error]').count()==0,pg.locator('[data-driver-row]').count())
    ctx.close()
    ctx,pg,st=mk(b,loc,sch,390,1); go(pg,B+"/request?to="+NAD,4500)
    er=pg.locator('[data-lookup=error]')
    rec(t+"503 request: visible error + Retry within 6s",er.count()==1 and pg.locator(".ow-shimmer").count()==0,txt(pg)[:80].replace("\n"," | "))
    if er.count(): er.locator("button").click(); pg.wait_for_timeout(2500)
    rec(t+"503 request: Retry recovers and shows driver",pg.locator("[data-selected-driver]").count()==1 and pg.locator('[data-lookup=error]').count()==0)
    rec(t+"no horizontal overflow",pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth"))
    pg.screenshot(path=f"/tmp/v3t/out/{MODE}_{lang}_{sch}.png")
    ctx.close()
  # 360 width confirm panel
  ctx,pg,st=mk(b,"en-US","light",360,0); go(pg,B+"/request?to=%s,%s"%(NAD,DEAD)); fill(pg); pg.wait_for_timeout(2500)
  s=pg.get_by_role("button",name=re.compile("Send request|Send to")); 
  if s.count(): s.last.click(); pg.wait_for_timeout(1000)
  rec("[360] confirm panel no overflow",pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth"))
  pg.screenshot(path=f"/tmp/v3t/out/{MODE}_360.png"); ctx.close(); b.close()
try: run()
except Exception as ex: print("ABORT",str(ex)[:200])
print("TOTAL",sum(res),"/",len(res)); sys.exit(0 if all(res) else 1)
