import json,time,base64
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
now=int(time.time())
uid="11111111-1111-1111-1111-111111111111"
jwt=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":uid,"aud":"authenticated","role":"authenticated","exp":now+86400,"email":"atk@example.com"})+".sig"
user={"id":uid,"aud":"authenticated","role":"authenticated","email":"atk@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
sess={"access_token":jwt,"refresh_token":"r","expires_in":86400,"expires_at":now+86400,"token_type":"bearer","user":user}
reqs=[]
def handler(route):
    u=route.request.url
    reqs.append(route.request.method+" "+u[:200]+" "+(route.request.post_data or "")[:300])
    h={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","content-type":"application/json"}
    if route.request.method=="OPTIONS": return route.fulfill(status=204,headers=h)
    if "/auth/v1/user" in u: return route.fulfill(status=200,headers=h,body=json.dumps(user))
    acc=route.request.headers.get("accept","")
    if "my_onboarding_status" in u: return route.fulfill(status=200,headers=h,body=json.dumps([{"is_required":False,"is_complete":True,"full_name":"Atk Tester"}]))
    if "one_world_products" in u: return route.fulfill(status=200,headers=h,body=json.dumps([{"product":"oneride"}]))
    if "/rest/v1/profiles" in u and "vnd.pgrst.object" in acc: return route.fulfill(status=200,headers=h,body=json.dumps({"id":uid,"full_name":"Atk Tester","photo_url":None,"job_title":None,"signup_app":"oneride"}))
    if "/rest/v1/rpc/" in u: return route.fulfill(status=200,headers=h,body="null")
    if "vnd.pgrst.object" in acc: return route.fulfill(status=200,headers=h,body="null")
    return route.fulfill(status=200,headers=h,body="[]")
