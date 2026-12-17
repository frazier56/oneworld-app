exec(open('/tmp/rl2t/head.py').read())
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":900},locale="en-US",is_mobile=True,has_touch=True,geolocation={"latitude":6.2442,"longitude":-75.5812},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);"%json.dumps(json.dumps(sess)))
    ctx.route("**/auth.oneworldlabs.ai/**",handler); ctx.route("**/*.supabase.co/**",handler)
    pg=ctx.new_page(); pg.goto("http://127.0.0.1:8931/rides/request",wait_until="networkidle"); time.sleep(2.5)
    t=pg.inner_text("body")
    print("No-state has 'Pick a time from now on':", "Pick a time from now on" in t)
    pg.query_selector("text=/^Yes$/").click(); time.sleep(.8)
    t=pg.inner_text("body"); print("Yes-state has it:", "Pick a time from now on" in t)
    b.close()
