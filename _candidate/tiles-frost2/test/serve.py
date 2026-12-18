import http.server,os,sys
root=sys.argv[1];port=int(sys.argv[2])
os.chdir(root)
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p=self.path.split('?')[0]
        if p=='/' or not os.path.exists('.'+p) or os.path.isdir('.'+p):
            self.path='/index.html'
        if os.path.basename(p).startswith('WorldFeed-') and os.environ.get('BYPASS')=='1':
            d=open('.'+p,encoding='utf-8').read().replace('if(i){P(!0);return}at("feed_join_open"','if(1){P(!0);return}at("feed_join_open"')
            b=d.encode();self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
        return super().do_GET()
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',port),H).serve_forever()
