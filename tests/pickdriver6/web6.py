# PICKDRIVER-WEB6 hostile browser cases. usage: python3 web3.py <rev> [prefix...]   (needs REV with run3.py helpers)
import sys
from run6 import *
import run6
_sup=P.sup
def sup(s,route):
    u=route.request.url
    if '/rest/v1/rpc/ride_request_op_receipt' in u and route.request.method=='POST':
        b=json.loads(route.request.post_data or '{}'); s.calls.append(('ride_request_op_receipt',b,time.time()))
        if getattr(s,'receipt_mode','ok')=='error': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
        c=getattr(s,'committed',{}).get(b.get('p_op'))
        snap={"outcome":"created","request_id":c} if c else ({"outcome":"refused","reason":getattr(s,'refused',{}).get(b.get('p_op'))} if b.get('p_op') in getattr(s,'refused',{}) else {"outcome":"none"})
        if getattr(s,'hold_receipt',0)>0:
            s.hold_receipt-=1; s.held_receipts.append((route,snap)); return   # WEB6: a receipt that answers LATE, with the value it had when asked
        return s.js(route,[snap])
    if '/rest/v1/rpc/ride_request_op_abandon' in u and route.request.method=='POST':
        b=json.loads(route.request.post_data or '{}'); s.calls.append(('ride_request_op_abandon',b,time.time()))
        if getattr(s,'abandon_mode','ok')=='error': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
        c=getattr(s,'committed',{}).get(b.get('p_op'))
        if c: return s.js(route,{"outcome":"created","request_id":c})
        s.refused[b.get('p_op')]='abandoned'
        return s.js(route,{"outcome":"abandoned","reason":"abandoned"})
    return _sup(s,route)
P.sup=sup
def wenv(pw,mode,lang='en',dark=False,w=390,ms=80000):
    e=reqenv(pw,lang,dark,w,ms=ms); e.committed={}; e.refused={}; e.abandon_mode='ok'; e.receipt_mode='ok'; e.hold_receipt=0; e.held_receipts=[]
    def reply(b):
        op=b['p_op']
        if op in e.committed: return {"ok":True,"request_id":e.committed[op],"replayed":True}
        if op in e.refused: return {"ok":False,"reason":"abandoned","replayed":True}
        if mode in('lost','ok'): e.committed[op]='REQ-%d'%(len(e.committed)+1)
        if mode=='ok': return {"ok":True,"request_id":e.committed[op]}
        return {"__err":"LOST","st":503}
    e.create_reply=reply; e.mode=mode; return e
def addnote(e,t):
    e.pg.locator('[data-ow=ride-notes-toggle]').first.evaluate('x=>x.click()') if e.pg.locator('textarea').count()==0 else None
    e.pg.wait_for_timeout(200); e.pg.locator('textarea').first.fill(t); e.pg.wait_for_timeout(300)
def pc(e): return [c for c in e.calls if c[0]=='ride_request_create_preferred']
def ops(e): return {c[1]['p_op'] for c in pc(e)}
def body(e): return e.pg.inner_text('body')

@reg
def W01_released_wording_kept(pw):
    bad=[]
    for lang,want,no in (('en','Driver profile setup','My car'),('es','Configuración del perfil de conductor','Mi carro')):
        e=P(REV,lang,False,390,flag=False); e.start(pw,'/rides',clock=False); t=body(e); done(e)
        if want not in t or no in t: bad.append((lang,want in t,no in t))
    return ok(not bad,f"bad={bad}")
@reg
def W02_selection_write_dropped_stays_on_card(pw):
    e=openmap(pw,clock=False); e.pg.wait_for_timeout(500); pickcar(e)
    e.pg.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===sessionStorage&&String(k).indexOf('ow-pdm-')===0)return;return o.call(this,k,v)}}")
    e.pg.locator('[data-ow=pdm-reserve-open]').evaluate('x=>x.click()'); e.pg.wait_for_timeout(1500)
    url=e.pg.url; t=body(e); n=len(pc(e))+e.cnt('ride_request_create'); done(e)
    return ok(url.endswith('/rides/map') and ('Could not keep your choice' in t) and n==0,f"url={url} msg={'Could not keep' in t} creates={n}")
