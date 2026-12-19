import sys,os,re,json,hashlib
sys.path.insert(0,'/home/claude/cf12/app/tests/carflow11')
from lib import *
from playwright.sync_api import sync_playwright
OUT='/home/claude/cf12/shots'; os.makedirs(OUT,exist_ok=True)
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+(' :: '+str(info)[:300] if not ok else ''),flush=True)
def snap(root,lang,dark,w,tag,pending):
    with sync_playwright() as pw:
        e=Env(root,lang,dark,w)
        if pending: e.row(UA,CAR_A,'comfort','old reason')
        e.start(pw)
        e.pg.add_style_tag(content='*{animation:none!important;transition:none!important;caret-color:transparent!important}')
        for lab in ('Not now','Ahora no'):
            b=e.pg.get_by_role('button',name=lab)
            if b.count(): b.first.click(); e.pg.wait_for_timeout(400)
        e.pg.wait_for_timeout(1200)
        txt=e.pg.evaluate("document.body.innerText")
        h=e.pg.evaluate("document.documentElement.scrollHeight")
        p=f'{OUT}/{tag}.png'; e.pg.screenshot(path=p,full_page=True)
        errs=list(e.errs); e.stop()
        return txt,h,p,errs
for lang in ('en','es'):
  for dark in (False,True):
    for w in (390,320):
      for pend in (False,True):
        tag=f"{lang}-{'dark' if dark else 'light'}-{w}-{'pend' if pend else 'none'}"
        a=snap('/home/claude/cf12/main_root',lang,dark,w,'main-'+tag,pend)
        b=snap('/home/claude/cf12/app',lang,dark,w,'cand-'+tag,pend)
        def norm(t): return [l for l in t.split('\n') if not re.search(r'notification|notificaciones|^Not now$|^Ahora no$|^Turn on$|^Activar$|Enable|Activa',l,re.I)]
        same_txt=norm(a[0])==norm(b[0])
        ck(tag+' no page errors',not a[3] and not b[3],(a[3],b[3]))
        ck(tag+' page text identical to live main',same_txt,'\n'.join(l for l in set(b[0].split('\n'))^set(a[0].split('\n')))[:300])
        ck(tag+' page height same (+/-170 banner)',abs(a[1]-b[1])<=170 or (not same_txt),(a[1],b[1]))
        from PIL import Image, ImageChops
        ia=Image.open(a[2]).convert('RGB'); ib=Image.open(b[2]).convert('RGB')
        if ia.size!=ib.size: ck(tag+' pixels within noise of live main',not same_txt,(ia.size,ib.size))
        else:
            H=ia.size[1]; box=(0,0,ia.size[0],max(1,H-170))
            d=ImageChops.difference(ia.crop(box),ib.crop(box)).convert('L').point(lambda v:255 if v>24 else 0)
            n=sum(1 for v in d.tobytes() if v)
            ck(tag+' pixels (above banner zone) within noise of live main: %d px'%n,n<=400 or (not same_txt),n)
        # MYCAR3b label checks on candidate
        need=['Driver profile setup'] if lang=='en' else ['Configuración del perfil de conductor']
        ck(tag+' MYCAR3 title kept',all(n in b[0] for n in need),b[0][:200])
        ck(tag+' no My car label',('My car' not in b[0]) and ('Mi carro' not in b[0]),b[0][:200])
print('TOTAL',len(R),'pass',sum(R),'fail',len(R)-sum(R))
