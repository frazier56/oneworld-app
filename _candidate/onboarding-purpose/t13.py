from h import *
import json
res=[]
def chk(n,c): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,flush=True)
def f(lang):
    def g(pg,st,errs):
        pg.add_init_script("localStorage.removeItem('sb-wseblryyqxawvbjmylbo-auth-token')")
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5000)
        e=pg.locator('input[type=email]')
        if not e.count(): print(pg.inner_text('body')[:200]); chk(lang+' email step',False); return
        e.first.fill('fraser+1@example.com')
        pg.locator('button.btn-primary').first.click(); pg.wait_for_timeout(3500)
        b=pg.inner_text('body'); print(b[:160].replace('\n',' | '))
        back=pg.get_by_role('button',name='Back' if lang=='en' else 'Atrás')
        chk(lang+' 1 email code has Back',back.count()>=1)
        if back.count(): back.first.click(); pg.wait_for_timeout(1500); chk(lang+' 1 email-code Back -> email',pg.locator('input[type=email]').count()==1)
    return g
for lang in ('en','es'): run(f(lang),lang=lang,dark=(lang=='es'),status={'is_required':True,'is_complete':False,'full_name':'','phone':'','location':''})
print('TOTAL',sum(res),'/',len(res))
