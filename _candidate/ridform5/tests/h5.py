import json,re,sys,os,mimetypes,time
sys.path.insert(0,'/tmp/orc')
from playwright.sync_api import sync_playwright
import importlib.util
# reuse mock backend pieces from the existing harness without editing it
src=open('/tmp/orc/harness.py').read()
src=src.replace("RD = open('/tmp/orc/rd.new.js').read()","RD=''").replace("RQ = open(os.environ.get('RQ_FILE','/tmp/orc/req.new.js')).read()","RQ=''")
ns={}
exec(compile(src,'h0','exec'),ns)
World=ns['World'];handler=ns['handler'];check=ns['check'];results=ns['results'];ME=ns['ME'];KEY=ns['KEY'];SESSION=ns['SESSION'];CORS=ns['CORS']
D1=ns['D1'];D2=ns['D2'];DRV=ns['DRIVERS']
DRV[0].update(vehicle_class="small_suv",is_luxury=False,year=2019,make="Kia",model="Sportage",colour="White")
DRV[1].update(vehicle_class="regular",is_luxury=False)
ROOT=os.environ.get('ROOT','/tmp/rf5')
MAPS="""(function(){const loc=(a,b)=>({lat:()=>a,lng:()=>b});
function geo(req,cb){const q=JSON.stringify(req||{}).toLowerCase();const air=q.includes('aero')||q.includes('pid2');
const res=[{formatted_address:air?'Aeropuerto JMC, Rionegro, Colombia':'El Poblado, Medellin, Colombia',place_id:air?'pid2':'pid1',types:['locality','political'],address_components:[{long_name:'Colombia',short_name:'CO',types:['country','political']},{long_name:'Medellin',short_name:'Medellin',types:['locality','political']}],geometry:{location:loc(air?6.17:6.2,air?-75.42:-75.57)}}];
if(cb){cb(res,'OK');return}return Promise.resolve({results:res})}
window.google={maps:{LatLng:function(a,b){this.lat=()=>a;this.lng=()=>b},places:{AutocompleteSessionToken:function(){},AutocompleteService:function(){this.getPlacePredictions=function(r,cb){const q=String(r.input||'').toLowerCase();const air=q.startsWith('aer');cb([{place_id:air?'pid2':'pid1',description:air?'Aeropuerto JMC, Rionegro, Colombia':'El Poblado, Medellin, Colombia',types:['locality','political'],structured_formatting:{main_text:air?'Aeropuerto JMC':'El Poblado',secondary_text:air?'Rionegro, Colombia':'Medellin, Colombia'},terms:[{value:air?'Aeropuerto JMC':'El Poblado'}],matched_substrings:[]}],'OK')}}},TravelMode:{DRIVING:'DRIVING'},Geocoder:function(){this.geocode=geo},
DirectionsService:function(){this.route=function(rq){const o=rq.origin||{};const la=typeof o.lat==='function'?o.lat():o.lat;const rev=Math.abs(la-6.17)<0.01;(window.__dirLog=window.__dirLog||[]).push({rev:rev,t:(rq.drivingOptions&&rq.drivingOptions.departureTime||new Date()).toISOString()});const m=window.__dirMode||'ok';if(m==='hang'||(m==='hangOut'&&!rev))return new Promise(function(){});if(m==='manual'){return new Promise(function(res){(window.__pend=window.__pend||[]).push({rev:rev,res:res})})}if(m==='hangRev'&&rev)return new Promise(function(){});const nd=(m==='noDurOut'&&!rev)||(m==='noDurRev'&&rev),zd=(m==='zeroDurOut'&&!rev)||(m==='zeroDurRev'&&rev);if(nd)return Promise.resolve({routes:[{legs:[{distance:{value:8000}}]}]});if(zd)return Promise.resolve({routes:[{legs:[{distance:{value:8000},duration:{value:0},duration_in_traffic:{value:0}}]}]});if(m==='zero'||(m==='zeroRev'&&rev)){const e=new Error('ZERO_RESULTS');e.code='ZERO_RESULTS';return Promise.reject(e)}if(m==='fail'&&rev){return Promise.reject(new Error('boom'))}return Promise.resolve({routes:[{legs:[{distance:{value:17700},duration:{value:1440},duration_in_traffic:{value:1500}}]}]})}},
DirectionsRenderer:function(){this.setDirections=function(){}},Map:function(){}}};if(window.__owlGmapsReady)window.__owlGmapsReady()})();"""
def serve(route,req):
    p=re.sub(r'^https://app\.oneworldlabs\.ai','',req.url).split('?')[0]
    fp=ROOT+p
    if os.environ.get('OLD') and os.path.basename(p) in ('index-WguBc3sX.js','app-version.json'): fp='/tmp/rf5oldf/'+os.path.basename(p)
    if p=='/' or not os.path.isfile(fp): fp=ROOT+'/index.html'
    ct=mimetypes.guess_type(fp)[0] or 'text/html'
    route.fulfill(status=200,body=open(fp,'rb').read(),headers={'content-type':ct,'cache-control':'no-store'})
