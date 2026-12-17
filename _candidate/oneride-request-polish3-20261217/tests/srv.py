import http.server,os,sys
os.chdir('/tmp/rqn')
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if p!='/' and not os.path.exists('.'+p) : self.path='/index.html'
        return super().do_GET()
    def end_headers(self):
        self.send_header('x-qa-candidate','4f8c20adbf0e60af448654ade355895a877c595a');super().end_headers()
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8099),H).serve_forever()
