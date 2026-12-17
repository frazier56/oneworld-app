import http.server,os,sys
os.chdir('/tmp/rq/app')
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if p!='/' and not os.path.exists('.'+p) : self.path='/index.html'
        return super().do_GET()
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8099),H).serve_forever()
