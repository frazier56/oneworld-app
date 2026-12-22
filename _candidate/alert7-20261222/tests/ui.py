"""ALERT7 browser tests with mocks. APPD=<app root> python3 ui.py [set|own|heal|in|sw]   One suite at a time."""
import sys,os,json,asyncio,re,time
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from h import ctx,UID
from playwright.async_api import async_playwright
APP=os.environ['APPD'];S=HERE+'/../shots/';os.makedirs(S,exist_ok=True);U="https://app.oneworldlabs.ai"
UA="Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
OTHER="d0000000-0000-4000-8000-0000000000bb"
# installed app: push plugin with channels and listeners, kept across reloads
NP='''(()=>{delete window.Notification;const K='__np',L=k=>JSON.parse(localStorage.getItem(K+k)||'null'),W=(k,v)=>localStorage.setItem(K+k,JSON.stringify(v));const C=window.Capacitor,ls={};window.__np={fire:(n,d)=>(ls[n]||[]).forEach(f=>f(d)),reg:0,ch:()=>L('ch')||{},unreg:0};
const perm=()=>L('perm')||%s,has=%s;C.isPluginAvailable=n=>n==='PushNotifications'||n==='App'||(has&&n==='OwSettings');
C.Plugins.PushNotifications={checkPermissions:async()=>({receive:perm()}),requestPermissions:async()=>{W('perm','granted');return{receive:'granted'}},register:async()=>{window.__np.reg++;if(window.__noTok)return;setTimeout(()=>window.__np.fire('registration',{value:'TOKEN-ABCDEFGHIJKLMNOP'}),30)},unregister:async()=>{window.__np.unreg++},
createChannel:async c=>{const h=L('ch')||{};if(!h[c.id])h[c.id]={...c};W('ch',h)},deleteChannel:async c=>{const h=L('ch')||{};delete h[c.id];W('ch',h)},listChannels:async()=>({channels:Object.values(L('ch')||{}).map(c=>window.__popOff?{...c,importance:3}:c)}),addListener:async(n,f)=>{(ls[n]=ls[n]||[]).push(f);return{remove(){}}}};
C.Plugins.OwSettings={openNotifications:async o=>{(window.__open=window.__open||[]).push(o||{})},status:async o=>({enabled:perm()==='granted',exists:!!(L('ch')||{})[o.id],popup:!window.__popOff}),silentChannel:async c=>{const h=L('ch')||{};h[c.id]={...c,importance:4,silent:1};W('ch',h)}}})();'''
WEBN='''(()=>{const F=function(){};Object.defineProperty(F,'permission',{get:()=>'%s'});F.requestPermission=async()=>'granted';window.Notification=F;window.__vib=[];try{Object.defineProperty(navigator,'vibrate',{value:p=>{window.__vib.push(p);return true},configurable:true})}catch(e){}})();'''
async def mk(b,app=None,perm="granted",loc="en-US",w=390,h=844,dark=False,row=None,init="",signed=True):
  js=(NP%(json.dumps(perm),"true" if int(app)>=28 else "false")) if app else WEBN%perm
  c,pg=await ctx(b,APP,loc=loc,w=w,h=h,dark=dark,native=app,ua=None if app else UA,signed=signed,init=js+"window.__vib=window.__vib||[];try{Object.defineProperty(navigator,'vibrate',{value:p=>{window.__vib.push(p);return true},configurable:true})}catch(e){}"+init)
  H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","content-type":"application/json"}
  pg.row={"push_enabled":True,"push_new_message":True,"push_contract_received":True,"push_payment_received":True,"push_new_job_in_area":True,"push_new_event_in_area":True,"push_score_milestone":True,"alert_chime":"sunrise","alert_vibrate":True,"alert_muted":False,"alert_tz":"America/Bogota",**(row or {})}
  pg.pmode="ok";pg.psaves=[];pg.feed=[];pg.nq=[];pg.dev=[];pg.active=None;pg.patches=[]
  async def r_(rt):
    q=rt.request;u=q.url
    if q.method=="OPTIONS": return await rt.fallback()
    J=lambda x,s=200:rt.fulfill(status=s,headers=H,body=json.dumps(x))
    if "/rest/v1/notification_preferences" in u:
      if pg.pmode=="503": return await J({"message":"unavailable"},503)
      if pg.pmode=="old" and "alert_" in u+(q.post_data or ""): return await J({"code":"42703","message":"column does not exist"},400)
      if q.method=="GET":
        one="pgrst.object" in (q.headers.get("accept") or "");return await J(pg.row if one else [pg.row])
      d=json.loads(q.post_data);pg.psaves.append(d);pg.row.update({k:v for k,v in d.items() if k!="user_id"});return await rt.fulfill(status=201,headers=H,body="")
    if "/rest/v1/notifications" in u:
      if q.method=="PATCH": pg.patches.append(u);return await J([])
      if "ride_" in u and "select=id,type" in u:
        pg.nq.append(u);m=re.search(r"user_id=eq\.([0-9a-f-]+)",u);f=[x for x in pg.feed if not m or x["user_id"]==m.group(1)];return await J(f)   # an admin: without a filter, everyone's
      return await J([])
    if "push_device_register" in u: pg.dev.append("reg");pg.active=True;return await J("id")
    if "push_device_unregister" in u: pg.dev.append("unreg");pg.active=False;return await J(True)
    await rt.fallback()
  await c.route(re.compile("notification_preferences|/rest/v1/notifications|push_device_"),r_)
  await c.route_web_socket(re.compile('.*'),lambda ws:None)
  return c,pg
