from d import *
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for w in(320,360,390,412):
   for loc,dark in(("en-US",False),("es-CO",True)):
    L=f"{w} {loc[:2]} ";c,pg=await page(br,S(),loc=loc,w=w,dark=dark);await open_(pg)
    g=await pg.evaluate("""()=>['yes','no'].map(k=>{const e=document.querySelector('[data-ow="ride-hist-'+k+'"]'),s=getComputedStyle(e),r=e.getBoundingClientRect(),q=document.querySelector('#ow-hist-q').getBoundingClientRect();return{b:s.borderTopWidth,bg:s.backgroundColor,bi:s.backgroundImage,sh:s.boxShadow,h:r.height,l:r.left-q.left,role:e.getAttribute('role'),t:e.innerText}})""")
    ok(L+"plain: no border, fill or shadow",all(x["b"]=="0px" and x["bg"]=="rgba(0, 0, 0, 0)" and x["bi"]=="none" and x["sh"]=="none" for x in g),g);ok(L+"left aligned with the question, 44 tall",abs(g[0]["l"])<1 and all(x["h"]>=44 for x in g),g)
    await B(pg,"ride-hist-yes").focus();await pg.keyboard.press("ArrowRight");f=await pg.evaluate("document.activeElement.dataset.ow");await pg.keyboard.press("Space");await pg.wait_for_timeout(900)
    ok(L+"keyboard: arrow moves, space picks",f=="ride-hist-no" and await B(pg,"ride-hist-no").get_attribute("aria-checked")=="true" and await B(pg,"ride-hist-yes").get_attribute("aria-checked")=="false",f)
    ok(L+"No saved, uploads closed",("ride_history_decl_set",{"p_none":True}) in pg.S.w and not await B(pg,"ride-hist-uploads").is_visible())
    x=await B(pg,"ride-hist-yes").bounding_box();await pg.mouse.click(x["x"]+x["width"]-6,x["y"]+4);await pg.wait_for_timeout(900);ok(L+"corner of the label works, Yes opens uploads",await B(pg,"ride-hist-uploads").is_visible())
    await B(pg,"ride-hist-no").click();await pg.wait_for_timeout(900);await B(pg,"ride-hist").scroll_into_view_if_needed();await B(pg,"ride-hist").screenshot(path=SH+f"hist_{w}_{loc[:2]}_{'d' if dark else 'l'}.png");ok(L+"no page errors",not pg.errs,pg.errs);await c.close()
  c,pg=await page(br,S().full());pg.S.app={"status":"submitted","sub":NOW,"v":1};await open_(pg)
  ok("submitted: answers are locked",await B(pg,"ride-hist-yes").evaluate("e=>!!e.closest('[inert]')"));await c.close()
  await br.close();done()
asyncio.run(main())
