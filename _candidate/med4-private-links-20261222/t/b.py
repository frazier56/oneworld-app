from m import *
R=[]
def ok(c,m): R.append((bool(c),m)); print(("PASS " if c else "FAIL ")+m)
B=lambda pg,k: pg.locator(f'[data-ow="{k}"]')
async def fits(pg,m):
  z=await pg.evaluate(SZ);w=pg.viewport_size["width"]
  bad=[x for x in z if x[1]<0 or x[1]+x[3]>w or (x[4]<40)]
  c=await pg.evaluate('''()=>{const o=[];const b=[...document.querySelectorAll('[data-ow="media-root"] button')].map(e=>[e.getAttribute('aria-label')||e.innerText,e.getBoundingClientRect()]);for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const p=b[i][1],q=b[j][1];if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)o.push([b[i][0],b[j][0]])}return o}''')
  ok(not bad and not c,f"{m}: buttons inside {w}px, 40px+ and not overlapping {bad} {c}")
async def close(pg): await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await pg.wait_for_timeout(400)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True),("es-CO",390,844,True),("en-US",320,640,False)):
      T=f"{loc[:2]}{w}{'d' if dark else 'l'}";c,pg=await make(b,loc=loc,w=w,h=h,dark=dark,native="24")
      await go(pg,"/profile");n0=await B(pg,"post-tile").count();ok(n0==5,f"{T} grid shows 5, archived one not in it ({n0})")
      await pg.locator("#ow-social").scroll_into_view_if_needed();await pg.screenshot(path=S+f"{T}_grid.png")
      await tap(pg,0);await fits(pg,T+" photo");await pg.screenshot(path=S+f"{T}_photo.png")
      ok(await B(pg,"post-feed").get_attribute("aria-checked")=="true",T+" feed switch on")
      await B(pg,"post-feed").click();await pg.wait_for_timeout(1700);ok(pg.w[-1][3]=={"identity":None} and pg.db[0]["visibility"]=="public",f"{T} feed off keeps it public {pg.w[-1]}");await pg.screenshot(path=S+f"{T}_feedoff.png")
      await B(pg,"post-feed").click();await pg.wait_for_timeout(1700);ok(pg.w[-1][3]=={"identity":"driver"},T+" feed back on in the same lane "+str(pg.w[-1][3]))
      await B(pg,"post-private").click();await pg.wait_for_timeout(1700);ok(pg.db[0]["visibility"]=="private" and await B(pg,"post-feed").count()==0,T+" private; feed switch gone");await fits(pg,T+" private");await pg.screenshot(path=S+f"{T}_private.png")
      await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);ok(pg.db[0]["visibility"]=="archived" and await B(pg,"media-root").count()==1 and await B(pg,"post-restore").count()==1,T+" archived, viewer stays, Restore shown");await fits(pg,T+" archived");await pg.screenshot(path=S+f"{T}_archived.png")
      await close(pg);ok(await B(pg,"post-tile").count()==4,T+" left the grid");await B(pg,"archive-toggle").click();await pg.wait_for_timeout(1700);ok(await B(pg,"post-tile").count()==2,T+" archive folder has 2");await pg.screenshot(path=S+f"{T}_archive.png")
      await tap(pg,0);await B(pg,"post-restore").click();await pg.wait_for_timeout(1700);ok(pg.db[0]["visibility"]=="private",T+" restore puts a private photo back as private")
      await close(pg);await tap(pg,0);await B(pg,"post-restore").click();await pg.wait_for_timeout(1700);ok(pg.db[4]["visibility"]=="private",T+" unknown earlier state restores as private");await fits(pg,T+" unknown restore");await pg.screenshot(path=S+f"{T}_unk.png");await close(pg);ok(await B(pg,"archive-empty").count()==1,T+" empty archive text");await pg.screenshot(path=S+f"{T}_empty.png")
      await B(pg,"archive-toggle").click();await pg.wait_for_timeout(400);ok(await B(pg,"post-tile").count()==6,T+" all 6 back")
      await tap(pg,2);await fits(pg,T+" video");await pg.screenshot(path=S+f"{T}_video.png");await close(pg)
      await tap(pg,3);ok(await B(pg,"post-feed").count()==0 and await B(pg,"post-archive").count()==1,T+" imported post has no feed switch");await close(pg)
      await tap(pg,5);await fits(pg,T+" big counts");await pg.screenshot(path=S+f"{T}_counts.png")
      # failures
      pg.fail="503";k=len(pg.w);await B(pg,"post-archive").dblclick();await pg.wait_for_timeout(1700);ok(pg.db[5]["visibility"]=="public" and await B(pg,"post-restore").count()==0 and "actualizar" in (t:=await B(pg,"viewer-toast").inner_text()) or "Couldn't" in t,T+" 503: says it failed, unchanged; writes "+str(len(pg.w)-k))
      pg.fail="lost";await pg.wait_for_timeout(3600);await B(pg,"post-archive").click();await pg.wait_for_timeout(4500);ok(pg.db[5]["visibility"]=="archived" and await B(pg,"post-restore").count()==1,T+" lost reply: reads the real state")
      pg.fail=None;await B(pg,"post-restore").click();await pg.wait_for_timeout(1700);ok(pg.db[5]["visibility"]==("public" if COL else "private"),T+" public photo: back to public with the server record, private without it")
      r5=pg.db[5];r5["visibility"]="private";r5["archived_from"]=None;await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);await B(pg,"post-restore").click();await pg.wait_for_timeout(1700);ok(r5["visibility"]=="private",T+" screen out of date (server already private): restores private")
      r5["visibility"]="public";await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);r5["archived_from"]="private";await B(pg,"post-restore").click();await pg.wait_for_timeout(1700);ok(r5["visibility"]=="private",T+" made private on another phone since: restores private")
      await B(pg,"viewer-delete").click();await pg.wait_for_timeout(300);ok(not pg.del_ and await B(pg,"viewer-delete-confirm").count()==1,T+" delete asks first");await pg.screenshot(path=S+f"{T}_delete.png")
      await pg.keyboard.press("Escape");await pg.wait_for_timeout(300);ok(await B(pg,"media-root").count()==1 and await B(pg,"viewer-delete-confirm").count()==0,T+" Escape cancels only the question")
      await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-no").click();ok(not pg.del_,T+" Cancel deletes nothing");await B(pg,"viewer-delete").click();await B(pg,"viewer-delete-yes").click();await pg.wait_for_timeout(900);ok(len(pg.del_)==1 and await B(pg,"post-tile").count()==5,T+" confirmed delete removes one (simulated)")
      await go(pg,"/jobs/settings",4000);st=B(pg,"settings-archive");ok(await st.count()==1,T+" Settings row");await st.scroll_into_view_if_needed();await pg.screenshot(path=S+f"{T}_settings.png");pg.db[1]["visibility"]="archived";await st.click();await pg.wait_for_timeout(4500);await quiet(pg);ok(await B(pg,"archive-title").count()==1 and await B(pg,"post-tile").count()==1,T+" Settings opens the Archive "+pg.url)
      # own page as the public sees it
      await go(pg,f"/p/{UID}" if False else "/jobs/profile?view=public",4500);pg.db[1]["visibility"]="public";await tap(pg,0);ok(await B(pg,"viewer-delete").count()==1 and await B(pg,"post-archive").count()==1,T+" own photo on ?view=public has controls")
      await go(pg,f"/jobs/p/{UID}",4500);await tap(pg,0);ok(await B(pg,"viewer-delete").count()==1 and await B(pg,"post-archive").count()==1,T+" own photo on own public page has controls")
      ok(not pg.errs,T+" no page errors "+str(pg.errs));await c.close()
      c,pg=await make(b,owner=OTH,loc=loc,w=w,h=h,dark=dark);await go(pg,f"/jobs/p/{OTH}",4500);await tap(pg,0);ok(await B(pg,"owner-controls").count()+await B(pg,"viewer-delete").count()+await B(pg,"post-archive").count()+await B(pg,"archive-toggle").count()==0,T+" other person's photo: no owner controls");await fits(pg,T+" other");await pg.screenshot(path=S+f"{T}_other.png");await close(pg);await tap(pg,2);ok(await B(pg,"owner-controls").count()==0,T+" other's video: none");await c.close()
      # OneHome
      c,pg=await make(b,idn="agent",loc=loc,w=w,h=h,dark=dark);await go(pg,"/rentals/profile",5000);print("  url",pg.url)
      if "/rentals" not in pg.url and "/sales" not in pg.url: print("  (member's page is not OneHome)")
      await c.close()
    # before: which pages lacked controls
    c,pg=await make(b,old=BASE);
    for path in("/jobs/profile","/jobs/profile?view=public",f"/jobs/p/{UID}"):
      await go(pg,path,4500);await tap(pg,0);print("BEFORE",path,"archive",await B(pg,"post-archive").count(),"delete",await pg.locator('[data-ow="media-root"] button[aria-label="Delete"]').count())
    await c.close();await b.close()
  print(sum(x for x,_ in R),"of",len(R));print([m for x,m in R if not x])
asyncio.run(main())