@reg
def W03_intent_without_selection_recoverable_no_ordinary_send(pw):
    e=wenv(pw,'ok'); fill(e)
    e.pg.evaluate("([u])=>{sessionStorage.removeItem('ow-pdm-sel:'+u);sessionStorage.setItem('ow-pdm-intent:'+u,JSON.stringify({u:u,at:Date.now(),name:'Maria'}));window.dispatchEvent(new Event('ow-pdm-sel'))}",[UID]); e.pg.wait_for_timeout(500)
    g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); send(e); n=len(pc(e))+e.cnt('ride_request_create'); u=e.pg.url
    e.pg.reload(); e.pg.wait_for_timeout(3000); g2=e.pg.locator('[data-ow=ride-pdm-gone]').count()
    e.pg.locator('[data-ow=ride-pdm-any]').first.evaluate('x=>x.click()'); e.pg.wait_for_timeout(400); g3=e.pg.locator('[data-ow=ride-pdm-gone]').count(); it=e.pg.evaluate("sessionStorage.getItem('ow-pdm-intent:%s')"%UID); done(e)
    return ok(g==1 and n==0 and g2==1 and g3==0 and it is None,f"notice={g} creates={n} after_reload={g2} after_list_choice={g3} intent={it}")
@reg
def W04_lost_reply_committed_then_note_edit_opens_existing(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); first=len(pc(e))
    addnote(e,'dos editada'); send(e); u=e.pg.url; done(e)
    return ok(first==1 and len(ops(e))==1 and e.committed and '/rides/r/REQ-1' in u and len(e.committed)==1,f"ops={len(ops(e))} committed={e.committed} url={u}")
@reg
def W05_uncommitted_503_then_edit_abandons_old_and_sends_the_edit(pw):  # WEB6 (was: replays original): a changed draft is a new intent
    e=wenv(pw,'503'); e.create_raise='503'; fill(e,note='uno'); send(e); e.create_raise=None; e.mode='ok'
    def reply(b):
        e.committed.setdefault(b['p_op'],'REQ-9'); return {"ok":True,"request_id":e.committed[b['p_op']]}
    e.create_reply=reply; addnote(e,'dos editada'); send(e); notes=[c[1]['p_note'] for c in pc(e)]; u=e.pg.url; done(e)
    first=[c[1]['p_op'] for c in pc(e)][0]
    return ok(len(ops(e))==2 and notes[-1]=='dos editada' and first in e.refused and first not in e.committed and len(e.committed)==1 and '/rides/r/REQ-9' in u,f"ops={len(ops(e))} notes={notes} old_abandoned={first in e.refused} committed={len(e.committed)} url={u}")
@reg
def W06_receipt_lookup_error_blocks_replacement(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); e.receipt_mode='error'; n0=len(pc(e))
    addnote(e,'dos'); send(e); t=body(e); n1=len(pc(e)); rec=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); done(e)
    return ok(n1==n0 and 'still confirming' in t and rec,f"creates {n0}->{n1} msg={'still confirming' in t} rec={bool(rec)}")
@reg
def W07_storage_throw_sends_nothing_with_message(pw):
    e=wenv(pw,'ok'); fill(e)
    e.pg.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&String(k).indexOf('ow-pdm-op:')===0)throw new Error('quota');return o.call(this,k,v)}}")
    send(e); t=body(e); n=len(pc(e))+e.cnt('ride_request_create'); u=e.pg.url; send(e); n2=len(pc(e))+e.cnt('ride_request_create'); d=e.pg.locator('input[aria-label=Drop-off]').input_value(); done(e)
    return ok(n==0 and n2==0 and 'Nothing was sent' in t and 'Aeropuerto' in d and '/rides/request' in u,f"creates={n},{n2} msg={'Nothing was sent' in t} drop={bool(d)}")
