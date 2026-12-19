from h2 import *
def sel(pg,s): return pg.locator(f'[data-ow={s}]')
def pressed(pg,s): return pg.locator(f'[data-ow={s}]').get_attribute('aria-pressed')=='true'
def wait_std(pg,s='std-comfort'): pg.wait_for_selector(f'[data-ow={s}]',timeout=20000)
def to_es(pg):
    pg.locator('button[aria-label^="EN ·"]').first.evaluate('e=>e.click()'); pg.wait_for_timeout(400); pg.get_by_text('Colombia',exact=True).first.evaluate('e=>(e.closest("button,[role=option],li,div[role]")||e).click()'); pg.wait_for_timeout(800)
def contrast(pg,sec):
    return pg.evaluate("""(s)=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
    const bgOf=e=>{while(e){const b=getComputedStyle(e).backgroundColor;const m=b.match(/[\\d.]+/g).map(Number);if(m.length<4||m[3]>.6)return b;e=e.parentElement}return 'rgb(255,255,255)'};
    let worst=99;document.querySelectorAll('[data-ow='+s+'] button, [data-ow='+s+'] h3, [data-ow='+s+'] p, [data-ow='+s+'] span').forEach(e=>{if(!e.innerText.trim()||e.disabled)return;const fg=getComputedStyle(e).color,bg=bgOf(e);const a=lum(fg),b=lum(bg);const r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<worst)worst=r});return Math.round(worst*100)/100}""",sec)
