import http.server,socketserver,sys,os
root,port,override=sys.argv[1],int(sys.argv[2]),(sys.argv[3] if len(sys.argv)>3 else None)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        p=s.path.split('?')[0]
        if override and p=='/index-WguBc3sX.js':
            b=open(override,'rb').read(); s.send_response(200); s.send_header('content-type','application/javascript'); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        fp=os.path.join(root,p.lstrip('/'))
        if not os.path.isfile(fp) or os.path.isdir(fp):
            s.path='/index.html'
        return super().do_GET()
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',port),H).serve_forever()
