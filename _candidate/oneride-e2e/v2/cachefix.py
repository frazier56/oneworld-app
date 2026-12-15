import http.server,threading,subprocess,os,mimetypes,hashlib,time
from playwright.sync_api import sync_playwright
R='/tmp/relob'; mode={'m':'prod'}; log=[]
def blob(path):
    return subprocess.run(['git','cat-file','blob','origin/main:'+path],cwd=R,capture_output=True).stdout
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/') or 'index.html'
        if p.endswith('/'): p+='index.html'
        if mode['m']=='prod': d=blob(p)
        else:
            f=os.path.join(R,p)
            d=open(f,'rb').read() if os.path.isfile(f) else b''
        if not d:
            self.send_response(404);self.end_headers();return
        log.append((mode['m'],p))
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'text/html');self.send_header('Cache-Control','max-age=600');self.end_headers();self.wfile.write(d)
s=http.server.ThreadingHTTPServer(('127.0.0.1',8777),H);threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context();pg=c.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    pg.goto('http://127.0.0.1:8777/',wait_until='load');time.sleep(2)
    prod_scripts=pg.evaluate("[...document.scripts].map(s=>s.src)")
    n1=len(log);mode['m']='new'
    pg.reload(wait_until='load');time.sleep(3)
    new_scripts=pg.evaluate("[...document.scripts].map(s=>s.src)")
    new_reqs=[x[1] for x in log[n1:]]
    print('prod scripts',[x.split('/')[-1] for x in prod_scripts])
    print('new scripts',[x.split('/')[-1] for x in new_scripts])
    print('entry fetched from NEW server in new mode:', 'index-dnqbN6Aq.js' in new_reqs)
    # which entry module(s) ran: ensure old entry not loaded in new mode
    print('old entry requested in new mode:', 'index-DpAwH6VP.js' in new_reqs)
    print('chunks in new mode from new tree sample:',[r for r in new_reqs if r.endswith('.js')][:6])
    print('pageerrors',errs[:3])
    # build id seen by app
    print('app-version served new:', pg.evaluate("fetch('/app-version.json?x='+Math.random()).then(r=>r.text())"))
    b.close()
