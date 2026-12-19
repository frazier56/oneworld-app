import sys,os,json,time,subprocess,re,traceback
from pdlib import *
import json as _j, time as _t
_sup0=P.sup
def _sup6(s,route):
    u=route.request.url
    if route.request.method=='POST' and '/rest/v1/rpc/ride_request_op_receipt' in u:
        b=_j.loads(route.request.post_data or '{}'); s.calls.append(('ride_request_op_receipt',b,_t.time()))
        c=getattr(s,'committed',{}).get(b.get('p_op')); rf=getattr(s,'refused',{})
        return s.js(route,[{"outcome":"created","request_id":c} if c else ({"outcome":"refused","reason":rf[b.get('p_op')]} if b.get('p_op') in rf else {"outcome":"none"})])
    if route.request.method=='POST' and '/rest/v1/rpc/ride_request_op_abandon' in u:
        b=_j.loads(route.request.post_data or '{}'); s.calls.append(('ride_request_op_abandon',b,_t.time()))
        c=getattr(s,'committed',{}).get(b.get('p_op'))
        if c: return s.js(route,{"outcome":"created","request_id":c})
        if not hasattr(s,'refused'): s.refused={}
        s.refused[b.get('p_op')]='abandoned'
        return s.js(route,{"outcome":"abandoned","reason":"abandoned"})
    return _sup0(s,route)
P.sup=_sup6
REV=sys.argv[1]; ONLY=sys.argv[2:]
OLD='f04b4ba7'; CF10='3d5d72dd'; MAIN='42950b4c'
R={}
def reg(fn):
    R[fn.__name__]=fn; return fn
def git(*a): return subprocess.run(['git','-C',REPO]+list(a),capture_output=True,text=True).stdout
UID=UA; REF1='11111111-aaaa-4aaa-8aaa-111111111111'; REF2='22222222-bbbb-4bbb-8bbb-222222222222'
CARD=lambda n='Maria Lopez':{"full_name":n,"photo_url":None,"onescore":71,"rating_avg":4.8,"rating_count":12,"on_app_years":1,"on_app_months":2,"year":2020,"make":"Kia","model":"Rio","colour":"White","shows_until":None}
def mrow(ref,dl=.002,cls='regular',until=None):
    r={"ref":ref,"cell_lat":LAT+dl,"cell_lng":LNG+.001,"vehicle_class":cls}
    if until: r["shows_until"]=until
    return r
def openmap(pw,lang='en',dark=False,w=390,rows=None,until_ms=None,flag=True,fake=False,clock=True):
    e=P(REV,lang,dark,w,flag=flag); e.fake=fake
    e.card=lambda b:CARD()
    if rows is None:
        e.nearby=lambda b:[mrow(REF1,until=e.iso(until_ms) if until_ms else None)]
    else: e.nearby=rows(e)
    if clock:
        e.start(pw,'/rides',clock=False); e.clock()
        e.pg.evaluate("()=>{history.pushState({},'','/rides/map');window.dispatchEvent(new PopStateEvent('popstate'))}"); e.pg.wait_for_timeout(2500)
    else: e.start(pw,'/rides/map',clock=False)
    return e
def cars(e): return e.pg.locator('[data-ow=pdm-car]').count()
def pickcar(e):
    e.pg.locator('[data-ow=pdm-car]').first.evaluate('x=>x.dispatchEvent(new MouseEvent("click",{bubbles:true}))'); e.pg.wait_for_timeout(700)
def ok(c,d=''): return (bool(c),d)
def done(e): 
    try: e.stop()
    except Exception: pass

# ---------------- rider map ----------------
@reg
def M01_shows_until_expiry(pw):
    e=openmap(pw,until_ms=8000); a=cars(e); e.run(9500); b=cars(e); done(e); return ok(a==1 and b==0,f"before={a} after={b}")
@reg
def M02_default_90s_when_poll_stalls(pw):
    e=openmap(pw); e.hold['ride_driver_map_nearby']=1; e.run(500)
    # first (already answered) rows; later polls held
    a=cars(e); e.run(31000); e.run(60000); b=cars(e); done(e); return ok(a==1 and b==0,f"before={a} after91s={b}")