async def go(pg,path="/rides/settings",wait='[data-ow="alert-sound"] [role=radio]'):
  await pg.goto(U+path,wait_until="domcontentloaded")
  if wait: await pg.wait_for_selector(wait,timeout=30000,state="attached")
  await pg.wait_for_timeout(1500)
RES=[]
def ok(c,m): RES.append(bool(c));print(("PASS " if c else "FAIL ")+m,flush=True)
R='[data-ow="alert-sound"]'
cur=lambda pg:pg.evaluate("s=>{const e=document.querySelector(s+' [role=radio][aria-checked=true]');return e&&e.dataset.k}",R)
K=lambda k:f'{R} [data-k="{k}"]'
def note(i,uid,t="ride_answer_expired",title="No answer · Sin respuesta"): return {"id":i,"user_id":uid,"type":t,"title":title,"body":"x · y","action_url":"/rides/r/aaaaaaaa-0000-4000-8000-0000000000a%s"%i[-1],"metadata":{},"created_at":time.strftime("%Y-%m-%dT%H:%M:%S.000Z",time.gmtime())}
cards=lambda pg:pg.evaluate("[...document.querySelectorAll('#owal-wrap .owal-t')].map(e=>e.textContent)")

async def t_set(b):
  for loc in("en-US","es-CO"):
    for dark in(False,True):
      for w in(320,360,390,412):
        for app in(None,"26","28"):
          if app and w not in(320,390): continue
          tag=f"{loc} {'dark' if dark else 'light'} {w} {'app '+app if app else 'web'}"
          c,pg=await mk(b,app=app,loc=loc,dark=dark,w=w,row={"alert_chime":"bell"});await go(pg)
          e=pg.locator(R);await e.scroll_into_view_if_needed();await pg.wait_for_timeout(700)
          t=await e.inner_text();m=await e.evaluate("""e=>({over:document.documentElement.scrollWidth>innerWidth+1||[...e.querySelectorAll('*')].filter(x=>!x.closest('[role=switch]')&&!x.querySelector('[role=switch]')).some(x=>x.getBoundingClientRect().right>innerWidth-8||x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).display!=='inline'),h:[...e.querySelectorAll('[role=radio]')].map(x=>x.getBoundingClientRect().height),float:!!document.getElementById('owal-set'),lh:[...e.querySelectorAll('[data-k=open],[data-k=test],[data-k=ask]')].map(x=>x.getBoundingClientRect().height)})""")
          names=["Amanecer","Marimba","Campana","Gotas","Pulso"] if loc=="es-CO" else ["Sunrise","Marimba","Bell","Drops","Pulse"]
          oldnote=("esta versión suena" in t or "this version plays" in t)
          bad=[x for x in(["Alert sound","Vibrate","Tap one","Test alert"] if loc=="es-CO" else ["Sonido","Vibrar","Toque"]) if x in t]
          full=await pg.evaluate("document.body.innerText")
          ok(all(n in t for n in names) and await cur(pg)=="ch-bell" and not m["over"] and min(m["h"])>=44 and max(m["lh"]+[0])<45 and not m["float"] and not bad and oldnote==(app=="26") and not(app and re.search("This browser can't show|Este navegador no puede",full)) and not pg.errs,tag+" row fits, in the list, no floating card"+("" if not pg.errs else str(pg.errs))+(f" {m}" if m["over"] else ""))
          if (w in(320,390)): await e.evaluate("e=>e.scrollIntoView({block:'center'})");await pg.wait_for_timeout(250);await pg.screenshot(path=f"{S}settings_{loc[:2]}_{'dark' if dark else 'light'}_{w}_{'app'+app if app else 'web'}.png")
          await c.close()
