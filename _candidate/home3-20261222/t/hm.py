import sys,os,json,re,asyncio,datetime,urllib.parse as up
sys.path.insert(0,'/home/claude/flow1/t')
from h import *;from playwright.async_api import async_playwright
APP=os.environ.get('APPD','/home/claude/home2/app');SH=os.environ.get('SHOTS','/home/claude/home2/shots3/');U="https://app.oneworldlabs.ai"
HH={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","content-type":"application/json"}
OT="d0000000-0000-4000-8000-0000000000bb"
iso=lambda h:(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=h)).isoformat()
CAR={"id":"c1","owner_id":UID,"year":2020,"make":"Kia","model":"Picanto","colour":"White","plate":"ABC123","service_type":"private","operation_card":None,"verified_at":None,"vehicle_class":"comfort","suggested_class":None,"is_luxury":False}
def ride(i,mine,st="open",h=1,**k):
  return {"id":"11111111-1111-4111-8111-%012d"%i,"rider_id":UID if mine else OT,"pickup":{"label":"Parque Lleras","lat":6.208,"lng":-75.567},"stops":[],"dropoff":{"label":"Aeropuerto José María Córdova","lat":6.17,"lng":-75.42},"pickup_at":iso(h),"note":None,"price_mode":"offer","currency":"cop","status":st,"booked_driver_id":None if st=="open" else (OT if mine else UID),"booked_at":None,"created_at":iso(-.1),"offer_amount":90000,"agreed_amount":90000,"driver_amount":72000,"paid_amount":None,**k}
DRV=[{"driver_id":"d0000000-0000-4000-8000-0000000001%02d"%i,"full_name":n,"photo_url":None,"score":sc,"year":y,"make":mk_,"model":mo,"colour":co,"verified":True,"public_service":False,"ride_rating":r_,"ride_reviews":k,"is_luxury":False,"vehicle_class":"comfort"} for i,(n,sc,y,mk_,mo,co,r_,k) in enumerate([("Carlos Restrepo",82,2021,"Mazda","CX-30","Gray",4.9,31),("Laura Gómez",77,2020,"Kia","Sportage","White",4.8,12),("Andrés Mejía",64,2019,"Renault","Duster","Blue",None,0),("Sofía Vélez",None,2022,"Chevrolet","Onix","Red",None,0)])]
class S:
  def __init__(s,**k):
    s.car=None;s.pres=None;s.app={"status":"draft","missing":["me","id","bg","lic","cd","ac","seats","car","hist"]};s.rides=[];s.state={};s.fail={};s.w=[];s.slow=0
    for a,b in k.items():setattr(s,a,b)
async def mk(b,st,loc="en-US",w=390,h=844,dark=False,signed=True,init=""):
  init+="addEventListener('DOMContentLoaded',()=>{const z=document.createElement('style');z.textContent='#owal-ask,.owal-card{display:none!important}';document.head.appendChild(z)});"
  c,pg=await ctx(b,APP,loc=loc,w=w,h=h,dark=dark,native=None,ua="Mozilla/5.0 (Linux; Android 15) Chrome/131.0.0.0 Mobile Safari/537.36",signed=signed,car=st.car,init=init);pg.S=st
  async def r_(r):
    q=r.request;u=q.url;m=q.method;one="pgrst.object" in (q.headers.get("accept") or "")
    if m=="OPTIONS" or "/rest/v1/" not in u:return await r.fallback()
    async def J(x,s=200):await r.fulfill(status=s,headers=HH,body=json.dumps(x))
    n=re.sub(r"\?.*","",u.split("/rest/v1/")[1]).replace("rpc/","");uq=up.unquote(u)
    try:bd=json.loads(q.post_data or "null")
    except Exception:bd=None
    if m!="GET":st.w.append((n,bd))
    if st.fail.get(n):
      if st.fail[n]>0:st.fail[n]-=1
      return await J({"message":"unavailable"},503)
    if st.slow and n in("ride_vehicles","ride_requests"):await asyncio.sleep(st.slow)
    if n=="ride_vehicles":return await J(st.car if one else ([st.car] if st.car else []))
    if n=="ride_driver_presence" and "driver_id=in." in uq:return await J([{"driver_id":d["driver_id"],"city":"Medellín","online":True,"away_until":None} for d in DRV])
    if n=="ride_driver_presence":return await J(st.pres if one else ([st.pres] if st.pres else []))
    if n=="ride_presence_set":st.pres={"driver_id":UID,"city":bd["p_city"],"online":bd["p_online"],"away_until":bd["p_away_until"],"auto_off_at":None};return await J(None)
    if n=="ride_public_drivers":return await J(DRV)
    if n=="ride_driver_classes":return await J([{"driver_id":d["driver_id"],"confirmed_class":"comfort","suggested_class":"comfort"} for d in DRV])
    if n=="ride_driver_seats":return await J([{"driver_id":d["driver_id"],"passenger_seats":4} for d in DRV])
    if n=="ride_presence_touch":return await J(None)
    if n=="ride_app_my":return await J(st.app)
    if n=="ride_requests":
      R=st.rides
      if "rider_id=eq." in uq and "or=" not in uq:R=[x for x in R if x["rider_id"]==UID]
      if "id=in." in uq:R=[x for x in R if x["id"] in uq]
      if re.search(r"[?&]id=eq\.",uq):R=[x for x in R if x["id"] in uq]
      return await J((R[0] if R else None) if one else R)
    if n=="ride_request_drivers":
      L=[{"request_id":k,"driver_id":UID,"state":v,"quote_amount":None,"responded_at":None} for k,v in st.state.items()]
      return await J(L)
    if n=="ride_money_for_me":return await J([{"id":x["id"],"offer_amount":x["offer_amount"],"agreed_amount":x["agreed_amount"],"driver_amount":x["driver_amount"],"paid_amount":None} for x in st.rides])
    if n=="ride_my_vehicle_seats":return await J({"max_seats":4,"default_seats":4,"passenger_seats":4,"confirmed_at":iso(-9)})
    if n=="ride_restriction_mine":return await J(None)
    await r.fallback()
  await c.route("**/*",r_);return c,pg
B=lambda pg,o:pg.locator(f'[data-ow="{o}"]')
async def go(pg,path="/rides",wait=1800):
  await pg.goto(U+path,wait_until="domcontentloaded")
  await pg.wait_for_selector('[data-ow="rides-start"],[data-ow="rides-driver"],[data-ow="ride-step1"]',timeout=30000);await pg.wait_for_timeout(wait)
  for q in('#owal-ask .owal-x','[data-ow="nt-later"]'):
    x=pg.locator(q)
    if await x.count() and await x.first.is_visible():await x.first.click();await pg.wait_for_timeout(300)
async def side(pg):return "driver" if await B(pg,"rides-driver").count() else "passenger"
R=[]
def ok(n,v,x=""):R.append((n,bool(v)));print(("PASS " if v else "FAIL ")+n+((" :: "+str(x)[:300]) if not v else ""),flush=True)
def done():bad=[n for n,v in R if not v];print("TOTAL",len(R)-len(bad),"of",len(R),bad)

async def spa(pg,u):
  await pg.evaluate("u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))}",u)
async def seen(pg,o,ms=20000):
  try:await B(pg,o).first.wait_for(timeout=ms)
  except Exception:pass
