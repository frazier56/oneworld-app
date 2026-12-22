from n import *
A={"on":False,"off":[],"sms_ready":False,"stopped":False,"phone_last4":None}
async def pgx(br,loc="en-US",w=390,h=844,dark=False,native=None,tz=None,city=None):
  c,pg=await ctx(br,APP,loc=loc,w=w,h=h,dark=dark,native=native)
  if tz: await c.add_init_script("{const o=Intl.DateTimeFormat.prototype.resolvedOptions;Intl.DateTimeFormat.prototype.resolvedOptions=function(){return{...o.call(this),timeZone:'%s'}}}"%tz)
  pg.put=[];pg.ver=[];pg.mo="ok";pg.txt=[]
  async def r_(r):
    q=r.request;u=q.url
    H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","content-type":"application/json"}
    async def J(x,s=200): await r.fulfill(status=s,headers=H,body=json.dumps(x))
    if q.method=="OPTIONS": return await r.fallback()
    if "rpc/my_text_alerts" in u: return await J(A)
    if "rpc/set_text_alerts" in u: pg.txt.append(json.loads(q.post_data));return await J({**A,"on":True,"sms_ready":True,"phone_last4":"0123"})
    if "/auth/v1/user" in u and q.method=="PUT":
      pg.put.append(json.loads(q.post_data));await asyncio.sleep(.35)
      if pg.mo=="used": return await J({"code":"phone_exists","error_code":"phone_exists","msg":"A user with this phone number has already been registered"},422)
      if pg.mo=="many": return await J({"error_code":"over_sms_send_rate_limit","msg":"Too many"},429)
      if pg.mo=="bad": return await J({"error_code":"validation_failed","msg":"Invalid phone number format"},400)
      if pg.mo=="net": return await r.abort()
      if pg.mo=="prov": return await J({"error_code":"sms_send_failed","msg":"Error sending phone change sms: provider"},422)
      if pg.mo=="prov5": return await J({"error_code":"unexpected_failure","msg":"Error sending phone_change sms"},500)
      if pg.mo=="none": return await J({"id":UID,"aud":"authenticated","email":"t@example.com"})
      return await J({"id":UID,"aud":"authenticated","new_phone":"x","email":"t@example.com"})
    if "/auth/v1/verify" in u:
      b_=json.loads(q.post_data);pg.ver.append(b_)
      if b_["token"]!="123456": return await J({"error_code":"otp_expired","msg":"Token has expired or is invalid"},403)
    await r.fallback()
  await c.route("**/*",r_)
  await pg.goto(U+"/onescore/settings");await pg.wait_for_timeout(3200);b_=N(pg,"sms-phone");await b_.wait_for(timeout=9000);await b_.scroll_into_view_if_needed();return c,pg
