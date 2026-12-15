import http.server,mimetypes,subprocess,sys
R='/tmp/relob'; REF=sys.argv[1]; PORT=int(sys.argv[2])
cache={}
def blob(p):
    k=REF+':'+p
    if k in cache: return cache[k]
    d=subprocess.run(['git','cat-file','blob',k],cwd=R,capture_output=True).stdout
    cache[k]=d; return d
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/')
        d=blob(p) if p else b''
        if not d: d=blob('index.html'); p='index.html'
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'text/html');self.end_headers();self.wfile.write(d)
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
