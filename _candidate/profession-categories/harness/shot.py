from playwright.sync_api import sync_playwright
import sys
cases=[("en_light","lang=en&t=ele"),("es_dark","lang=es&dark=1&t=fot"),("en_other","lang=en&c=other&t=ballet"),("es_light_picked","lang=es&c=home&t=Electricista")]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
    for n,qs in cases:
        pg=b.new_page(viewport={"width":390,"height":520})
        pg.goto("file:///tmp/prof_h/index.html?"+qs)
        if "t=" in qs and "other" not in qs and "Electricista" not in qs: pg.click("#ow-prof")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"/tmp/prof_h/{n}.png"); print(n)
    b.close()
