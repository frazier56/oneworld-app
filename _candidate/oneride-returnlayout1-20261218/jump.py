exec(open('/tmp/rl1t/head.py').read())
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":800},locale="en-US",is_mobile=True,has_touch=True,geolocation={"latitude":6.2442,"longitude":-75.5812},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);"%json.dumps(json.dumps(sess)))
    ctx.route("**/auth.oneworldlabs.ai/**",handler); ctx.route("**/*.supabase.co/**",handler)
    pg=ctx.new_page()
    pg.goto("http://127.0.0.1:8921/rides/request",wait_until="networkidle"); time.sleep(2.5)
    pg.query_selector("text=/^Yes$/").click(); time.sleep(.8)
    pos=lambda:pg.evaluate("""()=>{const t=document.querySelector('[data-ow=ride-pickup-fields] [data-ow=ampm-toggle] button:nth-child(2)');const sx=document.querySelector('.ow-no-sideways');return {wy:window.scrollY,sx:sx?sx.scrollTop:null,top:Math.round(t.getBoundingClientRect().top),docH:document.documentElement.scrollHeight}}""")
    print("start",pos())
    pg.evaluate("document.querySelector('[data-ow=ride-pickup-fields] [data-ow=ampm-toggle]').scrollIntoView({block:'center'})"); time.sleep(.3)
    print("centered",pos())
    for k in range(4):
        pg.evaluate("document.querySelectorAll('[data-ow=ride-pickup-fields] [data-ow=ampm-toggle] button')[%d%%2].click()"%k); time.sleep(.4)
        print("after js click",k,pos())
    b.close()