V=lambda pg:pg.locator("#sms-phone")
async def dial(pg): return (await N(pg,"sms-phone").locator("button").first.inner_text()).strip()
AL_=lambda pg:pg.locator('[data-ow="sms-phone"],[data-ow="sms-code"]').locator("xpath=ancestor::*[@aria-label][1]").locator('[role=alert]')
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch();US="America/New_York"
  for tz,raw,cc,shown in((US,"17705550123","+1","(770) 555-0123"),(None,"17705550123","+1","(770) 555-0123"),(US,"+1 770-555-0123","+1","(770) 555-0123"),(US,"7705550123","+1","(770) 555-0123"),(US,"573001234567","+57","300 123 4567"),(None,"573001234567","+57","300 123 4567"),(None,"3001234567","+57","300 123 4567"),(US,"+57 300 123 4567","+57","300 123 4567"),(US,"0057 3001234567","+57","300 123 4567")):
    c,pg=await pgx(br,tz=tz);await V(pg).click();await V(pg).fill(raw);await pg.wait_for_timeout(250);v=await V(pg).input_value();d=await dial(pg);await N(pg,"sms-send").dblclick();await pg.wait_for_timeout(900);e=cc+"".join(x for x in shown if x.isdigit())
    ok(f"{raw!r} in {'US' if tz else 'CO'} -> {cc} {shown}, sent once as {e}",v==shown and cc in d and pg.put==[{**pg.put[0],"phone":e}] if pg.put else False,(v,d,pg.put));await c.close()
  # typed key by key, and the browser filling it in silently
  c,pg=await pgx(br,tz=US);await V(pg).click();s=[]
  for k in "17705550123": await pg.keyboard.type(k);s.append(await V(pg).input_value())
  ok("typed: formats as you go",s[-1]=="(770) 555-0123",s);await c.close()
  c,pg=await pgx(br,tz=US);await V(pg).evaluate("e=>{const f=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;f.call(e,'17705550123');e.dispatchEvent(new Event('change',{bubbles:true}))}");await pg.wait_for_timeout(300);ok("autofill understood",await V(pg).input_value()=="(770) 555-0123",await V(pg).input_value());await pg.screenshot(path=SH+"sms1.png")
  body=lambda:pg.evaluate("[...document.querySelectorAll('[role=alert]')].map(e=>e.innerText).join('|')")
  await V(pg).fill("770555");await N(pg,"sms-send").click();await pg.wait_for_timeout(300);ok("wrong number: told, nothing sent","doesn't look right" in await body() and not pg.put,await body())
  await V(pg).fill("7705550123")
  async def cases(pg,L):
   for mo,t in L:
    pg.mo=mo;n=len(pg.put);await N(pg,"sms-send").click();await pg.wait_for_timeout(120);l_=await N(pg,"sms-send").inner_text();await pg.wait_for_timeout(6500 if mo in("net","prov5") else 1100);x=await pg.evaluate("[...document.querySelectorAll('[role=alert]')].map(e=>e.innerText).join('|')");ok(f"send, {mo}: loading, clear text, stays on the number, +E.164",l_ in("Sending…","Enviando…") and t in x and await V(pg).count()==1 and not await N(pg,"sms-code").count() and len(pg.put)>n and pg.put[-1]["phone"] in("+17705550123","+573001234567"),(l_,x,pg.put[-1:]))
    if mo=="used": await pg.screenshot(path=SH+"sms2.png")
  await cases(pg,(("used","This number is already confirmed on another One World account. Use another number, or sign in to that account."),("many","Too many tries for now"),("bad","Check the number"),("net","couldn't reach the server"),("prov","We could not send the text. Wait a minute"),("prov5","We could not send the text. Wait a minute"),("none","We could not send the text. Wait a minute")))
  c2,p2=await pgx(br,loc="es-CO",w=320,h=640,dark=True);await V(p2).fill("3001234567");await cases(p2,(("used","Este número ya está confirmado en otra cuenta de One World. Use otro número o ingrese a esa cuenta."),("many","Demasiados intentos"),("prov","No pudimos enviar el SMS. Espere un minuto"),("none","No pudimos enviar el SMS. Espere un minuto")));await c2.close()
  pg.mo="ok";await N(pg,"sms-send").click();await N(pg,"sms-code").wait_for();await pg.wait_for_timeout(300);t=(await N(pg,"sms-code").inner_text()).replace("\u00a0"," ").replace("\u2011","-");ok("code step names the number","+1 (770) 555-0123" in t and "Send again in 4" in t and await N(pg,"sms-resend").is_disabled(),t);await pg.screenshot(path=SH+"sms3.png")
  i=N(pg,"sms-code").locator("input");ok("code autofill on",await i.get_attribute("autocomplete")=="one-time-code");await i.fill("000000");await pg.wait_for_timeout(900);ok("wrong code told","code didn't work" in await body(),await body())
  n0=len(pg.put);await pg.clock.install() if 0 else None
  await pg.wait_for_timeout(46000);ok("resend opens after the timer",await N(pg,"sms-resend").is_enabled() and await N(pg,"sms-resend").inner_text()=="Send again");await N(pg,"sms-resend").click();await pg.wait_for_timeout(900);ok("resend: same number, timer again",len(pg.put)==n0+1 and pg.put[-1]["phone"]=="+17705550123" and await N(pg,"sms-resend").is_disabled())
  await i.fill("123456");await pg.wait_for_timeout(1300);w_=pg.ver[-1];ok("right code: checked as before, texts on",{k:w_[k] for k in("phone","token","type")}=={"phone":"+17705550123","token":"123456","type":"phone_change"} and pg.txt==[{"p_on":True,"p_off":None}] and await N(pg,"sms-code").count()==0,(w_,pg.txt));ok("no errors",not pg.errs,pg.errs);await c.close()
  for loc,w,h,dk in(("es-CO",320,640,True),("en-US",320,640,False)):
    c,pg=await pgx(br,loc=loc,w=w,h=h,dark=dk,native="24");await V(pg).fill("3001234567");await pg.wait_for_timeout(200);z=await pg.evaluate("[document.documentElement.scrollWidth<=innerWidth,document.querySelector('#sms-phone').scrollWidth<=document.querySelector('#sms-phone').clientWidth]");await pg.screenshot(path=SH+f"sms_{loc}.png");await N(pg,"sms-send").click();await N(pg,"sms-code").wait_for();await pg.wait_for_timeout(400);await N(pg,"sms-code").scroll_into_view_if_needed();y_=await N(pg,"sms-code").evaluate("e=>[...e.querySelectorAll('*')].every(x=>x.getBoundingClientRect().right<=e.getBoundingClientRect().right+1)");await pg.screenshot(path=SH+f"smsc_{loc}.png");ok(f"fits 320 {loc}",all(z) and y_,(z,y_));await c.close()
  # the birth
  c,pg=await seed(br,s="score",rec={"n":False});await up(pg);G="[document.querySelector('.owx-n').textContent+document.querySelector('.owx-d').textContent,+getComputedStyle(document.querySelector('.owx-core')).opacity,[...document.querySelectorAll('.owx-pl')].filter(e=>+getComputedStyle(e).opacity>.05).length]"
  await pg.wait_for_timeout(1700);a1=await pg.evaluate(G);await pg.wait_for_timeout(4100);a2=await pg.evaluate(G);await pg.wait_for_timeout(2600);a3=await pg.evaluate(G);await pg.wait_for_timeout(1800);a4=await pg.evaluate(G);ok("birth: icons first, score after, rests on 78",a1[0]=="0.0" and a1[1]==0 and a1[2]==6 and a3==["78.0",1,0]==a4,(a1,a2,a3,a4))
  await N(pg,"next-go").click();await pg.wait_for_timeout(500);await N(pg,"next-prev").click();await pg.wait_for_timeout(1500);ok("birth: replays on return",(await pg.evaluate(G))[:2]==["0.0",0],await pg.evaluate(G));await c.close()
  c,pg=await seed(br,s="score",rec={"n":False});await pg.emulate_media(reduced_motion="reduce");await up(pg);ok("reduced motion: final at once",await pg.evaluate(G)==["78.0",1,0],await pg.evaluate(G));await c.close()
  await br.close();done()
asyncio.run(main())
