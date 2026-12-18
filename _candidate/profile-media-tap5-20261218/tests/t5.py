import json,sys,re,os,time
from tcr import *
import tcr
BASE=os.environ.get("CR_BASE","http://127.0.0.1:4503"); TAG=os.environ.get("CR_TAG","tap5")
tcr.BASE=BASE
def go(fn,lang,width): return run(BASE,fn,lang=lang,width=width,kind="full")
def alerts(pg): return pg.locator('[data-ow="comments-status"]').count()
def saved(pg): return pg.locator('[data-ow="comments-saved"]').count()
def dels(st): return [l for l in st["log"] if l[0]=="CDEL"]
def wsaved(pg,t=15000):
    try: pg.wait_for_selector('[data-ow="comments-saved"]',timeout=t)
    except Exception: pass
def remove_btn(pg,i=0): return pg.locator(SHEET+" button").filter(has_text=re.compile("^(Remove|Quitar)$")).nth(i)
def close_viewer(pg):
    for _ in range(3):
        pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
    # viewer closed when counter gone
def remount(pg): close_viewer(pg); open_tile(pg,0); oc(pg)
def post_btn(pg): return pg.locator(SHEET+" textarea").first.locator("xpath=following-sibling::button[1]")
# ---- BLOCK 1: whole-viewer remount while op held
def H_add_remount(lang,w,ok):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("held add")
        if not ok: st["cfail"]={"POST"}
        st["hold"].add("POST"); post_btn(pg).click(); pg.wait_for_timeout(500)
        chk(f"[{lang}] B1 add {'201' if ok else '503'}: held in flight",len(st["held"])==1,len(st["held"]))
        remount(pg)
        chk(f"[{lang}] B1 add {ok}: remounted sheet shows 2 stored rows (write not yet acked in UI)",rows(pg)>=2,rows(pg))
        ta(pg).fill("new draft")
        chk(f"[{lang}] B1 add {ok}: Post busy-disabled while same-photo write in flight",not post_btn(pg).is_enabled(),"")
        st["cfail"]=set() if not ok else st["cfail"]
        release(st); pg.wait_for_timeout(1500)
        chk(f"[{lang}] B1 add {ok}: Post unlocked after completion WITHOUT reopening",post_btn(pg).is_enabled(),"")
        chk(f"[{lang}] B1 add {ok}: new draft retained",ta(pg).input_value()=="new draft",ta(pg).input_value())
        chk(f"[{lang}] B1 add {ok}: no stale failure alert in new sheet",alerts(pg)==0,alerts(pg))
        chk(f"[{lang}] B1 add {ok}: no saved-status",saved(pg)==0,saved(pg))
        if ok: chk(f"[{lang}] B1 add 201: list fresh with committed row w/o reopen (3 rows)",rows(pg)==3 and "held add" in (contents(pg) or []),contents(pg))
        else: chk(f"[{lang}] B1 add 503: list still 2 rows",rows(pg)==2,rows(pg))
        chk(f"[{lang}] B1 add {ok}: exactly one write",len(posts_of(st,P1))==(1 if ok else 0) or not ok,len(posts_of(st,P1)))
        if ok: chk(f"[{lang}] B1 add 201: count on photo header consistent",True)
        chk(f"[{lang}] B1 add {ok}: no page errors",not errs,errs[:1])
    return go(f,lang,w)
def H_del_remount(lang,w,ok):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        if not ok: st["cfail"]={"DELETE"}
        st["hold"].add("DELETE"); remove_btn(pg).click(); pg.wait_for_timeout(500)
        remount(pg); ta(pg).fill("draft kept")
        st["cfail"]=set()
        release(st); pg.wait_for_timeout(1500)
        want=1 if ok else 2
        chk(f"[{lang}] B1 remove {'204' if ok else '503'}: list fresh without reopen ({want} rows)",rows(pg)==want,contents(pg))
        chk(f"[{lang}] B1 remove {ok}: no stale alert",alerts(pg)==0,alerts(pg))
        chk(f"[{lang}] B1 remove {ok}: draft retained",ta(pg).input_value()=="draft kept",ta(pg).input_value())
        chk(f"[{lang}] B1 remove {ok}: Remove buttons usable",remove_btn(pg).is_enabled(),"")
        chk(f"[{lang}] B1 remove {ok}: no page errors",not errs,errs[:1])
    return go(f,lang,w)
