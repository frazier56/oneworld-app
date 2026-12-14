import http.server,os
ROOT='/tmp/onb'
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def do_GET(s):
        p=s.translate_path(s.path.split('?')[0])
        if not os.path.isfile(p): s.path='/index.html'
        return super().do_GET()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8795),H).serve_forever()