@reg
def M03_late_disable_drops_markers_and_card(pw):
    e=openmap(pw); e.hold['ride_driver_map_nearby']=1
    pickcar(e); card=e.pg.locator('[data-ow=pdm-card]').count()
    e.hold.clear(); e.nearby=lambda b:{"__err":"OW503","st":503}
    e.run(31000); e.pg.wait_for_timeout(500)
    r=(cars(e),e.pg.locator('[data-ow=pdm-card]').count(),e.pg.locator('[data-ow=pdm-reserve-open]').count()); done(e)
    return ok(card==1 and r==(0,0,0),f"card_before={card} cars,card,reserve={r}")
@reg
def M04_late_error_drops_markers(pw):
    e=openmap(pw); e.nearby=lambda b:{"__err":"XX000","st":500}; e.run(31000); c=cars(e); done(e); return ok(c==0,f"cars={c}")
@reg
def M05_scope_switch_clears_before_new_answer(pw):
    e=openmap(pw); e.hold['ride_driver_map_nearby']=1
    e.pg.locator('[data-ow=pdm-zout]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(500)
    c=cars(e); done(e); return ok(c==0,f"cars_while_new_query_pending={c}")
@reg
def M06_slow_old_response_fenced(pw):
    e=P(REV); e.card=lambda b:CARD(); n={'i':0}
    def nb(b): return [mrow(REF1 if b['p_radius_m']==2000 else REF2)]
    e.nearby=nb; e.hold['ride_driver_map_nearby']=1
    e.start(pw,'/rides/map',clock=False); e.pg.wait_for_timeout(500)
    held=list(e.held); e.hold.clear()
    e.pg.locator('[data-ow=pdm-zout]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1500)
    e.release(); e.pg.wait_for_timeout(500)
    refs=e.pg.evaluate("[...document.querySelectorAll('[data-ow=pdm-car]')].length")
    lst=[x.get_attribute('data-ref') for x in e.pg.locator('[data-ow=pdm-list-item]').all()]
    done(e); return ok(refs==1 and (lst in ([REF2],[]) ),f"cars={refs} list={lst} (list empty on old build: no list)")
@reg
def M07_initial_disable_message_and_focus(pw):
    e=openmap(pw,rows=lambda e:(lambda b:{"__err":"OW503","st":503}),clock=False); e.pg.wait_for_timeout(1500)
    msg=e.pg.locator('[data-ow=pdm-msg]').count(); foc=e.pg.evaluate("document.activeElement&&document.activeElement.getAttribute('data-ow')")
    c=cars(e); done(e); return ok(msg==1 and c==0 and foc=='pdm-back-list',f"msg={msg} cars={c} focus={foc}")
@reg
def M08_initial_focus_inside_dialog(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500)
    inside=e.pg.evaluate("(()=>{const d=document.querySelector('[data-ow=pdm-map]');return !!d&&d.contains(document.activeElement)})()"); done(e); return ok(inside,f"focus_inside={inside}")
@reg
def M09_escape_layers(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500); pickcar(e)
    c1=e.pg.locator('[data-ow=pdm-card]').count(); e.pg.keyboard.press('Escape'); e.pg.wait_for_timeout(500)
    c2=e.pg.locator('[data-ow=pdm-card]').count(); m2=e.pg.locator('[data-ow=pdm-map]').count()
    e.pg.keyboard.press('Escape'); e.pg.wait_for_timeout(1500); u=e.pg.url; done(e)
    return ok(c1==1 and c2==0 and m2==1 and u.endswith('/rides/drivers'),f"card={c1}->{c2} map={m2} url={u}")
@reg
def M10_tab_containment_in_card(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500); pickcar(e); e.pg.wait_for_timeout(600)
    out=0
    for i in range(8):
        e.pg.keyboard.press('Tab'); 
        if not e.pg.evaluate("(()=>{const c=document.querySelector('[data-ow=pdm-card]');return !!c&&c.contains(document.activeElement)})()"): out+=1
    done(e); return ok(out==0,f"tab_presses_outside_card={out}")
@reg
def M11_marker_focus_ring(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500)
    e.pg.locator('[data-ow=pdm-car]').first.focus(); e.pg.wait_for_timeout(200)
    r=e.pg.locator('[data-ow=pdm-focus]').count(); done(e); return ok(r>=1,f"focus_ring_nodes={r}")
@reg
def M12_alternate_list_selects(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500)
    for _ in range(20):
        if e.pg.locator('[data-ow=pdm-list-item]').count(): break
        e.pg.wait_for_timeout(250)
    n=e.pg.locator('[data-ow=pdm-list-item]').count()
    if n: e.pg.locator('[data-ow=pdm-list-item]').first.evaluate('x=>x.click()'); e.pg.wait_for_timeout(600)
    c=e.pg.locator('[data-ow=pdm-card]').count(); done(e); return ok(n==1 and c==1,f"list_items={n} card={c}")
@reg
def M13_expiry_closes_open_card(pw):
    e=openmap(pw,until_ms=9000); pickcar(e); a=e.pg.locator('[data-ow=pdm-card]').count(); e.run(10500)
    b=e.pg.locator('[data-ow=pdm-card]').count(); r=e.pg.locator('[data-ow=pdm-reserve-open]').count(); done(e); return ok(a==1 and b==0 and r==0,f"card {a}->{b} reserve={r}")

def goto_request_with_pick(e):
    pickcar(e); e.pg.locator('[data-ow=pdm-reserve-open]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(2500)
@reg
def R01_choose_goes_to_ordinary_request(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500); goto_request_with_pick(e)
    bar=e.pg.locator('[data-ow=ride-pdm-sel]').count(); sheet=e.pg.locator('[data-ow=pdm-reserve]').count(); u=e.pg.url
    st=e.pg.evaluate("sessionStorage.getItem('ow-pdm-sel:%s')"%UID); done(e)
    return ok(bar==1 and sheet==0 and u.endswith('/rides/request') and st and REF1 in st,f"bar={bar} shortSheet={sheet} url={u}")

def reqenv(pw,lang='en',dark=False,w=390,ms=80000,cls='regular',country=None,clock=False):
    e=P(REV,lang,dark,w,flag=True)
    if country: e.country=country
    e.start(pw,'/rides',clock=False)
    if country and country[0]=='US': e.pg.evaluate("localStorage.setItem('oneworld-ride-country','US')")
    e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(2500)
    seed_sel(e,ms=ms,cls=cls); e.pg.wait_for_timeout(600)
    return e
def send(e,label=None):
    t=label or ('Send request' if e.lang=='en' else 'Enviar solicitud')
    e.pg.get_by_text(t).last.evaluate('x=>x.click()'); e.pg.wait_for_timeout(2500)
def cr(e): return [c for c in e.calls if c[0]=='ride_request_create_preferred']
@reg
def R02_payload_COP_en(pw):
    e=reqenv(pw); fill(e); send(e); c=cr(e); done(e)
    b=c[0][1] if c else {}
    return ok(len(c)==1 and b.get('p_currency')=='COP' and b.get('p_ref')==REF1 and 'Carrera' in b.get('p_pickup',{}).get('label','') and 'Aeropuerto' in b.get('p_dropoff',{}).get('label','') and b.get('p_class')=='regular',f"calls={len(c)} cur={b.get('p_currency')} class={b.get('p_class')}")
@reg
def R03_payload_COP_es_CO(pw):
    e=reqenv(pw,lang='es'); fill(e); send(e); c=cr(e); done(e); b=c[0][1] if c else {}
    return ok(len(c)==1 and b.get('p_currency')=='COP',f"calls={len(c)} cur={b.get('p_currency')}")
@reg
def R04_payload_USD_other_market(pw):
    e=reqenv(pw,country=('US','United States')); fill(e); send(e); c=cr(e); done(e); b=c[0][1] if c else {}
    return ok(len(c)==1 and b.get('p_currency')=='USD',f"calls={len(c)} cur={b.get('p_currency')}")
@reg
def R05_class_aware(pw):
    e=reqenv(pw,cls='van'); fill(e); send(e); c=cr(e); done(e); b=c[0][1] if c else {}
    return ok(len(c)==1 and b.get('p_class')=='van' and b.get('p_luxury') is False,f"class={b.get('p_class')}")
@reg
def R06_draft_survives_ref_expiry(pw):
    e=reqenv(pw,ms=14000); fill(e,note='silla de bebé'); e.pg.wait_for_timeout(9000)
    g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); ch=[e.pg.locator(f'[data-ow={x}]').count() for x in ('ride-pdm-again','ride-pdm-any','ride-pdm-cancel')]
    dv=e.pg.locator('input[aria-label=Drop-off]').input_value(); pv=e.pg.locator('input[aria-label=Pickup]').input_value()
    note=e.pg.locator('textarea').first.input_value() if e.pg.locator('textarea').count() else ''
    send(e); n=len(cr(e))+e.cnt('ride_request_create'); done(e)
    return ok(g==1 and ch==[1,1,1] and 'Aeropuerto' in dv and 'Carrera' in pv and 'bebé' in note and n==0,f"gone={g} choices={ch} drop={dv!r} note={note!r} creates={n}")
@reg
def R07_expiry_at_submit_no_fallback(pw):
    e=reqenv(pw,ms=11000); fill(e); e.pg.wait_for_function("(u)=>{const v=JSON.parse(sessionStorage.getItem('ow-pdm-sel:'+u)||'null');return !v||Date.now()>v.until+100}",arg=UID,timeout=30000); e.pg.wait_for_timeout(300); send(e)
    n=len(cr(e))+e.cnt('ride_request_create'); g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); done(e)
    return ok(n==0 and g==1,f"creates={n} gone={g}")
@reg
def R08_reselect_keeps_draft(pw):
    e=reqenv(pw,ms=11000); fill(e); e.pg.wait_for_timeout(9000)
    e.pg.locator('[data-ow=ride-pdm-again]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1500); u=e.pg.url
    dr=e.pg.evaluate("sessionStorage.getItem('ow_ride_draft_%s')"%UID); done(e)
    return ok(u.endswith('/rides/map') and dr and 'Aeropuerto' in dr,f"url={u} draft_has_dropoff={bool(dr and 'Aeropuerto' in dr)}")
@reg
def R09_cancel_clears(pw):
    e=reqenv(pw); fill(e); e.pg.locator('[data-ow=ride-pdm-cancel]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1500)
    st=e.pg.evaluate("sessionStorage.getItem('ow-pdm-sel:%s')"%UID); u=e.pg.url; done(e)
    return ok(st is None and u.rstrip('/').endswith('/rides'),f"sel={st} url={u}")
@reg
def R10_definite_refusals_no_fallback(pw):
    bad=[]
    for why in ('driver_unavailable','pickup_changed','class_changed','selection_used'):
        e=reqenv(pw); e.create_reply=lambda b,w=why:{"ok":False,"reason":w}; fill(e); send(e)
        g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); n=e.cnt('ride_request_create'); d=e.pg.locator('input[aria-label=Drop-off]').input_value()
        sel=e.pg.evaluate("sessionStorage.getItem('ow-pdm-sel:%s')"%UID); done(e)
        if not(g==1 and n==0 and 'Aeropuerto' in d and sel is None): bad.append((why,g,n,bool(d),sel))
    return ok(not bad,f"bad={bad}")
@reg
def R11_same_op_lost_reply(pw):
    e=reqenv(pw); fill(e); e.create_raise='503'; send(e); first=cr(e)
    e.create_raise=None; send(e); c=cr(e)
    opk=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); done(e)
    ops={x[1]['p_op'] for x in c}
    ab=[x for x in e.calls if x[0]=='ride_request_op_abandon']; seq=[x[0] for x in e.calls]
    # WEB6: 'Send' again after an unconfirmed attempt first FINALISES the old op (receipt, then abandon), then sends once; never two live ops
    return ok(len(c)==2 and len(ops)==2 and len(ab)==1 and ab[0][1]['p_op']==c[0][1]['p_op'] and seq.index('ride_request_op_abandon')<len(seq)-1-seq[::-1].index('ride_request_create_preferred') and c[1][1]['p_ref']==REF1,f"calls={len(c)} distinct_ops={len(ops)} abandons={len(ab)}")
@reg
def R12_op_store_is_account_scoped_binding_in_localstorage_only(pw):
    e=reqenv(pw); fill(e,note='nota secreta'); e.create_raise='503'; send(e)
    opk=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); allk=e.pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('pdm')>=0)"); ss=e.pg.evaluate("JSON.stringify(Object.keys(sessionStorage).filter(k=>k.indexOf('pdm')>=0).map(k=>sessionStorage.getItem(k)))"); done(e)
    j=json.loads(opk) if opk else {}
    return ok(opk and set(j)=={'v','op','fp','at','ref','body'} and 'secreta' not in ss and 'Aeropuerto' not in ss,f"keys={sorted(j)} store={allk}")
