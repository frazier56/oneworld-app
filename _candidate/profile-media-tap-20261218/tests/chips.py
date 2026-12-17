from harness import *
import json
def mk(lang):
    def t(pg,st,base,errs):
        pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social').scrollIntoView({block:'center'})")
        def opn():
            if not pg.evaluate("[...document.querySelectorAll('#ow-social button[aria-pressed]')].some(b=>b.innerText.trim()==='Newest'||b.innerText.trim()==='Recientes')"): pg.locator('#ow-social button',has_text="·").first.click(); pg.wait_for_timeout(400)
        opn()
        chips=pg.evaluate("[...document.querySelectorAll('#ow-social button[aria-pressed]')].map(b=>b.innerText.trim()).filter(Boolean)")
        res={"chips":chips,"counts":{}}
        pg.screenshot(path=f"/tmp/mediatap/work/shot_filter_{lang}.png")
        for c in chips:
            opn()
            if not pg.evaluate("(c)=>{const b=[...document.querySelectorAll('#ow-social button[aria-pressed]')].find(b=>b.innerText.trim()===c);if(b){b.click();return true}return false}",c): res["counts"][c]="gone"; continue
            pg.wait_for_timeout(400); res["counts"][c]=pg.locator('[data-ow="post-tile"]').count()
        return res
    return t
def plain(pg,st,base,errs):
    pg.goto(base+"/profile"); pg.wait_for_timeout(3500); pg.evaluate("document.querySelector('#ow-social').scrollIntoView({block:'center'})")
    pg.locator('#ow-social button',has_text="·").first.click(); pg.wait_for_timeout(400)
    return pg.evaluate("[...document.querySelectorAll('#ow-social button[aria-pressed]')].map(b=>b.innerText.trim()).filter(Boolean)")
if __name__=="__main__":
    out={}
    for lang in ["en","es"]:
        r,e,_=run("http://127.0.0.1:4181",mk(lang),lang=lang); out[lang]=r; print(lang,json.dumps(r,ensure_ascii=False),e)
    r,e,_=run("http://127.0.0.1:4181",plain,kind="plain"); out["plain"]=r; print("plain",r,e)
    json.dump(out,open("chips_results.json","w"),ensure_ascii=False)