@reg
def W08_storage_silent_drop_sends_nothing(pw):
    e=wenv(pw,'ok'); fill(e)
    e.pg.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&String(k).indexOf('ow-pdm-op:')===0)return;return o.call(this,k,v)}}")
    send(e); n=len(pc(e))+e.cnt('ride_request_create'); t=body(e); done(e)
    return ok(n==0 and 'Nothing was sent' in t,f"creates={n}")
@reg
def W09_expiry_keeps_unresolved_op_and_notice(pw):
    e=wenv(pw,'lost',ms=45000); fill(e,note='uno'); send(e); un=e.pg.evaluate("JSON.parse(sessionStorage.getItem('ow-pdm-sel:%s')||'null')"%UID)
    e.pg.wait_for_timeout(max(0,int(un['until']-e.pg.evaluate('Date.now()'))+2500) if un else 100)
    rec=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); g=e.pg.locator('[data-ow=ride-pdm-gone]').count(); done(e)
    return ok(rec and len(ops(e))==1 and g==1,f"rec={bool(rec)} notice={g} ops={len(ops(e))}")
@reg
def W10_reload_after_lost_reply_opens_existing_ride_without_new_send(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); n0=len(pc(e)); e.pg.reload(); e.pg.wait_for_timeout(4000); u=e.pg.url; n1=len(pc(e)); done(e)
    return ok(n0==1 and n1==1 and '/rides/r/REQ-1' in u,f"creates {n0}->{n1} url={u}")
@reg
def W11_double_tap_one_create(pw):
    e=wenv(pw,'ok'); fill(e); b=e.pg.get_by_text('Send request').last
    b.evaluate('x=>{x.click();x.click()}'); e.pg.wait_for_timeout(2500); n=len(pc(e)); done(e)
    return ok(n==1 and len(ops(e))==1,f"creates={n}")
@reg
def W12_account_switch_isolation(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e)
    ak=e.pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('ow-pdm-op:')===0)"); done(e)
    return ok(ak==['ow-pdm-op:'+UID],f"keys={ak}")
@reg
def W13_es_and_matrix_messages_fit(pw):
    bad=[]
    for lang in ('en','es'):
        for dark in (False,True):
            for w in (320,390):
                e=wenv(pw,'lost',lang,dark,w); fill(e,note='uno'); send(e); e.receipt_mode='error'; addnote(e,'dos'); send(e)
                t=body(e); o=overflow(e); want='Seguimos confirmando' if lang=='es' else 'still confirming'
                e.pg.screenshot(path=f'/tmp/pd_shots/w5_pending_{lang}_{"d" if dark else "l"}_{w}.png'); done(e)
                if want not in t or o>0: bad.append((lang,dark,w,want in t,o))
    return ok(not bad,f"bad={bad}")

@reg
def W14_lost_reply_aged_8_days_then_edit_opens_existing_no_second_ride(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); n0=len(pc(e))
    e.pg.evaluate("([u])=>{const k='ow-pdm-op:'+u,v=JSON.parse(localStorage.getItem(k));v.at=Date.now()-8*864e5;localStorage.setItem(k,JSON.stringify(v))}",[UID])
    addnote(e,'dos'); send(e); u=e.pg.url; done(e)
    return ok(n0==1 and len(pc(e))==1 and len(e.committed)==1 and '/rides/r/REQ-1' in u,f"creates {n0}->{len(pc(e))} committed={e.committed} url={u}")
