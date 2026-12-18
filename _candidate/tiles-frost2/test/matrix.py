import sys,json
from playwright.sync_api import sync_playwright
port=sys.argv[1]; out=sys.argv[2]
res=[]
JS="""()=>{const t=[...document.querySelectorAll('[data-ow-app-tile]')];
const cs=t.map(e=>{const s=getComputedStyle(e);const a=getComputedStyle(e,'::after');const r=e.getBoundingClientRect();
return {n:e.getAttribute('data-ow-app-tile'),bf:s.backdropFilter||s.webkitBackdropFilter,aw:a.width,aWpct:Math.round(parseFloat(a.width)/r.width*1000)/10,amin:a.minWidth,anim:a.animationName+' '+a.animationDuration,aop:a.backgroundImage.slice(0,90),x:Math.round(r.x),w:Math.round(r.width),y:Math.round(r.y)}});
return {count:t.length,cs,overflow:document.documentElement.scrollWidth>innerWidth+1,names:t.map(e=>e.getAttribute('data-ow-app-tile'))}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in((390,844),(320,640)):
      for loc,evt,skip,choose in(('en-US','Events','Skip','Choose an app'),('es-CO','Events','Omitir','Elegir una app')):
        for scheme in('dark','light'):
          for mode in('coarse','reduce-transp','reduce-motion'):
            kw=dict(viewport={'width':w,'height':h},is_mobile=(mode!='x'),has_touch=True,device_scale_factor=2,locale=loc,color_scheme=scheme)
            if mode=='reduce-motion': kw['reduced_motion']='reduce'
            if mode=='reduce-transp': kw['reduced_motion']='no-preference'
            c=b.new_context(**kw); pg=c.new_page()
            pg.goto(f'http://127.0.0.1:{port}/feed?lane=all&i=0',wait_until='networkidle',timeout=60000)
            pg.wait_for_timeout(2500)
            for s in('Skip','Omitir'):
                l=pg.get_by_text(s,exact=True)
                if l.count():
                    try: l.first.click(timeout=2000)
                    except Exception: pass
            pg.wait_for_timeout(500)
            btn=pg.locator('button.h-\[80px\]').first
            try: btn.click(timeout=5000)
            except Exception as e: res.append({'w':w,'loc':loc,'scheme':scheme,'mode':mode,'err':str(e)[:100]}); c.close(); continue
            pg.wait_for_timeout(2000)
            if mode=='reduce-transp':
                pg.emulate_media(reduced_motion='no-preference')
            d=pg.evaluate(JS)
            d.update(w=w,loc=loc,scheme=scheme,mode=mode)
            res.append(d)
            if mode=='coarse': pg.screenshot(path=f'/tmp/tf2h/s_{port}_{w}_{loc[:2]}_{scheme}.png')
            c.close()
    b.close()
json.dump(res,open(out,'w'))
for d in res:
    if 'err' in d: print('ERR',d); continue
    ok=all(('blur(30px)' in x['bf']) for x in d['cs'])
    print(d['w'],d['loc'][:2],d['scheme'],d['mode'],'n=',d['count'],'ovf',d['overflow'],'bf30',ok,'aw%',sorted(set(x['aWpct'] for x in d['cs']))[:3],'min',d['cs'][0]['amin'] if d['cs'] else None,d['cs'][0]['anim'] if d['cs'] else None)
