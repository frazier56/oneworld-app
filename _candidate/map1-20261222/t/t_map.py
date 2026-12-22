import os,sys,re,io,time,json as J
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import fx
from fx import *
from PIL import Image,ImageDraw
APP=os.environ.get('APPD','/home/claude/map1/app');SH=os.environ.get('SHOTS','/home/claude/map1/shots/')
def art(sz,bg,park,road,wood,tag):
  im=Image.new('RGB',(sz,sz),bg);d=ImageDraw.Draw(im);u=sz/8
  d.rounded_rectangle([u*.6,u*.8,u*3.4,u*3.1],u*.3,fill=park);d.polygon([(u*5,u*5),(u*8,u*4.4),(u*8,u*8),(u*4.6,u*8)],fill=wood)
  for q in(0,2,4,6):d.line([(0,u*q+u/2),(sz,u*q+u)],fill=road,width=max(2,int(u*.22)));d.line([(u*q+u/2,0),(u*q,sz)],fill=road,width=max(2,int(u*.22)))
  b=io.BytesIO();im.save(b,'WEBP' if tag=='m' else 'PNG');return b.getvalue()
MB=art(1024,(239,233,225),(200,226,170),(255,255,255),(172,208,140),'m');OSM=art(256,(242,239,233),(200,250,204),(247,250,191),(173,209,158),'o')
RES=[]
def ok(c,m,x=''):RES.append(bool(c));print(('PASS ' if c else 'FAIL ')+m,x if not c else '',flush=True)
MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg'}
class Run:
  """mode: ok | 401 | 403 | 429 | abort | hang | offline | after:N (429 after N good tiles)"""
  def __init__(s,b,mode='ok',lang='en',dark=False,w=390,h=844,key='pk.test',old=False,sig=None,mem=None,dpr=2):
    s.mode=mode;s.mb=[];s.osm=[];s.errs=[];s.good=0
    s.ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,user_agent=UA,has_touch=True,locale='es-CO' if lang=='es' else 'en-US',geolocation={'latitude':6.21,'longitude':-75.569},permissions=['geolocation'])
    init="try{localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-lang','%s');localStorage.setItem('ow-lang','%s');localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);}catch(e){}"%('dark' if dark else 'light',lang,lang,J.dumps(J.dumps(SESSION)))
    if mem is not None:init+="if(!sessionStorage.m){sessionStorage.m=1;localStorage.setItem('ow.map.mb.off',%s)}"%J.dumps(mem)
    s.ctx.add_init_script(init);s.pg=s.ctx.new_page();s.pg.on('pageerror',lambda e:s.errs.append(str(e)[:200]))
    def app(r):
      p=r.request.url.split('?')[0].replace('https://app.oneworldlabs.ai','');f=os.path.join(APP,p.lstrip('/'))
      if not os.path.isfile(f):
        if os.path.splitext(p)[1]:return r.fulfill(status=404,body='')
        f=os.path.join(APP,'index.html')
      d=open(f,'rb').read()
      if p.endswith('PickDriverMap-map1.js') and key:d=d.replace(b'"PK_PLACEHOLDER"',J.dumps(key).encode())
      if old and p.endswith('index-WguBc3sX.js'):d=d.replace(b'Drivers-map1.js',b'Drivers-cards3.js').replace(b'PickDriverMap-map1.js',b'PickDriverMap-life3.js').replace(b'Home-map1.js',b'Home-drv2.js')
      r.fulfill(status=200,body=d,content_type=MIME.get(os.path.splitext(f)[1],'application/octet-stream'))
    def mb(r):
      s.mb.append(r.request.url);m=s.mode
      if m.startswith('after:'):
        if s.good>=int(m[6:]):return r.fulfill(status=429,body='{"message":"Too Many Requests"}')
        s.good+=1;m='ok'
      if m=='ok':return r.fulfill(status=200,body=MB,content_type='image/webp',headers={'cache-control':'max-age=43200'})
      if m=='hang':return
      if m=='abort':return r.abort()
      if m=='offline':return r.abort('internetdisconnected')
      r.fulfill(status=int(m),body='{}',content_type='application/json')
    s.ctx.route('**/*',lambda r:r.abort())
    s.ctx.route('https://app.oneworldlabs.ai/**',app)
    s.ctx.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),handle)
    s.ctx.route('https://api.mapbox.com/**',mb)
    s.ctx.route('https://tile.openstreetmap.org/**',lambda r:(s.osm.append(r.request.url),r.fulfill(status=200,body=OSM,content_type='image/png')))
  def open(s,wait=1800):
    s.pg.goto('https://app.oneworldlabs.ai/rides/drivers?owpdm=1',wait_until='load');s.pg.wait_for_selector('[data-ow=drivers-map-open]',timeout=60000);s.pg.wait_for_timeout(1500)
    s.map(wait);return s
  def map(s,wait=1800):
    s.pg.locator('[data-ow=drivers-map-open]').click();s.pg.wait_for_selector('[data-ow=pdm-svg]',timeout=30000);s.pg.wait_for_timeout(wait)
  def st(s):
    return s.pg.evaluate('''()=>{const g=document.querySelector('[data-ow=pdm-tiles]'),i=[...g.querySelectorAll('image')],b=document.querySelector('[data-ow=pdm-svg]').getBoundingClientRect(),v=i.filter(e=>getComputedStyle(e).display!='none'),r=v.map(e=>e.getBoundingClientRect());
     const at=[...document.querySelectorAll('[data-ow=pdm-attrib]')];const cov=(x,y)=>r.some(q=>q.left<=x&&q.right>=x&&q.top<=y&&q.bottom>=y);let hole=0;for(let x=2;x<b.width;x+=40)for(let y=2;y<b.height;y+=40)cov(x,y)||hole++;
     return{n:v.length,mb:v.filter(e=>e.href.baseVal.includes('mapbox')).length,osm:v.filter(e=>e.href.baseVal.includes('openstreetmap')).length,hole,at:at.map(e=>e.innerText.replace(/\\s+/g,' ').trim()),map:at.map(e=>e.dataset.map||''),mem:localStorage['ow.map.mb.off']||null,cars:document.querySelectorAll('[data-ow=pdm-car]').length,vr:document.querySelector('[data-ow=pdm-svg]').dataset.vr}}''')
  def drag(s,dx,dy,n=12):
    m=s.pg.mouse;m.move(195,430);m.down()
    for i in range(1,n+1):m.move(195+dx*i/n,430+dy*i/n);s.pg.wait_for_timeout(40)
    m.up();s.pg.wait_for_timeout(200)
  def shot(s,n):s.pg.screenshot(path=SH+n+'.png')
  def close(s):s.ctx.close()
