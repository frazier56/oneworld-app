import json,re,subprocess,mimetypes,sys,os,time
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','carflow10'))
import importlib.util as _u
_sp=_u.spec_from_file_location("cf10lib",os.path.join(os.path.dirname(__file__),"..","carflow10","lib.py")); L=_u.module_from_spec(_sp); _sp.loader.exec_module(L)
SA,SB,UA,UB,KEY=L.SA,L.SB,L.UA,L.UB,L.KEY
from playwright.sync_api import sync_playwright
REPO=os.environ.get('PD_REPO','/home/claude/pd2/app')
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
LAT,LNG=6.2442,-75.5812
class P(L.Env):
    """Serves one git revision straight from the object store (no checkout). Mocks the pick-driver RPCs."""
    def __init__(s,rev,lang='en',dark=False,w=390,flag=True,uid=None):
        super().__init__('',lang,dark,w); s.rev=rev; s.flag=flag; s.cache={}
        s.calls=[]; s.nearby=lambda b:[]; s.card=lambda b:{}; s.lease_n=0
        s.beat_reply=lambda b:{"ok":True,"shows_until":None}; s.start_reply=lambda b:{"ok":True,"lease_id":"L%d"%s.lease_n,"seq":0}
        s.stop_fail=False; s.create_reply=lambda b:{"ok":True,"request_id":"REQ1","replayed":False}
        s.create_raise=None; s.hold={}; s.held=[]; s.reqs=[]; s.drivers=[]
        s.geo=True; s.fake=False; s.country=('CO','Colombia'); s.skew=0; s.host_rev=None
    def blob(s,u):
        if u in s.cache: return s.cache[u]
        rv=s.host_rev if (s.host_rev and u in ('index-WguBc3sX.js','app-version.json')) else s.rev
        try:
            d=subprocess.run(['git','-C',REPO,'cat-file','blob','%s:%s'%(rv,u)],capture_output=True,check=True).stdout
        except Exception: d=None
        s.cache[u]=d; return d
    def local(s,route):
        u=re.sub(r'^https?://[^/]+','',route.request.url).split('?')[0]
        p=u.lstrip('/'); d=s.blob(p) if p and not u.endswith('/') else None
        if d is None: p='index.html'; d=s.blob(p)
        route.fulfill(status=200,body=d,content_type=mimetypes.guess_type(p)[0] or 'text/html',headers={'cache-control':'no-store'})
    def js(s,route,o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
    def sup(s,route):
        u=route.request.url; m=route.request.method
        if '/rest/v1/payment_methods' in u and m=='GET': return s.js(route,[{"id":"pm1","brand":"visa","last4":"4242","alias":None,"handle":None,"method_type":"card","is_primary":True}])
        mm=re.search(r'/rest/v1/rpc/([a-z_0-9]+)',u)
        if mm and m=='POST':
            n=mm.group(1); b=json.loads(route.request.post_data or '{}')
            if n.startswith('ride_driver_map_') or n=='ride_request_create_preferred' or n=='ride_request_create':
                s.calls.append((n,b,time.time()))
                if n in s.hold:
                    s.held.append((n,b,route)); return
                return s.answer(route,n,b)
            if n=='ride_public_drivers': return s.js(route,s.drivers)
        return super().sup(route)
    def answer(s,route,n,b):
        try:
            if n=='ride_driver_map_nearby': r=s.nearby(b)
            elif n=='ride_driver_map_card': r=s.card(b)
            elif n=='ride_driver_map_lease_start': s.lease_n+=1; r=s.start_reply(b)
            elif n=='ride_driver_map_beat': r=s.beat_reply(b)
            elif n=='ride_driver_map_stop':
                if s.stop_fail: return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
                r={"ok":True}
            elif n=='ride_driver_map_consent_set': r={"ok":True}
            elif n=='ride_request_create_preferred':
                if s.create_raise=='503': return route.fulfill(status=503,content_type='application/json',headers=H,body='{"message":"down"}')
                r=s.create_reply(b)
            elif n=='ride_request_create': r="REQ-ANY"
            else: r=None
        except Exception as e:
            return route.fulfill(status=500,content_type='application/json',headers=H,body=json.dumps({"message":str(e)}))
        if isinstance(r,dict) and r.get('__err'):
            return route.fulfill(status=r.get('st',400),content_type='application/json',headers=H,body=json.dumps({"code":r['__err'],"message":"x"}))
        return s.js(route,[r] if isinstance(r,dict) else r)
    def release(s,name=None):
        k=[h for h in s.held if name is None or h[0]==name]
        for h in k:
            s.held.remove(h); s.answer(h[2],h[0],h[1])
        s.pg.wait_for_timeout(300)
    def clock(s):
        s.pg.clock.install(); s.pg.wait_for_timeout(300)
    def run(s,ms): s.pg.clock.run_for(ms); s.skew+=ms; s.pg.wait_for_timeout(300)
    def now(s): return time.time()*1000+s.skew
    def iso(s,delta_ms): return time.strftime('%Y-%m-%dT%H:%M:%S',time.gmtime((s.now()+delta_ms)/1000))+'.%03dZ'%(int(s.now()+delta_ms)%1000)
    def cnt(s,name): return len([c for c in s.calls if c[0]==name])
    def start(s,pw,page='/rides',acct=SA,perm='granted',clock=True,geo=True):
        s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':900},geolocation={'latitude':LAT,'longitude':LNG,'accuracy':20},permissions=['geolocation'] if geo else [])
        s.pg=s.ctx.new_page()
        s.pg.on('pageerror',lambda e:s.errs.append(str(e)))
        s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
        s.pg.route(re.compile(r'https://maps\.googleapis\.com/.*'),lambda r:r.fulfill(status=200,content_type='application/javascript',body=GMAPS.replace("'CO'","'%s'"%s.country[0]).replace('Colombia',s.country[1])))
        s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl)(?!maps\.googleapis).*'),lambda r:r.abort())
        s.pg.route('http://localhost:8765/**',s.local)
        fl=("localStorage.setItem('ow-pdm-preview','1');" if s.flag else "")
        if s.fake: s.pg.add_init_script(FAKEGEO)
        s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s);%s}"%(json.dumps(KEY),json.dumps(json.dumps(acct)),json.dumps(s.lang),json.dumps('dark' if s.dark else 'light'),json.dumps(s.lang),fl))
        s.pg.goto('http://localhost:8765'+page); s.pg.wait_for_timeout(4500)

