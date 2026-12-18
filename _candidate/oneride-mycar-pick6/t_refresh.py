import os,sys,threading,http.server,socketserver,time
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('ROOT','/tmp/pick6')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        if not os.path.isfile(ROOT+s.path.split('?')[0]): s.path='/index.html'
        super().do_GET()
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
base="http://127.0.0.1:%d"%srv.server_address[1]
R=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True)
    ctx.route("**/*.stripe.com/**",lambda r,q:r.abort());ctx.route("**/supabase.co/**",lambda r,q:r.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body="[]"))
    pg=ctx.new_page();navs=[0]
    pg.on('framenavigated',lambda f:navs.__setitem__(0,navs[0]+1) if f==pg.main_frame else None)
    pg.goto(base+"/",wait_until="networkidle");pg.wait_for_timeout(4000)
    n0=navs[0]; R.append(("cold load settles (main-frame navs)",n0<=2,n0))
    for ev in ["focus","pageshow","visibilitychange"]:
        pg.evaluate("e=>{window.dispatchEvent(new Event(e));document.dispatchEvent(new Event(e))}",ev);pg.wait_for_timeout(2500)
    R.append(("no extra nav on focus/pageshow/visibility",navs[0]==n0,navs[0]-n0))
    v=pg.evaluate("fetch('/app-version.json?'+Date.now()).then(r=>r.json())");h=open(ROOT+'/index-WguBc3sX.js').read()
    R.append(("host u2 == manifest id",'u2="%s"'%v['buildId'] in h,v['buildId']))
    # warm: pretend the page holds an OLD id; one reload then settles
    b.close()
for r in R: print("PASS" if r[1] else "FAIL",*r[:1],r[2])
print("TOTAL",len(R),"FAILED",sum(1 for r in R if not r[1]))
