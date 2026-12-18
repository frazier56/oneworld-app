import sys,re,json,os
sys.path.insert(0,'/tmp/rf11/tests11')
import t11
from t11 import *
OUT=sys.argv[1]; os.makedirs("/tmp/rf11/shots",exist_ok=True)
RES=[]
def case(pg,base,errs,log,lang):
    en=lang=='en'; P,Dd=("Pickup","Drop-off") if en else ("Recogida","Destino")
    go(pg,base,"/rides/request?to="+D1,1500)
    pg.evaluate("sessionStorage.clear();Object.keys(localStorage).filter(k=>k.startsWith('ow_ride')).forEach(k=>localStorage.removeItem(k))"); go(pg,base,"/rides/request?to="+D1,1500)
    # empty state first
    pick(pg,P,"Pobl","El Poblado"); pg.wait_for_timeout(600)
    pg.locator("[data-ow=ride-price-suggested]").first.scroll_into_view_if_needed()
    em=pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-price-suggested]');if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{t:e.innerText,fs:c.fontSize,fw:c.fontWeight,col:c.color,h:r.height,w:r.width,sw:e.scrollWidth,cw:e.clientWidth}})()")
    pg.screenshot(path="/tmp/rf11/shots/%s_empty.png"%OUT)
    pick(pg,Dd,"Aero","Aeropuerto JMC"); pg.wait_for_timeout(1500)
    lab="Add a stop" if en else "Agregar parada"
    for n,(tx,sg) in enumerate([("Lau","Laureles"),("Env","Envigado Centro")],1):
        pg.get_by_text(lab).first.click(); pg.wait_for_timeout(200); pick(pg,("Stop %d" if en else "Parada %d")%n,tx,sg)
    pg.wait_for_timeout(1800)
    m=pg.evaluate("""(()=>{const q=s=>document.querySelector(s),r=e=>e?e.getBoundingClientRect():null,o={};
    const dr=q("input[aria-label='%s']"),mp=q('[data-ow=route-map]'),pl=q('[data-ow=ride-price-line]'),sec=pl&&pl.closest('section');
    o.drop=r(dr.closest('div[class]'))&&{x:r(dr).x,w:r(dr).width};o.map=mp&&{x:r(mp).x,w:r(mp).width,h:r(mp).height};
    o.mapWrap=mp&&{x:r(mp.parentElement).x,w:r(mp.parentElement).width};
    o.price=q('[data-ow=ride-price-suggested]').innerText;o.usd=q('[data-ow=ride-usd]')&&q('[data-ow=ride-usd]').innerText;o.fx=q('[data-ow=ride-fx-line]')&&q('[data-ow=ride-fx-line]').innerText;
    o.car=q('[data-ow=ride-car-basis]')&&q('[data-ow=ride-car-basis]').innerText;o.note=q('[data-ow=ride-counter-note]')&&q('[data-ow=ride-counter-note]').innerText;
    o.lineH=pl&&r(pl).height;o.sameLine=(()=>{const a=r(q('[data-ow=ride-price-suggested]')),b=q('[data-ow=ride-usd]')&&r(q('[data-ow=ride-usd]'));return b?Math.abs((a.y+a.height)-(b.y+b.height))<10:null})();
    o.routePrice=!!q('[data-ow=route-price]');o.firstDriver=document.body.innerText.includes('first driver')||document.body.innerText.includes('primer conductor');
    o.overflowX=document.documentElement.scrollWidth>window.innerWidth;
    o.cardOver=sec?sec.scrollWidth>sec.clientWidth:null;o.vw=window.innerWidth;
    const bad=[];document.querySelectorAll('section *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.right>window.innerWidth+1||b.left<-1))bad.push(e.tagName+(e.getAttribute('data-ow')||''))});o.bad=bad.slice(0,6);return o})()"""%Dd)
    pg.locator("[data-ow=ride-price-line]").first.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/rf11/shots/%s_price.png"%OUT)
    pg.locator("[data-ow=route-map]").first.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/rf11/shots/%s_map.png"%OUT)
    pg.screenshot(path="/tmp/rf11/shots/%s_full.png"%OUT,full_page=True)
    RES.append((OUT,em,m))
for lang in ("en","es"):
  for dark in (False,True):
    for w in (390,320):
      OUT="%s_%s_%s_%d"%(sys.argv[1],lang,"dark" if dark else "light",w)
      try: t11.run(case,lang,dark,w)
      except Exception as ex: print("ERR",OUT,ex)
for o,em,m in RES: print(o,"\n  EMPTY",em,"\n  ",json.dumps(m,ensure_ascii=False))
