import http.server,mimetypes,sys,os
R=sys.argv[1]; PORT=int(sys.argv[2])
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/')
        f=os.path.join(R,p)
        if not p or not os.path.isfile(f): f=os.path.join(R,'index.html'); p='index.html'
        d=open(f,'rb').read()
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'text/html');self.end_headers();self.wfile.write(d)
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
