from m import *
IMG='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1400"><rect width="800" height="1400" fill="#6b7f4a"/><circle cx="400" cy="600" r="220" fill="#fff8"/></svg>'
J='''()=>{const n=document.querySelector('[data-ow-nudge="notifications"]');if(!n)return null;const R=e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.right,r.bottom].map(Math.round)};const a=R(n);const hit=[...document.querySelectorAll('button,a,[role=button]')].filter(e=>!n.contains(e)&&e.offsetHeight&&getComputedStyle(e).visibility!='hidden'&&getComputedStyle(e).pointerEvents!='none'&&(()=>{let q=e,o=1;while(q&&q!==document.body){o*=+getComputedStyle(q).opacity;q=q.parentElement}return o>.05})()).filter(e=>{let p=e,f=0;while(p&&p!==document.body){if(/fixed|absolute/.test(getComputedStyle(p).position)){f=1}p=p.parentElement}return f}).map(e=>[e.getAttribute('aria-label')||e.innerText.slice(0,20),R(e)]).filter(([k,r])=>r[0]<a[2]&&r[2]>a[0]&&r[1]<a[3]&&r[3]>a[1]);const bt=[...n.querySelectorAll('button')].map(e=>[e.innerText||e.getAttribute('aria-label'),R(e),e.scrollWidth>e.clientWidth+1]);return{box:a,vw:innerWidth,sx:document.documentElement.scrollWidth,hit,bt}}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def media(c):
      H={"access-control-allow-origin":"*","access-control-allow-headers":"*","content-type":"application/json"}
      async def r(rt):
        u=rt.request.url
        if rt.request.method=="OPTIONS": return await rt.fallback()
        if "/rest/v1/media_posts" in u: return await rt.fulfill(status=200,headers=H,body=json.dumps([{"id":f"aaaaaaaa-0000-4000-8000-00000000000{i}","user_id":UID,"media_url":f"https://auth.oneworldlabs.ai/storage/v1/object/public/media/x/p{i}.svg","thumbnail_url":None,"media_type":"PHOTO","caption":f"Caption {i}","likes_count":2,"comments_count":1,"shares_count":0,"source":"upload","visibility":"public","identity":"driver","created_at":"2026-12-21T10:00:00Z","posted_at":"2026-12-21T10:00:00Z","platform":"onesocial"} for i in(1,2)]))
        await rt.fulfill(status=200,content_type="image/svg+xml",body=IMG)
      await c.route(re.compile("rest/v1/media_posts|/storage/v1/object/public/media/"),r)
    for path in("/","/jobs","/messages"):
      for w in(320,360,390,412):
        for loc in("en-US","es-CO"):
          for dark in(False,True):
            for perm in(("default","denied") if w in(320,390) else("default",)):
              c,pg=await make(b,app=True,w=w,h=720,loc=loc,dark=dark,perm=perm);await media(c)
              await c.add_init_script("document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.setProperty('--ow-sab','48px'))")
              await go(pg,path)
              k=pg.get_by_role("button",name=re.compile("^(Skip|Omitir|Saltar)$"))
              if await k.count(): await k.first.click()
              await run(pg,20);await run(pg,1);j=await pg.evaluate(J)
              tag=f"{path[1:] or 'feed'}_{w}_{loc[:2]}_{'d' if dark else 'l'}_{perm}"
              if not j: ok(False,tag+" missing");await pg.screenshot(path=S+tag+".png");await c.close();continue
              g=j["box"][0]>=0 and j["box"][2]<=w and j["sx"]<=w and not j["hit"] and j["box"][3]<=720-48 and not any(x[2] and x[0]!='×' for x in j["bt"])
              ok(g,tag+("" if g else " "+json.dumps(j)));await pg.screenshot(path=S+tag+".png");await c.close()
    print("PASSED",sum(RES),"of",len(RES))
asyncio.run(main())
