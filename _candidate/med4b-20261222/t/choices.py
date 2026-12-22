"""MED5 upload choices and private badge. env MIX = bundle with MED4 on top (optional)."""
import asyncio as _a;_r=_a.run;_a.run=lambda c:c.close()
from med5 import *
import io,random
from PIL import Image
R.clear();MIX=os.environ.get("MIX")
def png(c):
  f=io.BytesIO();Image.new("RGB",(300,400),c).save(f,"PNG");return f.getvalue()
F=[{"name":f"{n}.png","mimeType":"image/png","buffer":png(c)} for n,c in(("a","#c33"),("b","#3c3"))]
async def cap(c,pg):
  pg.ins=[];pg.seq=[]
  async def r_(rt):
    q=rt.request
    if q.method=="POST" and re.search(r"/rest/v1/media_posts(\?|$)",q.url):
      d=json.loads(q.post_data);d=d[0] if isinstance(d,list) else d;i=len(pg.ins);pg.ins.append(d);pg.seq.append("row:"+str(d.get("visibility")));row={**pg.db[0],**d,"id":f"bbbbbbbb-0000-4000-8000-00000000000{i}","likes_count":0};pg.db.append(row)
      return await rt.fulfill(status=201,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=json.dumps({"id":row["id"]}))
    if "/functions/v1/media-visibility" in q.url and q.method=="POST":
      b=json.loads(q.post_data);pg.seq.append(f"hide:{b.get('action')}:{b.get('visibility')}");return await rt.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=json.dumps({"ok":True,"done":b.get("ids",[])}))
    if q.method in("PATCH",) and "media_posts" in q.url: pg.seq.append("patch")
    await rt.fallback()
  await c.route("**/*",r_)
async def comp(pg,n):
  await pg.locator('input[type=file][multiple]').first.set_input_files(F[:n]);await B(pg,"post-composer").wait_for(timeout=6000);await pg.wait_for_timeout(500)
async def finish(pg):
  for _ in range(5):
    if await B(pg,"post-composer").count()==0: break
    b_=B(pg,"post-composer").get_by_role("button",name=re.compile("^(Next|Siguiente|Preview|Vista previa|Continue|Continuar|Post|Publicar|Post .*|Publicar .*|See .*|Ver .*)$"))
    if not await b_.count(): print("   buttons",await B(pg,"post-composer").locator("button").all_inner_texts());break
    await b_.last.click();await pg.wait_for_timeout(1400)
