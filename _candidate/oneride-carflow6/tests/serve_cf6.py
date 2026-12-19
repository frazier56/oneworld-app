import http.server, socketserver, os, sys, urllib.request, urllib.error
OV=sys.argv[2] if len(sys.argv)>2 else '/tmp/cf6/out'; LOW='/tmp/cf6/nolow'; CACHE='/tmp/cf6/cache'; PORT=int(sys.argv[1])
os.makedirs(CACHE,exist_ok=True)
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        p=s.path.split('?')[0]; rel=p.lstrip('/') or 'index.html'
        if '.' not in os.path.basename(rel): rel='index.html'
        body=None
        for root in (OV,os.environ.get('FALL','/nonexistent'),CACHE,LOW):
            fp=os.path.join(root,rel)
            if os.path.isfile(fp): body=open(fp,'rb').read(); break
        if body is None:
            try:
                r=urllib.request.urlopen(urllib.request.Request('https://app.oneworldlabs.ai/'+rel,headers={'User-Agent':UA}),timeout=30)
                body=r.read()
                if r.headers.get('content-type','').startswith(('text/html',)) and rel!='index.html' and False: pass
                os.makedirs(os.path.dirname(os.path.join(CACHE,rel)) or CACHE,exist_ok=True)
                open(os.path.join(CACHE,rel),'wb').write(body)
            except Exception as ex:
                body=open(os.path.join(LOW if os.path.isfile(os.path.join(LOW,'index.html')) else CACHE,'index.html'),'rb').read(); rel='index.html'
        ct='text/html' if rel.endswith('.html') else 'application/javascript' if rel.endswith('.js') else 'text/css' if rel.endswith('.css') else 'application/json' if rel.endswith('.json') else 'application/octet-stream'
        s.send_response(200); s.send_header('Content-Type',ct); s.send_header('Cache-Control','no-store'); s.send_header('Content-Length',str(len(body))); s.end_headers(); s.wfile.write(body)
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',PORT),H).serve_forever()
