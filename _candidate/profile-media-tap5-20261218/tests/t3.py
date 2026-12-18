import json,sys,re,os
from harness3 import *
NEW=os.environ.get("T3_BASE","http://127.0.0.1:4202"); TAG=os.environ.get("T3_TAG","new")
R=[]
def chk(n,ok,i=""):
    R.append((n,bool(ok),str(i)[:240])); print(("PASS " if ok else "FAIL ")+n,(i if not ok else ""))
def goto_social(pg,base):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView({block:'center'})"); pg.wait_for_timeout(400)
def tile(pg,i): return pg.locator('[data-ow="post-tile"]').nth(i)
def open_tile(pg,i=0):
    tile(pg,i).scroll_into_view_if_needed(); tile(pg,i).click(); pg.wait_for_timeout(800)
def find_tile(pg,key):
    tl=pg.locator('[data-ow="post-tile"]')
    for j in range(tl.count()):
        if f"/{key}." in (tl.nth(j).locator("img").first.get_attribute("src") or ""): return j
    return None
CM=re.compile(r"^(Comments|Comentarios)$")
def open_comments(pg):
    pg.get_by_role("button",name=CM).first.click(); pg.wait_for_timeout(700)
SHEET=':is([role="dialog"][aria-label="Comments"],[role="dialog"][aria-label="Comentarios"])'
def in_sheet(pg): return pg.evaluate("(()=>{const r=document.querySelector('[role=\"dialog\"][aria-label=\"Comments\"],[role=\"dialog\"][aria-label=\"Comentarios\"]');return !!r&&r.contains(document.activeElement)})()")
def rows(pg): return pg.locator(SHEET+" button[aria-label]").filter(has_text=re.compile("Remove|Quitar")).count()
def status_info(pg):
    return pg.evaluate("""()=>{const e=document.querySelector('[data-ow="comments-status"]');if(!e)return null;const sh=document.querySelector('[role="dialog"][aria-label="Comments"],[role="dialog"][aria-label="Comentarios"]');
      const cs=getComputedStyle(e),r=e.getBoundingClientRect(),sr=sh.getBoundingClientRect();
      const vis=cs.display!=='none'&&cs.visibility!=='hidden'&&parseFloat(cs.opacity)>0&&r.width>0&&r.height>0;
      const inView=r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;
      const inSheet=r.top>=sr.top-1&&r.bottom<=sr.bottom+1;
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return {text:e.innerText,vis,inView,inSheet,hitOk:!!hit&&(e===hit||e.contains(hit)),role:e.getAttribute('role'),live:e.getAttribute('aria-live')}}""")

# ---------- BLOCK 1: comment errors inside the Comments sheet
def t_comment_errors(tag,shot=None):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); open_comments(pg)
        chk(f"C1[{tag}] sheet open with 2 seeded comments",rows(pg)==2,rows(pg))
        ta=pg.locator(SHEET+" textarea").first; ta.fill("hello draft")
        post=pg.get_by_role("button",name=re.compile("^(Post|Enviar)$")).first
        st["cfail"]={"POST"}; post.click(); pg.wait_for_timeout(900)
        si=status_info(pg)
        chk(f"C1[{tag}] add 503: status element exists in sheet",si is not None,si)
        if si:
            chk(f"C1[{tag}] add 503: visible by computed style + inside viewport",si["vis"] and si["inView"],si)
            chk(f"C1[{tag}] add 503: inside the Comments sheet bounds",si["inSheet"],si)
            chk(f"C1[{tag}] add 503: hit-test at its centre reaches the status (not covered)",si["hitOk"],si)
            chk(f"C1[{tag}] add 503: live region role/aria-live",si["role"]=="alert" and si["live"]=="assertive",si)
            chk(f"C1[{tag}] add 503: message text names the post failure",bool(re.search(r"post the comment|publicar el comentario",si["text"])),si["text"])
        chk(f"C1[{tag}] add 503: draft kept",ta.input_value()=="hello draft",ta.input_value())
        chk(f"C1[{tag}] add 503: list unchanged",rows(pg)==2,rows(pg))
        if shot: pg.screenshot(path=shot+"_add.png")
        pg.wait_for_timeout(4200)
        chk(f"C1[{tag}] add 503: status persists (no auto-hide before action)",status_info(pg) is not None)
        chk(f"C1[{tag}] outer viewer toast not used for comment error",pg.evaluate("(()=>{const t=document.querySelector('[data-ow=viewer-toast]');return !t||!t.innerText})()"))
        st["cfail"]=set(); post.click(); pg.wait_for_timeout(900)
        chk(f"C1[{tag}] add retry: exactly one successful insert",len([l for l in st["log"] if l[0]=="CPOST"])==1,[l[0] for l in st["log"]])
        chk(f"C1[{tag}] add retry: status cleared",status_info(pg) is None)
        chk(f"C1[{tag}] add retry: 3 rows, draft empty",rows(pg)==3 and ta.input_value()=="",(rows(pg),ta.input_value()))
        # delete failure
        st["cfail"]={"DELETE"}
        pg.locator(SHEET+" button",has_text=re.compile("Remove|Quitar")).first.click(); pg.wait_for_timeout(900)
        si=status_info(pg)
        chk(f"C1[{tag}] delete 503: status visible inside sheet, uncovered",bool(si and si["vis"] and si["inView"] and si["inSheet"] and si["hitOk"]),si)
        chk(f"C1[{tag}] delete 503: message names the delete failure",bool(si and re.search(r"delete the comment|eliminar el comentario",si["text"])),si and si["text"])
        chk(f"C1[{tag}] delete 503: failed row intact (3 rows)",rows(pg)==3,rows(pg))
        if shot: pg.screenshot(path=shot+"_del.png")
        st["cfail"]=set()
        pg.locator(SHEET+" button",has_text=re.compile("Remove|Quitar")).first.click(); pg.wait_for_timeout(900)
        chk(f"C1[{tag}] delete retry: row removed (2 rows), exactly one DELETE, status cleared",rows(pg)==2 and len([l for l in st["log"] if l[0]=="CDEL"])==1 and status_info(pg) is None,(rows(pg),[l[0] for l in st["log"]]))
        # status clears when the sheet closes
        st["cfail"]={"POST"}; ta.fill("x"); post.click(); pg.wait_for_timeout(700)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(500); open_comments(pg)
        chk(f"C1[{tag}] reopened sheet has no stale status",status_info(pg) is None)
    return f