@reg
def R13_other_account_selection_ignored(pw):
    e=P(REV,flag=True); e.start(pw,'/rides',clock=False); e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(2500)
    seed_sel(e,uid=UB); e.pg.wait_for_timeout(700); b=e.pg.locator('[data-ow=ride-pdm]').count(); done(e); return ok(b==0,f"bar_for_other_account={b}")
@reg
def R14_flag_off_ignores_selection(pw):
    e=P(REV,flag=False); e.start(pw,'/rides',clock=False); e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(2500)
    seed_sel(e); e.pg.wait_for_timeout(700); b=e.pg.locator('[data-ow=ride-pdm]').count()
    e.pg.goto('http://localhost:8765/rides/map'); e.pg.wait_for_timeout(2000); off=e.pg.locator('[data-ow=pdm-off]').count(); done(e)
    return ok(b==0 and off==1,f"bar={b} map_off_notice={off}")

@reg
def R15_store_refuses_expired_without_any_call(pw):
    e=reqenv(pw); n0=len(e.calls)
    r=e.pg.evaluate("""async(u)=>{const m=await import('/pdmStore-pdm6.js');try{await m.pdmReserve(u,{ref:'r',until:Date.now()-1,name:'x',cls:'regular',lux:false},{pickup:{label:'a'},stops:[],dropoff:{label:'b'},pickupAt:new Date(),note:'',mode:'offer',offer:1,currency:'COP',text:null},'regular',false);return 'resolved'}catch(x){return x&&x.owPdm||String(x)}}""",UID)
    n1=len(e.calls); done(e); return ok(r=='expired' and n1==n0,f"result={r} rpc_calls_made={n1-n0}")

