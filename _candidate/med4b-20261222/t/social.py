"""MED5: filter icon on the app row, plain Archive text, View archive, restore question."""
import asyncio as _a;_r=_a.run;_a.run=lambda c:c.close()
from med5 import *
R.clear()
MANY=["instagram","tiktok","youtube","facebook","linkedin","twitter","pinterest","threads"]
G="""()=>{const q=k=>document.querySelector('[data-ow="'+k+'"]'),r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return{x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height}};const f=q('filter-btn'),i=q('app-icons'),t=q('archive-toggle'),s=document.getElementById('ow-social');const add=[...document.querySelectorAll('button')].find(e=>/^＋ (Add|Añadir)$/.test(e.innerText.trim()));const cs=t&&getComputedStyle(t);const bar=q('filter-bar');return{f:r(f),box:r(f&&f.firstElementChild),i:r(i),sw:i&&i.scrollWidth-i.clientWidth,ft:f&&f.innerText.trim(),al:f&&f.getAttribute('aria-label'),chip:r(i&&i.querySelector('button')),t:r(t),tt:t&&t.innerText.trim(),bw:cs&&cs.borderTopWidth,bg:cs&&cs.backgroundColor,add:r(add),bar:r(bar),dot:!!q('filter-dot'),page:document.documentElement.scrollWidth-innerWidth,centre:/All · Newest|Todo · Recientes/.test(document.body.innerText)}}"""
def many(pg):
  for k,src in enumerate(MANY): pg.db.append({**pg.db[1],"id":f"cccccccc-0000-4000-8000-00000000000{k}","source":src,"sort_order":20+k,"visibility":"public","caption":src})