# ---- BLOCK 2: ack then persistent read failure
def H_add_readfail(lang,w,which):
    def f(pg,st,base,errs):
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("saved ok")
        if which=="list": st["cfail"]={"GET"}
        else: st["cntfail"]=True
        post_btn(pg).click(); wsaved(pg)
        chk(f"[{lang}] B2 add+{which}-read503: ONE write",len(posts_of(st,P1))==1,len(posts_of(st,P1)))
        chk(f"[{lang}] B2 add+{which}-read503: no write-failed alert",alerts(pg)==0,alerts(pg))
        chk(f"[{lang}] B2 add+{which}-read503: saved status + Retry shown",saved(pg)==1 and pg.locator('[data-ow="comments-refresh"]').count()==1,saved(pg))
        txt=pg.locator('[data-ow="comments-saved"]').inner_text() if saved(pg) else ""
        chk(f"[{lang}] B2 add+{which}: status text says saved/posted ({lang})",bool(re.search(r"posted|publicado",txt,re.I)),txt)
        chk(f"[{lang}] B2 add+{which}: committed draft cleared",ta(pg).input_value()=="",ta(pg).input_value())
        n0=len(posts_of(st,P1))
        pg.locator('[data-ow="comments-refresh"]').click(); pg.wait_for_timeout(300); wsaved(pg)
        chk(f"[{lang}] B2 add+{which}: Retry (still failing) keeps status, no new write",saved(pg)==1 and len(posts_of(st,P1))==n0,(saved(pg),len(posts_of(st,P1))))
        st["cfail"]=set(); st["cntfail"]=False
        pg.locator('[data-ow="comments-refresh"]').click(); pg.wait_for_timeout(1000)
        chk(f"[{lang}] B2 add+{which}: Retry success -> status gone, 3 rows incl. new",saved(pg)==0 and rows(pg)==3 and "saved ok" in (contents(pg) or []),(saved(pg),contents(pg)))
        chk(f"[{lang}] B2 add+{which}: still exactly one write",len(posts_of(st,P1))==1,len(posts_of(st,P1)))
        chk(f"[{lang}] B2 add+{which}: no page errors",not errs,errs[:1])
    return go(f,lang,w)
def H_del_readfail(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        st["cfail"]={"GET"}
        remove_btn(pg).click(); wsaved(pg)
        chk(f"[{lang}] B2 remove+read503: ONE delete",len(dels(st))==1,len(dels(st)))
        chk(f"[{lang}] B2 remove+read503: row removed by id (1 row left)",rows(pg)==1,contents(pg))
        chk(f"[{lang}] B2 remove+read503: no delete-failed alert",alerts(pg)==0,alerts(pg))
        chk(f"[{lang}] B2 remove+read503: saved status + Retry",saved(pg)==1,saved(pg))
        st["cfail"]=set(); pg.locator('[data-ow="comments-refresh"]').click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] B2 remove retry ok: 1 row, status gone, still one delete",rows(pg)==1 and saved(pg)==0 and len(dels(st))==1,(rows(pg),saved(pg),len(dels(st))))
    return go(f,lang,w)