# ---------- BLOCK 2: nested focus boundary
OUTER_LABELS=re.compile(r"Delete|Eliminar$|Edit caption|Editar texto|Share|Compartir|^Like|Me gusta|Fill|Whole|Llenar|Foto completa")
def active_info(pg): return pg.evaluate("(()=>{const a=document.activeElement;return {label:(a&&a.getAttribute&&a.getAttribute('aria-label'))||(a&&a.tagName),inSheet:!!(a&&a.closest&&a.closest('[role=\"dialog\"][aria-label=\"Comments\"],[role=\"dialog\"][aria-label=\"Comentarios\"]'))}})()")
def t_focus_nested(tag):
    def f(pg,st,base,errs):
        goto_social(pg,base)
        pg.evaluate("document.querySelector('[data-ow=\"post-tile\"]').setAttribute('tabindex','0');document.querySelector('[data-ow=\"post-tile\"]').focus()")
        pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
        if pg.locator('[data-ow="media-root"]').count()==0: open_tile(pg,0)
        btn=pg.get_by_role("button",name=CM).first; btn.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(700)
        chk(f"F2[{tag}] sheet opened by keyboard on the Comments trigger",pg.locator(SHEET).count()==1)
        chk(f"F2[{tag}] initial focus is inside the sheet",in_sheet(pg),active_info(pg))
        bad=None
        for i in range(30):
            pg.keyboard.press("Tab")
            if not in_sheet(pg): bad=("tab",i,active_info(pg));break
        chk(f"F2[{tag}] 30 Tabs never leave the sheet (no photo actions / Delete reachable)",bad is None,bad)
        bad=None
        for i in range(30):
            pg.keyboard.press("Shift+Tab")
            if not in_sheet(pg): bad=("shift",i,active_info(pg));break
        chk(f"F2[{tag}] 30 Shift+Tabs never leave the sheet",bad is None,bad)
        # wrap: from last focusable Tab -> first ; from first Shift+Tab -> last
        pg.evaluate("(()=>{const r=document.querySelector('[role=\"dialog\"][aria-label=\"Comments\"],[role=\"dialog\"][aria-label=\"Comentarios\"]');const f=[...r.querySelectorAll('button:not([disabled]),textarea')].filter(x=>x.getClientRects().length);f[f.length-1].focus()})()")
        pg.keyboard.press("Tab"); first_ok=in_sheet(pg)
        chk(f"F2[{tag}] Tab from last wraps inside sheet",first_ok,active_info(pg))
        pg.evaluate("(()=>{const r=document.querySelector('[role=\"dialog\"][aria-label=\"Comments\"],[role=\"dialog\"][aria-label=\"Comentarios\"]');r.focus()})()")
        pg.keyboard.press("Shift+Tab"); chk(f"F2[{tag}] Shift+Tab from the sheet itself stays inside",in_sheet(pg),active_info(pg))
        # programmatic focus to an outer control is refused (inert) / pulled back
        pg.evaluate("document.querySelector('[aria-label=\"Delete\"],[aria-label=\"Eliminar\"]')&&document.querySelector('[aria-label=\"Delete\"],[aria-label=\"Eliminar\"]').focus()")
        chk(f"F2[{tag}] programmatic focus onto outer Delete does not take focus",in_sheet(pg),active_info(pg))
        chk(f"F2[{tag}] outer Delete is inert while sheet open",pg.evaluate("(()=>{const d=document.querySelector('[aria-label=\"Delete\"],[aria-label=\"Eliminar\"]');return !!d&&!!d.closest('[inert]')})()"))
        # Escape inside the composer closes only the sheet and restores the trigger
        pg.locator(SHEET+" textarea").first.focus(); pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        chk(f"F2[{tag}] Escape in composer closes only the sheet (viewer stays)",pg.locator(SHEET).count()==0 and pg.locator('[data-ow="media-root"]').count()==1)
        ai=active_info(pg); chk(f"F2[{tag}] keyboard close restores focus to the Comments trigger",ai["label"] in("Comments","Comentarios"),ai)
        chk(f"F2[{tag}] outer controls interactive again (not inert)",pg.evaluate("document.querySelectorAll('[data-ow=\"media-root\"] [inert]').length")==0)
        # pointer close: X and backdrop
        for how in ("x","backdrop"):
            open_comments(pg)
            cl=pg.locator(SHEET+' button[aria-label="Close"],'+SHEET+' button[aria-label="Cerrar"]')
            (cl.last if how=="x" else cl.first).click(); pg.wait_for_timeout(500)
            ai=active_info(pg); chk(f"F2[{tag}] pointer close ({how}) restores focus to Comments trigger",ai["label"] in("Comments","Comentarios") and pg.locator(SHEET).count()==0,ai)
        # whole viewer still keeps the earlier boundary
        ok=True
        for i in range(25):
            pg.keyboard.press("Tab")
            if not pg.evaluate("(()=>{const r=document.querySelector('[data-ow=\"media-root\"]');return !!r&&r.contains(document.activeElement)})()"): ok=False;break
        chk(f"F2[{tag}] outer viewer 25 Tabs still contained after sheet closed",ok)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        ae=pg.evaluate("(()=>{const a=document.activeElement;return a&&a.closest&&a.closest('[data-ow=\"post-tile\"]')?'tile':(a&&a.tagName)})()")
        chk(f"F2[{tag}] Escape closes viewer and returns focus to the opening tile",ae=="tile",ae)
    return f