# ---------------- driver ----------------
def drv(pw,lang='en',dark=False,w=390):
    e=P(REV,lang,dark,w,flag=True); e.fake=True
    e.start(pw,'/rides',clock=False)
    e.pg.evaluate("([k])=>localStorage.setItem(k,'driver')",["oneride-mode-chosen:"+UID]); e.pg.reload(); e.pg.wait_for_timeout(4500)
    e.clock(); sw=e.pg.locator('[data-ow=pdm-consent-switch]'); sw.evaluate('x=>x.click()'); e.pg.wait_for_timeout(800)
    e.run(3500); return e
def beats(e): return e.cnt('ride_driver_map_beat')
def st(e):
    l=e.pg.locator('[data-ow=pdm-status]'); return l.first.get_attribute('data-state') if l.count() else None
def hide(e,hidden):
    e.pg.evaluate("(h)=>{Object.defineProperty(document,'visibilityState',{value:h?'hidden':'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}",hidden); e.pg.wait_for_timeout(300)
@reg
def D00_healthy_publish(pw):
    e=drv(pw); s=st(e); b=beats(e); l=e.cnt('ride_driver_map_lease_start'); done(e); return ok(s=='live' and b>=1 and l==1,f"state={s} beats={b} leases={l}")
@reg
def D01_loss_stops_publishing_and_retires_lease(pw):
    e=drv(pw); b0=beats(e); s0=e.cnt('ride_driver_map_stop'); e.pg.evaluate("window.__geo.denied=true;window.__geo.fail(1)"); e.pg.wait_for_timeout(300)
    e.run(65000); b1=beats(e); s1=e.cnt('ride_driver_map_stop'); w=e.pg.evaluate("window.__geo.watchers.size"); s=st(e); done(e)
    return ok(b1==b0 and s1>s0 and w==0 and s=='denied',f"beats {b0}->{b1} stops {s0}->{s1} watchers={w} state={s}")
