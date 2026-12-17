import http.server,os,socketserver,functools,subprocess,sys
R="/tmp/pc3"; PHASE=[1]; LOG=[]
OV=["index-WguBc3sX.js","app-version.json"]
OLD={n:subprocess.check_output(["git","-C",R,"show","origin/main:"+n]) for n in OV}
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split("?")[0]
        if p.startswith("/__phase/"): PHASE[0]=int(p.split("/")[-1]); self.send_response(200); self.end_headers(); self.wfile.write(b"ok"); return
        if p=="/__log":
            self.send_response(200); self.end_headers(); self.wfile.write("\n".join(LOG).encode()); LOG.clear(); return
        n=p.lstrip("/")
        LOG.append("%d %s"%(PHASE[0],n))
        if PHASE[0]==1 and n in OLD:
            b=OLD[n]; self.send_response(200); self.send_header("Content-Type","application/json" if n.endswith("json") else "text/javascript")
            self.send_header("Cache-Control","no-store" if n=="app-version.json" else "public, max-age=600"); self.send_header("Content-Length",str(len(b))); self.end_headers(); self.wfile.write(b); return
        if not os.path.isfile(R+p): self.path="/index.html"; nc=True
        else: nc=not n.endswith(".js")
        return super().do_GET()
    def end_headers(self):
        p=self.path.split("?")[0]
        if not self.headers.get("x-skip"):
            if p.endswith(".js") and "Cache-Control" not in [h for h,_ in getattr(self,"_headers_buffer",[])] if False else p.endswith(".js"): self.send_header("Cache-Control","public, max-age=600")
            elif p.endswith("app-version.json"): self.send_header("Cache-Control","no-store")
            else: self.send_header("Cache-Control","no-cache")
        super().end_headers()
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(("127.0.0.1",8881),functools.partial(H,directory=R)).serve_forever()