# ---------- BLOCK 2b: arrows vs editors
def cnt(pg):
    m=re.search(r"(\d+) / (\d+)",pg.evaluate("document.querySelector('[role=dialog]').innerText")); return (int(m.group(1)),int(m.group(2))) if m else None
def t_arrows(tag):
    def f(pg,st,base,errs):
        goto_social(pg,base); k=find_tile(pg,"p2"); tile(pg,k).scroll_into_view_if_needed(); tile(pg,k).click(); pg.wait_for_timeout(800)
        c0=cnt(pg); chk(f"A2[{tag}] album opens in the viewer with a counter",c0 is not None and c0[1]>=2,c0)
        pg.get_by_role("button",name=re.compile("Edit caption|Editar texto")).first.click(); pg.wait_for_timeout(300)
        ta=pg.locator('[data-ow="media-root"] textarea').first; ta.fill("abcdef"); ta.focus()
        pg.keyboard.press("End")
        for _ in range(3): pg.keyboard.press("ArrowLeft")
        pos=pg.evaluate("document.activeElement.selectionStart")
        chk(f"A2[{tag}] ArrowLeft x3 moves the caret 6 -> 3",pos==3,pos)
        chk(f"A2[{tag}] ArrowLeft in caption does not change photo",cnt(pg)==c0,cnt(pg))
        for _ in range(2): pg.keyboard.press("ArrowRight")
        pos=pg.evaluate("document.activeElement.selectionStart")
        chk(f"A2[{tag}] ArrowRight x2 moves the caret 3 -> 5",pos==5,pos)
        chk(f"A2[{tag}] ArrowRight in caption does not change photo",cnt(pg)==c0,cnt(pg))
        chk(f"A2[{tag}] draft intact, editor still open",ta.input_value()=="abcdef" and pg.locator('[data-ow="media-root"] textarea').count()==1,ta.input_value())
        # type in the middle proves the caret really moved
        pg.keyboard.type("X"); chk(f"A2[{tag}] typing lands at the caret (abcdeXf)",ta.input_value()=="abcdeXf",ta.input_value())
        # save the caption (caption retry path unchanged)
        pg.get_by_role("button",name=re.compile(r"^(Save|Guardar)")).first.click(); pg.wait_for_timeout(700)
        chk(f"A2[{tag}] caption saved with the full draft",any(l[0]=="PATCH" and l[1].get("caption")=="abcdeXf" for l in st["log"]),[l[1] for l in st["log"] if l[0]=="PATCH"])
        # non-editor target: arrows navigate
        pg.evaluate("document.querySelector('[data-ow=\"media-root\"]').focus()")
        pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(400); c1=cnt(pg)
        chk(f"A2[{tag}] ArrowRight on a non-editor still navigates (+1)",c1==(c0[0]+1,c0[1]),(c0,c1))
        pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(400); c2=cnt(pg)
        chk(f"A2[{tag}] ArrowLeft on a non-editor still navigates (-1)",c2==c0,(c0,c2))
        # focused button (non-editor) also navigates
        pg.get_by_role("button",name=re.compile("^(Next|Siguiente)$")).focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(400)
        chk(f"A2[{tag}] ArrowRight with a button focused navigates",cnt(pg)==(c0[0]+1,c0[1]),cnt(pg))
        pg.evaluate("document.querySelector('[data-ow=\"media-root\"]').focus()"); pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(300)
        # consumed key -> no navigation
        pg.evaluate("window.__eat=true;document.addEventListener('keydown',e=>{if(window.__eat)e.preventDefault()},true)")
        c=cnt(pg); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(300)
        chk(f"A2[{tag}] already-consumed (defaultPrevented) key does not navigate",cnt(pg)==c,(c,cnt(pg)))
        pg.evaluate("window.__eat=false")
        # IME composing / keyCode 229
        pg.evaluate("document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',isComposing:true,bubbles:true}))"); pg.wait_for_timeout(250)
        chk(f"A2[{tag}] composing ArrowRight does not navigate",cnt(pg)==c,cnt(pg))
        pg.evaluate("(()=>{const e=new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true});Object.defineProperty(e,'keyCode',{value:229});document.body.dispatchEvent(e)})()"); pg.wait_for_timeout(250)
        chk(f"A2[{tag}] keyCode 229 ArrowRight does not navigate",cnt(pg)==c,cnt(pg))
        # Shift+Arrow (text selection chord) does not navigate even off an editor
        pg.keyboard.press("Shift+ArrowRight"); pg.wait_for_timeout(250)
        chk(f"A2[{tag}] Shift+Arrow does not navigate",cnt(pg)==c,cnt(pg))
        # comment composer: arrows move caret, sheet blocks navigation
        open_comments(pg); cta=pg.locator(SHEET+" textarea").first; cta.fill("hello"); cta.focus(); pg.keyboard.press("End"); pg.keyboard.press("ArrowLeft"); pg.keyboard.press("ArrowLeft")
        chk(f"A2[{tag}] ArrowLeft in comment composer moves caret",pg.evaluate("document.activeElement.selectionStart")==3,pg.evaluate("document.activeElement.selectionStart"))
        chk(f"A2[{tag}] arrows in comment composer do not change photo and keep draft",cnt(pg)==c and cta.input_value()=="hello",(cnt(pg),cta.input_value()))
    return f

if __name__=="__main__":
    which=sys.argv[1] if len(sys.argv)>1 else "all"
    def go(name,fn,**kw):
        r,e,_=run(NEW,fn,**kw); chk(f"{name} no page errors",not e,e[:2])
    if which in("all","c1"):
        go("c1 en 390",t_comment_errors("en390",shot=f"/tmp/mt5/res/c1_{TAG}_en390"),width=390)
        go("c1 es 320",t_comment_errors("es320",shot=f"/tmp/mt5/res/c1_{TAG}_es320"),lang="es",width=320)
        go("c1 en 390 dark",t_comment_errors("en390dark"),width=390,dark=True)
    if which in("all","f2"):
        go("f2 en 390",t_focus_nested("en390"),width=390)
        go("f2 es 320",t_focus_nested("es320"),lang="es",width=320)
    if which in("all","a2"):
        go("a2 en 390",t_arrows("en390"),width=390)
        go("a2 es 320",t_arrows("es320"),lang="es",width=320)
    p=sum(1 for x in R if x[1]); print("TOTAL",p,"/",len(R))
    json.dump(R,open(f"/tmp/mt5/res/t3_{TAG}_{which}.json","w"),indent=1)