async def run():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True),("es-CO",390,844,True),("en-US",320,640,False)):
      T=f"up_{loc[:2]}{w}{'d' if dark else 'l'}";c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);await cap(c,pg);await go(pg,"/jobs/profile",4500)
      await comp(pg,1);v=B(pg,"post-vis");ok(await v.count()==1,T+" choices show beside caption and music")
      ok(await B(pg,"post-vis-public").get_attribute("aria-checked")=="true" and await B(pg,"post-vis-feed").get_attribute("aria-checked")=="false",T+" starts Public; feed off for someone with no saved category (as today)")
      ok(not re.search("Archiv",await v.inner_text()),T+" no Archive choice")
      await B(pg,"post-vis-feed").click();await pg.wait_for_timeout(500);ok(await B(pg,"post-vis-feed").get_attribute("aria-checked")=="true",T+" feed on");await v.scroll_into_view_if_needed();await pg.screenshot(path=S+T+"_public.png")
      await B(pg,"post-vis-private").click();ok(await B(pg,"post-vis-feed").get_attribute("aria-checked")=="false" and await B(pg,"post-vis-feed").is_disabled() and re.search("feed",await B(pg,"post-vis-note").inner_text()),T+" Private turns feed off with a reason");await pg.screenshot(path=S+T+"_private.png")
      await B(pg,"post-vis-public").click();ok(await B(pg,"post-vis-feed").get_attribute("aria-checked")=="true",T+" back to Public brings feed back")
      z=await pg.evaluate("""()=>[...document.querySelectorAll('[data-ow="post-vis"] button')].map(e=>{const r=e.getBoundingClientRect();return[Math.round(r.x),Math.round(r.right),Math.round(r.height)]})""");ok(all(x[0]>=0 and x[1]<=w and x[2]>=44 for x in z),f"{T} fits, 44px {z}")
      await finish(pg);ok(len(pg.ins)==1 and pg.ins[0]["visibility"]=="public" and pg.ins[0]["identity"],f"{T} public post saved in the feed {[ (i['visibility'],i['identity']) for i in pg.ins]}")
      pg.ins.clear();await pg.wait_for_timeout(800);await comp(pg,2);ok(await B(pg,"post-vis-feed").get_attribute("aria-checked")=="true",T+" next upload remembers the feed choice (as today)");await B(pg,"post-vis-private").click();await finish(pg)
      ok(len(pg.ins)==2 and all(i["visibility"]=="private" and i["identity"] is None for i in pg.ins) and "patch" not in pg.seq,f"{T} two files: both private from the first write, not in feed {[(i['visibility'],i['identity']) for i in pg.ins]} {pg.seq}")
      ok(not pg.errs,T+" no errors "+str(pg.errs));await c.close()
      # Share a post
      c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);await cap(c,pg);await go(pg,"/feed/post?mode=photo",4500);await pg.locator('input[type=file]').set_input_files(F[0]);await B(pg,"post-vis-feed").click();await B(pg,"post-vis-private").click();await pg.screenshot(path=S+T+"_share.png");await pg.get_by_role("button",name=re.compile("^(Post|Publicar)$")).last.click();await pg.wait_for_timeout(1500)
      ok(pg.ins and pg.ins[0]["visibility"]=="private" and pg.ins[0]["identity"] is None,f"{T} Share a post: private from first write {pg.ins and (pg.ins[0].get('visibility'),pg.ins[0].get('identity'))}");await c.close()
      # badges, 1/2/3 columns, bright and dark photos
      for br in(False,True):
        c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark,bright=br);pg.db[0]["visibility"]=pg.db[2]["visibility"]=pg.db[3]["visibility"]="private";await go(pg,"/jobs/profile",4500)
        for n in(1,2,3):
          await pg.get_by_role("group",name=re.compile("^(View|Vista)$")).locator("button").nth(n-1).click();await pg.wait_for_timeout(400)
          q=await pg.evaluate("""()=>[...document.querySelectorAll('[data-ow="post-tile"]')].map(t=>{const b=t.querySelector('[data-ow="private-badge"]'),r=t.getBoundingClientRect(),x=b&&b.getBoundingClientRect();let hit=[];if(b)for(const o of t.querySelectorAll('button span,button svg,button img')){if(b.contains(o)||o.tagName==='IMG')continue;const k=o.getBoundingClientRect();if(k.width&&k.x<x.right&&k.right>x.x&&k.y<x.bottom&&k.bottom>x.y)hit.push(o.className.baseVal??o.className)}return[t.dataset.vis,b&&b.innerText.trim(),!b||(x.x>=r.x&&x.right<=r.right),hit.length]})""")
          ok(all((x[0]=="private")==bool(x[1]) and x[2] and not x[3] for x in q) and sum(x[0]=="private" for x in q)==(2 if n==1 else 3),f"{T} {'bright' if br else 'dark'} {n} col badges {q}");await pg.locator('[data-ow="post-tile"]').first.scroll_into_view_if_needed();await pg.screenshot(path=S+f"{T}_badge{n}{'b' if br else 'd'}.png")
        await c.close()
      c,pg=await mk5(b,owner=OTH,loc=loc,w=w,h=h,dark=dark);pg.db[0]["visibility"]="private";await go(pg,f"/jobs/p/{OTH}",4500);ok(await B(pg,"private-badge").count()==0 and await B(pg,"post-tile").count()==4,T+f" others: private item and badge never shown ({await B(pg,'post-tile').count()})");await c.close()
      c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);pg.db[0]["visibility"]="private";await go(pg,"/jobs/profile?view=public",4500);ok(await B(pg,"private-badge").count()==0,T+" own page as others see it: no badge");await c.close()
      c,pg=await mk5(b,idn="agent",loc=loc,w=w,h=h,dark=dark,bright=not dark);pg.db[0]["visibility"]=pg.db[2]["visibility"]="private";await go(pg,"/rentals/profile",5000);n=await B(pg,"private-badge").count();ok(n==2,f"{T} OneHome shows 2 badges ({n})")
      if n: await B(pg,"private-badge").first.scroll_into_view_if_needed();await pg.screenshot(path=S+T+"_home.png")
      await c.close()
    if MIX:
      c,pg=await mk5(b,old=MIX);await cap(c,pg);await go(pg,"/jobs/profile",4500);await comp(pg,1);await B(pg,"post-vis-private").click();await finish(pg);await pg.wait_for_timeout(1500);print("   with MED4:",pg.seq);ok([x for x in pg.seq if "reconcile" not in x]==["row:private","hide:set:private"],"with MED4 on top: saved private, then its hide step is called");ok(not pg.errs,"with MED4 no errors "+str(pg.errs));await c.close()
    await b.close()
  print(sum(x for x,_ in R),"of",len(R));print([t for x,t in R if not x])
if __name__=="__main__": _r(run())
