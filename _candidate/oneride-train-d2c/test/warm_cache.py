# Max's warm-cache scenario: a session loaded the live C4b build (assets cached 600 s, same origin), then the candidate is deployed.
# usage: python3 warm_cache.py <commit-ish>   (serves git blobs; prod = origin/main)
import http.server,threading,subprocess,mimetypes,sys,time,re,json
from playwright.sync_api import sync_playwright
R='/tmp/relob';CAND=sys.argv[1];mode={'m':'prod'};log=[]
def blob(ref,path):
    return subprocess.run(['git','cat-file','blob',ref+':'+path],cwd=R,capture_output=True).stdout
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/')
        ref='origin/main' if mode['m']=='prod' else CAND
        d=blob(ref,p) if p else b''
        ctype=mimetypes.guess_type(p)[0] or 'text/html'
        if not d and ('.' not in p.split('/')[-1]):
            d=blob(ref,'index.html');ctype='text/html'
        if not d:self.send_response(404);self.end_headers();return
        log.append((mode['m'],p))
        self.send_response(200);self.send_header('Content-Type',ctype)
        self.send_header('Cache-Control','no-cache' if p=='app-version.json' else 'max-age=600')
        self.end_headers();self.wfile.write(d)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8779),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
def hostinfo(pg):
    return pg.evaluate("""async()=>{const sh=await (await fetch('/index-DpAwH6VP.js',{cache:'force-cache'})).text();const m=/index-[A-Za-z0-9_-]+\\.js/.exec(sh);const h=m?m[0]:null;let id=null;if(h){const t=await (await fetch('/'+h,{cache:'force-cache'})).text();const x=/u2="([^"]+)"/.exec(t);id=x&&x[1]}return {shim:sh.slice(0,60),host:h,id}}""")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':780})
    c.route('**/auth.oneworldlabs.ai/**',lambda rt:rt.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body='{}'))
    pg=c.new_page();errs=[];nav=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:100]));pg.on('framenavigated',lambda f:nav.append(f.url.split('8779')[-1][:40]) if f==pg.main_frame else None)
    pg.goto('http://127.0.0.1:8779/',wait_until='load');time.sleep(3)
    before=hostinfo(pg)
    # the new build is deployed (same URL space, cached copies still fresh for 600 s)
    mode['m']='cand'
    pg.evaluate("window.dispatchEvent(new Event('focus'))");time.sleep(7)
    # ordinary Update: click the banner if one is showing
    btn=pg.query_selector('[data-ow-nudge="update"] button')
    clicked=False
    if btn:
        try:btn.click();clicked=True
        except Exception as ex:pass
        time.sleep(7)
    pg.evaluate("window.dispatchEvent(new Event('focus'))");time.sleep(7)
    after=hostinfo(pg);banner=pg.query_selector('[data-ow-nudge="update"]') is not None
    n_nav=len([u for u in nav if '_v=' in u])
    print(json.dumps({'cand':CAND[:8],'before':before,'after':after,'bannerStillShowing':banner,'bannerClicked':clicked,'reloads':n_nav,'errs':errs[:3]}))
    ok=(after['id']and after['id'].endswith(sys.argv[2]) if len(sys.argv)>2 else None)
    print('RESULT','PASS' if ok and not banner else 'FAIL')
    b.close()