@reg
def D02_regrant_does_not_auto_publish(pw):
    e=drv(pw); e.pg.evaluate("window.__geo.denied=true;window.__geo.fail(1)"); e.pg.wait_for_timeout(300); e.run(2000)
    l0=e.cnt('ride_driver_map_lease_start'); b0=beats(e)
    e.pg.evaluate("window.__geo.denied=false"); hide(e,True); hide(e,False); e.pg.evaluate("window.dispatchEvent(new Event('ow-presence-saved'))"); e.run(65000)
    l1=e.cnt('ride_driver_map_lease_start'); b1=beats(e); done(e); return ok(l1==l0 and b1==b0,f"lease_starts {l0}->{l1} beats {b0}->{b1}")
@reg
def D03_explicit_start_needs_fresh_fix(pw):
    e=drv(pw); e.pg.evaluate("window.__geo.denied=true;window.__geo.fail(1)"); e.pg.wait_for_timeout(300); e.run(1000)
    e.pg.evaluate("window.__geo.denied=false;window.__geo.cur.lat=6.30;window.__geo.cur.lng=-75.60;window.__geo.cur.ts=Date.now()-1500")
    btn=e.pg.locator('[data-ow=pdm-start]'); has=btn.count()
    if has: btn.evaluate('x=>x.click()'); e.pg.wait_for_timeout(600)
    e.run(3500); gc=e.pg.evaluate("window.__geo.gcp"); bs=[c for c in e.calls if c[0]=='ride_driver_map_beat']; last=bs[-1][1] if bs else {}
    l=e.cnt('ride_driver_map_lease_start'); done(e)
    return ok(has==1 and l==2 and gc and gc[-1].get('maximumAge')==0 and abs(last.get('p_lat',0)-6.30)<1e-6,f"startBtn={has} leases={l} gcp={gc[-1:] } lastbeat_lat={last.get('p_lat')}")
