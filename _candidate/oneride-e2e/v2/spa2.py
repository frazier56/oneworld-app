import http.server,os,mimetypes,subprocess,sys
R='/tmp/relob'; MODE=sys.argv[1]; PORT=int(sys.argv[2]); REF='37a20e113'
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.split('?')[0].lstrip('/')
        if MODE=='old':
            d=subprocess.run(['git','cat-file','blob',REF+':'+p],cwd=R,capture_output=True).stdout if p else b''
            if not d: d=subprocess.run(['git','cat-file','blob',REF+':index.html'],cwd=R,capture_output=True).stdout; p='index.html'
        else:
            f=os.path.join(R,p)
            if not os.path.isfile(f): f=os.path.join(R,'index.html')
            d=open(f,'rb').read(); p=f
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'text/html');self.end_headers();self.wfile.write(d)
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
