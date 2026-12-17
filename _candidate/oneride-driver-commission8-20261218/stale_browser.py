exec(open('/tmp/rl2t/head.py').read())
import sys
from playwright.sync_api import sync_playwright
INIT="""(()=>{const RD=Date,off={v:0};window.__skew=ms=>{off.v+=ms};
const N=function(...a){return a.length?new RD(...a):new RD(RD.now()+off.v)};N.prototype=RD.prototype;N.now=()=>RD.now()+off.v;N.parse=RD.parse;N.UTC=RD.UTC;window.Date=N;
const si=window.setInterval;window.setInterval=(f,t,...r)=>t===15000?0:si(f,t,...r);})();"""
def run(port,label):
    out=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        for w,loc in((390,"en-US"),(320,"es-CO"),(360,"en-US")):
            ctx=b.new_context(viewport={"width":w,"height":900},locale=loc,is_mobile=True,has_touch=True,geolocation={"latitude":6.2442,"longitude":-75.5812},permissions=["geolocation"])
            ctx.add_init_script(INIT); ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);"%json.dumps(json.dumps(sess)))
            ctx.route("**/auth.oneworldlabs.ai/**",handler); ctx.route("**/*.supabase.co/**",handler)
            res=[]
            for skew in(0,10*60e3,3*3600e3,2*86400e3):
                pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:100]))
                pg.goto("http://127.0.0.1:%d/rides/request"%port,wait_until="networkidle"); time.sleep(1.8)
                try: pg.wait_for_selector('button:has-text("Send request"), button:has-text("Enviar solicitud")',timeout=9000)
                except Exception: pass
                msg="Pick a time from now on" if loc=="en-US" else "Elija una hora futura"
                pg.evaluate("ms=>window.__skew(ms)",skew); time.sleep(.3)
                tt=None
                for t in ("Send request","Enviar solicitud"):
                    bt=pg.query_selector('button:has-text("%s")'%t)
                    if bt: bt.evaluate("e=>e.click()"); tt=t; break
                time.sleep(.7); body=pg.inner_text("body"); res.append((int(skew/6e4),tt,msg in body)); pg.close()
            ctx.close(); out.append((w,loc,res,errs[:1]))
        b.close()
    print(label); [print(" ",o) for o in out]
    return out
o=run(int(sys.argv[1]),sys.argv[2])
