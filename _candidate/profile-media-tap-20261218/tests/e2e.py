import json,sys
from harness import *
BASE="http://127.0.0.1:4181"
R=[]
def chk(name,ok,info=""):
    R.append((name,bool(ok),str(info)[:160])); print(("PASS " if ok else "FAIL ")+name,info if not ok else "")
def scroll_to(pg):
    pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView()"); pg.wait_for_timeout(500)
def grid_tiles(pg): return pg.locator('[data-ow="post-tile"]')
def scen_main(lang,dark,width):
    tag=f"[{lang} {'dark' if dark else 'light'} {width}px]"
    def t(pg,st,base,errs):
        pg.goto(base+"/profile"); pg.wait_for_timeout(3500); scroll_to(pg)
        hint="Tap a photo to see details" if lang=="en" else "Toca una foto para ver los detalles"
        txt=pg.evaluate("document.querySelector('#ow-social')?.innerText||''")
        chk(tag+" hint text",hint in txt,txt[:200])
        chk(tag+" tiles count 6 (owner sees archived)",grid_tiles(pg).count()==6,grid_tiles(pg).count())
        pg.locator('#ow-social button',has_text="·").first.click(); pg.wait_for_timeout(400)
        chips=pg.evaluate("[...document.querySelectorAll('#ow-social button')].map(b=>b.innerText.trim()).filter(Boolean)")
        pg.locator('#ow-social button',has_text="·").first.click() if False else None
        want=(["Event flyers","Business ads","Professional ads","Homes","Jobs"] if lang=="en" else ["Volantes de eventos","Anuncios de negocio","Anuncios profesionales","Casas","Trabajos"])
        chk(tag+" source chips all present",all(any(w in c for c in chips) for w in want),chips)
        # long-press behaviours
        info=pg.evaluate("""()=>{const t=document.querySelector('[data-ow="post-tile"]');const im=t.querySelector('img');const cs=getComputedStyle(t);
          const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});t.dispatchEvent(ev);const ev2=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});im.dispatchEvent(ev2);
          return {ctxTile:ev.defaultPrevented,ctxImg:ev2.defaultPrevented,drag:im.draggable,us:cs.userSelect||cs.webkitUserSelect,co:cs.webkitTouchCallout||getComputedStyle(im).webkitTouchCallout,imgus:getComputedStyle(im).userSelect,style:!!document.getElementById('ow-media-nocallout')}}""")
        chk(tag+" contextmenu prevented tile+img",info["ctxTile"] and info["ctxImg"],info)
        chk(tag+" img draggable=false + style tag + user-select none",(info["drag"] is False) and info["style"] and info["us"]=="none",info)
        # simulate long press (hold 700ms) -> must NOT enter selection mode
        tl=grid_tiles(pg).first; bb=tl.bounding_box()
        pg.mouse.move(bb["x"]+20,bb["y"]+20); pg.mouse.down(); pg.wait_for_timeout(900); pg.mouse.up(); pg.wait_for_timeout(400)
        sel=pg.evaluate("window.getSelection().toString().length")
        chk(tag+" long-press no text selection",sel==0,sel)
        chk(tag+" long-press did not open delete bar",pg.locator('text=/selected|seleccionad/i').count()==0)
        # close any viewer opened by the click
        vw=pg.locator('[data-ow="media-nocallout"]')
        if vw.count()==0: pg.mouse.click(bb["x"]+20,bb["y"]+20); pg.wait_for_timeout(600)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        # Tap opens viewer
        scroll_to(pg); grid_tiles(pg).nth(0).tap() if False else grid_tiles(pg).nth(0).click(); pg.wait_for_timeout(800)
        chk(tag+" tap opens viewer",pg.locator('[data-ow="media-nocallout"]').count()>=1)
        im=pg.locator('[data-ow="media-nocallout"] img').first
        cls=im.get_attribute("class") or ""
        chk(tag+" viewer whole photo (object-contain, not cover)","object-contain" in cls and "object-cover" not in cls,cls)
        chk(tag+" viewer img not draggable",im.get_attribute("draggable")=="false")
        pg.screenshot(path=f"/tmp/mediatap/work/shot_viewer_{lang}_{'d' if dark else 'l'}_{width}.png")
        # owner actions
        eo=pg.evaluate("""()=>({arch:!!document.querySelector('[data-ow="post-archive"]'),btns:[...document.querySelectorAll('button[aria-label]')].map(b=>b.getAttribute('aria-label'))})""")
        labs=" | ".join(eo["btns"]).lower()
        need=["edit","archiv","delete","share","comment","like"] if lang=="en" else ["edit","archiv","elimin","compart","coment","gusta"]
        chk(tag+" owner has Archive button",eo["arch"],labs)
        chk(tag+" owner actions present (edit/delete/share/comments/likes)",all(n in labs for n in need if n!="archiv"),labs)
        vw_fits=pg.evaluate("(()=>{const i=document.querySelector('[data-ow=\"media-nocallout\"] img');const r=i.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=-1})()")
        chk(tag+" viewer image within screen width",vw_fits)
        # Archive
        pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(900)
        patches=[l for l in st["log"] if l[0]=="PATCH"]
        chk(tag+" archive -> 1 PATCH visibility=archived",len(patches)==1 and patches[0][1].get("visibility")=="archived",patches)
        chk(tag+" archived note shown in viewer",pg.locator('[data-ow="post-archived-note"]').count()==1)
        pg.screenshot(path=f"/tmp/mediatap/work/shot_archived_{lang}_{'d' if dark else 'l'}_{width}.png")
        # restore
        pg.locator('[data-ow="post-archive"]').click(); pg.wait_for_timeout(900)
        patches=[l for l in st["log"] if l[0]=="PATCH"]
        chk(tag+" restore -> visibility=public",len(patches)==2 and patches[1][1].get("visibility")=="public",[p[1] for p in patches])
        return None
    return t
if __name__=="__main__":
    for lang in ["en","es"]:
        for dark in [False,True]:
            for w in ([390,320] if lang=="en" and not dark else [390]):
                r,e,_=run(BASE,scen_main(lang,dark,w),lang=lang,dark=dark,width=w)
                chk(f"[{lang} {dark} {w}] no page errors",not e,e[:2])
    p=sum(1 for x in R if x[1]); print("TOTAL",p,"/",len(R))
    json.dump(R,open("/tmp/mediatap/work/e2e_results.json","w"),indent=1)