async def t_own(b):
  # sounds
  c,pg=await mk(b);await go(pg)
  for k in("marimba","bell","drops","pulse","sunrise"):
    await pg.locator(K("ch-"+k)).click();await pg.wait_for_timeout(500)
    ok((await pg.evaluate("window.__owPlayed||[]"))[-1:]==[k] and await cur(pg)=="ch-"+k and pg.row["alert_chime"]==k,f"tap {k}: plays, selected, saved")
  await pg.locator(K("ch-drops")).click();await pg.wait_for_timeout(500)
  await go(pg);ok(await cur(pg)=="ch-drops","choice survives a reload")
  await pg.evaluate("localStorage.removeItem('ow_alert_pref')");await go(pg);ok(await cur(pg)=="ch-drops","a new device gets it from the account")
  n=len(await pg.evaluate("window.__owPlayed||[]"));await pg.locator(K("test")).click();await pg.wait_for_timeout(600)
  ok((await pg.evaluate("window.__owPlayed||[]"))[-1:]==["drops"] and len(await pg.evaluate("__vib"))>0,"test alert: chosen sound and vibration")
  await pg.locator(K("vib")).click();await pg.locator(K("mute")).click();await pg.wait_for_timeout(500);await pg.evaluate("__vib.length=0;window.__owPlayed=[]")
  await pg.locator(K("test")).click();await pg.wait_for_timeout(600);ok(await pg.evaluate("__vib.length+window.__owPlayed.length")==0 and pg.row["alert_muted"] and not pg.row["alert_vibrate"],"mute and vibration off: quiet, saved")
  ok(all(set(s)<={"user_id","alert_chime","alert_vibrate","alert_muted","alert_tz"} for s in pg.psaves) and pg.row["push_enabled"],"only the sound fields are written")
  await c.close()
  # 503
  c,pg=await mk(b);await go(pg);pg.pmode="503";await pg.locator(K("ch-pulse")).click();await pg.wait_for_timeout(900)
  ok(await cur(pg)=="ch-pulse" and await pg.locator(K("unsaved")).count()==1,"server 503: choice kept, says so")
  await go(pg);ok(await cur(pg)=="ch-pulse" and pg.row["alert_chime"]=="sunrise","503 and reload: still chosen")
  pg.pmode="ok";await pg.wait_for_timeout(16500);ok(pg.row["alert_chime"]=="pulse" and await pg.locator(K("unsaved")).count()==0,"saved by itself when the server is back");await c.close()
  c,pg=await mk(b);pg.pmode="old";await go(pg);await pg.locator(K("ch-bell")).click();await pg.wait_for_timeout(500);ok(await cur(pg)=="ch-bell" and not pg.errs,"before the database change: works on this device");await c.close()
  # legacy mute
  c,pg=await mk(b,init="if(!localStorage.__m){localStorage.__m=1;localStorage.setItem('ow_alert_mute','1')}");await go(pg);await pg.wait_for_timeout(1500);ok(pg.row["alert_muted"] and await pg.locator(K("mute")).get_attribute("aria-checked")=="true","someone who had muted stays muted");await c.close()
  # keyboard
  c,pg=await mk(b);await go(pg);await pg.locator(K("ch-sunrise")).focus();await pg.keyboard.press("ArrowDown");await pg.wait_for_timeout(400);ok(await cur(pg)=="ch-marimba" and await pg.evaluate("document.activeElement.dataset.k")=="ch-marimba","arrow keys move the choice");await c.close()
  # other people's alerts, admin account
  c,pg=await mk(b);await go(pg,"/profile",None);await pg.wait_for_timeout(1500)
  pg.feed=[note("n1",OTHER,"ride_request_expired","Request expired · Solicitud vencida"),note("n2",UID)];await pg.wait_for_timeout(9500)
  ok(await cards(pg)==["No answer"],"admin sees only their own alert, never another member's "+str(await cards(pg)));ok(pg.nq and all("user_id=eq."+UID in x for x in pg.nq),"every ride-alert read asks for the signed-in member only");await c.close()
