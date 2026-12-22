import sys,os,json,asyncio,re
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from h import ctx,UID
from playwright.async_api import async_playwright
R=HERE+'/../';APP=os.environ.get('APPD',R+'app');BASE=R+'base.js';S=R+'shots/';os.makedirs(S,exist_ok=True)
B='[data-ow-nudge="notifications"]'
UA_A="Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
UA_I="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
N='''(()=>{const g=()=>sessionStorage.__perm||%s;window.__asks=0;if(%s){window.Notification=undefined;delete window.Notification;}else{const F=function(){};Object.defineProperty(F,'permission',{get:g});F.requestPermission=async()=>{window.__asks++;sessionStorage.__perm=window.__ans||'granted';return g()};window.Notification=F}})();'''
# installed app with the push plugin: permission kept in sessionStorage
NP='''(()=>{const C=window.Capacitor;const g=()=>sessionStorage.__perm||%s;C.isPluginAvailable=n=>n==='PushNotifications'||(%s&&n==='OwSettings');C.Plugins.PushNotifications={checkPermissions:async()=>({receive:g()}),requestPermissions:async()=>{window.__asks=(window.__asks||0)+1;sessionStorage.__perm=window.__ans||'granted';return{receive:g()}},register:async()=>{},createChannel:async()=>{},addListener:async()=>({remove(){}})};C.Plugins.OwSettings={openNotifications:async()=>{window.__opened=(window.__opened||0)+1}}})();'''
async def make(b,app=False,perm="default",loc="en-US",w=390,h=800,dark=False,old=False,signed=True,ua=None,nonotif=False,settings=False,rides=None,pref=True,init="",complete=True,clock=True):
  js=(NP%(json.dumps("prompt" if perm=="default" else perm),"true" if settings else "false")) if app else N%(json.dumps(perm),"true" if nonotif else "false")
  if app: js="delete window.Notification;"+js
  c,pg=await ctx(b,APP,loc=loc,w=w,h=h,dark=dark,native="26" if app else None,ua=None if app else (ua or UA_A),signed=signed,old=BASE if old else None,init=js+init,complete=complete)
  H={"access-control-allow-origin":"*","access-control-allow-headers":"*","content-type":"application/json"}
  pg.rides=rides or [];pg.rq=0
  async def r_(rt):
    u=rt.request.url
    if rt.request.method=="OPTIONS": return await rt.fallback()
    if "/rest/v1/notification_preferences" in u and rt.request.method=="GET": return await rt.fulfill(status=200,headers=H,body=json.dumps({"push_enabled":pref}))
    if "/rest/v1/ride_requests" in u:
      pg.rq+=1
      if pg.rides=="503": return await rt.fulfill(status=503,headers=H,body='{"message":"x"}')
      return await rt.fulfill(status=200,headers=H,body=json.dumps(pg.rides))
    await rt.fallback()
  await c.route(re.compile("notification_preferences|ride_requests"),r_)
  await c.route_web_socket(re.compile('.*'),lambda ws:None)
  if clock: await pg.clock.install()
  return c,pg
async def go(pg,path,ms=3000):
  await pg.goto("https://app.oneworldlabs.ai"+path,wait_until="domcontentloaded")
  for _ in range(6): await pg.clock.run_for(300);await asyncio.sleep(.25)
  await run(pg,ms/1000)
async def run(pg,sec):
  # small steps so timers, fetches and renders interleave like real use
  n=max(1,int(sec/5))
  for i in range(n): await pg.clock.run_for(5000 if sec>=5 else int(sec*1000));await asyncio.sleep(.02)
  await asyncio.sleep(.15)
vis=lambda pg:pg.evaluate("s=>[...document.querySelectorAll(s)].filter(e=>e.offsetHeight&&getComputedStyle(e).display!='none').length",B)
RES=[]
def ok(c,m): RES.append(bool(c));print(("PASS " if c else "FAIL ")+m,flush=True)