OS='© OpenStreetMap contributors'
def main():
  with sync_playwright() as p:
    b=p.chromium.launch();only=sys.argv[1:]
    want=lambda k:not only or k in only
    if want('same'):  # placeholder = exactly the map of today
      G='''()=>{const n=s=>document.querySelector(s);return n('[data-ow=pdm-map]').outerHTML.replace(/clip[^"]*:r[^"]*/g,'')}'''
      for dark in(False,True):
        o=Run(b,old=True,dark=dark).open();h0=o.pg.evaluate(G);t0=sorted(set(o.osm));o.close()
        r=Run(b,key=None,dark=dark).open();h1=r.pg.evaluate(G);s=r.st()
        ok(h0==h1,f'placeholder {"dark" if dark else "light"}: map markup identical to today',(len(h0),len(h1)));ok(not r.mb and sorted(set(r.osm))==t0,'placeholder: no Mapbox request, same OpenStreetMap tiles');ok(s['at']==[OS],'placeholder: same credit',s);ok(not r.errs,'no page errors',r.errs);r.close()
      r=Run(b,key='sk.secret').open();ok(not r.mb,'a key that is not public is never used');r.close()
    if want('ok'):
      r=Run(b).open();s=r.st();first=len(r.mb);print('first view requests: Mapbox',first,'vr',s['vr'])
      ok(s['mb']==s['n']>0 and s['hole']==0,'Mapbox tiles fill the screen',s);ok(not r.osm,'no OpenStreetMap request');ok('© Mapbox' in s['at'][0] and '© OpenStreetMap' in s['at'][0] and 'Improve this map' in s['at'][0] and s['map']==['mapbox'],'Mapbox credit',s)
      ok(r.pg.evaluate("()=>{const i=document.querySelector('[data-ow=pdm-attrib] img');return i.complete&&i.naturalWidth>0}"),'Mapbox logo loads');ok(all('/outdoors-v12/tiles/512/' in u and u.count('access_token=pk.test')==1 for u in r.mb),'request address');cars=s['cars']
      r.pg.locator('[data-ow=pdm-zin]').click();r.pg.wait_for_timeout(900);a=len(r.mb);r.pg.locator('[data-ow=pdm-zin]').click();r.pg.wait_for_timeout(900);z=len(r.mb);r.drag(-160,-120);r.pg.wait_for_timeout(700);d=len(r.mb)
      print('zoom in 1:',a-first,'zoom in 2:',z-a,'pan 160x120 px:',d-z,'total',d);s=r.st();ok(s['hole']==0 and s['mb']==s['n'],'zoom and pan stay filled',s)
      for _ in range(2):r.pg.locator('[data-ow=pdm-zout]').click();r.pg.wait_for_timeout(700)
      r.pg.locator('[data-ow=pdm-center]').click();r.pg.wait_for_timeout(500);s=r.st();ok(s['cars']==cars and s['mem'] is None,'cars unchanged, nothing remembered',s);ok(not r.errs,'no page errors',r.errs)
      # every zoom from closest to widest stays filled
      holes=[]
      for _ in range(12):r.pg.locator('[data-ow=pdm-zin]').click(force=True);r.pg.wait_for_timeout(60)
      while True:
        r.pg.wait_for_timeout(250);s=r.st();holes.append((s['vr'],s['n'],s['hole']))
        if r.pg.locator('[data-ow=pdm-zout]').is_disabled():break
        r.pg.locator('[data-ow=pdm-zout]').click()
      ok(all(x[2]==0 and x[1]<=16 for x in holes),'all zoom levels filled, 16 tiles at most',holes);print('tiles per zoom',holes);r.close()
      o=Run(b,old=True).open();print('today, first view OpenStreetMap requests',len(o.osm));o.close()
    if want('fail'):
      for m in('401','403','429','500','404','abort'):
        r=Run(b,m).open();s=r.st();n=len(r.mb);ok(s['osm']==s['n']>0 and s['hole']==0 and s['at']==[OS],f'{m}: OpenStreetMap fills the screen with its own credit',s);v=J.loads(s['mem'] or '{}');ok(v.get('n')==1 and 29*6e4<v['u']-time.time()*1000<31*6e4,f'{m}: remembered 30 minutes, counted once',v)
        r.drag(-200,-150);r.pg.locator('[data-ow=pdm-zin]').click();r.pg.wait_for_timeout(700);r.pg.locator('[data-ow=pdm-zin]').click();r.pg.wait_for_timeout(700);ok(len(r.mb)==n,f'{m}: no more Mapbox requests while moving',(n,len(r.mb)));ok(not r.errs,f'{m}: no page errors',r.errs)
        if m=='429':
          r.mode='ok';r.open();ok(len(r.mb)==n and r.st()['osm']>0,'429: after reopening the app still OpenStreetMap, no request');
          r.pg.evaluate("localStorage['ow.map.mb.off']=JSON.stringify({u:Date.now()-1,n:1})");r.open();s=r.st();ok(s['mb']==s['n'] and s['mem'] is None,'429: Mapbox comes back when the time is up, memory cleared',s)
        r.close()
    if want('pan'):
      r=Run(b).open();s=r.st();n=len(r.mb);r.mode='429';m=r.pg.mouse;m.move(300,600);m.down();mix=[]
      for i in range(1,31):
        m.move(300-9*i,600-9*i);r.pg.wait_for_timeout(50);s=r.st();mix.append((s['mb'],s['osm'],len(s['at'])))
      m.up();r.pg.wait_for_timeout(800);s=r.st();ok(s['osm']==s['n'] and s['hole']==0,'429 halfway through a pan: filled by OpenStreetMap',s);ok(all(not(a and o) and c==1 for a,o,c in mix),'never two maps or two credits at once',mix);ok(mix[0][0]>0 and mix[-1][1]>0,'it did switch during the pan');ok(len(r.mb)-n<=6,'few requests wasted',len(r.mb)-n);ok(J.loads(s['mem'])['n']==1,'counted once',s['mem']);ok(not r.errs,'no page errors',r.errs);r.close()
      r=Run(b,'after:1').open();s=r.st();ok(s['osm']==s['n'] and s['hole']==0,'429 in the middle of the first view',s);r.close()
      # second failure: 6 hours
      r=Run(b,'429',mem=J.dumps({'u':1,'n':1})).open();v=J.loads(r.st()['mem']);ok(v['n']==2 and 5.9*36e5<v['u']-time.time()*1000<6.1*36e5,'second time: 6 hours',v);r.close()
      r=Run(b,'ok',mem=J.dumps({'u':int(time.time()*1000)+9*864*10**5,'n':3})).open();ok(r.st()['mb']>0,'a wrong phone clock does not lock Mapbox out');r.close()
      r=Run(b,'ok',mem='{broken').open();ok(r.st()['mb']>0 and not r.errs,'broken memory is ignored',r.errs);r.close()
    if want('slow'):
      r=Run(b,'hang').open(1500);s=r.st();ok(s['mb']>0,'stuck tiles: waits first');r.pg.wait_for_timeout(9800);s=r.st();ok(s['osm']==s['n'] and s['hole']==0 and s['mem'],'stuck over 10 s: OpenStreetMap',s);r.close()
      r=Run(b).open();r.mode='offline';r.pg.evaluate("Object.defineProperty(navigator,'onLine',{get:()=>false,configurable:true})");r.drag(-250,-250);r.pg.wait_for_timeout(500);s=r.st();ok(s['mem'] is None and s['osm']==0,'phone offline: not blamed on Mapbox, nothing remembered',s);r.close()
      r=Run(b,'429');r.ctx.add_init_script("Storage.prototype.setItem=new Proxy(Storage.prototype.setItem,{apply(t,s,a){if(String(a[0]).startsWith('ow.map'))throw new Error('full');return Reflect.apply(t,s,a)}})");r.open();n=len(r.mb);r.pg.keyboard.press('Escape');r.pg.wait_for_timeout(500)
      if r.pg.locator('[data-ow=pdm-svg]').count()==0:r.map()
      ok(len(r.mb)==n and r.st()['osm']>0,'storage full: still remembered while the app is open',(n,len(r.mb)));r.close()
    if want('shots'):
      for w in [int(x) for x in os.environ.get('W','320,360,390,412').split(',')]:
        for lang in('en','es'):
          for dark in(False,True):
            r=Run(b,lang=lang,dark=dark,w=w,h=640 if w==320 else 844).open();q=r.pg.evaluate('''()=>{const a=document.querySelector('[data-ow=pdm-attrib]'),R=e=>e.getBoundingClientRect(),L=[...a.querySelectorAll('img,span')].map(R),O=[...document.querySelectorAll('[data-ow=pdm-controls] button,[data-ow=pdm-seats],[data-ow=pdm-seat-filter],[data-ow=pdm-count]')].map(R);return{hit:L.some(x=>O.some(o=>x.left<o.right&&x.right>o.left&&x.top<o.bottom&&x.bottom>o.top)),out:L.some(x=>x.left<0||x.right>innerWidth),t:a.innerText.replace(/\\s+/g,' '),sx:document.documentElement.scrollWidth>innerWidth}}''')
            ok(not q['hit'] and not q['out'] and not q['sx'] and ('Mejorar este mapa' if lang=='es' else 'Improve this map') in q['t'],f'{w} {lang} {"dark" if dark else "light"}: credit fits, touches no control',q);r.shot(f'mb_{w}_{lang}_{"d" if dark else "l"}');r.close()
      for lang,dark in(('en',False),('es',True)):r=Run(b,'429',lang=lang,dark=dark).open();r.shot(f'fallback_390_{lang}_{"d" if dark else "l"}');r.close()
    b.close();print('PASSED',sum(RES),'of',len(RES))
main()