async def t_heal(b):
  c,pg=await mk(b,app="26");await go(pg);ok(pg.active is True,"open: registered")
  pg.active=False;await go(pg);ok(pg.active is True,"marked off by the server: the next open turns it back on")
  await pg.wait_for_timeout(300);n=pg.dev.count("reg");await pg.wait_for_timeout(9000);ok(pg.dev.count("reg")==n,"no repeat calls while nothing changes")
  SK="sb-wseblryyqxawvbjmylbo-auth-token"
  await pg.evaluate("k=>{window.__s=localStorage.getItem(k);localStorage.removeItem(k)}",SK);await pg.wait_for_timeout(4500);await pg.evaluate("k=>localStorage.setItem(k,window.__s)",SK);await pg.wait_for_timeout(9000)
  ok("unreg" not in pg.dev,"session missing for 4.5 s: not treated as a sign-out")
  await pg.evaluate("k=>localStorage.removeItem(k)",SK);await pg.wait_for_timeout(12000);ok(pg.dev[-1]=="unreg" and pg.active is False,"really signed out: phone turned off for that member")
  await pg.evaluate("k=>localStorage.setItem(k,window.__s)",SK);await pg.wait_for_timeout(5000);ok(pg.active is True,"signed in again: back on")
  await pg.evaluate("k=>localStorage.removeItem(k)",SK);await pg.wait_for_timeout(2500);await pg.goto(U+"/signin",wait_until="domcontentloaded");await pg.wait_for_timeout(13000);ok((pg.active is False or await pg.evaluate("__np.unreg")==1) and await pg.evaluate("localStorage.getItem('ow_np_registered')||localStorage.getItem('ow_np_left')") is None,"signed out and page left at once: the phone's address is dropped on the next page, no stale note")
  await pg.evaluate("([k,s])=>localStorage.setItem(k,s)",[SK,await pg.evaluate("localStorage.getItem('x')") or ""]);await c.close()
  c,pg=await mk(b,app="26",init="sessionStorage.setItem('ow_real_admin_id','x');");await go(pg,"/profile",None);await pg.wait_for_timeout(6000);ok(not pg.dev,"admin viewing as a member: the phone is not moved to that member");await c.close()
  c,pg=await mk(b,app="26",init="window.__noTok=!sessionStorage.__t;");await go(pg,"/profile",None);await pg.wait_for_timeout(2000);await pg.evaluate("window.__noTok=false");await pg.wait_for_timeout(20000);ok(pg.active is True,"no token at first: asks again by itself");await c.close()
  # channels
  c,pg=await mk(b,app="26");await go(pg);await pg.locator(K("ch-bell")).click();await pg.wait_for_timeout(600);ch=await pg.evaluate("__np.ch()");ok(list(ch)==["ride_alerts"] and ch["ride_alerts"]["importance"]==5,"1.3.3: one channel, pops up")
  await pg.locator(K("mute")).click();await pg.wait_for_timeout(600);ch=await pg.evaluate("__np.ch()");ok(ch["ow_quiet"]["importance"]==2,"1.3.3 muted: list only");await c.close()
  c,pg=await mk(b,app="28");await go(pg)
  for k in("marimba","bell","drops","pulse"):
    await pg.locator(K("ch-"+k)).click();await pg.wait_for_timeout(500);ch=await pg.evaluate("__np.ch()");ok(sorted(ch)==sorted(["ride_alerts","ow_"+k]) and ch["ow_"+k]["sound"]=="ow_"+k and ch["ow_"+k]["importance"]==5,f"1.3.5 {k}: its own channel and sound, pops up")
  await pg.locator(K("vib")).click();await pg.wait_for_timeout(500);ch=await pg.evaluate("__np.ch()");ok(ch.get("ow_pulse_nv",{}).get("vibration") is False,"1.3.5 vibration off: its own channel")
  await pg.locator(K("mute")).click();await pg.wait_for_timeout(500);ch=await pg.evaluate("__np.ch()");ok(ch.get("ow_silent_nv",{}).get("silent")==1,"1.3.5 muted: pops up without sound")
  await pg.evaluate("window.__popOff=true");await pg.wait_for_timeout(4000);ok(await pg.locator(K("open")).count()==1,"pop-up turned off on the phone: says so");await pg.evaluate("document.querySelector('[data-ow=\"alert-sound\"]').scrollIntoView()");await pg.screenshot(path=S+"popup_off_en_app28.png");await pg.locator(K("open")).click();ok((await pg.evaluate("__open"))[-1]=={"id":"ow_silent_nv"},"Open settings goes to that alert type");await c.close()
  for app,loc in(("26","es-CO"),("28","es-CO")):
    c,pg=await mk(b,app=app,perm="denied",loc=loc,w=320,dark=True);await go(pg);ok((await pg.locator(K("open")).count()==1)==(app=="28") and await pg.locator(K("state")).count()==1,f"blocked on app {app}: {'button' if app=='28' else 'steps, no dead button'}");await pg.evaluate("document.querySelector('[data-ow=\"alert-sound\"]').scrollIntoView()");await pg.wait_for_timeout(3500);ok(await pg.locator("#owal-ask .owal-card").count()==0,"no pop-up card over Settings");await pg.screenshot(path=S+f"blocked_es_app{app}.png");await c.close()
  c,pg=await mk(b,app="26",perm="prompt");await go(pg);await pg.locator(K("ask")).click();await pg.wait_for_timeout(5000);ok(pg.active is True and await pg.locator(K("ask")).count()==0,"Turn on: allowed, registered, shown as on");await c.close()
