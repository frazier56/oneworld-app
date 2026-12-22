import sys,asyncio,json,re,os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from h import ctx,UID
from playwright.async_api import async_playwright
COL=os.environ.get('COL')=='1';APP=os.environ.get('APP','/home/claude/med5/app');BASE=os.environ.get('BASE','/home/claude/med5/base.js');S=os.environ.get('SHOTS','/home/claude/med5/shots/')
OTH="d0000000-0000-4000-8000-0000000000bb"
SVG='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="%s"/><circle cx="400" cy="450" r="220" fill="#fff8"/></svg>'
def rows(uid):
  mk=lambda i,**k:{"id":f"aaaaaaaa-0000-4000-8000-00000000000{i}","user_id":uid,"media_url":f"https://auth.oneworldlabs.ai/storage/v1/object/public/media/{uid}/p{i}.svg","thumbnail_url":None,"media_type":"PHOTO","caption":f"Caption {i}","likes_count":0,"comments_count":0,"shares_count":0,"source":"upload","source_post_url":None,"created_at":f"2026-12-1{i}T00:00:00Z","topic":None,"identity":None,"display_fit":None,"cta_label":None,"cta_kind":None,"cta_target":None,"visibility":"public","sort_order":i,"moderation_status":"visible",**k}
  return [mk(1,identity="driver"),mk(2),mk(3,media_type="VIDEO",media_url=f"https://auth.oneworldlabs.ai/storage/v1/object/public/media/{uid}/v3.mp4",thumbnail_url=f"https://auth.oneworldlabs.ai/storage/v1/object/public/media/{uid}/v3.svg"),mk(4,source="instagram"),mk(5,visibility="archived"),mk(6,likes_count=1234,comments_count=88)]
async def make(p,owner=UID,old=None,idn="professional",**k):
  c,pg=await ctx(p,APP,old=old,prof={"identity_kinds":{idn:""},"signup_app":None,"photo_url":"https://auth.oneworldlabs.ai/storage/v1/object/public/media/x/p1.svg","bio":"I help clients in Medellin with clear, careful work every single day of the week.","job_title":"Consultant"},**k)
  pg.db=rows(owner);pg.w=[];pg.fail=None;pg.del_=[]
  H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","access-control-expose-headers":"*","content-type":"application/json"}
  async def r_(rt):
    from urllib.parse import urlparse,parse_qs
    q=rt.request;u=urlparse(q.url);qs={a:b[0] for a,b in parse_qs(u.query).items()}
    if "/storage/v1/object/public/media/" in u.path and q.method=="GET":
      if u.path.endswith(".mp4"): return await rt.fulfill(status=404,body="")
      return await rt.fulfill(status=200,content_type="image/svg+xml",body=SVG%["#2a6f97","#8a4f7d","#3d7a4b","#b5651d"][ord(u.path[-5])%4])
    if u.path.endswith("/rest/v1/member_identities"): return await rt.fulfill(status=200,headers=H,body=json.dumps([{"identity":idn}]))
    if q.method=="OPTIONS": return await rt.fallback()
    if u.path.endswith("/rest/v1/profiles") and OTH in u.query:
      o={"id":OTH,"full_name":"Bea Other","photo_url":None,"job_title":None,"location":"Medellín","bio":None,"score_v9_snapshot":None,"is_sample":False,"identity_kinds":{idn:""},"signup_app":None}
      return await rt.fulfill(status=200,headers=H,body=json.dumps(o if "pgrst.object" in (q.headers.get("accept") or "") else [o]))
    if u.path.endswith("/rest/v1/media_posts"):
      def hit(r):
        for a,v in qs.items():
          if a in("select","order","limit","offset","columns"): continue
          if v.startswith("eq.") and str(r.get(a))!=v[3:]: return False
          if v.startswith("in.") and str(r.get(a)) not in v[4:-1].replace('"','').split(","): return False
          if v.startswith("not.is.null") and r.get(a) is None: return False
        return r["user_id"]==UID or r["visibility"]=="public"
      if "archived_from" in qs.get("select","") and not COL: return await rt.fulfill(status=400,headers=H,body='{"code":"42703","message":"column media_posts.archived_from does not exist"}')
      m=[r for r in pg.db if hit(r)]
      if q.method=="HEAD": return await rt.fulfill(status=200,headers={**H,"content-range":f"0-0/{len(m)}"},body="")
      if q.method=="PATCH":
        b=json.loads(q.post_data);pg.w.append(("PATCH",qs.get("id"),qs.get("user_id"),b))
        if pg.fail=="503": return await rt.fulfill(status=503,headers=H,body='{"message":"x"}')
        
        for r in m:
          o=r["visibility"];r.update(b);n=r["visibility"]
          if COL: r["archived_from"]=None if n!="archived" else r.get("archived_from") if o=="archived" else "public" if o=="public" else "private"
        if pg.fail=="lost": return await rt.abort()
        return await rt.fulfill(status=200,headers=H,body=json.dumps([{"id":r["id"]} for r in m]))
      if q.method=="DELETE":
        pg.del_.append(qs.get("id"));pg.db=[r for r in pg.db if r not in m];return await rt.fulfill(status=204,headers=H,body="")
      if "pgrst.object" in (q.headers.get("accept") or ""): return await rt.fulfill(status=200,headers=H,body=json.dumps(m[0] if m else None))
      return await rt.fulfill(status=200,headers=H,body=json.dumps(sorted(m,key=lambda r:r["sort_order"])))
    await rt.fallback()
  await c.route("**/*",r_);return c,pg
async def quiet(pg):
  n=pg.locator('[aria-labelledby="profile-nudge-title"] button')
  if await n.count():
    try: await n.last.click(timeout=1500)
    except Exception: pass
  for t in("Not now","Ahora no"):
    b=pg.get_by_role("button",name=t,exact=True)
    if await b.count():
      try: await b.first.click(timeout=1500)
      except Exception: pass
  await pg.wait_for_timeout(300)
async def go(pg,path,w=5000):
  await pg.goto("https://app.oneworldlabs.ai"+path,wait_until="domcontentloaded");await pg.wait_for_timeout(w);await quiet(pg)
async def tap(pg,n): 
  t=pg.locator('[data-ow="post-tile"] button').nth(n);await t.scroll_into_view_if_needed();await t.click();await pg.wait_for_selector('[data-ow="media-root"]',timeout=5000);await pg.wait_for_timeout(500)
SZ='''()=>[...document.querySelectorAll('[data-ow="media-root"] button')].map(b=>{const r=b.getBoundingClientRect(),s=b.querySelector('svg');return [(b.getAttribute('aria-label')||b.innerText).trim(),Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),s?Math.round(s.getBoundingClientRect().width):0]})'''
