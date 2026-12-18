import os,sys,json,re,time
os.environ.setdefault('MAPSFILE','maps12.js')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base
from base import *
import t_sp7 as T7
import t_sp8 as T8
from t_sp7 import ok,D,L,tag,dlg,dropval,pickval,title,kick,URL
from t_sp8 import newst,keys,pickfocus,dropfocus,HID,WID
ST=T7.ST
R_=T7.R_
T0="Laureles, Medellin, Colombia"          # identical to the autocomplete text for "lau"
HX=dict(id=HID,user_id=UID,kind="home",label=T0,lat=6.30,lng=-75.50,country="CO",cs="place",updated_at="2026-12-18T10:00:00Z")
WX=dict(id=WID,user_id=UID,kind="work",label="Oficina El Poblado, Medellin, Colombia",lat=6.21,lng=-75.57,country="CO",cs="place",updated_at="2026-12-18T10:01:00Z")
def draft(pg):
    v=pg.evaluate("sessionStorage.getItem('ow_ride_draft_%s')"%UID); return json.loads(v) if v else None
def lastpu(pg):
    v=pg.evaluate("localStorage.getItem('ow_ride_lastpu_%s')"%UID); return json.loads(v) if v else None
def allvals(pg): return "\n".join(keys(pg).values())
def sugg(pg,label,text,main="Laureles"):
    inp=pg.locator("input[aria-label='%s']"%label).first
    inp.click(); inp.fill(""); inp.fill(text); pg.wait_for_timeout(900)
    pg.locator("[role=listbox] [role=option]").filter(has_text=main).first.click(); pg.wait_for_timeout(1100)
def gglat(dr,role):
    g=(dr or {}).get("gg") or {}; x=g.get(role); return x["g"]["lat"] if x and x.get("g") else None