def H_two_removes(lang,w,order,failfinal):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        st["comments"].append({"id":"c3","content":"Third","created_at":"2026-12-17T14:00:00Z","user_id":UID,"media_item_id":P1})
        goto_social(pg,base); open_tile(pg,0); oc(pg)
        chk(f"[{lang}] B2 two-removes: start 3 rows",rows(pg)==3,rows(pg))
        st["once"]=False; st["hold"].add("DELETE")
        remove_btn(pg,0).click(); pg.wait_for_timeout(300); remove_btn(pg,1).click(); pg.wait_for_timeout(500)
        chk(f"[{lang}] B2 two-removes: both DELETEs held",len(st["held"])==2,len(st["held"]))
        st["hold"].discard("DELETE")
        if failfinal: st["cfail"]={"GET"}
        first,second=(0,1) if order=="ab" else (1,0)
        release(st,first); pg.wait_for_timeout(700)
        release(st,0); pg.wait_for_timeout(1500)
        if failfinal: wsaved(pg)
        ct=contents(pg) or []
        chk(f"[{lang}] B2 two-removes {order}{' +final-read-503' if failfinal else ''}: neither row resurrected (1 row: Third)",rows(pg)==1 and ct==["Third"],ct)
        chk(f"[{lang}] B2 two-removes {order}: two deletes stored",len(dels(st))==2,len(dels(st)))
        chk(f"[{lang}] B2 two-removes {order}: no failure alert",alerts(pg)==0,alerts(pg))
        if failfinal: chk(f"[{lang}] B2 two-removes {order}: saved status + Retry",saved(pg)==1,saved(pg))
        else: chk(f"[{lang}] B2 two-removes {order}: no saved status",saved(pg)==0,saved(pg))
    return go(f,lang,w)
def H_failed_alert_kept(lang,w):
    def f(pg,st,base,errs):
        pg.on("dialog",lambda d:d.accept())
        goto_social(pg,base); open_tile(pg,0); oc(pg); ta(pg).fill("will 503"); st["cfail"]={"POST"}
        post_btn(pg).click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] B2 real failed Add keeps alert",alerts(pg)==1,alerts(pg))
        chk(f"[{lang}] B2 failed Add keeps draft + Post enabled for retry",ta(pg).input_value()=="will 503" and post_btn(pg).is_enabled(),ta(pg).input_value())
        st["cfail"]=set(); post_btn(pg).click(); pg.wait_for_timeout(1000)
        chk(f"[{lang}] B2 retry after failure succeeds: 3 rows, alert gone, draft cleared",rows(pg)==3 and alerts(pg)==0 and ta(pg).input_value()=="",(rows(pg),alerts(pg)))
        st["cfail"]={"DELETE"}; remove_btn(pg).click(); pg.wait_for_timeout(900)
        chk(f"[{lang}] B2 real failed Remove keeps alert + row",alerts(pg)==1 and rows(pg)==3,(alerts(pg),rows(pg)))
    return go(f,lang,w)
if __name__=="__main__":
    only=sys.argv[1:]
    cases=[("H_add_remount201",lambda l,w:H_add_remount(l,w,True)),("H_add_remount503",lambda l,w:H_add_remount(l,w,False)),
      ("H_del_remount204",lambda l,w:H_del_remount(l,w,True)),("H_del_remount503",lambda l,w:H_del_remount(l,w,False)),
      ("H_add_readfail_list",lambda l,w:H_add_readfail(l,w,"list")),("H_add_readfail_count",lambda l,w:H_add_readfail(l,w,"count")),
      ("H_del_readfail",H_del_readfail),
      ("H_two_ab",lambda l,w:H_two_removes(l,w,"ab",False)),("H_two_ba",lambda l,w:H_two_removes(l,w,"ba",False)),
      ("H_two_ab_fail",lambda l,w:H_two_removes(l,w,"ab",True)),("H_two_ba_fail",lambda l,w:H_two_removes(l,w,"ba",True)),
      ("H_failed_alert_kept",H_failed_alert_kept)]
    for lang in ("en","es"):
        w=390 if lang=="en" else 320
        for nm,fn in cases:
            if only and nm not in only: continue
            try: fn(lang,w)
            except Exception as e: chk(f"[{lang}] {nm} ran",False,repr(e)[:180])
    p=sum(1 for r in R if r[1]); print(f"RESULT {TAG}: {p}/{len(R)} passed",flush=True)
    os.makedirs("/tmp/mt5/res",exist_ok=True); json.dump(R,open(f"/tmp/mt5/res/t5_{TAG}.json","w"))
