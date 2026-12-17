import http.server,os,sys
roots={'base':'/tmp/rq/base','new':'/tmp/rq/app'}
cur=['base']
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,p):
        import posixpath
        p=p.split('?')[0]
        if p=='/__switch_new': cur[0]='new'
        r=roots[cur[0]]
        f=r+p
        if p=='/' or not os.path.exists(f) or os.path.isdir(f): f=r+'/index.html'
        return f
    def do_GET(self):
        if self.path.startswith('/__switch'):
            self.translate_path(self.path); self.send_response(200);self.end_headers();self.wfile.write(b'ok');return
        return super().do_GET()
    def end_headers(self):
        if self.path.endswith('.js') or self.path.endswith('.css'): self.send_header('Cache-Control','public, max-age=600')
        else: self.send_header('Cache-Control','no-cache')
        super().end_headers()
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8098),H).serve_forever()