# 18 same text, different coordinates (Pickup): an independent pick must not be treated as saved
def s18(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    d0=draft(pg)
    ok("s18%s saved Home in Pickup: field shows it"%T,pickval(pg,lang)==T0,pickval(pg,lang))
    ok("s18%s saved only: draft has no pickup, no saved coordinates, no last pickup"%T,(d0 is None or d0.get("pu")=="") and lastpu(pg) is None and "6.3" not in allvals(pg).replace("6.30","") and '"lat":6.3,' not in allvals(pg),(d0,lastpu(pg)))
    sugg(pg,L(lang)["pick"],"lau")
    d1=draft(pg)
    ok("s18%s same text picked independently: field still shows it"%T,pickval(pg,lang)==T0,pickval(pg,lang))
    ok("s18%s independent pick is kept in the draft (manual, not saved)"%T,d1 is not None and d1.get("pu")==T0,d1)
    ok("s18%s draft holds the AUTOCOMPLETE coordinates, never the saved ones"%T,abs((gglat(d1,"pu") or 0)-6.25)<1e-6 and "-75.5," not in allvals(pg),(gglat(d1,"pu"),))
    lp=lastpu(pg)
    ok("s18%s last pickup remembers the manual pick"%T,lp is not None and lp.get("l")==T0,lp)
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("s18%s reload restores the manual pickup"%T,pickval(pg,lang)==T0,pickval(pg,lang))
    ok("s18%s no page errors"%T,not errs,errs); return 1

# 19 cross-role: saved in one role, same text picked independently in the other
def s19(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    sugg(pg,L(lang)["drop"],"lau")
    d=draft(pg)
    ok("s19a%s Pickup saved + Drop-off independent same text: both shown"%T,pickval(pg,lang)==T0 and dropval(pg,lang)==T0,(pickval(pg,lang),dropval(pg,lang)))
    ok("s19a%s draft strips the saved Pickup but keeps the manual Drop-off"%T,d is not None and d.get("pu")=="" and d.get("dr")==T0,d)
    ok("s19a%s no last pickup (pickup is the saved one)"%T,lastpu(pg) is None,lastpu(pg))
    ok("s19a%s Drop-off guard uses autocomplete coordinates"%T,abs((gglat(d,"dr") or 0)-6.25)<1e-6,gglat(d,"dr"))
    # reverse
    newst(store=[HX,WX]); pg.evaluate("sessionStorage.clear();localStorage.clear()")
    go(pg,b,URL,3000)
    dropfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    sugg(pg,L(lang)["pick"],"lau")
    d=draft(pg)
    ok("s19b%s Drop-off saved + Pickup independent same text: draft strips Drop-off, keeps Pickup"%T,d is not None and d.get("dr")=="" and d.get("pu")==T0,d)
    ok("s19b%s last pickup remembers the manual Pickup"%T,lastpu(pg) is not None and lastpu(pg).get("l")==T0,lastpu(pg))
    ok("s19%s no page errors"%T,not errs,errs); return 1

# 20 manual typing over a saved value with equal final text
def s20(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    inp=pg.locator("input[aria-label='%s']"%L(lang)["pick"]).first
    inp.click(); inp.press("End"); inp.press("Backspace"); pg.wait_for_timeout(300); inp.type(T0[-1]); pg.wait_for_timeout(900)
    d=draft(pg)
    ok("s20%s typed edit back to the same text: draft keeps it (manual), no saved guard coordinates"%T,pickval(pg,lang)==T0 and d is not None and d.get("pu")==T0 and "6.3" not in json.dumps(d.get("gg") or {}),(pickval(pg,lang),d))
    # Drop-off variant
    newst(store=[HX,WX]); pg.evaluate("sessionStorage.clear();localStorage.clear()"); go(pg,b,URL,3000)
    dropfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    inp=pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first
    inp.click(); inp.press("End"); inp.press("Backspace"); pg.wait_for_timeout(300); inp.type(T0[-1]); pg.wait_for_timeout(900)
    d=draft(pg)
    ok("s20b%s Drop-off typed back to the same text: kept as manual, no saved coordinates"%T,dropval(pg,lang)==T0 and d is not None and d.get("dr")==T0 and "6.3" not in json.dumps(d.get("gg") or {}),(dropval(pg,lang),d))
    ok("s20%s no page errors"%T,not errs,errs); return 1

# 21 stops: a stop with the same text is manual; removing/adding stops keeps provenance by stop id
def s21(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    ad="Add a stop" if lang=="en" else "Agregar parada"
    pg.get_by_text(ad,exact=True).first.click(); pg.wait_for_timeout(500)
    st1="Stop 1" if lang=="en" else "Parada 1"
    sugg(pg,st1,"lau")
    d=draft(pg)
    ok("s21%s stop with the saved text kept as manual; saved Pickup stripped"%T,d is not None and d.get("pu")=="" and d.get("st")==[T0],d)
    pg.get_by_text(ad,exact=True).first.click(); pg.wait_for_timeout(500)
    st2="Stop 2" if lang=="en" else "Parada 2"
    sugg(pg,st2,"env",main="Envigado Centro")
    d=draft(pg)
    ok("s21%s two stops, saved Pickup still stripped"%T,d is not None and d.get("pu")=="" and len(d.get("st") or [])==2,d)
    pg.locator("button[aria-label='%s']"%("Remove stop" if lang=="en" else "Quitar parada")).first.click(); pg.wait_for_timeout(700)
    d=draft(pg)
    ok("s21%s remove first stop: second stop kept, Pickup still saved/stripped"%T,d is not None and d.get("pu")=="" and (d.get("st") or [""])[0].startswith("Envigado"),d)
    ok("s21%s no page errors"%T,not errs,errs); return 1

# 22 route swap after a return trip is created: provenance moves with the address
def s22(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    sugg(pg,L(lang)["drop"],"aer",main="Aeropuerto JMC")
    sw=D(pg,"ride-return-toggle").locator("button[role=switch]")
    if sw.count()==0: ok("s22%s return switch present"%T,False,"missing"); return 1
    sw.click(); pg.wait_for_timeout(1500)
    D(pg,"ride-send").click(); pg.wait_for_timeout(300)
    for sel in ("ride-confirm-send","ride-confirm"):
        if D(pg,sel).count(): D(pg,sel).first.click(); break
    pg.wait_for_timeout(3500)
    swapped=pickval(pg,lang).startswith("Aeropuerto") and dropval(pg,lang)==T0
    ok("s22%s after the first ride the route is swapped (Pickup=Aeropuerto, Drop-off=saved Home)"%T,swapped,(pickval(pg,lang),dropval(pg,lang),pg.url))
    if swapped:
        d=draft(pg)
        ok("s22%s saved text now in Drop-off: draft strips it; manual Pickup kept"%T,d is not None and d.get("dr")=="" and (d.get("pu") or "").startswith("Aeropuerto"),d)
    ok("s22%s no page errors"%T,not errs,errs); return 1

# 23 delayed saved-pick geocode must not overwrite an independent pick of the same text
def s23(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    HXn=dict(HX); HXn["country"]=None
    newst(store=[HXn,WX]); go(pg,b,URL,3000)
    pg.evaluate("window.__geoHold=true")
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(500)
    sugg(pg,L(lang)["pick"],"lau")
    pg.evaluate("window.__geoHold=false;window.__geoRel&&window.__geoRel()"); pg.wait_for_timeout(1800)
    d=draft(pg)
    ok("s23%s delayed saved geocode does not replace the independent pick"%T,pickval(pg,lang)==T0 and d is not None and d.get("pu")==T0 and abs((gglat(d,"pu") or 0)-6.25)<1e-6,(pickval(pg,lang),gglat(d,"pu")))
    # and for Drop-off
    newst(store=[HXn,WX]); pg.evaluate("sessionStorage.clear();localStorage.clear()"); go(pg,b,URL,3000)
    pg.evaluate("window.__geoHold=true")
    dropfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(500)
    sugg(pg,L(lang)["drop"],"lau")
    pg.evaluate("window.__geoHold=false;window.__geoRel&&window.__geoRel()"); pg.wait_for_timeout(1800)
    d=draft(pg)
    ok("s23%s Drop-off: delayed saved geocode does not replace the independent pick"%T,dropval(pg,lang)==T0 and d is not None and d.get("dr")==T0 and abs((gglat(d,"dr") or 0)-6.25)<1e-6,(dropval(pg,lang),gglat(d,"dr") if d else None))
    ok("s23%s no page errors"%T,not errs,errs); return 1


# 24 VERIFIED3 badge on the Request driver header survives the merge
VER={"on":False}
def hook9(route,req,log):
    if "ride_driver_verified_v3" in req.url:
        body=[{"driver_id":D1,"v":3,"verified_v3":True},{"driver_id":D2,"v":3,"verified_v3":False}] if VER["on"] else []
        route.fulfill(status=200,headers=CORS,body=json.dumps(body)); return True
    return T8.hook(route,req,log)
base.HOOK[0]=hook9
def s24(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HX,WX]); VER["on"]=True
    try:
        go(pg,b,URL,3500)
        bd=pg.locator("[data-ow=ver-badge]")
        want="Verified" if lang=="en" else "Verificado"
        ok("s24%s the VERIFIED3 badge shows for the chosen driver"%T,bd.count()>=1 and want in bd.first.inner_text(),(bd.count(),pg.locator("body").inner_text()[:120]))
        ok("s24%s saved chips still present"%T,all(D(pg,x).count()==1 for x in("saved-home","saved-work","saved-open")))
    finally: VER["on"]=False
    ok("s24%s no page errors"%T,not errs,errs); return 1

if __name__=="__main__":
    sel=sys.argv[1:]
    allt=[s18,s19,s20,s21,s22,s23,s24]
    tests=[t for t in allt if not sel or t.__name__ in sel]
    cfgs=[("en",False,390),("es",False,390),("en",True,320)]
    T7.run_all(tests,cfgs)
    f=[n for n,c in R_ if not c]
    print("\nTOTAL %d  PASS %d  FAIL %d"%(len(R_),len(R_)-len(f),len(f)))
    for n in f: print("  FAILED:",n)
    sys.exit(1 if f else 0)