async def run():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,loc,dark,mn in[(w,l,d,mn) for w in(320,360,390,412) for l,d in(("en-US",False),("es-CO",True)) for mn in(False,True)]:
      T=f"so_{loc[:2]}{w}{'d' if dark else 'l'}{'_many' if mn else ''}"
      for own in(True,False):
        c,pg=await mk5(b,owner=UID if own else OTH,loc=loc,w=w,h=800,dark=dark)
        if mn: many(pg)
        await go(pg,"/jobs/profile" if own else f"/jobs/p/{OTH}",4300);await pg.locator("#ow-social").scroll_into_view_if_needed();g=await pg.evaluate(G);N=T+(" owner" if own else " visitor");f,i=g["f"],g["i"]
        ok(f and f["w"]>=44 and f["h"]>=44 and g["ft"]=="" and not g["centre"],N+" filter is an icon, 44px, old text gone")
        ok(f and f["y"]<i["b"] and f["b"]>i["y"] and i["r"]<=f["x"]+.5 and g["page"]<=0,N+f" same row, icons never under it (icons scroll {g['sw']}px)")
        ok(f and abs(g["box"]["h"]-g["chip"]["h"])<=.5 and abs((g["box"]["y"])-(g["chip"]["y"]))<=1.5,N+" same height as the app tiles")
        if mn: ok(g["sw"]>0,N+" many apps scroll sideways")
        if own:
          ok(abs(g["t"]["r"]-g["box"]["r"])<=1.5 and g["add"] and abs(g["add"]["r"]-g["t"]["r"])<=1.5 and g["add"]["y"]<g["t"]["y"]+5 ,N+f" Archive and filter share the right edge {g['t']['r']:.0f}/{g['box']['r']:.0f}/{g['add'] and round(g['add']['r'])}")
          ok(g["tt"] in("Archive","Archivo") and g["bw"]=="0px" and g["bg"]=="rgba(0, 0, 0, 0)" and g["t"]["h"]>=44,N+f" Archive is plain text, 44px {g['tt'],g['bw'],g['bg']}")
        else: ok(g["t"] is None and await B(pg,"archive-link").count()==0,N+" no archive controls")
        await pg.screenshot(path=S+T+("" if own else "_vis")+".png");await B(pg,"filter-btn").click();await pg.wait_for_timeout(250)
        o=await pg.evaluate("""()=>{const b=document.querySelector('[data-ow="filter-bar"]');const p=b.children[1];return p?p.getBoundingClientRect().y-b.children[0].getBoundingClientRect().bottom:null}""");ok(o is not None and 0<=o<=14 and not g["dot"],N+f" options open right below, no dot by default ({o})")
        await B(pg,"filter-bar").get_by_role("button",name=re.compile("^(Most liked|Populares)$")).click();await pg.wait_for_timeout(1700);h=await pg.evaluate(G);ok(h["dot"] and re.search("Most liked|Populares",h["al"]) and (await pg.locator('[data-ow="post-tile"]').first.inner_text()).find("1.2K")>=0,N+f" sorting works, dot shows, name says it: {h['al']}")
        if w in(320,390): await pg.screenshot(path=S+T+("" if own else "_vis")+"_open.png")
        ok(not pg.errs,N+" no errors "+str(pg.errs));await c.close()
    for loc,w,h,dark in(("en-US",390,844,False),("es-CO",320,640,True)):
      T=f"ar_{loc[:2]}{w}";c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);await go(pg,"/jobs/profile",4500);ok("(1)" in await B(pg,"archive-link").inner_text(),T+" View archived (1) under the grid");await tap(pg,0);await B(pg,"post-archive").click();await pg.wait_for_timeout(3500)
      t=await B(pg,"viewer-toast").inner_text();ok(re.search("^(Archived|Archivada)",t) and await B(pg,"view-archive").count()==1,T+f" toast with button, still there after 3.5s: {t!r}");z=await B(pg,"viewer-toast").bounding_box();ok(z["x"]>=0 and z["x"]+z["width"]<=w,T+" toast fits");await pg.screenshot(path=S+T+"_toast.png")
      await B(pg,"view-archive").click();await pg.wait_for_timeout(1700);ok(await B(pg,"archive-title").count()==1 and await B(pg,"post-tile").count()==2 and await B(pg,"media-root").count()==0,T+" View archive opens the archive with both items");ok(await B(pg,"archive-link").count()==0,T+" no link inside the archive")
      await tap(pg,0);await B(pg,"post-restore").click();await pg.wait_for_timeout(250);ok(not [x for x in pg.w[1:]] and await B(pg,"restore-ask").count()==1,T+" Restore asks first");hh=[(await B(pg,k).bounding_box())["height"] for k in("restore-public","restore-private","restore-cancel")];ok(min(hh)>=44,T+f" question buttons 44px+ {hh}");await pg.screenshot(path=S+T+"_ask.png")
      await pg.keyboard.press("Escape");await pg.wait_for_timeout(200);ok(await B(pg,"restore-ask").count()==0 and await B(pg,"media-root").count()==1,T+" Escape cancels only the question");await B(pg,"post-restore").click();await B(pg,"restore-cancel").click();ok(len(pg.w)==1,T+" Cancel saves nothing")
      i=[r for r in pg.db if r["visibility"]=="archived"];await B(pg,"post-restore").click();await B(pg,"restore-public").click();await pg.wait_for_timeout(1700);ok(pg.w[-1][3]=={"visibility":"public"},T+f" Public: {pg.w[-1][3]}");await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await pg.wait_for_timeout(1700)
      await tap(pg,0);await B(pg,"post-restore").click();await B(pg,"restore-private").click();await pg.wait_for_timeout(1700);ok(pg.w[-1][3]=={"visibility":"private"},T+" Private saves private");await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await B(pg,"archive-toggle").click();await pg.wait_for_timeout(400);ok(await B(pg,"archive-link").count()==0,T+" nothing archived: no link");await c.close()
      # on his own public view
      c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);await go(pg,"/jobs/profile?view=public",4500);ok(await B(pg,"archive-link").count()==0,T+" public view: no link");await tap(pg,0);await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);await B(pg,"view-archive").click();await pg.wait_for_timeout(5000);ok(await B(pg,"archive-title").count()==1,T+" archiving from the public view: View archive still gets there "+pg.url);await c.close()
      # OneHome
      c,pg=await mk5(b,idn="agent",loc=loc,w=w,h=h,dark=dark);await go(pg,"/rentals/profile",5000);ok(await B(pg,"archive-link").count()==1,T+" OneHome link");await pg.get_by_role("button",name=re.compile("Open full screen|Abrir en pantalla")).first.click();await pg.wait_for_timeout(1700);await B(pg,"post-archive").click();await pg.wait_for_timeout(1700);await B(pg,"view-archive").click();await pg.wait_for_timeout(2000);ok(await B(pg,"post-tile").count()==2 and await B(pg,"media-root").count()==0,T+" OneHome View archive opens it");ok(not pg.errs,T+" no errors "+str(pg.errs));await c.close()
    await b.close()
  print(sum(x for x,_ in R),"of",len(R));print([t for x,t in R if not x])
if __name__=="__main__": _r(run())
