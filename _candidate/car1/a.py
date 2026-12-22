
import asyncio,sys;sys.path.insert(0,'/home/claude/car1/t')
from h import *
from playwright.async_api import async_playwright
APP='/home/claude/car1/app';R=[]
def ck(n,ok,x=''):
  R.append(ok);print('PASS' if ok else 'FAIL',n,x if not ok else '',flush=True)
async def opts(pg,i): return await pg.locator(f'#{i}-list [role=option]').all_inner_texts()
async def typ(pg,i,v,w=900):
  await pg.locator('#'+i).fill('');await pg.locator('#'+i).press_sequentially(v,delay=15);await pg.wait_for_timeout(w)
async def openform(pg):
  await veh(pg);await nope(pg)
  await pg.wait_for_selector('#ride-make',timeout=15000)
async def run(p,loc,w,h,dark,db='newdb'):
  es=loc.startswith('es');n=f"{loc} {w} {'dark' if dark else 'light'} {db}"
  c,pg=await ctx(p,APP,loc=loc,w=w,h=h,dark=dark,complete=True);pg.db=db
  await openform(pg)
  y=pg.locator('#ride-car-year,#ride-year').first
  yi=pg.locator('input[inputmode=numeric],select').first
  try: await yi.fill('2022')
  except Exception: await yi.select_option('2022')
  mk=pg.locator('#ride-make');await mk.scroll_into_view_if_needed();await mk.click();await pg.wait_for_timeout(1500)
  o=await opts(pg,'ride-make');ck(n+' opens with brands, no typing',len(o)>=(128 if db=='newdb' else 30),len(o))
  box=pg.locator('#ride-make-list');await pg.screenshot(path=f'/home/claude/car1/shots/open_{loc}_{w}_{db}.png')
  await box.evaluate('e=>e.scrollTop=e.scrollHeight');await pg.wait_for_timeout(200)
  if db=='newdb':
    ck(n+' last brand reachable by scroll',o[-1].lower()=='zeekr' and await box.locator('[role=option]').last.is_visible(),o[-1:])
    ck(n+' no sideways overflow',await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    await pg.screenshot(path=f'/home/claude/car1/shots/end_{loc}_{w}.png')
  for q,want in [('Tesla','Tesla'),('chevr','Chevrolet'),('Mazda','Mazda'),('toy','Toyota')]+([('Chevy','Chevrolet'),('VW','Volkswagen'),('mercedes-b','Mercedes-Benz'),('Beemer','BMW'),('Citroën','Citroen'),('Škoda','Skoda'),('Plymouth','Plymouth'),('vinfast','VinFast'),('nio','NIO'),('jaecoo','Jaecoo'),('bugatti','Bugatti'),('jundai','Hyundai')] if db=='newdb' else []):
    await typ(pg,'ride-make',q);o=await opts(pg,'ride-make');ck(f'{n} "{q}" finds {want}',bool(o) and o[0]==want,o[:4])
  for m,q,want in [('Tesla','model y','Model Y'),('Chevrolet','tahoe','Tahoe'),('Mazda','cx-5','CX-5'),('Toyota','4runner','4Runner' if db=='newdb' else '4runner')]:
    await typ(pg,'ride-make',m);await pg.locator('#ride-make-list [role=option]').first.click();await pg.wait_for_timeout(300)
    md=pg.locator('#ride-model');await md.click();await pg.wait_for_timeout(900);o=await opts(pg,'ride-model');ck(f'{n} {m} models show on open',len(o)>3,o[:5])
    await typ(pg,'ride-model',q);o=await opts(pg,'ride-model')
    hit=[i for i,x in enumerate(o) if x==want]
    ck(f'{n} {m} {want} listed',bool(hit),o[:6])
    if hit: await pg.locator('#ride-model-list [role=option]').nth(hit[0]).click();await pg.wait_for_timeout(300);ck(f'{n} {m} {want} picked',await md.input_value()==want and await mk.input_value()==m,await md.input_value())
  if db=='newdb': await pg.screenshot(path=f'/home/claude/car1/shots/picked_{loc}_{w}.png')
  if db=='newdb':
    await typ(pg,'ride-make','Zotye');o=await opts(pg,'ride-make');ck(n+' Zotye keeps Not listed',len(o)==1 and ('No aparece' if es else 'Not listed') in o[0],o)
    await typ(pg,'ride-make','Changhe');o=await opts(pg,'ride-make');ck(n+' near match still offers Not listed',('No aparece' if es else 'Not listed') in o[-1],o)
  RT='Reintentar' if es else 'Try again'
  for mode in('503','404','401'):
    pg.search=mode;await typ(pg,'ride-make','Tes'+mode[0]);b=await pg.locator('#ride-make-list').inner_text()
    good=('Ingresar' if es else 'Sign in') if mode=='401' else RT
    ck(f'{n} failure {mode} is clear, not "not listed"',good in b and 'No aparece' not in b and 'Not listed' not in b,b)
    if mode=='503': await pg.screenshot(path=f'/home/claude/car1/shots/fail_{loc}_{w}.png')
  pg.search='404';await typ(pg,'ride-make','Tesl');pg.search='ok';await pg.get_by_role('button',name=RT).click();await pg.wait_for_timeout(800);o=await opts(pg,'ride-make');ck(n+' Try again recovers',o[:1]==['Tesla'],o)
  if w==390 and not es:
    pg.search='hang';await typ(pg,'ride-make','Ma',12800);b=await pg.locator('#ride-make-list').inner_text();ck(n+' no answer becomes Try again',RT in b,b)
  ck(n+' no page errors',not pg.errs,pg.errs);await c.close()
async def main():
  async with async_playwright() as p0:
    b=await p0.chromium.launch()
    await asyncio.gather(run(b,'en-US',390,844,False),run(b,'es-CO',320,640,True))
    await asyncio.gather(run(b,'es-CO',390,844,False),run(b,'en-US',320,640,True),run(b,'en-US',390,844,False,'postgres'))
  print('TOTAL',sum(R),'of',len(R))
asyncio.run(main())
