import json,time,base64,os,mimetypes,re
from urllib.parse import urlparse,parse_qs
import asyncio
async def sql(fn,body,db):
  L=lambda v:"null" if v is None else str(v) if isinstance(v,int) else "$q$"+str(v)+"$q$"
  a=",".join(f"{k}=>{L(v)}" for k,v in body.items())
  q=f"select set_config('t.uid','00000000-0000-0000-0000-000000000001',false); select coalesce(json_agg(x),'[]') from public.{fn}({a}) x"
  p=await asyncio.create_subprocess_exec("psql","-h","/tmp/car1pg","-p","5499","-U","postgres","-d",db,"-At","-q","-c",q,stdout=asyncio.subprocess.PIPE)
  o=(await p.communicate())[0].decode();return json.loads(o[o.index("["):])
UID="d0000000-0000-4000-8000-0000000000aa"
UA_WV="Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36"
def b(x):return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip("=")
NEW=re.compile("profession_(row_version|expected_version|save_nonce|category)")
CAP="window.Capacitor={platform:'android',isNativePlatform:()=>true,getPlatform:()=>'android',isPluginAvailable:()=>false,Plugins:{App:{getInfo:async()=>({version:'x',build:'%s'}),addListener:(n,f)=>{(window.__L=window.__L||{})[n]=[...(window.__L[n]||[]),f];return{remove(){}}},getLaunchUrl:async()=>window.__launch?{url:window.__launch}:null},Browser:{open:async o=>{(window.__opened=window.__opened||[]).push(o.url)},close:async()=>{window.__closed=(window.__closed||0)+1},addListener:()=>({remove(){}})}}};"
async def ctx(p,app,loc="en-US",w=390,h=844,dark=False,native="24",complete=True,setup=None,prof=None,mode="ok",old=None,init="",ua=None,signed=True,car=None):
  user={"id":UID,"aud":"authenticated","role":"authenticated","email":"t@example.com","phone":"+573001112233","app_metadata":{"provider":"email"},"user_metadata":{},"created_at":"2026-12-22T00:00:00Z"}
  now=int(time.time());tok=b({"alg":"HS256","typ":"JWT"})+"."+b({"sub":UID,"exp":now+36000,"role":"authenticated","aud":"authenticated"})+".x"
  sess={"access_token":tok,"refresh_token":"r","token_type":"bearer","expires_in":36000,"expires_at":now+36000,"user":user}
  c=await p.new_context(locale=loc,viewport={"width":w,"height":h},timezone_id="America/Bogota",color_scheme="dark" if dark else "light",user_agent=ua or (UA_WV if native else None),has_touch=True,service_workers="block")
  js="if(!sessionStorage.__i){sessionStorage.__i=1;"+("" if signed else "0&&")+"localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('oneworld-theme','%s');"%(json.dumps(json.dumps(sess)),"dark" if dark else "light")
  if setup: js+="localStorage.setItem('ow-setup:%s',JSON.stringify({...%s,ts:Date.now()}));"%(UID,json.dumps(setup))
  js+="}"+(CAP%native if native else "")+init
  await c.add_init_script(js)
  pg=await c.new_page();pg.errs=[];pg.calls=[];pg.miss=[];pg.mode=mode
  pg.P={"id":UID,"full_name":"Ana Test","photo_url":None,"bio":None,"job_title":None,"location":"Medellín, Antioquia, Colombia","identity_kinds":{},"signup_app":None,"is_public":True,"phone":"+573001112233","onboarding_completed_at":"2026-12-22T00:00:00Z" if complete else None,"profession_category":None,"profession_category_manual":False,"profession_category_stale":False,"profession_row_version":None,"profession_save_nonce":None,**(prof or {})}
  pg.complete=complete;pg.posts=[];pg.nav=[];pg.search="ok";pg.db="newdb";pg.idst=None;pg.start=[];pg.car=car;pg.saves=0;pg.exp=False;pg.bg=False
  pg.on("pageerror",lambda e:pg.errs.append(str(e)[:200]))
  pg.on("framenavigated",lambda f:pg.nav.append(f.url) if f==pg.main_frame else None)
  async def r_(route):
    rq=route.request;u=urlparse(rq.url);host=u.netloc;path=u.path
    H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","access-control-expose-headers":"*"}
    async def J(x,s=200): await route.fulfill(status=s,body=json.dumps(x),headers={**H,"content-type":"application/json"})
    if host=="app.oneworldlabs.ai":
      f=os.path.join(app,path.lstrip("/"))
      if old and path.endswith("index-WguBc3sX.js"): f=old
      if os.path.isdir(f): f=os.path.join(f,"index.html")
      if not os.path.isfile(f):
        if rq.resource_type!="document": return await route.fulfill(status=404,body="")
        f=os.path.join(app,"index.html")
      if f.endswith(".html") and os.environ.get("OLDHTML"):
        t=open(f).read(); t=re.sub(r"    <!-- drv1:.*?</style>\n","",t,flags=re.S); return await route.fulfill(status=200,content_type="text/html",body=t)
      return await route.fulfill(path=f,content_type="application/javascript" if f.endswith(".js") else mimetypes.guess_type(f)[0] or "application/octet-stream")
    if host.endswith("veriff.com"): return await route.fulfill(status=200,content_type="text/html",body="<h1>MOCK ID CHECK</h1>")
    if host.endswith("supabase.co") or host=="auth.oneworldlabs.ai":
      if rq.method=="OPTIONS": return await route.fulfill(status=200,headers=H,body="")
      q=parse_qs(u.query);body=None
      try: body=json.loads(rq.post_data or "null")
      except Exception: pass
      if rq.method!="GET" and "/rest/" in path or "/rpc/" in path or "/functions/" in path: pg.calls.append((rq.method,path.split("/v1/")[-1],body))
      if "ride_car_make_search" in path or "ride_car_model_search" in path:
        if pg.search=="401" or not rq.headers.get("authorization","").count("eyJ") or rq.headers.get("authorization","").endswith("y2yfMwSC_eh_jzI5eXsp6qD5zkl0OICtESV070EhRQM"): return await J({"code":"42501","message":"permission denied for function ride_car_make_search"},401)
        if pg.search=="503": return await J({"message":"unavailable"},503)
        if pg.search=="404": return await J({"code":"PGRST202","message":"Could not find the function public.ride_car_make_search in the schema cache"},404)
        if pg.search=="hang": import asyncio; await asyncio.sleep(40); return await J([])
        return await J(await sql(path.split("/")[-1],body,pg.db))
      if "my_identity_status" in path: return await J([{"verified":pg.idst=="approved","last_status":pg.idst,"provider":"veriff"}])
      if "functions/v1/identity-start" in path: pg.start.append(body); return await J({"url":"https://alchemy.veriff.com/v/TEST","sessionId":"s","provider":"veriff"})
      if "identity-veriff" in path: return await J({"ok":True})
      if "ride_bg_consent_my" in path: return await J([{"status":"granted","consent_version":"bgc-2026-12-21-v1","granted_at":"2026-12-22T00:00:00Z"}] if pg.bg else [])
      if "ride_licence" in path: return await J({"code":"PGRST202","message":"Could not find the function public.ride_licence_my in the schema cache"},404)
      if path.endswith("/rest/v1/ride_vehicles"):
        one="pgrst.object" in (rq.headers.get("accept") or "")
        if rq.method in("POST","PATCH"):
          import asyncio; await asyncio.sleep(.4); pg.saves+=1;print('   write',rq.method); pg.car={"id":"c1","owner_id":UID,"year":2024,"make":"Tesla","model":"Model 3","colour":"White","plate":"GHT667","service_type":"private","verified_at":None,"vehicle_class":"comfort","is_luxury":False,"ac_confirmed_at":"2026-12-22T00:00:00Z",**(body[0] if isinstance(body,list) else body or {})}
          return await J(pg.car if one else [pg.car],201)
        return await J(pg.car if one else ([pg.car] if pg.car else []))
      if path.startswith("/auth/v1/user"): return await J(user)
      if path.startswith("/auth/"): return await J(sess)
      if path.endswith("rpc/my_onboarding_status"): return await J([{"is_required":True,"is_complete":pg.complete,"full_name":pg.P["full_name"],"phone":pg.P["phone"],"location":pg.P["location"]}])
      if path.endswith("rpc/complete_my_onboarding"): pg.complete=True; return await J(None)
      if path.endswith("/rest/v1/profiles") and UID in u.query:
        t=json.dumps(body or {})+u.query
        if pg.mode=="nocol" and "profession_" in t: return await J({"code":"42703","message":"column profiles.profession_category does not exist"},400)
        if rq.method=="PATCH":
          if pg.mode=="cat400" and "profession_category" in (body or {}): return await J({"code":"22000","message":"bad"},400)
          if pg.mode=="cat503" and "profession_category" in (body or {}): return await J({"message":"unavailable"},503)
          ex=body.pop("profession_expected_version",None)
          if ex is None or ex==(pg.P["profession_row_version"] or 0):
            body.pop("profession_category_title",None);pg.P.update(body)
            if ex is not None: pg.P["profession_row_version"]=ex+1
          return await J([pg.P])
        return await J(pg.P if "pgrst.object" in (rq.headers.get("accept") or "") else [pg.P])
      if path.endswith("/rest/v1/media_posts") and rq.method=="POST":
        if pg.mode=="post503": return await J({"message":"x"},503)
        pg.posts.append(body);return await J({"id":"p%d"%len(pg.posts)},201)
      if "/storage/" in path or "/upload" in path: return await J({"Key":"x","Id":"1"})
      if "vaia-chat" in path or "compose" in path: return await J({"text":"I drive in Medellín with a clean car.","reply":"I drive in Medellín with a clean car."})
      if "/functions/" in path: return await J({"ok":True,"text":"hello"})
      if rq.method in("HEAD",): return await route.fulfill(status=200,headers={**H,"content-range":"0-0/0"},body="")
      if "/rpc/" in path: return await J([] )
      return await J(None if "pgrst.object" in (rq.headers.get("accept") or "") and False else [])
    await route.abort()
  await c.route("**/*",r_)
  return c,pg
async def ready(pg,sel='h1[data-ow-step]',t=20000):
  await pg.goto("https://app.oneworldlabs.ai/",wait_until="domcontentloaded")
  await pg.wait_for_selector(sel,timeout=t)
async def h1(pg): 
  l=pg.locator('h1[data-ow-step]'); return (await l.first.inner_text()) if await l.count() else "(none) "+pg.url

UA_SS="Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/31.0 Chrome/148.0.0.0 Mobile Safari/537.36"
U="https://app.oneworldlabs.ai"
async def veh(pg):
  await pg.goto(U+"/rides/vehicle/",wait_until="domcontentloaded"); await pg.wait_for_timeout(4500)
async def nope(pg):
  o=pg.locator("#owal-ask .owal-x")
  if await o.count(): await o.first.click()
  await pg.wait_for_timeout(900)
  for t in("Not now","Ahora no"):
    b_=pg.get_by_role("button",name=t,exact=True)
    if await b_.count(): await b_.first.click()
