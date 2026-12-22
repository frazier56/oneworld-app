from playwright.sync_api import sync_playwright
import time, json as J, datetime, sys, base64, re
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'}
RID='11111111-1111-4111-8111-111111111111'; MIG='7e570001-0000-4000-8000-000000000006'; ANN='7e570001-0000-4000-8000-000000000005'
def until(): return (datetime.datetime.utcnow()+datetime.timedelta(seconds=90)).strftime('%Y-%m-%dT%H:%M:%S+00:00')
ROWS=[('large_suv',6.2135,-75.5705,'Negro',294,False,7,'Miguel','Toyota','4Runner',2022),('small_suv',6.2065,-75.5665,'Plata',114,False,4,'Anna','Renault','Duster',2023),('van',6.2185,-75.5625,'Blanco',12,True,8,'Jennifer','Mercedes-Benz','V-Class',2023),('comfort',6.2030,-75.5745,'Beige',185,False,4,'Juan','BYD','Seal',2024)]
def ref(i): return '00000000-0000-4000-8000-00000000000%d'%i
STATE={'online':True,'calls':[]}
def b64(o): return base64.urlsafe_b64encode(J.dumps(o).encode()).decode().rstrip('=')
exp=int(time.time())+86400
JWT=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':RID,'role':'authenticated','aud':'authenticated','exp':exp,'email':'rider@example.test'})+'.x'
USER={'id':RID,'aud':'authenticated','role':'authenticated','email':'rider@example.test','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
SESSION={'access_token':JWT,'token_type':'bearer','expires_in':86400,'expires_at':exp,'refresh_token':'r','user':USER}
def card(i):
    r=ROWS[i]; return [{'full_name':r[7],'photo_url':None,'onescore':80,'rating_avg':5.0,'rating_count':3,'on_app_years':0,'on_app_months':1,'year':r[10],'make':r[8],'model':r[9],'colour':r[3],'public_photo_path':None,'media_ref':None,'shows_until':until(),'driving_since':None,'rides_completed':0,'vehicle_verified':True}]
def handle(route):
    q=route.request; u=q.url
    if q.method=='OPTIONS': route.fulfill(status=204,headers=H); return
    body=None
    m=re.search(r'/rpc/([a-z_0-9]+)',u)
    post={}
    try: post=J.loads(q.post_data or '{}')
    except Exception: pass
    if m:
        n=m.group(1); STATE['calls'].append(n)
        if n=='ride_driver_map_nearby': body=[{'ref':ref(i),'cell_lat':r[1],'cell_lng':r[2],'vehicle_class':r[0],'shows_until':until()} for i,r in enumerate(ROWS)]
        elif n=='ride_driver_map_seats': body=[{'ref':ref(i),'passenger_seats':r[6]} for i,r in enumerate(ROWS)]
        elif n=='ride_driver_map_looks': body=[{'ref':ref(i),'colour':r[3],'heading_deg':r[4],'is_luxury':r[5]} for i,r in enumerate(ROWS)]
        elif n in('ride_driver_map_card','ride_driver_map_profile'): body=card(int(str(post.get('p_ref','0'))[-1]))
        elif n=='ride_driver_map_photos': body=[]
        elif n=='ride_driver_map_pick': body=[MIG,ANN][int(str(post.get('p_ref','0'))[-1])] if STATE['online'] and int(str(post.get('p_ref','0'))[-1])<2 else None
        elif n=='ride_public_drivers': body=[{'driver_id':MIG,'full_name':'Miguel','photo_url':None,'score':80,'year':2022,'make':'Toyota','model':'4Runner','colour':'Negro','verified':True,'public_service':False,'ride_rating':5.0,'ride_reviews':3},{'driver_id':ANN,'full_name':'Anna','photo_url':None,'score':77,'year':2023,'make':'Renault','model':'Duster','colour':'Plata','verified':True,'public_service':False,'ride_rating':None,'ride_reviews':0},{'driver_id':'22f15c21-2d4d-4d54-bea4-dfe546b22e7e','full_name':'Offline Person','photo_url':None,'score':50,'year':2015,'make':'Toyota','model':'4Runner','colour':'Blanco','verified':False,'public_service':False,'ride_rating':None,'ride_reviews':0}]
        elif n=='ride_driver_classes': body=[{'driver_id':MIG,'confirmed_class':'large_suv','suggested_class':None,'is_luxury':False},{'driver_id':ANN,'confirmed_class':'small_suv','suggested_class':None,'is_luxury':False}]
        elif n=='ride_driver_seats': body=[{'driver_id':MIG,'passenger_seats':7},{'driver_id':ANN,'passenger_seats':None}]
        elif n=='ride_presence_touch': body={'online':False,'auto_off_at':'2026-12-21T04:00:00Z','auto_off_reason':'idle'}
        elif n=='my_onboarding_status': body=[{'is_required':False,'is_complete':True,'full_name':'Rider Test','location':'Medellín'}]
        else: body=None
    elif '/auth/v1/user' in u: body=USER
    elif '/auth/v1/token' in u: body=SESSION
    elif '/rest/v1/ride_driver_presence' in u:
        if 'auto_off_at' in u: body={'city':'Medellín','online':False,'away_until':None,'auto_off_at':'2026-12-21T04:00:00Z'}
        else: body=[{'driver_id':MIG,'city':'Medellín','online':STATE['online'],'away_until':None},{'driver_id':ANN,'city':'Medellín','online':True,'away_until':None}]
    elif '/rest/v1/ride_vehicles' in u and 'owner_id=eq.' in u: body={'id':'v1','year':2020,'make':'Toyota','model':'RAV4','colour':'Black','plate':'ABC123','verified_at':None,'service_type':'private','operation_card':None,'vehicle_class':'small_suv','suggested_class':None,'is_luxury':False,'ac_confirmed_at':None} if STATE.get('driver') else None
    elif '/rest/v1/' in u: body=[] if 'application/vnd.pgrst.object' not in (q.headers.get('accept') or '') else None
    elif '/functions/v1/' in u: body={}
    else: body={}
    route.fulfill(status=200,headers={**H,'content-range':'0-0/*'},content_type='application/json',body=J.dumps(body))