GMAPS = r"""
(function(){
 function LL(a,b){this._a=a;this._b=b;this.lat=function(){return a};this.lng=function(){return b}}
 var comps=[{long_name:'Colombia',short_name:'CO',types:['country']},{long_name:'Antioquia',short_name:'Antioquia',types:['administrative_area_level_1']},{long_name:'Medellín',short_name:'Medellín',types:['locality']},{long_name:'El Poblado',short_name:'El Poblado',types:['sublocality_level_1']}];
 function res(lat,lng,label){return {address_components:comps,types:['street_address'],formatted_address:label||'Calle 10 #43, Medellín, Colombia',geometry:{location:new LL(lat,lng)},place_id:'pid'}}
 var P={'pA':['Carrera 43A #10, Medellín',6.2100,-75.5700],'pB':['Aeropuerto Olaya Herrera, Medellín',6.2200,-75.5900]};
 window.__gm={geocodes:0,preds:0};
 function Geo(){this.geocode=function(req,cb){window.__gm.geocodes++;
   if(!cb){return new Promise(function(ok){var x=function(r,st){ok({results:r,status:st})};var G=new Geo();G.geocode(req,x)})}
   setTimeout(function(){
     if(req.placeId){var p=P[req.placeId]||P.pA;return cb([res(p[1],p[2],p[0])],'OK')}
     if(req.location){return cb([res(req.location.lat,req.location.lng,'Mi ubicación, Medellín')],'OK')}
     var t=String(req.address||'').toLowerCase();var k=t.indexOf('aero')>=0?'pB':'pA';var p=P[k];cb([res(p[1],p[2],p[0])],'OK')},0)}}
 function AS(){this.getPlacePredictions=function(req,cb){window.__gm.preds++;if(!cb){var self=this;return new Promise(function(ok){self.getPlacePredictions(req,function(a,b){ok({predictions:a,status:b})})})}setTimeout(function(){cb([
   {place_id:'pA',description:'Carrera 43A #10, Medellín, Colombia',structured_formatting:{main_text:'Carrera 43A #10',secondary_text:'Medellín, Colombia'},types:['route','geocode'],distance_meters:900},
   {place_id:'pB',description:'Aeropuerto Olaya Herrera, Medellín, Colombia',structured_formatting:{main_text:'Aeropuerto Olaya Herrera',secondary_text:'Medellín, Colombia'},types:['establishment','airport'],distance_meters:1500}],'OK')},0)}}
 window.google={maps:{LatLng:LL,Geocoder:Geo,places:{AutocompleteService:AS,AutocompleteSessionToken:function(){},PlacesServiceStatus:{OK:'OK'}},importLibrary:function(){return Promise.resolve({})}}};
 setTimeout(function(){if(window.__owlGmapsReady)window.__owlGmapsReady()},0);
})();
"""
_old_start=P.start
def _start(s,pw,page='/rides',acct=SA,perm='granted',clock=True,geo=True):
    _old_start(s,pw,page,acct,perm,clock,geo)
