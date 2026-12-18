import json,sys,re,os
from hcr import *
BASE=os.environ.get("CR_BASE","http://127.0.0.1:4301"); TAG=os.environ.get("CR_TAG","new")
R=[]
def chk(n,ok,i=""):
    R.append((n,bool(ok),str(i)[:200])); print(("PASS " if ok else "FAIL ")+n,(i if not ok else ""),flush=True)
P1="00000000-0000-4000-8000-000000000001"; P2="00000000-0000-4000-8000-000000000002"
CM=re.compile(r"^(Comments|Comentarios)$"); NEXT=re.compile(r"^(Next|Siguiente)$"); PREV=re.compile(r"^(Previous|Anterior)$"); POST=re.compile(r"^(Post|Enviar)$")
SHEET=':is([role="dialog"][aria-label="Comments"],[role="dialog"][aria-label="Comentarios"])'
def goto_social(pg,base):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social')?.scrollIntoView({block:'center'})"); pg.wait_for_timeout(400)
def open_tile(pg,i=0):
    t=pg.locator('[data-ow="post-tile"]').nth(i); t.scroll_into_view_if_needed(); t.click(); pg.wait_for_timeout(800)
def oc(pg): pg.get_by_role("button",name=CM).first.click(); pg.wait_for_timeout(600)
def close_sheet(pg): pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
def nxt(pg): pg.get_by_role("button",name=NEXT).first.click(); pg.wait_for_timeout(500)
def prv(pg): pg.get_by_role("button",name=PREV).first.click(); pg.wait_for_timeout(500)
def rows(pg): return pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).count()
def contents(pg): return pg.evaluate("""()=>{const d=document.querySelector('[role="dialog"][aria-label="Comments"],[role="dialog"][aria-label="Comentarios"]');return d?[...d.querySelectorAll('p.whitespace-pre-line')].map(p=>p.innerText):null}""")
def ta(pg): return pg.locator(SHEET+" textarea").first
def counter(pg): return pg.evaluate("(()=>{const e=[...document.querySelectorAll('p')].find(p=>/^\\d+ \\/ \\d+$/.test(p.innerText.trim()));return e?e.innerText.trim():null})()")
def posts_of(st,pid): return [l for l in st["log"] if l[0]=="CPOST" and l[1].get("media_item_id")==pid]
def go(fn,lang,width):
    return run(BASE,fn,lang=lang,width=width,kind="full")
def sc(lang): return ("en",390) if lang=="en" else ("es",320)
def T_held_201(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); chk(f"[{lang}] T1 viewer on photo 1",counter(pg).startswith("1 /"),counter(pg))
        oc(pg); chk(f"[{lang}] T1 photo 1 sheet has 2 seeded",rows(pg)==2,rows(pg))
        ta(pg).fill("late one"); st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        chk(f"[{lang}] T1 POST held in flight",len(st["held"])==1 and len(posts_of(st,P1))==1,(len(st["held"]),len(posts_of(st,P1))))
        close_sheet(pg); nxt(pg); chk(f"[{lang}] T1 now on photo 2",counter(pg).startswith("2 /"),counter(pg))
        oc(pg); chk(f"[{lang}] T1 photo 2 sheet empty",rows(pg)==0,contents(pg)); ta(pg).fill("draft two")
        release(st); pg.wait_for_timeout(1200)
        chk(f"[{lang}] T1 after late 201: photo 2 thread unchanged (no photo 1 comment)",rows(pg)==0 and "late one" not in (contents(pg) or []),contents(pg))
        chk(f"[{lang}] T1 after late 201: photo 2 draft intact",ta(pg).input_value()=="draft two",ta(pg).input_value())
        chk(f"[{lang}] T1 photo 2 Post button not stuck busy",pg.get_by_role("button",name=POST).first.is_enabled(),"")
        chk(f"[{lang}] T1 storage: exactly one write, on photo 1",len(posts_of(st,P1))==1 and len(posts_of(st,P2))==0,(len(posts_of(st,P1)),len(posts_of(st,P2))))
        close_sheet(pg); prv(pg); oc(pg); pg.wait_for_timeout(500)
        chk(f"[{lang}] T1 reopen photo 1: 3 rows, one durable 'late one'",rows(pg)==3 and (contents(pg) or []).count("late one")==1,contents(pg))
        chk(f"[{lang}] T1 no page errors",not errs,errs[:1])
    return go(f,lang,w)
