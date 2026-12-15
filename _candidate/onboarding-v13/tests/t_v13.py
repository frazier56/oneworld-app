import sys,json,time
sys.path.insert(0,'/tmp/v12w'); sys.path.insert(0,'/tmp/v11w')
from t_v12 import *
# ---------- single trusted insertText of the whole old-draft city into the visibly blank pending Advertise field
def P3_paste(lang,how):
    tag='P3 paste-%s-%s'%(lang,how)
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'hold'); p2.wait_for_timeout(1500)
        inp=p2.locator('[data-ow="setup-ad-location"]')
        chk(tag+' reached Advertise',inp.count()==1)
        chk(tag+' field blank while read pending',inp.input_value()=='')
        inp.focus()
        if how=='insertText': p2.keyboard.insert_text('Bogotá')
        elif how=='type': p2.keyboard.type('Bogotá')
        else: inp.fill('Bogotá')
        p2.wait_for_timeout(400)
        chk(tag+' typed value stays visible (%r)'%inp.input_value(),inp.input_value()=='Bogotá')
        p2.locator('[data-ow="setup-ad-true"]').check(); p2.wait_for_timeout(300)
        chk(tag+' read still pending and Create enabled',len(st.get('held_prof',[]))>=1 and not p2.locator('[data-ow="setup-ad-post"]').is_disabled())
        p2.locator('[data-ow="setup-ad-post"]').click(); p2.wait_for_timeout(3500)
        w=st.get('profwrite',[])
        chk(tag+' exactly one location write, Bogotá (%s)'%w,len(w)==1 and 'Bogot' in w[0])
        chk(tag+' composer opens','/feed/post' in p2.url)
    run_ctx(f,lang=lang,status=dict(NOTDONE))
if __name__=='__main__':
    for lang in ('en','es'):
        for how in ('insertText','type','fill'): S(P3_paste,lang,how)
    print('SUMMARY pass=%d fail=%d'%(sum(res),len(res)-sum(res)))
