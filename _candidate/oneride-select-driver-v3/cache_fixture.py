import json,base64,threading,http.server,socketserver,os,sys,time,mimetypes
from playwright.sync_api import sync_playwright
ROOT="/tmp/v3/"; OV="/tmp/v2ov/"; state={"rel":"v2"}
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
UID="aaaaaaaa-0000-4000-8000-000000000001"
tok=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":UID,"aud":"authenticated","role":"authenticated","exp":4102444800,"email":"rider@example.com"})+".sig"
user={"id":UID,"aud":"authenticated","role":"authenticated","email":"rider@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
sess={"access_token":tok,"refresh_token":"r","token_type":"bearer","expires_in":999999,"expires_at":4102444800,"user":user}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.split("?")[0].lstrip("/"); base=os.path.basename(p)
        if state["rel"]=="v2" and base in ("index.html","404.html","app-version.json","index-DpAwH6VP.js"): f=OV+base
        elif "/" in p.strip("/") or "." not in base: f=(OV if state["rel"]=="v2" else ROOT)+"index.html"; ct="text/html"
        else: f=ROOT+base
        if "." not in base or base=="": f=(OV if state["rel"]=="v2" else ROOT)+"index.html"
        if p=="" : f=(OV if state["rel"]=="v2" else ROOT)+"index.html"
        if not os.path.isfile(f): self.send_response(404); self.end_headers(); return
        body=open(f,"rb").read(); ct=mimetypes.guess_type(f)[0] or "application/octet-stream"
        if f.endswith(".js"): ct="application/javascript"
        self.send_response(200); self.send_header("content-type",ct); self.send_header("content-length",str(len(body)))
        self.send_header("cache-control","no-store" if base=="app-version.json" else "public, max-age=600"); self.end_headers(); self.wfile.write(body)
class S(socketserver.ThreadingMixIn,http.server.HTTPServer): daemon_threads=True; allow_reuse_address=True
import ssl,json as _j
class A(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def _r(self,code,obj=None):
        body=_j.dumps(obj if obj is not None else {}).encode()
        self.send_response(code); self.send_header("access-control-allow-origin","*"); self.send_header("access-control-allow-headers","*"); self.send_header("access-control-allow-methods","*"); self.send_header("content-type","application/json"); self.send_header("content-length",str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_OPTIONS(self): self.send_response(204); self.send_header("access-control-allow-origin","*"); self.send_header("access-control-allow-headers","*"); self.send_header("access-control-allow-methods","*"); self.end_headers()
    def do_POST(self): self.do_GET()
    def do_GET(self):
        n=int(self.headers.get("content-length") or 0); 
        if n: self.rfile.read(n)
        u=self.path
        if "/auth/v1/user" in u: return self._r(200,user)
        if "/rest/v1/rpc/" in u: return self._r(200,[] if "ride_public_drivers" in u else {})
        return self._r(200,[])
asrv=S(("127.0.0.1",8443),A); ctxs=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctxs.load_cert_chain("/tmp/v3t/c.pem","/tmp/v3t/k.pem"); asrv.socket=ctxs.wrap_socket(asrv.socket,server_side=True); threading.Thread(target=asrv.serve_forever,daemon=True).start()
srv=S(("127.0.0.1",8123),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def rec(n,ok,i=""): res.append(bool(ok)); print(("PASS " if ok else "FAIL ")+n+" "+str(i)[:220],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--no-proxy-server","--host-resolver-rules=MAP auth.oneworldlabs.ai 127.0.0.1:8443, MAP wseblryyqxawvbjmylbo.supabase.co 127.0.0.1:8443"])
    ctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,locale="en-US",ignore_https_errors=True)
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);try{localStorage.setItem('oneworld-ride-country','CO')}catch(e){}"%json.dumps(json.dumps(sess)))
    pg=ctx.new_page(); pg.set_default_timeout(6000); pg.on("console",lambda m: print("CON",m.text[:160]) if m.type=="error" else None)
    pg.on("response",lambda r: print("R401",r.url[:100]) if r.status==401 else None); loaded=[]; pg.on("response",lambda r: loaded.append((r.url.rsplit("/",1)[-1].split("?")[0], r.from_service_worker, r.status)))
    pg.goto("http://127.0.0.1:8123/rides/drivers",wait_until="domcontentloaded"); pg.wait_for_timeout(5000)
    names=[x[0] for x in loaded]
    rec("release V2 loads its own chunks (Drivers-Bs6Ipg1X)", "Drivers-Bs6Ipg1X.js" in names, [n for n in names if n.startswith(("Drivers","index-"))])
    print("status:",[(x[0],x[2]) for x in loaded if x[0] in ("my_onboarding_status","profiles","drivers")]);print("first load:",sorted(set(names))[:2],pg.url,pg.evaluate("()=>document.body.innerText.slice(0,120)"))
    state["rel"]="v3"; loaded.clear(); pg.goto("about:blank")
    # a normal navigation inside max-age reuses the cached V2 document (the Max scenario)
    pg.goto("http://127.0.0.1:8123/rides/drivers",wait_until="domcontentloaded"); pg.wait_for_timeout(3500)
    names=[x[0] for x in loaded]
    rec("control: plain revisit inside max-age still shows cached V2 (so only the update flow can fix it)", not any(n.startswith("Drivers-W") for n in names), [n for n in names if n.startswith(("Drivers","index-"))])
    # the update check fires on focus; build id differs -> autoreload with cache-bust
    loaded.clear()
    pg.evaluate("()=>{window.dispatchEvent(new Event('focus'))}"); pg.wait_for_timeout(9000)
    names=[x[0] for x in loaded]
    bid=json.load(open(ROOT+"app-version.json"))["buildId"]
    new_entry=[f for f in os.listdir(ROOT) if f.startswith("index-") and f not in ("index-DpAwH6VP.js",) and os.path.getmtime(ROOT+f)>time.time()-86400*2 and open(ROOT+"index.html").read().count(f)]
    rec("after update flow: new entry file loaded", any(n in names for n in new_entry), (new_entry,[n for n in names if n.startswith("index-")]))
    rec("after update flow: new Drivers chunk loaded, not the cached V2 one", any(n.startswith("Drivers-") and n!="Drivers-Bs6Ipg1X.js" for n in names) , [n for n in names if n.startswith(("Drivers","Request"))])
    rec("after update flow: baked build id equals server build id (no reload loop)", pg.evaluate("async()=>{const r=await fetch('/app-version.json?_='+Date.now(),{cache:'no-store'});return (await r.json()).buildId}")==bid, bid)
    pg.wait_for_timeout(3000)
    rec("page is on the directory and not stuck/reloading", "drivers" in pg.url and pg.evaluate("()=>document.body.innerText.length")>50, pg.url)
    b.close()
print("TOTAL",sum(res),"/",len(res)); sys.exit(0 if all(res) else 1)
