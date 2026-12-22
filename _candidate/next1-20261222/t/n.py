from m import *
import asyncio
N=lambda pg,o:pg.locator(f'[data-ow="{o}"]')
async def seed(p_,k="drive",s="seen",R=(),loc="en-US",w=390,h=844,dark=False,native=None,perm="default",setup=True,rec=None,init="",city="Medellín, Antioquia, Colombia",tz=None,**kw):
  r={"st":"on","k":k,"R":list(R),"s":s,"at":"/",**(rec or {})}
  js="if(!sessionStorage.__n){sessionStorage.__n=1;localStorage.setItem('ow-next:%s',JSON.stringify({...%s,t:Date.now()}));}"%(UID,json.dumps(r))
  js+="try{Object.defineProperty(Notification,'permission',{configurable:true,get:()=>window.__perm||'%s'});Notification.requestPermission=async()=>{window.__asked=(window.__asked||0)+1;await new Promise(r=>setTimeout(r,200));return window.__perm=window.__ans||'granted'}}catch(e){}"%perm
  c,pg=await ctx(p_,APP,loc=loc,w=w,h=h,dark=dark,native=native,setup={"step":"intent","sel":[k,*R] if k else []} if setup else None,init=js+init,prof={"location":city,**kw.pop("prof",{})},**kw)
  return c,pg
async def st(pg): 
  l=N(pg,"next");return await l.get_attribute("data-s") if await l.count() else None
async def up(pg,url="/",t=20000):
  await pg.goto(U+url,wait_until="domcontentloaded");await N(pg,"next").wait_for(timeout=t);await pg.wait_for_timeout(900)
rec=lambda pg:pg.evaluate("JSON.parse(localStorage.getItem('ow-next:%s')||'null')"%UID)
sup=lambda pg:pg.evaluate("JSON.parse(localStorage.getItem('ow-setup:%s')||'null')"%UID)
R_=[]
def ok(n,v,x=""):
  R_.append((n,bool(v)));print(("  ok  " if v else " FAIL ")+n+((" :: "+str(x)[:300]) if not v else ""),flush=True)
def done(): print(f"== {sum(v for _,v in R_)} ok, {sum(not v for _,v in R_)} failed",[n for n,v in R_ if not v])