@reg
def D04_client_ts_is_position_timestamp(pw):
    e=drv(pw); ts0=e.pg.evaluate("(()=>{const t=Date.now()-4000;window.__geo.emit({ts:t,lat:6.31});return t})()"); e.run(21000)
    bs=[c for c in e.calls if c[0]=='ride_driver_map_beat']; last=bs[-1][1] if bs else {}
    ts=last.get('p_client_ts'); import datetime
    got=(datetime.datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()*1000) if ts else None; done(e)
    return ok(got is not None and abs(got-ts0)<2 and abs(last.get('p_lat',0)-6.31)<1e-6,f"sent_ts-position_ts={None if got is None else round(got-ts0)}ms lat={last.get('p_lat')}")
@reg
def D05_old_fix_not_sent(pw):
    e=drv(pw); b0=beats(e); e.pg.evaluate("window.__geo.emit({ts:Date.now()-120000,lat:6.33})"); e.run(21000); b1=beats(e); s=st(e)
    bs=[c for c in e.calls if c[0]=='ride_driver_map_beat']; stale=[c for c in bs[b0:] if abs(c[1]['p_lat']-6.33)<1e-6]; done(e)
    return ok(len(stale)==0,f"beats_with_120s_old_fix={len(stale)} state={s}")
@reg
def D06_offline_stop_retried_on_online(pw):
    e=drv(pw); e.stop_fail=True; e.pg.evaluate("window.__geo.denied=true;window.__geo.fail(1)"); e.pg.wait_for_timeout(400); a=e.cnt('ride_driver_map_stop')
    e.stop_fail=False; e.pg.evaluate("window.dispatchEvent(new Event('online'))"); e.run(8000); b=e.cnt('ride_driver_map_stop')
    okc=[c for c in e.calls if c[0]=='ride_driver_map_stop']; done(e); return ok(a>=1 and b>a,f"stop attempts while offline={a} after online={b}")