@reg
def W15_malformed_record_recovery_notice_preserved_then_start_over(pw):
    e=wenv(pw,'ok'); fill(e)
    e.pg.evaluate("([u])=>localStorage.setItem('ow-pdm-op:'+u,'{bad json')",[UID])
    send(e); t=body(e); n=len(pc(e))+e.cnt('ride_request_create'); kept=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); b=e.pg.locator('[data-ow=ride-pdm-reconcile]').count()
    e.pg.screenshot(path='/tmp/pd_shots/w5_recovery.png')
    e.pg.locator('[data-ow=ride-pdm-reconcile]').first.evaluate('x=>x.click()'); e.pg.wait_for_timeout(500); gone=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); send(e); n2=len(pc(e)); done(e)
    return ok(n==0 and kept=='{bad json' and b==1 and 'Check My rides' in t and gone is None and n2==1,f"creates={n} kept={kept} btn={b} msg={'Check My rides' in t} afterdiscard={gone} creates2={n2}")
@reg
def W16_unreadable_storage_read_blocks_send_keeps_record(pw):
    e=wenv(pw,'503'); e.create_raise='503'; fill(e,note='uno'); send(e); n0=len(pc(e)); e.create_raise=None; e.mode='ok'; e.pg.reload(); e.pg.wait_for_timeout(500)
    e.pg.evaluate("()=>{const o=Storage.prototype.getItem;window.__o=o;Storage.prototype.getItem=function(k){if(this===localStorage&&String(k).indexOf('ow-pdm-op:')===0)throw new Error('denied');return o.call(this,k)}}")
    fill(e,note='dos'); send(e); n1=len(pc(e)); t=body(e)
    e.pg.evaluate("()=>{Storage.prototype.getItem=window.__o}"); rec=e.pg.evaluate("localStorage.getItem('ow-pdm-op:%s')"%UID); done(e)
    return ok(n1==n0 and rec and 'Nothing was sent' in t,f"creates {n0}->{n1} rec={bool(rec)} msg={'Nothing was sent' in t}")
@reg
def W17_aged_over_14_days_blocks_automatic_replay(pw):
    e=wenv(pw,'503'); e.create_raise='503'; fill(e,note='uno'); send(e); n0=len(pc(e)); e.create_raise=None; e.mode='ok'
    e.pg.evaluate("([u])=>{const k='ow-pdm-op:'+u,v=JSON.parse(localStorage.getItem(k));v.at=Date.now()-15*864e5;localStorage.setItem(k,JSON.stringify(v))}",[UID])
    addnote(e,'dos'); send(e); n1=len(pc(e)); t=body(e); b=e.pg.locator('[data-ow=ride-pdm-reconcile]').count(); done(e)
    return ok(n1==n0 and b==1 and 'Check My rides' in t,f"creates {n0}->{n1} btn={b}")


# ---------------- WEB6: stale async completion class ----------------
def spa(e,path):
    e.pg.evaluate("p=>{history.pushState({},'',p);window.dispatchEvent(new PopStateEvent('popstate'))}",path); e.pg.wait_for_timeout(1800)
def rel_receipts(e):
    hs=list(e.held_receipts); e.held_receipts.clear()
    for r,snap in hs:
        try: e.js(r,[snap])
        except Exception: pass
    e.pg.wait_for_timeout(1000)
def oprec(e): return e.pg.evaluate("JSON.parse(localStorage.getItem('ow-pdm-op:%s')||'null')"%UID)
def second_tab(e):
    p=e.ctx.new_page(); p.on('pageerror',lambda x:e.errs.append(str(x)))
    p.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),e.sup)
    p.route(re.compile(r'https://maps\.googleapis\.com/.*'),lambda r:r.fulfill(status=200,content_type='application/javascript',body=GMAPS.replace("'CO'","'%s'"%e.country[0]).replace('Colombia',e.country[1])))
    p.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl)(?!maps\.googleapis).*'),lambda r:r.abort())
    p.route('http://localhost:8765/**',e.local)
    return p
