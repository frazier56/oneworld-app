import http.server, socketserver, os, sys, subprocess, mimetypes
OV=sys.argv[1]; PORT=int(sys.argv[2]); GIT=sys.argv[3]
CT={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg'}
def get(p):
    fp=os.path.join(OV,p)
    if os.path.isfile(fp): return open(fp,'rb').read()
    t=subprocess.run(['git','-C',GIT,'cat-file','-t','HEAD:'+p],capture_output=True,text=True)
    if t.stdout.strip()!='blob': return None
    r=subprocess.run(['git','-C',GIT,'show','HEAD:'+p],capture_output=True)
    return r.stdout if r.returncode==0 else None
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        p=s.path.split('?')[0].lstrip('/') or 'index.html'
        b=get(p)
        if b is None: p='index.html'; b=get(p)
        s.send_response(200); s.send_header('Content-Type',CT.get(os.path.splitext(p)[1],'application/octet-stream')); s.send_header('Cache-Control','no-store'); s.end_headers(); s.wfile.write(b or b'')
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',PORT),H).serve_forever()
