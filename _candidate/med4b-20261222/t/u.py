# MED4b: a file that is also used somewhere else. EN and es-CO, 390 and 320, light and dark. The real server core answers through fn.mjs.
from l import *
import l as L
R.clear()
W={"chat":("messages",lambda u:{"id":"m1","content":None,"metadata":{"image_url":u}},"a chat","un chat"),"job":("jobs",lambda u:{"id":"j1","attachment_urls":[{"url":u}]},"a job or contract","un trabajo o contrato"),"event":("events",lambda u:{"id":"e1","attachment_urls":[u]},"an event","un evento")}
async def note(pg): return (await B(pg,"post-link-note").inner_text()) if await B(pg,"post-link-note").count() else ""
async def line(pg): return (await B(pg,"link-note").inner_text()) if await B(pg,"link-note").count() else ""
async def inside(pg,k):
  z=await B(pg,k).bounding_box();return z and z["x"]>=0 and z["x"]+z["width"]<=pg.viewport_size["width"]
async def run():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True),("es-CO",390,844,True),("en-US",320,640,False))[slice(*[int(x) for x in os.environ.get("WALKS","0:4").split(":")])]:
      T=f"use_{loc[:2]}{w}";N=dict(loc=loc,w=w,h=h,dark=dark,native="24");es=loc!="en-US"
      async def fresh(f=None):
        c,pg=await make(b,**N)
        if f: f(pg)
        await go(pg,"/profile",4500);await pg.locator("#ow-social").scroll_into_view_if_needed();return c,pg
      for k,(t,mk,en,sp) in W.items():
        c,pg=await fresh(lambda pg:pg.other[t].append(mk(pg.db[0]["media_url"])));await tap(pg,0);await act(pg,"post-private",2300);n=await note(pg);s=await toast(pg);x=sp if es else en
        ok(pg.db[0]["visibility"]=="private" and opens(pg,P(1)) and opens(pg,th(P(1))),f"{T} {k}: off the profile, the {k} keeps its picture")
        ok(await link(pg)=="inuse" and x in n and x in s,f"{T} {k}: says where: {s}");ok(not re.search("no longer open|ya no abren",n+s),f"{T} {k}: never says the link is closed")
        ok(await inside(pg,"viewer-toast") and await inside(pg,"post-link-note"),f"{T} {k}: text fits");await pg.screenshot(path=S+f"{T}_{k}.png")
        await go(pg,"/profile",4500);await tap(pg,0);await pg.wait_for_timeout(1500);ok(await link(pg)=="inuse" and x in await note(pg) and await shown(pg),f"{T} {k}: same answer after a reload")
        if k=="chat":
          pg.other[t].clear();await go(pg,"/profile",4500);await pg.wait_for_timeout(2500);await tap(pg,0);await pg.wait_for_timeout(1200);ok(not opens(pg,P(1)) and not opens(pg,th(P(1))) and await link(pg)=="closed",f"{T} chat message gone: the file closes by itself on the next visit")
          await act(pg,"post-private");ok(opens(pg,P(1)) and pg.db[0]["visibility"]=="public",T+" and Public opens it again")
        await c.close()
      # lost reply, double tap, helper down and lookup down with a file in use
      c,pg=await fresh(lambda pg:pg.other["messages"].append({"id":"m","content":pg.db[0]["media_url"]}));await tap(pg,0);pg.fn="lost"
      await act(pg,"post-private",3800);ok(pg.db[0]["visibility"]=="private" and await link(pg)!="closed",T+" lost reply, file in use: never called closed ("+str(await link(pg))+")");pg.fn=None;await go(pg,"/profile",4500);await tap(pg,0);await pg.wait_for_timeout(1500);ok(await link(pg)=="inuse",T+" and says where once the server answers");await c.close()
      c,pg=await fresh(lambda pg:pg.other["messages"].append({"id":"m","content":pg.db[0]["media_url"]}));await tap(pg,0);k=len(pg.fncalls);await B(pg,"post-private").dblclick();await pg.wait_for_timeout(2600);ok(len([x for x in pg.fncalls[k:] if x.get("visibility")])==1 and pg.db[0]["visibility"]=="private" and await link(pg)=="inuse",T+" double tap: one change");await c.close()
      c,pg=await fresh();await tap(pg,0);pg.rpcerr=True;await act(pg,"post-private",2600);ok(pg.db[0]["visibility"]=="private" and opens(pg,P(1)) and await link(pg)=="open",T+" lookup down: hidden, link reported as maybe open");pg.rpcerr=False;await pg.wait_for_timeout(5200);ok(not opens(pg,P(1)) and await link(pg)=="closed",T+" lookup back: closes and the line changes");await c.close()
      # one file, two posts
      def two(pg): pg.db[1]["media_url"]=pg.db[0]["media_url"]
      c,pg=await fresh(two);await tap(pg,0);await act(pg,"post-private",2300);n=await note(pg);ok(opens(pg,P(1)) and await link(pg)=="inuse" and ("otra publicación" if es else "another post") in n,T+" same photo in two posts: "+n);await close(pg)
      await go(pg,"/profile",4500);await tap(pg,1);await act(pg,"post-private",2300);ok(not opens(pg,P(1)) and await link(pg)=="closed",T+" both hidden: closed");await c.close()
      # several files in one post, one of them in an event
      def many(pg):
        for i in(7,8):pg.media|={P(i),th(P(i))}
        u=pg.db[0]["media_url"];pg.items=[{"id":f"i{i}","post_id":pg.db[0]["id"],"media_url":u.replace("p1","p%d"%i),"thumbnail_url":None,"media_type":"PHOTO","sort_order":i} for i in(1,7,8)];pg.other["events"].append({"id":"e","photos":[u.replace("p1","p8")]})
      c,pg=await fresh(many);await tap(pg,0);await act(pg,"post-private",2600);ok(not opens(pg,P(1)) and not opens(pg,P(7)) and opens(pg,P(8)) and await link(pg)=="inuse",T+" three photos, one also in an event: only that one stays open, and it says so");await act(pg,"post-private",2300);ok(all(opens(pg,P(i)) for i in(1,7,8)) and pg.db[0]["visibility"]=="public",T+" public again: all three open");await c.close()
      # delete
      c,pg=await fresh(lambda pg:pg.other["messages"].append({"id":"m","content":pg.db[0]["media_url"]}));await tap(pg,0);await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-yes").click();await pg.wait_for_timeout(2200);n=await line(pg);ok(len(pg.db)==5 and opens(pg,P(1)) and ("un chat" if es else "a chat") in n,T+" delete: the post goes, the chat keeps its photo, and it says so: "+n.replace("\n"," "))
      await B(pg,"link-note").scroll_into_view_if_needed();ok(await inside(pg,"link-note"),T+" line fits");await pg.screenshot(path=S+f"{T}_deleted.png");await B(pg,"link-note-close").click();ok(await B(pg,"link-note").count()==0,T+" OK closes the line");ok(not pg.errs,T+" no page errors "+str(pg.errs));await c.close()
    await b.close();print(sum(R),"of",len(R))
asyncio.run(run())
