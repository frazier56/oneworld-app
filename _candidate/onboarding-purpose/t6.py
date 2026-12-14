from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step,sel):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':sel,'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def stp(pg):
    return pg.evaluate("(()=>{try{return JSON.parse(localStorage.getItem('ow-setup:%s')).step}catch(e){return null}})()"%UID)
def back(pg,lang):
    pg.locator('[data-ow="setup-back"]').first.click(); pg.wait_for_timeout(700)
def card(lang,dark,sel):
    def f(pg,st,errs):
        t=f'{lang}{"D" if dark else "L"}{len(sel)}'
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        chk(t+' card shown',pg.locator('[data-ow="setup-done"]').count()==1)
        body=pg.inner_text('body'); chk(t+' no percent invented','%' not in body)
        chk(t+' profile button',pg.locator('[data-ow="setup-to-profile"]').count()==1)
        n=pg.locator('[data-ow^="setup-app-"]').count(); chk(t+f' app choices={n}', n==(len(sel) and 1 or 5) if len(sel)==1 else n==5 if not sel else n>=1)
        pg.screenshot(path=f'/tmp/onbwork/c_{t}.png')
        chk(t+' no Coming soon',not('oming soon' in body or 'Próximamente' in body))
        if sel:
            pg.locator('[data-ow^="setup-app-"]').first.click(); pg.wait_for_timeout(2500)
            chk(t+' lands on middle tab '+pg.url, pg.url.endswith('/events/events'))
        else:
            # back
            back(pg,lang); chk(t+' back -> setupFeed',stp(pg)=='setupFeed')
            pg.reload(); pg.wait_for_timeout(4000)
            chk(t+' refresh resumes setupFeed with Back',pg.locator('[data-ow="setup-back"]').count()>=1 and 'Add photos to your profile' in pg.inner_text('body') if lang=='en' else pg.locator('[data-ow="setup-back"]').count()>=1)
    return f
for lang,dark,sel in (('en',False,['findevent']),('es',True,['findevent']),('en',True,[]),('es',False,[])):
    st,e=run(card(lang,dark,sel),lang=lang,dark=dark,status=DONE,pre=pre('setupNext',sel)); chk(f'{lang}{dark} no page errors',not e)
# chain back through steps + browser back + refresh
def chain(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    order=['setupNext','setupFeed','setupReviews','setupLinks','setupAbout','setupPhoto','tiles']
    for i in range(len(order)-1):
        chk(f'chain at {order[i]}',stp(pg)==order[i]); 
        pg.reload(); pg.wait_for_timeout(3500)
        chk(f'refresh keeps {order[i]}+Back',stp(pg)==order[i] and pg.locator('[data-ow="setup-back"]').count()>=1)
        back(pg,'en'); chk(f'back from {order[i]} -> {order[i+1]}',stp(pg)==order[i+1])
    # browser back from tiles: tiles->intent
    pg.go_back(); pg.wait_for_timeout(1000)
    chk('browser back stays in app (not blank)', len(pg.inner_text('body'))>50)
    pg.go_back(); pg.wait_for_timeout(1000); pg.go_back(); pg.wait_for_timeout(1000)
    chk('repeated browser back never blank', len(pg.inner_text('body'))>50 and pg.url.startswith(BASE))
st,e=run(chain,status=DONE,pre=pre('setupNext',['findevent'])); chk('chain no page errors',not e)
print('TOTAL',sum(1 for r in res if r[1]),'/',len(res))
