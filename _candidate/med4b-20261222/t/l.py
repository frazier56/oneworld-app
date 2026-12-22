# New link checks. OLD=1 runs them on the previous build (they must fail there). LANGS: all four walks.
from m import *
R=[]
def ok(c,m): R.append(bool(c)); print(("PASS " if c else "FAIL ")+m,flush=True)
B=lambda pg,k: pg.locator(f'[data-ow="{k}"]')
P=lambda i,x="svg":f"{UID}/{'v' if x=='mp4' else 'p'}{i}.{x}"
opens=lambda pg,n: n in pg.media          # what a stranger with the saved link gets
async def shown(pg,sel='[data-ow="media-root"] img, [data-ow="media-root"] video'):
  return await pg.evaluate('''s=>{const r=[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null&&e.getBoundingClientRect().width>60);return r.length>0&&r.every(e=>e.tagName==='IMG'?e.complete&&e.naturalWidth>0:e.readyState>=1&&!e.error)}''',sel)
GRID='[data-ow="post-tile"] img, [data-ow="post-tile"] video'
async def close(pg): await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await pg.wait_for_timeout(400)
async def act(pg,k,w=1900): await B(pg,k).click();await pg.wait_for_timeout(w)
async def toast(pg): return (await B(pg,"viewer-toast").inner_text()) if await B(pg,"viewer-toast").count() else ""
async def rest(pg,v,w=1900): await B(pg,"post-restore").click();await B(pg,"restore-"+v).click();await pg.wait_for_timeout(w)
async def link(pg): return (await B(pg,"post-link-note").get_attribute("data-link")) if await B(pg,"post-link-note").count() else None
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True),("es-CO",390,844,True),("en-US",320,640,False))[slice(*[int(x) for x in os.environ.get("WALKS","0:4").split(":")])]:
      T=f"{loc[:2]}{w}";N=dict(loc=loc,w=w,h=h,dark=dark,native="24")
      async def fresh(): 
        c,pg=await make(b,**N);await go(pg,"/profile",4500);await pg.locator("#ow-social").scroll_into_view_if_needed();return c,pg
      c,pg=await fresh();ok(opens(pg,P(1)) and opens(pg,th(P(1))),T+" start: photo and small copy open for anyone")
      await tap(pg,0);await act(pg,"post-private");ok(pg.db[0]["visibility"]=="private" and not opens(pg,P(1)) and not opens(pg,th(P(1))),T+" Private: both saved links stop opening")
      ok(await link(pg)=="closed",T+" app says closed only after checking: "+str(await link(pg)));await pg.screenshot(path=S+f"{T}_closed.png");ok(await shown(pg),T+" owner still sees it in the viewer")
      await go(pg,"/profile",4500);ok(await shown(pg,GRID),T+" owner sees every tile after reload, hidden ones included");await pg.screenshot(path=S+f"{T}_grid.png");await tap(pg,0);ok(await shown(pg) and await link(pg)=="closed",T+" owner opens the hidden photo after reload")
      ok(not any(["object/public" in (await x.get_attribute("src") or "") for x in await pg.locator('[data-ow="media-root"] img').all()]),T+" the hidden photo is shown through a short-lived link")
      # expiry
      for k in pg.tok: pg.tok[k]=(pg.tok[k][0],0)
      await pg.evaluate('''()=>{const i=document.querySelector('[data-ow="media-root"] img');i.src=i.src+'&again=1'}''');await pg.wait_for_timeout(1500);ok(await shown(pg),T+" an expired link renews itself")
      await act(pg,"post-archive");ok(pg.db[0]["visibility"]=="archived" and not opens(pg,P(1)),T+" Private to Archive: still closed");await rest(pg,"private");ok(pg.db[0]["visibility"]=="private" and not opens(pg,P(1)) and await link(pg)=="closed",T+" Restore as Private: still closed")
      await act(pg,"post-private");ok(pg.db[0]["visibility"]=="public" and opens(pg,P(1)) and opens(pg,th(P(1))),T+" public again: both links open");await go(pg,"/profile",4500);ok(await shown(pg,GRID),T+" grid fine after making it public")
      # public -> archive -> restore, double taps
      await tap(pg,1);k=len(pg.fncalls);await B(pg,"post-archive").dblclick();await pg.wait_for_timeout(2200);sets=[x for x in pg.fncalls[k:] if x.get("visibility")];ok(len(sets)==1 and pg.db[1]["visibility"]=="archived" and not opens(pg,P(2)),T+f" double tap on Archive: one change ({len(sets)})")
      await close(pg);await B(pg,"archive-toggle").click();await pg.wait_for_timeout(1200);ok(await shown(pg,GRID),T+" Archive folder shows the photos");await pg.screenshot(path=S+f"{T}_archive.png")
      await tap(pg,0);await rest(pg,"public");ok(pg.db[1]["visibility"]=="public" and opens(pg,P(2)) and opens(pg,th(P(2))),T+" Restore as Public: both links open again");await c.close()
      # video
      c,pg=await fresh();await tap(pg,2);await act(pg,"post-private");ok(not opens(pg,P(3,"mp4")) and not opens(pg,f"{UID}/v3.svg"),T+" video: file and its picture both closed");await go(pg,"/profile",4500);await tap(pg,2);await pg.wait_for_timeout(1200);ok(await shown(pg),T+" owner can still play the hidden video");await c.close()
      # lost reply, unreachable, move failure, inconclusive check, file outside the folder
      c,pg=await fresh();await tap(pg,0);pg.fn="lost";await act(pg,"post-private",3600);ok(pg.db[0]["visibility"]=="private" and not opens(pg,P(1)) and await link(pg)=="closed",T+" lost reply: reads the real state");pg.fn=None;await c.close()
      c,pg=await fresh();await tap(pg,0);pg.fn="off";await act(pg,"post-private",2600);t=await toast(pg);ok(pg.db[0]["visibility"]=="private" and opens(pg,P(1)) and await link(pg)=="open" and ("may still open" in t or "pueden abrir" in t),T+" helper down: off the profile, and says the link is NOT closed: "+t);await pg.screenshot(path=S+f"{T}_open.png")
      pg.fn=None;await pg.wait_for_timeout(5200);ok(not opens(pg,P(1)) and not opens(pg,th(P(1))) and await link(pg)=="closed",T+" helper back: closes by itself and the note changes");await c.close()
      c,pg=await fresh();await tap(pg,0);pg.move=1;await act(pg,"post-private",2200);ok(await link(pg)!="closed" or not opens(pg,P(1)),T+" one failed move: never called closed while open ("+str(await link(pg))+")");await pg.wait_for_timeout(4800);ok(not opens(pg,P(1)) and await link(pg)=="closed",T+" retry finishes it");await c.close()
      c,pg=await fresh();await tap(pg,0);pg.stfail=503;await act(pg,"post-private",2400);ok(await link(pg)=="checking",T+" link check not possible: does not claim closed");await c.close()
      c,pg=await fresh();r=pg.db[0];r["media_url"]=r["media_url"].replace(P(1),"fallback-videos/x1.svg");pg.media.add("fallback-videos/x1.svg");await go(pg,"/profile",4500);await tap(pg,0);await act(pg,"post-private",2400);t=await toast(pg);ok(pg.db[0]["visibility"]=="private" and await link(pg)=="fixed",T+" file outside the owner folder: hidden, and says a saved link can still open it: "+t);await pg.screenshot(path=S+f"{T}_fixed.png");await c.close()
      c,pg=await fresh();await tap(pg,0);pg.fail="503";await act(pg,"post-private",3000);t=await toast(pg);ok(pg.db[0]["visibility"]=="public" and opens(pg,P(1)) and ("Couldn't" in t or "No se pudo" in t),T+" everything down: nothing changed and it says so");await c.close()
      # delete public and hidden, helper down
      c,pg=await fresh();await tap(pg,0);await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-yes").click();await pg.wait_for_timeout(1800);ok(len(pg.db)==5 and P(1) not in pg.media|pg.priv and th(P(1)) not in pg.media|pg.priv,T+" Delete removes the row and both files")
      await tap(pg,0);await act(pg,"post-private");await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-yes").click();await pg.wait_for_timeout(1800);ok(len(pg.db)==4 and P(2) not in pg.media|pg.priv,T+" Delete of a hidden photo removes both files")
      await tap(pg,0);pg.fn="off";await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-yes").click();await pg.wait_for_timeout(1500);t=await toast(pg);ok(len(pg.db)==4 and ("Couldn't" in t or "No se pudo" in t),T+" Delete with the helper down: nothing lost, says so");await c.close()
      # legacy: a post hidden earlier whose file was never moved is closed when the owner next opens the profile
      c,pg=await make(b,**N);pg.db[1]["visibility"]="private";await go(pg,"/profile",4500);await pg.wait_for_timeout(2500);ok(not opens(pg,P(2)) and not opens(pg,th(P(2))),T+" a post hidden before this version gets its links closed");await c.close()
      # visitor
      c,pg=await make(b,owner=OTH,**N);n0=len(pg.fncalls);await go(pg,f"/jobs/p/{OTH}",4500);ok(len(pg.fncalls)==n0 and not pg.tok,T+" a visitor never calls the helper and gets no private links");ok(not pg.errs,T+" no page errors "+str(pg.errs));await c.close()
    await b.close();print(sum(R),"of",len(R))
if __name__=="__main__": asyncio.run(main())
