# Serves a built site dir; missing production files come from origin/main of the given repo. Usage: python3 srv9.py <port> <site dir> <repo>
import http.server,socketserver,os,subprocess,sys,mimetypes
PORT=int(sys.argv[1]); SITE=sys.argv[2]; REPO=sys.argv[3]; CACHE={}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/'); f=os.path.join(SITE,p)
        if p and os.path.isfile(f): data=open(f,'rb').read()
        elif p and '.' in os.path.basename(p):
            if p not in CACHE:
                r=subprocess.run(['git','-C',REPO,'show','origin/main:'+p],capture_output=True); CACHE[p]=r.stdout if r.returncode==0 else None
            data=CACHE[p]
        else: data=None
        if data is None:
            if p and '.' in os.path.basename(p): self.send_response(404); self.end_headers(); return
            data=subprocess.run(['git','-C',REPO,'show','origin/main:index.html'],capture_output=True).stdout; p='index.html'
        ct=mimetypes.guess_type(p)[0] or 'text/html'
        if p.endswith('.js'): ct='text/javascript'
        self.send_response(200); self.send_header('content-type',ct); self.send_header('content-length',str(len(data))); self.end_headers(); self.wfile.write(data)
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',PORT),H).serve_forever()