def mk(p,lang,dark,w=390,h=844):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,color_scheme='dark' if dark else 'light',locale='en-US' if lang=='en' else 'es-CO')
    GG={"pu":{"l":"Poblado, Medellin","g":{"id":"p1","scope":ME,"country":"CO","lat":6.2,"lng":-75.57,"cont":"SA"}},"st":[],"dr":{"l":"Aeropuerto JMC","g":{"id":"p2","scope":ME,"country":"CO","lat":6.17,"lng":-75.42,"cont":"SA"}}}
    draft=lambda extra:{"since":int(time.time()*1000)+0,"pu":"Poblado, Medellin","st":[],"dr":"Aeropuerto JMC","dt":"2026-12-19","tm":"08:00","rt":False,"no":"","md":"offer","of":None,"dc":"COP","ck":"regular","lx":False,"ak":{},"gg":GG,**extra}
    ctx._draft=draft
    init="try{localStorage.setItem(%s,%s);for(const k of ['ow-lang','ow.lang','lang','onesocial-lang'])localStorage.setItem(k,%s);localStorage.setItem('oneworld-theme-chosen','1');for(const k of ['oneworld-theme','ow-theme','theme','vite-ui-theme'])localStorage.setItem(k,%s)}catch(e){}"%(json.dumps(KEY),json.dumps(json.dumps(SESSION)),json.dumps(lang),json.dumps('dark' if dark else 'light'))
    ctx.add_init_script(init)
    if os.environ.get('DIRMODE0'): ctx.add_init_script("window.__dirMode=%s"%json.dumps(os.environ['DIRMODE0']))
    sd=os.environ.get('SEED')
    if sd: ctx.add_init_script("try{if(!sessionStorage.getItem('__seeded')){sessionStorage.setItem('__seeded','1');sessionStorage.setItem('ow_ride_draft_'+%s,%s)}}catch(e){}"%(json.dumps(ME),json.dumps(sd.replace('__NOW__',str(int(time.time()*1000))))))
    return b,ctx
def wire(ctx,world):
    ctx.route("https://auth.oneworldlabs.ai/**",handler(world))
    def veh(r,q):
        if q.method=="OPTIONS": return r.fulfill(status=204,headers={**CORS,"access-control-allow-headers":"*","access-control-allow-methods":"*"})
        rows=[{"driver_id":D1,"confirmed_class":"small_suv","suggested_class":"small_suv","is_luxury":False},{"driver_id":D2,"confirmed_class":"regular","suggested_class":"regular","is_luxury":False}]
        single="pgrst.object" in q.headers.get("accept","")
        r.fulfill(status=200,content_type="application/json",headers=CORS,body=json.dumps(rows))
    ctx.route(re.compile(r".*/rest/v1/rpc/ride_driver_classes.*"),veh)
    def pm(r,q):
        if q.method=="OPTIONS": return r.fulfill(status=204,headers={**CORS,"access-control-allow-headers":"*","access-control-allow-methods":"*"})
        r.fulfill(status=200,content_type="application/json",headers=CORS,body=json.dumps([{"id":"pm1","brand":"visa","last4":"4242","alias":None,"handle":None,"method_type":"card","is_primary":True}]))
    ctx.route(re.compile(r".*/rest/v1/payment_methods.*"),pm)
    ctx.route(re.compile(r"https://app\.oneworldlabs\.ai/.*"),serve)
    ctx.route("**/maps.googleapis.com/**",lambda r,q:r.fulfill(status=200,content_type='application/javascript',body=MAPS))
    for pat in ["**/*.stripe.com/**","**/challenges.cloudflare.com/**","**/googletagmanager.com/**","**/google-analytics.com/**"]:
        ctx.route(pat,lambda r,q:r.abort())
def pick(pg,label,text,sugg):
    inp=pg.locator("input[aria-label='%s']"%label).first
    inp.click();inp.fill(text);pg.wait_for_timeout(900)
    pg.get_by_text(sugg).first.click();pg.wait_for_timeout(900)
def open_req(ctx,extra=None,lang='en'):
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto("https://app.oneworldlabs.ai/rides/request?to=%s"%D1,wait_until="networkidle");pg.wait_for_timeout(2000)
    P,Dd=("Pickup","Drop-off") if lang=='en' else ("Recogida","Destino")
    pick(pg,P,"Pobl","El Poblado");pick(pg,Dd,"Aero","Aeropuerto JMC")
    return pg,errs