@reg
def D07_optout_stops_everything(pw):
    e=drv(pw); b0=beats(e); s0=e.cnt('ride_driver_map_stop')
    e.pg.locator('[data-ow=pdm-consent-switch]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(800); e.run(65000)
    b1=beats(e); s1=e.cnt('ride_driver_map_stop'); w=e.pg.evaluate("window.__geo.watchers.size"); done(e)
    return ok(b1==b0 and s1>s0 and w==0,f"beats {b0}->{b1} stops {s0}->{s1} watchers={w}")
@reg
def D08_late_lease_reply_orphan_retired(pw):
    e=P(REV,flag=True); e.fake=True; e.start(pw,'/rides',clock=False)
    e.pg.evaluate("([k])=>localStorage.setItem(k,'driver')",["oneride-mode-chosen:"+UID]); e.pg.reload(); e.pg.wait_for_timeout(4500); e.clock()
    e.hold['ride_driver_map_lease_start']=1
    e.pg.locator('[data-ow=pdm-consent-switch]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1000)
    e.pg.locator('[data-ow=pdm-consent-switch]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1000)
    e.hold.clear(); e.release('ride_driver_map_lease_start'); e.run(3000)
    stops=[c[1].get('p_lease') for c in e.calls if c[0]=='ride_driver_map_stop']; w=e.pg.evaluate("window.__geo.watchers.size"); b=beats(e); done(e)
    return ok('L1' in stops and w==0 and b==0,f"stops={stops} watchers={w} beats={b}")
@reg
def D09_server_permission_changed_is_loss(pw):
    e=drv(pw); l0=e.cnt('ride_driver_map_lease_start'); e.beat_reply=lambda b:{"ok":False,"reason":"permission_changed"}; e.run(22000)
    b0=beats(e); l1=e.cnt('ride_driver_map_lease_start'); e.run(65000); b1=beats(e); l2=e.cnt('ride_driver_map_lease_start'); done(e)
    return ok(l2==l1==l0 and b1==b0,f"lease_starts {l0}->{l1}->{l2} beats {b0}->{b1}")
@reg
def D10_late_beat_reply_fenced_by_visibility(pw):
    e=drv(pw); e.hold['ride_driver_map_beat']=1; e.run(21000); hide(e,True); e.hold.clear(); e.release('ride_driver_map_beat'); e.pg.wait_for_timeout(500); s=st(e)
    done(e); return ok(s in (None,'idle'),f"state_after_hidden_and_late_reply={s}")

# ---------------- build / assets ----------------
@reg
def B01_build_id_stamped_in_host_and_manifest(pw):
    h=git('show',REV+':index-WguBc3sX.js'); m=json.loads(git('show',REV+':app-version.json'))['buildId']
    u=re.findall(r'const u2="([^"]+)"',h); prev=json.loads(git('show',MAIN+':app-version.json'))['buildId']
    return ok(len(u)==1 and u[0]==m and m!=prev,f"host={u} manifest={m} carflow10={prev}")
@reg
def B02_named_route_assets_in_host(pw):
    h=git('show',REV+':index-WguBc3sX.js'); need=['Home-Car9-pdm6.js','Drivers-Ver3t.js','Request-Sp9-pdm6.js','PickDriverMap-pdm6.js']; old=['Home-Car7.js','Drivers-Ver3s.js','Request-Sp9-pc1-ts3.js','PickDriverMap-pdm1.js','Home-Car8.js','Request-Sp9-pdm2.js','PickDriverMap-pdm2.js','Home-Car9-pdm4.js','Request-Sp9-pdm4.js','PickDriverMap-pdm4.js','pdmStore-pdm4.js','Home-Car9-pdm5.js','Request-Sp9-pdm5.js','PickDriverMap-pdm5.js']
    return ok(all(n in h for n in need) and not any(o in h for o in old),f"present={[n for n in need if n in h]} stillreferenced={[o for o in old if o in h]}")
@reg
def B03_old_urls_keep_old_bytes(pw):
    bad=[]
    for f,r in (('Drivers-Ver3s.js',MAIN),('Home-Car7.js',MAIN),('Request-Sp9-pc1-ts3.js',MAIN),('Vehicle-Car10.js',MAIN),('History-va3PLWLO.js',MAIN),('OwCarKit-Car7.js',MAIN)):
        if git('rev-parse',REV+':'+f)!=git('rev-parse',r+':'+f): bad.append(f)
    return ok(not bad,f"changed_old_urls={bad}")
@reg
def B04_diff_lists_only_expected(pw):
    d=set(git('diff','--name-only',MAIN,REV).split()); exp={'app-version.json','index-WguBc3sX.js','Drivers-Ver3t.js','Home-Car9-pdm6.js','PickDriverMap-pdm6.js','Request-Sp9-pdm6.js','pdmFlag-pdm3.js','pdmStore-pdm6.js','Home-Car9-pdm5.js','PickDriverMap-pdm5.js','Request-Sp9-pdm5.js','pdmStore-pdm5.js'}
    extra=[x for x in d if x not in exp and not x.startswith('tests/pickdriver')]; return ok(not extra,f"unexpected={extra} count={len(d)}")
@reg
def B05_syntax_all_changed(pw):
    bad=[]
    for f in ('Drivers-Ver3t.js','Home-Car9-pdm6.js','PickDriverMap-pdm6.js','Request-Sp9-pdm6.js','pdmFlag-pdm3.js','pdmStore-pdm6.js','index-WguBc3sX.js'):
        src=git('show',REV+':'+f)
        if not src: bad.append(f+':missing'); continue
        open('/tmp/_c.mjs','w').write(src); r=subprocess.run(['node','--check','/tmp/_c.mjs'],capture_output=True,text=True)
        if r.returncode: bad.append(f)
    return ok(not bad,f"syntax_failures={bad}")
@reg
def B06_hard_block_files_untouched(pw):
    files=['data-i6rylKAl.js']; bad=[f for f in files if git('rev-parse',REV+':'+f)!=git('rev-parse',CF10+':'+f)]
    pay=[x for x in git('diff','--name-only',CF10,REV).split() if re.search(r'(?i)(stripe|pay|auth|wompi|score|arena|migrat|\.sql)',x) and not x.startswith('tests/')]
    return ok(not bad and not pay,f"changed_core={bad} pay_auth_like={pay}")
@reg
def B07_mixed_cache_old_host_new_chunks(pw):
    e=P(REV,flag=False); e.host_rev=CF10
    e.start(pw,'/rides/request',clock=False); e.pg.wait_for_timeout(3000); a=e.pg.inner_text('body')[:400]; e.pg.goto('http://localhost:8765/rides/drivers'); e.pg.wait_for_timeout(3000); b=e.pg.inner_text('body')[:300]
    e.pg.goto('http://localhost:8765/rides'); e.pg.wait_for_timeout(3000); c=e.pg.inner_text('body')[:300]; er=list(e.errs); done(e)
    return ok('Request a ride' in a and 'Drivers' in b and 'Rides' in c and not er,f"errs={er[:2]} a={'Request a ride' in a} b={'Drivers' in b} c={'Rides' in c} a0={a[:60]!r} b0={b[:60]!r}")
@reg
def B08_flag_off_default_untouched(pw):
    e=P(REV,flag=False); e.start(pw,'/rides',clock=False); entry=e.pg.locator('[data-ow=pdm-entry]').count(); e.pg.goto('http://localhost:8765/rides/drivers'); e.pg.wait_for_timeout(3000)
    mapbtn=e.pg.locator('[data-ow=pdm-open]').count(); calls=[c[0] for c in e.calls if 'driver_map' in c[0]]; done(e)
    return ok(entry==0 and not calls,f"entry={entry} mapRpcCalls={calls}")

# ---------------- visual matrix ----------------
def overflow(e): return e.pg.evaluate("document.documentElement.scrollWidth-window.innerWidth")
@reg
def V01_matrix_request_bar(pw):
    bad=[];os.makedirs('/tmp/pd_shots',exist_ok=True)
    for lang in ('en','es'):
        for dark in (False,True):
            for w in (320,390):
                e=reqenv(pw,lang,dark,w,ms=14000); fill(e); sel=e.pg.locator('[data-ow=ride-pdm-sel]').count(); o1=overflow(e)
                hs=e.pg.evaluate("[...document.querySelectorAll('[data-ow=ride-pdm] button,[data-ow=ride-pdm] a')].map(x=>Math.round(x.getBoundingClientRect().height))")
                e.pg.screenshot(path=f'/tmp/pd_shots/req_{lang}_{"d" if dark else "l"}_{w}_sel.png')
                e.pg.wait_for_timeout(9500); g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); o2=overflow(e)
                txt=e.pg.locator('[data-ow=ride-pdm]').first.inner_text() if e.pg.locator('[data-ow=ride-pdm]').count() else ''
                e.pg.screenshot(path=f'/tmp/pd_shots/req_{lang}_{"d" if dark else "l"}_{w}_gone.png'); done(e)
                es_ok=('Elegir' in txt) if lang=='es' else ('Pick another' in txt)
                if not(sel==1 and g==1 and o1<=0 and o2<=0 and es_ok and min(hs or [0])>=36): bad.append((lang,dark,w,sel,g,o1,o2,es_ok,hs))
    return ok(not bad,f"bad={bad}")
@reg
def V02_matrix_map_card(pw):
    bad=[]
    for lang in ('en','es'):
        for dark in (False,True):
            for w in (320,390):
                e=openmap(pw,lang,dark,w,clock=False); e.pg.wait_for_timeout(600); pickcar(e); o=overflow(e)
                box=e.pg.evaluate("(()=>{const c=document.querySelector('[data-ow=pdm-card]');if(!c)return null;const r=c.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),Math.round(r.top)]})()")
                e.pg.screenshot(path=f'/tmp/pd_shots/map_{lang}_{"d" if dark else "l"}_{w}.png'); done(e)
                if not(o<=0 and box and box[0]>=0 and box[1]<=w): bad.append((lang,dark,w,o,box))
    return ok(not bad,f"bad={bad}")

if __name__=='__main__':
    res={}
    with sync_playwright() as pw:
        for k,fn in R.items():
            if ONLY and not any(k.startswith(x) for x in ONLY): continue
            t=time.time()
            try: r=fn(pw)
            except Exception as ex: r=(False,'EXC '+type(ex).__name__+': '+str(ex).split('\n')[0][:160])
            res[k]=r; print(('PASS ' if r[0] else 'FAIL ')+k+' | '+r[1]+' | %.0fs'%(time.time()-t),flush=True)
    p=sum(1 for v in res.values() if v[0]); print(f"SUMMARY rev={REV} pass={p} fail={len(res)-p} total={len(res)}")