with sync_playwright() as p:
    # ---------- HOSTILE FIRST ----------
    # H1 flag off: nothing, and the chunk is never fetched
    be=B2('rider','booked'); br,ctx,pg=page(p,be,flag=False); reqs=[]; pg.on('request',lambda r: reqs.append(r.url)); go(pg); pg.wait_for_selector('text=Cancel ride',timeout=20000); pg.wait_for_timeout(1500)
    ok('H1 flag off: no std UI', pg.locator('[data-ow^=std-]').count()==0)
    ok('H1 flag off: RiderStd chunk never fetched', not any('RiderStd' in u for u in reqs))
    ok('H1 flag off: no comfort read', be.count('comfort_read')==0); br.close()
    # H1b flag on fetches chunk
    be=B2('rider','booked'); br,ctx,pg=page(p,be); reqs=[]; pg.on('request',lambda r: reqs.append(r.url)); go(pg); wait_std(pg)
    ok('H1b flag on: chunk fetched once', sum('RiderStd-std3' in u for u in reqs)==1); br.close()
    # H2 save 503 keeps selection; retry works
    be=B2('rider','booked'); be.rpc_mode['set']='503'; br,ctx,pg=page(p,be); go(pg); wait_std(pg)
    sel(pg,'std-temp-cooler').click(); sel(pg,'std-music-no').click(); sel(pg,'std-talk-no').click(); sel(pg,'std-comfort-save').click(); pg.wait_for_selector('[data-ow=std-comfort-msg]')
    ok('H2 503: error shown', 'Couldn' in sel(pg,'std-comfort-msg').inner_text(), sel(pg,'std-comfort-msg').inner_text())
    ok('H2 503: selection kept', pressed(pg,'std-temp-cooler') and pressed(pg,'std-music-no') and pressed(pg,'std-talk-no'))
    ok('H2 503: save button usable again', sel(pg,'std-comfort-save').is_enabled())
    be.rpc_mode['set']='ok'; sel(pg,'std-comfort-save').click(); pg.wait_for_function("()=>document.querySelector('[data-ow=std-comfort-msg]')&&/Saved/.test(document.querySelector('[data-ow=std-comfort-msg]').innerText)")
    ok('H2 retry saved exact values', be.comfort=={'comfort_temp':'cooler','comfort_music':'no','comfort_talk':'no'}, be.comfort)
    ok('H2 save disabled when nothing changed', sel(pg,'std-comfort-save').is_disabled()); br.close()
    # H3 double tap = one call
    be=B2('rider','booked'); be.rpc_mode['set']='hold'; br,ctx,pg=page(p,be); go(pg); wait_std(pg)
    sel(pg,'std-temp-warmer').click(); b=sel(pg,'std-comfort-save'); b.dblclick(); b.click(force=True) if b.is_enabled() else None; pg.wait_for_timeout(2200)
    ok('H3 double tap: exactly one RPC', len(be.sets)==1, len(be.sets)); br.close()
    # H4 lost reply then reload shows committed values
    be=B2('rider','booked'); be.rpc_mode['set']='lost'; br,ctx,pg=page(p,be); go(pg); wait_std(pg)
    sel(pg,'std-music-yes').click(); sel(pg,'std-comfort-save').click(); pg.wait_for_selector('[data-ow=std-comfort-msg]')
    ok('H4 lost reply: shows retry message', 'Couldn' in sel(pg,'std-comfort-msg').inner_text())
    pg.reload(); wait_std(pg); pg.wait_for_timeout(500)
    ok('H4 reload: committed value is shown', pressed(pg,'std-music-yes') and pressed(pg,'std-temp-any'))
    ok('H4 reload: nothing to save', sel(pg,'std-comfort-save').is_disabled()); br.close()
    # H5 reload mid-edit drops unsaved edit, never invents
    be=B2('rider','booked'); br,ctx,pg=page(p,be); go(pg); wait_std(pg); sel(pg,'std-temp-cooler').click(); pg.reload(); wait_std(pg); pg.wait_for_timeout(400)
    ok('H5 reload mid-edit: back to saved (no phantom)', pressed(pg,'std-temp-any') and len(be.sets)==0); br.close()
    # H6 language switch mid-flow keeps selection, swaps copy
    be=B2('rider','booked'); br,ctx,pg=page(p,be); go(pg); wait_std(pg); sel(pg,'std-talk-no').click()
    ok('H6 EN copy', 'Quiet ride' in sel(pg,'std-talk-no').inner_text())
    to_es(pg); pg.wait_for_selector('text=Tu viaje, a tu manera',timeout=8000)
    ok('H6 ES copy after switch', 'Viaje en silencio' in sel(pg,'std-talk-no').inner_text())
    ok('H6 selection survived the switch', pressed(pg,'std-talk-no') and sel(pg,'std-comfort-save').is_enabled()); br.close()
    # H7 too_late / rpc missing / columns missing
    be=B2('rider','booked'); be.rpc_mode['set']='late'; br,ctx,pg=page(p,be); go(pg); wait_std(pg); sel(pg,'std-temp-warmer').click(); sel(pg,'std-comfort-save').click(); pg.wait_for_selector('[data-ow=std-comfort-msg]')
    ok('H7 too late message', 'locked' in sel(pg,'std-comfort-msg').inner_text()); br.close()
    be=B2('rider','booked'); be.rpc_mode['set']='missing'; br,ctx,pg=page(p,be); go(pg); wait_std(pg); sel(pg,'std-temp-warmer').click(); sel(pg,'std-comfort-save').click(); pg.wait_for_selector('[data-ow=std-comfort-msg]')
    ok('H7 rpc missing message', "aren't available" in sel(pg,'std-comfort-msg').inner_text()); br.close()
    be=B2('rider','booked'); be.comfort_missing=True; br,ctx,pg=page(p,be); go(pg); pg.wait_for_selector('text=Cancel ride',timeout=20000); pg.wait_for_timeout(2500)
    ok('H7 columns missing: picker hidden, page fine', pg.locator('[data-ow^=std-]').count()==0 and pg.locator('text=Messages').count()>0); br.close()
    # H8 status gating
    for role,status,exp,name in [('rider','open','std-comfort','rider open'),('rider','booked','std-comfort','rider booked'),('rider','in_progress',None,'rider in_progress'),('rider','completed','std-review','rider completed'),('rider','cancelled',None,'rider cancelled'),('driver','booked','std-driver-comfort','driver booked'),('driver','in_progress','std-driver-comfort','driver in_progress'),('driver','completed',None,'driver completed')]:
        be=B2(role,status); be.comfort={'comfort_temp':'cooler','comfort_music':'any','comfort_talk':'no'}
        br,ctx,pg=page(p,be); go(pg)
        if exp:
            try: pg.wait_for_selector(f'[data-ow={exp}]',timeout=15000)
            except Exception: pass
        pg.wait_for_timeout(2500)
        got=sorted(set(pg.evaluate("()=>[...document.querySelectorAll('[data-ow^=std-]')].map(e=>e.getAttribute('data-ow')).filter(x=>['std-comfort','std-review','std-driver-comfort','std-review-done'].includes(x))")))
        ok('H8 gating '+name, got==([exp] if exp else []), got); br.close()
    # H9 driver card is read-only and accurate; hidden if unreadable
    be=B2('driver','booked'); be.comfort={'comfort_temp':'cooler','comfort_music':'any','comfort_talk':'no'}; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-driver-comfort')
    t=sel(pg,'std-driver-comfort').inner_text()
    ok('H9 driver sees cooler + quiet, not music', 'Cooler' in t and 'Quiet ride' in t and 'Music' not in t, repr(t))
    ok('H9 driver card has no buttons', sel(pg,'std-driver-comfort').locator('button').count()==0); br.close()
    be=B2('driver','booked'); be.comfort=None; br,ctx,pg=page(p,be); go(pg); pg.wait_for_selector('text=Messages',timeout=20000); pg.wait_for_timeout(2500)
    ok('H9 driver cannot read row: card hidden', pg.locator('[data-ow=std-driver-comfort]').count()==0); br.close()
    be=B2('driver','booked'); be.comfort={'comfort_temp':'any','comfort_music':'any','comfort_talk':'any'}; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-driver-comfort')
    ok('H9 all-any shows no special requests', 'No special requests' in sel(pg,'std-driver-comfort').inner_text()); br.close()
    # ---------- REVIEW HOSTILE ----------
    def rate(pg,vals=(5,4,3,2)):
        for k,v in zip(['clean','temp','driving','talk'],vals): sel(pg,f'std-rate-{k}-{v}').click()
    be=B2('rider','completed'); br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review')
    ok('R0 send disabled until all four rated', sel(pg,'std-review-send').is_disabled()); rate(pg,(5,4,3,2)); ok('R0 send enabled after all four', sel(pg,'std-review-send').is_enabled())
    sel(pg,'std-review-send').click(); wait_std(pg,'std-review-done')
    ok('R0 submit payload exact', be.subs==[{'p_request':RID,'p_clean':5,'p_temp':4,'p_driving':3,'p_talk':2}], be.subs)
    pg.reload(); wait_std(pg,'std-review-done'); ok('R0 reload after submit: done, not form', pg.locator('[data-ow=std-review]').count()==0 and len(be.subs)==1); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='503'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); sel(pg,'std-review-send').click(); pg.wait_for_selector('[data-ow=std-review-msg]')
    ok('R1 503: ratings kept + message', pressed(pg,'std-rate-clean-5') and pressed(pg,'std-rate-talk-2') and 'kept' in sel(pg,'std-review-msg').inner_text())
    be.rpc_mode['sub']='ok'; sel(pg,'std-review-send').click(); wait_std(pg,'std-review-done'); ok('R1 retry succeeds with same ratings', be.review['clean']==5 and be.review['talk_ok']==2); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='lost'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); sel(pg,'std-review-send').click(); pg.wait_for_selector('[data-ow=std-review-msg]')
    be.rpc_mode['sub']='ok'; sel(pg,'std-review-send').click(); wait_std(pg,'std-review-done')
    ok('R2 lost reply then retry: replay handled, still ONE review, original ratings', be.review=={'clean':5,'temp_ok':4,'driving':3,'talk_ok':2} and len(be.subs)==2, be.subs); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='lost'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); sel(pg,'std-review-send').click(); pg.wait_for_selector('[data-ow=std-review-msg]')
    pg.reload(); wait_std(pg,'std-review-done'); ok('R2b lost reply then reload: shows done, no resubmit', len(be.subs)==1); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='hold'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); b=sel(pg,'std-review-send'); b.dblclick(); pg.wait_for_timeout(2200)
    ok('R3 double tap: exactly one submit', len(be.subs)==1, len(be.subs)); br.close()
    be=B2('rider','completed'); be.review_missing=True; br,ctx,pg=page(p,be); go(pg); pg.wait_for_selector('text=Messages',timeout=20000); pg.wait_for_timeout(2500)
    ok('R4 table missing: review hidden, page fine', pg.locator('[data-ow^=std-review]').count()==0); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='missing'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); sel(pg,'std-review-send').click(); pg.wait_for_selector('[data-ow=std-review-msg]')
    ok('R5 rpc missing message', "aren't available" in sel(pg,'std-review-msg').inner_text()); br.close()
    be=B2('rider','completed'); be.rpc_mode['sub']='early'; br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg); sel(pg,'std-review-send').click(); pg.wait_for_selector('[data-ow=std-review-msg]')
    ok('R6 not-completed message', 'finished' in sel(pg,'std-review-msg').inner_text()); br.close()
    be=B2('rider','completed'); br,ctx,pg=page(p,be); go(pg); wait_std(pg,'std-review'); rate(pg,(1,2,3,4)); sel(pg,'std-rate-clean-3').click()
    ok('R7 changing a rating replaces it', pressed(pg,'std-rate-clean-3') and not pressed(pg,'std-rate-clean-1')); to_es(pg); pg.wait_for_selector('text=¿Cómo estuvo tu viaje?',timeout=8000)
    ok('R7 language switch keeps ratings', pressed(pg,'std-rate-clean-3') and pressed(pg,'std-rate-talk-4')); br.close()
    # ---------- MATRIX ----------
    for lang in ('en','es'):
        for dark in (False,True):
            for w in (390,320):
                for role,status,sec in [('rider','booked','std-comfort'),('driver','booked','std-driver-comfort'),('rider','completed','std-review')]:
                    be=B2(role,status); be.comfort={'comfort_temp':'cooler','comfort_music':'yes','comfort_talk':'no'}
                    br,ctx,pg=page(p,be,lang,dark,w); go(pg); wait_std(pg,sec); pg.wait_for_timeout(500)
                    tag=f'M {lang} {"dark" if dark else "light"} {w} {sec}'
                    t=sel(pg,sec).inner_text()
                    want={'en':{'std-comfort':'Your ride, your way','std-driver-comfort':"Rider's comfort",'std-review':'How was your ride?'},'es':{'std-comfort':'Tu viaje, a tu manera','std-driver-comfort':'Comodidad del pasajero','std-review':'¿Cómo estuvo tu viaje?'}}[lang][sec]
                    ok(tag+' theme really '+('dark' if dark else 'light'), pg.evaluate("()=>document.documentElement.classList.contains('dark')")==dark)
                    ok(tag+' copy',want in t,t[:40])
                    ok(tag+' text contrast',contrast(pg,sec)>=4.5,contrast(pg,sec))
                    ok(tag+' no horizontal overflow',noovf(pg)); bx=pg.evaluate("(s)=>{const e=document.querySelector('[data-ow='+s+']');const r=e.getBoundingClientRect();return [r.left,r.right,innerWidth]}",sec); ok(tag+' card inside viewport',bx[0]>=0 and bx[1]<=bx[2]+0.5,bx)
                    ok(tag+' 44px targets',small(pg)==[],small(pg))
                    if lang=='es' and dark and w==320: pg.locator(f'[data-ow={sec}]').screenshot(path=f'shot_{sec}_{lang}_dark_{w}.png')
                    if lang=='en' and not dark and w==390: pg.locator(f'[data-ow={sec}]').screenshot(path=f'shot_{sec}_{lang}_light_{w}.png')
                    br.close()
print('TOTAL',len(R),'PASS',sum(R),'FAIL',len(R)-sum(R))
