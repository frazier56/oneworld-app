import http.server, socketserver, os, sys
ROOT=sys.argv[2]; PORT=int(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def send_head(s):
        p=s.translate_path(s.path)
        if not os.path.exists(p) or os.path.isdir(p) and not os.path.exists(os.path.join(p,'index.html')): s.path='/index.html'
        return super().send_head()
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
socketserver.TCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',PORT),H).serve_forever()
