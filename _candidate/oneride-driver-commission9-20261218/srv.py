import http.server,os,socketserver,functools,subprocess,sys
R="/tmp/cm8w/site"; OLD=os.environ.get("OLD")=="1"
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split("?")[0]
        if OLD and p in("/index-WguBc3sX.js","/app-version.json"):
            b=subprocess.check_output(["git","-C",R,"show","592f1f5b:"+p[1:]]); self.send_response(200); self.send_header("content-type","application/javascript" if p.endswith(".js") else "application/json"); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b); return
        if not os.path.isfile(R+p): self.path="/index.html"
        return super().do_GET()
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(("127.0.0.1",int(sys.argv[1])),functools.partial(H,directory=R)).serve_forever()
