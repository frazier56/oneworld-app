import http.server,os,sys
os.chdir('/tmp/ppu')
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if p!='/' and not os.path.exists('.'+p) : self.path='/index.html'
        return super().do_GET()
    def end_headers(self):
        self.send_header('x-qa-candidate','polish6-local');self.send_header('cache-control','no-store');super().end_headers()
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8123),H).serve_forever()