P.start=_start

def seed_sel(e,ref="11111111-aaaa-4aaa-8aaa-111111111111",ms=80000,name="Maria",cls="regular",uid=UA):
    sel={"u":uid,"ref":ref,"until":int(e.pg.evaluate("Date.now()"))+ms,"name":name,"cls":cls,"lux":False}
    e.pg.evaluate("([k,v])=>{sessionStorage.setItem(k,v);window.dispatchEvent(new Event('ow-pdm-sel'))}",["ow-pdm-sel:"+uid,json.dumps(sel)]); return sel
def pick(e,label,text,has):
    i=e.pg.locator('input[aria-label="%s"]'%label).first
    i.click(); i.fill(text); e.pg.wait_for_timeout(1800)
    e.pg.locator('[role=option]',has_text=has).first.evaluate('x=>x.click()'); e.pg.wait_for_timeout(900)
def fill(e,pu='Carrera 43',dr='Aeropuerto',note=None):
    pu_lab,dr_lab=('Pickup','Drop-off') if e.lang=='en' else ('Recogida','Destino')
    pick(e,pu_lab,pu,'Carrera'); pick(e,dr_lab,dr,'Aeropuerto')
    if note:
        e.pg.locator('[data-ow=ride-notes-toggle]').first.evaluate('x=>x.click()'); e.pg.wait_for_timeout(300)
        e.pg.locator('textarea').first.fill(note)

FAKEGEO = r"""
(function(){var G=window.__geo={cur:{lat:6.2442,lng:-75.5812,acc:20,ts:null},denied:false,watchers:new Map(),n:0,cleared:0,gcp:[],watchCalls:0};
function pos(c){return {coords:{latitude:c.lat,longitude:c.lng,accuracy:c.acc,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:c.ts||Date.now()}}
var geo={getCurrentPosition:function(ok,err,o){G.gcp.push(o||{});setTimeout(function(){if(G.denied){err&&err({code:1,message:'denied'})}else ok(pos(G.cur))},0)},
 watchPosition:function(ok,err,o){var id=++G.n;G.watchCalls++;G.watchers.set(id,{ok:ok,err:err});setTimeout(function(){if(G.watchers.has(id)){if(G.denied){err&&err({code:1})}else ok(pos(G.cur))}},0);return id},
 clearWatch:function(id){if(G.watchers.delete(id))G.cleared++}};
Object.defineProperty(navigator,'geolocation',{value:geo,configurable:true});
G.emit=function(c){Object.assign(G.cur,c||{});G.watchers.forEach(function(w){w.ok(pos(G.cur))})};
G.fail=function(code){G.watchers.forEach(function(w){w.err&&w.err({code:code})})};
})();
"""
