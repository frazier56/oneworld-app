import json,sys,re,os
from tcr import *
import tcr
def T_live503(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("will fail")
        st["cfail"]={"POST"}; pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(900)
        txt=pg.locator(SHEET).inner_text()
        chk(f"[{lang}] U1 real add 503 with sheet active: error visible",re.search(r"couldn|no se pudo|error|intent|again|retry",txt,re.I),txt[:140])
        chk(f"[{lang}] U1 draft kept",ta(pg).input_value()=="will fail",ta(pg).input_value())
        chk(f"[{lang}] U1 Post enabled for retry",pg.get_by_role("button",name=POST).first.is_enabled())
        st["cfail"]=set(); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] U1 retry succeeds: 3 rows",rows(pg)==3 and len(posts_of(st,P1))==1,(rows(pg),len(posts_of(st,P1))))
    return go(f,lang,w)
def T_live503_del(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        st["cfail"]={"DELETE"}; pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).first.click(); pg.wait_for_timeout(900)
        txt=pg.locator(SHEET).inner_text()
        chk(f"[{lang}] U2 real delete 503 with sheet active: error visible",re.search(r"couldn|no se pudo|error|intent|again|retry",txt,re.I),txt[:140])
        chk(f"[{lang}] U2 rows unchanged (2)",rows(pg)==2,rows(pg))
    return go(f,lang,w)
def T_old_fail_reopen(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("will fail")
        st["cfail"]={"POST"}; st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        close_sheet(pg); st["cfail"]=set(); oc(pg); pg.wait_for_timeout(600)
        release(st); pg.wait_for_timeout(1000)
        txt=pg.locator(SHEET).inner_text()
        chk(f"[{lang}] U3 old failure after same-photo reopen not shown in new sheet",not re.search(r"couldn|no se pudo|error",txt,re.I),txt[:140])
    return go(f,lang,w)
def T_rem_twice(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        st["hold"].add("DELETE"); b=pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).first
        b.click(); pg.wait_for_timeout(400)
        try: b.click(timeout=1500,force=True)
        except Exception: pass
        pg.wait_for_timeout(500)
        d=[l for l in st["log"] if l[0]=="CDEL"]
        chk(f"[{lang}] U4 repeated Remove: single DELETE",len(d)==1 and len(st["held"])==1,(len(d),len(st["held"])))
        release(st); pg.wait_for_timeout(900)
        chk(f"[{lang}] U4 after settle 1 row and one DELETE",rows(pg)==1 and len([l for l in st["log"] if l[0]=="CDEL"])==1,rows(pg))
    return go(f,lang,w)
def T_add_viewer_remount(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("once")
        st["hold"].add("POST"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(500)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300); pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        open_tile(pg,0); oc(pg); pg.wait_for_timeout(500)
        ta(pg).fill("once"); 
        try: ta(pg).press("Enter")
        except Exception: pass
        pg.wait_for_timeout(500)
        try: pg.get_by_role("button",name=POST).first.click(timeout=1500,force=True)
        except Exception: pass
        pg.wait_for_timeout(500)
        chk(f"[{lang}] U5 add lock survives whole-viewer close/reopen: one POST",len(posts_of(st,P1))==1,len(posts_of(st,P1)))
        release(st); pg.wait_for_timeout(1000)
        chk(f"[{lang}] U5 after settle one write, no dupes",len(posts_of(st,P1))==1 and (contents(pg) or []).count("once")==1,(len(posts_of(st,P1)),contents(pg)))
    return go(f,lang,w)
def T_get_after_write(lang,w):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0)
        st["hold"].add("GET"); oc(pg); pg.wait_for_timeout(300)  # held initial GET (pre-write snapshot)
        ta(pg).fill("fresh"); pg.get_by_role("button",name=POST).first.click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] U6 write refresh applied: 3 rows",rows(pg)==3,contents(pg))
        release(st); pg.wait_for_timeout(1000)
        chk(f"[{lang}] U6 held older GET released last does not drop committed comment",rows(pg)==3 and "fresh" in (contents(pg) or []),contents(pg))
    return go(f,lang,w)
def T_get_after_delete(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0)
        st["hold"].add("GET"); oc(pg); pg.wait_for_timeout(300)
        pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).first.click(); pg.wait_for_timeout(900)
        release(st); pg.wait_for_timeout(1000)
        chk(f"[{lang}] U7 held older GET after delete does not resurrect row",rows(pg)==1,contents(pg))
    return go(f,lang,w)
if __name__=="__main__":
    for lang in ("en","es"):
        w=390 if lang=="en" else 320
        for fn in (T_live503,T_live503_del,T_old_fail_reopen,T_rem_twice,T_add_viewer_remount,T_get_after_write,):
            try: fn(lang,w)
            except Exception as e: chk(f"[{lang}] {fn.__name__} ran",False,repr(e)[:180])
    p=sum(1 for r in R if r[1]); print(f"RESULT {TAG}: {p}/{len(R)} passed",flush=True)
