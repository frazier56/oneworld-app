import http.server,socketserver,threading,os,json,sys
from playwright.sync_api import sync_playwright
R="/tmp/relob";O="/tmp/ps1/repo"
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        p=path.split("?")[0]
        if p in ("/index-WguBc3sX.js","/app-version.json"): return O+p
        return R+p
    def do_GET(self):
        p=self.path.split("?")[0]
        if not os.path.isfile(self.translate_path(p)): self.path="/index.html"
        return super().do_GET()
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(("127.0.0.1",8897),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for loc,dark in (("en-US",False),("es-CO",True)):
        for path in ("/","/rides","/uat"):
            ctx=b.new_context(viewport={"width":390,"height":800},locale=loc,color_scheme="dark" if dark else "light",is_mobile=True)
            def handler(route):
                u=route.request.url
                route.fulfill(status=200,content_type="application/json",body="[]" if "/rest/" in u else "{}")
            ctx.route("**/auth.oneworldlabs.ai/**",handler);ctx.route("**/*.supabase.co/**",handler)
            pg=ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:160]))
            pg.goto("http://127.0.0.1:8897"+path,wait_until="networkidle");pg.wait_for_timeout(1500)
            txt=pg.inner_text("body")[:80].replace("\n"," ")
            ver=pg.evaluate("fetch('/app-version.json?cb='+Math.random()).then(r=>r.json()).then(j=>j.buildId)")
            ov=pg.evaluate("document.documentElement.scrollWidth>window.innerWidth")
            res.append((loc,path,"errs=%s"%errs,"ver="+ver,"overflow=%s"%ov,txt))
            ctx.close()
    b.close()
for r in res: print(*r)
bad=[r for r in res if r[2]!="errs=[]" or "photoshrink1" not in r[3]]
print("SMOKE_FAIL" if bad else "SMOKE_OK")
sys.exit(1 if bad else 0)