def T_held_503(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("will fail")
        st["cfail"]={"POST"}; st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        close_sheet(pg); nxt(pg); oc(pg); ta(pg).fill("draft two"); st["cfail"]=set()
        release(st); pg.wait_for_timeout(1200)
        chk(f"[{lang}] T2 503 after switch: photo 2 draft intact",ta(pg).input_value()=="draft two",ta(pg).input_value())
        chk(f"[{lang}] T2 503 after switch: photo 2 thread empty, no error text",rows(pg)==0 and not re.search(r"couldn|no se pudo|error",(pg.locator(SHEET).inner_text() or ""),re.I),pg.locator(SHEET).inner_text()[:100])
        chk(f"[{lang}] T2 photo 2 Post enabled",pg.get_by_role("button",name=POST).first.is_enabled())
        close_sheet(pg); prv(pg); oc(pg); pg.wait_for_timeout(400)
        chk(f"[{lang}] T2 photo 1 unchanged: 2 rows, draft empty",rows(pg)==2 and ta(pg).input_value()=="",(rows(pg),ta(pg).input_value()))
    return go(f,lang,w)
def T_held_delete(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        st["hold"].add("DELETE"); pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).first.click(); pg.wait_for_timeout(500)
        close_sheet(pg); nxt(pg); oc(pg); ta(pg).fill("keep me")
        release(st); pg.wait_for_timeout(1200)
        chk(f"[{lang}] T3 held delete after switch: photo 2 thread unchanged",rows(pg)==0,contents(pg))
        chk(f"[{lang}] T3 photo 2 draft intact",ta(pg).input_value()=="keep me",ta(pg).input_value())
        close_sheet(pg); prv(pg); oc(pg); pg.wait_for_timeout(400)
        chk(f"[{lang}] T3 reopen photo 1: 1 row left (delete was durable)",rows(pg)==1,contents(pg))
    return go(f,lang,w)
def T_held_get(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0)
        st["hold"].add("GET"); oc(pg); pg.wait_for_timeout(400)
        chk(f"[{lang}] T4 thread read held",len(st["held"])==1,len(st["held"]))
        close_sheet(pg); nxt(pg); oc(pg); pg.wait_for_timeout(600)
        chk(f"[{lang}] T4 photo 2 loaded its own empty thread",rows(pg)==0,contents(pg))
        release(st); pg.wait_for_timeout(1000)
        chk(f"[{lang}] T4 late photo 1 thread read does NOT replace photo 2 thread",rows(pg)==0 and not (contents(pg) or []),contents(pg))
    return go(f,lang,w)
def T_reorder_get(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0)
        st["hold"].add("GET"); oc(pg); pg.wait_for_timeout(300)
        close_sheet(pg)
        st["comments"].append({"id":"cX","content":"newer","created_at":"2026-12-18T20:00:00Z","user_id":UID,"media_item_id":P1})
        oc(pg); pg.wait_for_timeout(700)
        chk(f"[{lang}] T5 reopen read (newer) shows 3",rows(pg)==3,contents(pg))
        release(st); pg.wait_for_timeout(1000)
        chk(f"[{lang}] T5 older response arriving last does not overwrite newer",rows(pg)==3 and "newer" in (contents(pg) or []),contents(pg))
    return go(f,lang,w)
def T_same_post_reopen(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("x")
        st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        close_sheet(pg); oc(pg); pg.wait_for_timeout(700)
        chk(f"[{lang}] T6 reopen same post: fresh read shows durable write (3 rows)",rows(pg)==3,contents(pg))
        sub=pg.locator(SHEET+" button:disabled")
        chk(f"[{lang}] T6 submit disabled (busy) while write still in flight",sub.count()>=1,sub.count())
        ta(pg).press("Enter"); pg.wait_for_timeout(500)
        chk(f"[{lang}] T6 second submit blocked (one write)",len(posts_of(st,P1))==1,len(posts_of(st,P1)))
        release(st); pg.wait_for_timeout(1200)
        chk(f"[{lang}] T6 after settle: 3 rows, no duplicate, draft cleared",rows(pg)==3 and (contents(pg) or []).count("x")==1 and ta(pg).input_value()=="",(contents(pg),ta(pg).input_value()))
        chk(f"[{lang}] T6 exactly one stored write",len(posts_of(st,P1))==1)
    return go(f,lang,w)
def T_draft_rev(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("a")
        st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        ta(pg).fill("a more"); release(st); pg.wait_for_timeout(1200)
        chk(f"[{lang}] T7 newer draft edited after dispatch is NOT cleared",ta(pg).input_value()=="a more",ta(pg).input_value())
        chk(f"[{lang}] T7 thread shows the submitted comment",rows(pg)==3,contents(pg))
    return go(f,lang,w)
def T_normal(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("plain"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] T8 normal add: 3 rows, draft cleared, one write",rows(pg)==3 and ta(pg).input_value()=="" and len(posts_of(st,P1))==1,(rows(pg),ta(pg).input_value()))
        pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).first.click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] T8 normal delete: 2 rows",rows(pg)==2,rows(pg))
        close_sheet(pg); oc(pg); pg.wait_for_timeout(500)
        chk(f"[{lang}] T8 close/reopen same photo: 2 rows",rows(pg)==2,rows(pg))
        chk(f"[{lang}] T8 no page errors",not errs,errs[:1])
        close_sheet(pg); nxt(pg); oc(pg); ta(pg).fill("p2"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] T8 add on photo 2 works: 1 row",rows(pg)==1 and len(posts_of(st,P2))==1,(rows(pg),len(posts_of(st,P2))))
    return go(f,lang,w)
if __name__=="__main__":
    only=sys.argv[1:] 
    for lang in ("en","es"):
        w=390 if lang=="en" else 320
        for fn in (T_held_201,T_held_503,T_held_delete,T_held_get,T_reorder_get,T_same_post_reopen,T_draft_rev,T_normal):
            if only and fn.__name__ not in only: continue
            try: fn(lang,w)
            except Exception as e: chk(f"[{lang}] {fn.__name__} ran",False,repr(e)[:180])
    p=sum(1 for r in R if r[1]); print(f"RESULT {TAG}: {p}/{len(R)} passed",flush=True)
    json.dump(R,open(f"/tmp/mt5/res/cr_{TAG}.json","w"))