@reg
def W18_stale_look_only_receipt_never_deletes_newer_op_after_navigation(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); x=oprec(e)
    spa(e,'/rides'); e.hold_receipt=1; spa(e,'/rides/request'); e.pg.wait_for_timeout(800); held=len(e.held_receipts)
    fill(e,note='uno'); send(e); u1=e.pg.url; c1=len(pc(e))                       # full resolve of X (receipt answered) -> opens the original ride, clears X
    spa(e,'/rides/request'); seed_sel(e,ref=REF2); fill(e,note='tres'); send(e)   # NEW intent Y, lost reply (committed server side)
    y=oprec(e); u2=e.pg.url
    rel_receipts(e); y2=oprec(e); u3=e.pg.url; c2=len(pc(e))   # the OLD look-only answers now
    send(e); u4=e.pg.url; done(e)
    return ok(held==1 and x and y and y2 and y2['op']==y['op'] and y['op']!=x['op'] and u3==u2 and c2==c1+1 and '/rides/r/REQ-1' in u1 and len(e.committed)==2 and len(ops(e))==2 and '/rides/r/REQ-2' in u4,
      f"held={held} X={bool(x)} Y={bool(y)} same_after={bool(y2) and y2['op']==y['op']} url_after_release={u3} creates={c1}->{c2} committed={len(e.committed)} ops={len(ops(e))} final={u4}")
@reg
def W19_cross_tab_stale_receipt_keeps_other_tabs_newer_op(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e); x=oprec(e)
    e.hold_receipt=1; e.pg.reload(); e.pg.wait_for_timeout(2500); held=len(e.held_receipts)
    p1=e.pg; p2=second_tab(e); e.pg=p2
    p2.goto('http://localhost:8765/rides/request'); p2.wait_for_timeout(3500); u2a=p2.url      # tab 2: look-only answered -> opens original, clears X
    spa(e,'/rides/request'); seed_sel(e,ref=REF2); fill(e,note='tres'); send(e); y=oprec(e)      # tab 2: new intent Y, lost reply
    e.pg=p1; rel_receipts(e); y2=oprec(e); u1=p1.url                                              # tab 1: old receipt answers now
    e.pg=p2; send(e); u2b=p2.url; e.pg=p1; done(e)
    return ok(held==1 and x and y and y2 and y2['op']==y['op'] and '/rides/r/REQ-1' in u2a and '/rides/request' in u1 and len(e.committed)==2 and len(ops(e))==2 and '/rides/r/REQ-2' in u2b,
      f"held={held} tab2_first={u2a} Y={bool(y)} kept={bool(y2) and y2['op']==y['op']} tab1_url={u1} committed={len(e.committed)} ops={len(ops(e))} final={u2b}")
@reg
def W20_entry_look_only_and_submit_together_one_ride_one_navigation(pw):
    e=wenv(pw,'lost'); fill(e,note='uno'); send(e)
    spa(e,'/rides'); e.hold_receipt=1; spa(e,'/rides/request'); e.pg.wait_for_timeout(500); held=len(e.held_receipts)
    fill(e,note='uno'); send(e); u=e.pg.url; rel_receipts(e); u2=e.pg.url; done(e)
    return ok(held==1 and '/rides/r/REQ-1' in u and u2==u and len(pc(e))==1 and len(e.committed)==1,f"held={held} url={u} after_release={u2} creates={len(pc(e))} committed={len(e.committed)}")

if __name__=='__main__':
    res={}
    with sync_playwright() as pw:
        for k,fn in run6.R.items():
            if ONLY and not any(k.startswith(x) for x in ONLY): continue
            t=time.time()
            try: r=fn(pw)
            except Exception as ex: r=(False,'EXC '+type(ex).__name__+': '+str(ex).split('\n')[0][:160])
            res[k]=r; print(('PASS ' if r[0] else 'FAIL ')+k+' | '+r[1]+' | %.0fs'%(time.time()-t),flush=True)
    p=sum(1 for v in res.values() if v[0]); print(f"SUMMARY rev={REV} pass={p} fail={len(res)-p} total={len(res)}")