async def t_in(b):
  c,pg=await mk(b,app="28",row={"alert_chime":"marimba"});await go(pg);await pg.locator(K("ch-marimba")).click();await pg.wait_for_timeout(500);await go(pg,"/profile",None);await pg.wait_for_timeout(800);await pg.mouse.click(5,300);await pg.wait_for_timeout(500);await pg.evaluate("window.__owPlayed=[]")
  D={"title":"Message from Ana","body":"Tap to read it.","data":{"id":"m1","kind":"message","url":"/jobs/messages/c1","tag":"message:c1"}}
  await pg.evaluate("d=>__np.fire('pushNotificationReceived',d)",D);await pg.evaluate("d=>__np.fire('pushNotificationReceived',d)",D);await pg.wait_for_timeout(500)
  ok(await cards(pg)==["Message from Ana"] and await pg.evaluate("window.__owPlayed")==["marimba"],"message while the app is open: one card, one sound");await pg.screenshot(path=S+"message_card_app.png")
  await pg.evaluate("d=>__np.fire('pushNotificationReceived',d)",{"title":"No answer","body":"","data":{"id":"n5","kind":"ride","url":"/rides/r/x"}});await pg.wait_for_timeout(300);ok(len(await cards(pg))==1,"ride alert from the phone service: no second card (its own card comes from the list)")
  await pg.evaluate("d=>__np.fire('pushNotificationReceived',d)",{"title":"x","body":"","data":{"id":"n6","kind":"job","url":"https://evil.example/x"}});await pg.wait_for_timeout(300);ok(len(await cards(pg))==1,"a link outside One World is ignored")
  await pg.locator("#owal-wrap .owal-main").first.click();await pg.wait_for_timeout(500);ok("/jobs/messages/c1" in pg.url,"tap opens the conversation")
  await pg.evaluate("d=>__np.fire('pushNotificationReceived',d)",{**D,"data":{**D["data"],"id":"m2"}});await pg.wait_for_timeout(400);ok(await cards(pg)==[],"already in that conversation: no card");await c.close()
async def t_sw(b):
  js=open(APP+"/ow-push-sw.js").read()
  c=await b.new_context();pg=await c.new_page()
  T='''async([js,clients,ua,d])=>{const H={},shown=[],posted=[];const self={navigator:{userAgent:ua},addEventListener:(n,f)=>H[n]=f,skipWaiting(){},registration:{showNotification:async(t,o)=>{if(o.silent&&o.vibrate)throw new TypeError('x');shown.push([t,o])}},clients:{matchAll:async()=>clients.map(v=>({visibilityState:v,postMessage:m=>posted.push(m)}))}};new Function('self',js)(self);let p;H.push({data:{json:()=>d},waitUntil:x=>p=x});await p;return{shown,posted}}'''
  d={"title":"T","body":"b","kind":"message","id":"1","url":"/x","tag":"t","vibrate":True};A="Android Chrome/131";I="iPhone Safari"
  r=await pg.evaluate(T,[js,["visible"],A,d]);ok(not r["shown"] and len(r["posted"])==1,"browser open on screen: page card only")
  r=await pg.evaluate(T,[js,["hidden"],A,d]);ok(len(r["shown"])==1 and not r["posted"],"browser in the background: notification only")
  r=await pg.evaluate(T,[js,[],A,{**d,"silent":True}]);ok(r["shown"][0][1].get("silent") and "vibrate" not in r["shown"][0][1],"muted: silent notification")
  r=await pg.evaluate(T,[js,["visible"],I,d]);ok(len(r["shown"])==1 and not r["posted"],"iPhone: always shown, as Safari requires")
  await c.close()
async def main():
  which=sys.argv[1:] or["set","own","heal","in","sw"]
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for w in which:
      try: await globals()["t_"+w](b)
      except Exception as e: ok(False,w+" stopped: "+str(e)[:300])
    await b.close()
  print("TOTAL",len(RES),"FAIL",RES.count(False));sys.exit(RES.count(False)>0)
asyncio.run(main())
