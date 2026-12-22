"""MED5 checks. python3 med5.py  (env APP, BASE, SHOTS). Mocks only: no real server, no real songs."""
from m import *
import m as M
R=[]
def ok(c,t): R.append((bool(c),t)); print(("PASS " if c else "FAIL ")+t)
B=lambda pg,k: pg.locator(f'[data-ow="{k}"]')
LONG="A very long song title that never seems to end "*4
TR=[{"id":"trk-1","title":"Morning Walk","mainArtists":["Test Artist"],"length":40,"images":None},{"id":"trk-2","title":LONG,"mainArtists":["Second Artist"],"length":40,"images":None}]
MU={"track_id":"trk-1","title":"Morning Walk","artist":"Test Artist","start_s":0,"end_s":15}
INIT="""(()=>{const O=window.Audio;window.__A=[];window.Audio=function(...x){const a=new O(...x);window.__A.push(a);return a};window.Audio.prototype=O.prototype;
if(window.name==='kb'||%s){const vv=new EventTarget();let h=null;Object.defineProperties(vv,{height:{get:()=>h??innerHeight},width:{get:()=>innerWidth},offsetTop:{get:()=>0},offsetLeft:{get:()=>0},scale:{get:()=>1}});Object.defineProperty(window,'visualViewport',{value:vv});window.__kb=k=>{h=innerHeight-k;vv.dispatchEvent(new Event('resize'))}}})();"""
SND="""()=>{const v=document.querySelector('[data-ow="media-root"] video'),a=(window.__A||[]).find(x=>/song/.test(x.src));return{v:!!v&&!v.paused,vm:v?v.muted:null,a:!!a&&!a.paused&&!a.muted}}"""
async def mk5(b,music=None,bright=False,kb=False,**k):
  c,pg=await make(b,init=INIT%("true" if kb else "false"),**k);pg.fm=[]
  for r in pg.db: r["music"]=None
  if music: 
    for i in music: pg.db[i]["music"]=dict(MU)
  async def r_(rt):
    q=rt.request;u=q.url;H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
    if "/functions/v1/free-music" in u and q.method!="OPTIONS":
      d=json.loads(q.post_data);pg.fm.append(d);return await rt.fulfill(status=200,headers={**H,"content-type":"application/json"},body=json.dumps({"tracks":TR} if d["action"]=="search" else {"url":"https://cdn.example.test/song.ogg"}))
    if "cdn.example.test" in u: return await rt.fulfill(status=200,headers=H,content_type="audio/ogg",path=M.HERE+"/fx/song.ogg")
    if u.endswith(".mp4") and q.method=="GET": return await rt.fulfill(status=200,headers=H,content_type="video/webm",path=M.HERE+"/fx/v.webm")
    if bright and "/object/public/media/" in u and u.endswith(".svg"): return await rt.fulfill(status=200,content_type="image/svg+xml",body='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1700"><rect width="800" height="1700" fill="#fdfdf8"/><circle cx="400" cy="500" r="220" fill="#ffe9b0"/></svg>')
    await rt.fallback()
  await c.route("**/*",r_);return c,pg
async def pick(pg,n=0):
  await B(pg,"music-picker").wait_for(timeout=4000);await B(pg,"music-list").locator('[role=button]').nth(n).click();f=B(pg,"music-picker").locator("footer button").last
  await f.click();await pg.wait_for_timeout(250);await f.click();await pg.wait_for_timeout(300)
BOX="""k=>{const e=document.querySelector(k);if(!e)return null;const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return{x:r.x,y:r.y,r:r.right,b:r.bottom,h:r.height,hit:!!t&&(t===e||e.contains(t))}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for loc,w,h,dark,br in(("en-US",390,844,False,False),("es-CO",320,640,True,True),("es-CO",390,844,True,False),("en-US",320,640,False,True)):
      T=f"m5_{loc[:2]}{w}{'d' if dark else 'l'}";c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark,bright=br);await go(pg,"/jobs/profile",4500);await tap(pg,0)
      await pg.screenshot(path=S+T+"_view.png")
      z=await pg.evaluate("""()=>[...document.querySelectorAll('[data-ow="viewer-actions"] button,[data-ow="owner-controls"] button,[data-ow="media-root"]>button:not([data-ow="fill-screen"])')].map(b=>{const s=getComputedStyle(b),r=b.getBoundingClientRect();return[(b.getAttribute('aria-label')||b.innerText).trim(),s.backgroundColor,s.backdropFilter,Math.round(r.width),Math.round(r.height)]})""")
      ok(z and all(x[1]=="rgba(0, 0, 0, 0)" and x[2] in("none","") and x[4]>=44 for x in z),f"{T} no filled circles, 44px+ {[x for x in z if x[1]!='rgba(0, 0, 0, 0)' or x[4]<44]}")
      ys=await pg.evaluate("""()=>[...document.querySelectorAll('[data-ow="owner-controls"] button')].map(b=>Math.round(b.getBoundingClientRect().y+b.getBoundingClientRect().height/2))""");ok(max(ys)-min(ys)<4,f"{T} owner controls on one line {ys}")
      vis0=pg.db[0]["visibility"];idn0=pg.db[0]["identity"]
      # add music from the note button, together with a new caption
      await B(pg,"post-music-btn").click();await pick(pg,1);ta=pg.locator('[data-ow="post-editor"] textarea');ok(await ta.input_value()=="Caption 1",T+" picking a song keeps the caption")
      await ta.fill("New words");ok(await B(pg,"edit-music").inner_text() and not pg.w,T+" nothing saved before Save");await pg.screenshot(path=S+T+"_edit.png")
      ar=await pg.locator('[data-ow="media-root"] button[aria-label]').evaluate_all("e=>e.map(x=>x.getAttribute('aria-label'))");ok(not [a for a in ar if re.search("Next|Previous|Siguiente|Anterior|Close|Cerrar|Delete|Eliminar|Archiv",a)],f"{T} arrows and other controls step aside {ar}")
      await pg.mouse.move(w*.8,200);await pg.mouse.down();await pg.mouse.move(w*.1,200);await pg.mouse.up();await pg.wait_for_timeout(200);ok(await ta.input_value()=="New words",T+" swipe does nothing while editing")
      pg.fail="503";await B(pg,"edit-save").click();await pg.wait_for_timeout(900);ok(await ta.input_value()=="New words" and await B(pg,"edit-music-remove").count()==1 and await B(pg,"viewer-toast").count()==1,T+" failed save says so and keeps caption and music");await pg.screenshot(path=S+T+"_fail.png")
      pg.fail=None;n=len(pg.w);await B(pg,"edit-save").click();await pg.wait_for_timeout(900);b_=pg.w[-1][3];ok(len(pg.w)==n+1 and set(b_)=={"caption","music"} and b_["caption"]=="New words" and len(b_["music"]["title"])==120 and b_["music"]["track_id"]=="trk-2",f"{T} one save, caption+music only, long title cut to 120")
      ok(pg.db[0]["visibility"]==vis0 and pg.db[0]["identity"]==idn0,T+" feed switch and visibility untouched");ok(await B(pg,"post-editor").count()==0 and await B(pg,"viewer-music").count()==1,T+" editor closes, song shows at once");await pg.screenshot(path=S+T+"_withmusic.png")
      await B(pg,"viewer-music").click();await pg.wait_for_timeout(1500);s=await pg.evaluate(SND);ok(s["a"],f"{T} photo: tap plays the song {s}")
      # change, cancel, remove, lost reply
      await B(pg,"post-edit").click();await pg.wait_for_timeout(300);s=await pg.evaluate(SND);ok(not s["a"],T+" music stops when editing");await B(pg,"edit-music-change").click();await B(pg,"music-picker").wait_for()
      inp=B(pg,"music-picker").locator("input").first;await inp.click();await pg.keyboard.type("jazz");ok(await inp.input_value()=="jazz",T+" picker search can be typed in");await pg.keyboard.press("Escape");await pg.wait_for_timeout(200);ok(await B(pg,"music-picker").count()==0 and await B(pg,"post-editor").count()==1,T+" Escape closes the picker only")
      await B(pg,"edit-music-remove").click();await B(pg,"edit-cancel").click();await pg.wait_for_timeout(200);ok(await B(pg,"viewer-music").count()==1 and pg.db[0]["music"],T+" Cancel keeps the old song")
      await B(pg,"post-edit").click();await B(pg,"edit-music-remove").click();pg.fail="lost";await B(pg,"edit-save").click();await pg.wait_for_timeout(4500);ok(pg.db[0]["music"] is None and await B(pg,"viewer-music").count()==0 and pg.db[0]["caption"]=="New words",T+" removed; a lost reply is checked, caption kept");pg.fail=None
      # keyboard open, short page (Android)
      await B(pg,"post-edit").click();ta=pg.locator('[data-ow="post-editor"] textarea');await ta.click();await pg.set_viewport_size({"width":w,"height":h-300});await pg.wait_for_timeout(500);await pg.screenshot(path=S+T+"_keyboard.png")
      g=[await pg.evaluate(BOX,f'[data-ow="{k}"]') for k in("edit-save","edit-cancel")];im=await pg.evaluate("""()=>{const i=[...document.querySelectorAll('[data-ow="media-root"] img')].map(x=>x.getBoundingClientRect()).filter(r=>r.height>0);return i.length?Math.round(Math.max(...i.map(r=>r.height))):0}""")
      cn=await pg.evaluate(BOX,'[data-ow="edit-count"]');ok(all(x and x["hit"] and x["b"]<=h-300 for x in g),f"{T} keyboard: Save and Cancel reachable");ok(cn and cn["hit"],T+" counter not covered");ok(im>=60,f"{T} keyboard: preview {im}px tall")
      await B(pg,"edit-cancel").click();await pg.set_viewport_size({"width":w,"height":h});await pg.wait_for_timeout(300)
      ok(not pg.errs,T+" no page errors "+str(pg.errs));await c.close()
      # video with music
      c,pg=await mk5(b,music=[2],loc=loc,w=w,h=h,dark=dark);await go(pg,"/jobs/profile",4500);await tap(pg,2);await pg.wait_for_timeout(1800);s=await pg.evaluate(SND);await pg.screenshot(path=S+T+"_video.png");ok(s["v"] and s["vm"] and s["a"],f"{T} video with song: clip silent, song plays {s}")
      await pg.evaluate("document.querySelector('[data-ow=media-root] video').muted=false");await pg.wait_for_timeout(400);s=await pg.evaluate(SND);ok(not s["a"] and not s["vm"],f"{T} turning clip sound on stops the song {s}")
      await B(pg,"viewer-music").click();await pg.wait_for_timeout(1200);s=await pg.evaluate(SND);ok(s["a"] and s["vm"],f"{T} song back on silences the clip {s}")
      await pg.evaluate("document.querySelector('[data-ow=media-root] video').pause()");await pg.wait_for_timeout(300);s=await pg.evaluate(SND);ok(not s["a"],T+" pausing the clip pauses the song")
      await B(pg,"post-edit").click();await B(pg,"edit-music-change").click();await pick(pg,1);await pg.screenshot(path=S+T+"_videoedit.png");await B(pg,"edit-save").click();await pg.wait_for_timeout(2500);s=await pg.evaluate(SND);ok(pg.db[2]["music"]["track_id"]=="trk-2" and s["v"] and s["a"] and s["vm"],f"{T} new song plays right after Save, no reload {s}")
      await pg.get_by_role("button",name=re.compile("^(Close|Cerrar)$")).last.click();await pg.wait_for_timeout(400);s=await pg.evaluate(SND);ok(not s["a"],T+" closing stops the song");ok(not pg.errs,T+" video no errors "+str(pg.errs));await c.close()
      # someone else's
      c,pg=await mk5(b,music=[0],owner=OTH,loc=loc,w=w,h=h,dark=dark,bright=br);await go(pg,f"/jobs/p/{OTH}",4500);await tap(pg,0);ok(await B(pg,"viewer-music").count()==1 and await B(pg,"post-music-btn").count()+await B(pg,"post-edit").count()==0,T+" others: song and credit show, no edit");await pg.screenshot(path=S+T+"_other.png");await c.close()
      # Share a post
      c,pg=await mk5(b,loc=loc,w=w,h=h,dark=dark);await go(pg,"/feed/post?mode=photo",4500);ok(await B(pg,"post-music").count()==1,T+" Share a post shows Add music")
      await pg.locator('input[type=file]').set_input_files({"name":"a.png","mimeType":"image/png","buffer":b"x"});await B(pg,"post-music").click();await pick(pg,1);await pg.screenshot(path=S+T+"_share.png")
      ins=[]
      async def cap(rt):
        if rt.request.method=="POST": ins.append(json.loads(rt.request.post_data))
        await rt.fallback()
      await c.route("**/rest/v1/media_posts*",cap);await pg.get_by_role("button",name=re.compile("^(Post|Publicar)$")).last.click();await pg.wait_for_timeout(1500);ok(ins and ins[0]["music"]["track_id"]=="trk-2" and len(ins[0]["music"]["title"])<=120,T+" Share a post sends the song");ok(not pg.errs,T+" share no errors "+str(pg.errs));await c.close()
    # iPhone: the keyboard covers the page instead of shrinking it
    c,pg=await mk5(b,kb=True);await go(pg,"/jobs/profile",4500);await tap(pg,0);await B(pg,"post-edit").click();await pg.evaluate("__kb(336)");await pg.wait_for_timeout(400);await pg.screenshot(path=S+"m5_iphone_kb.png");x=await pg.evaluate(BOX,'[data-ow="edit-music"]');s=await pg.evaluate(BOX,'[data-ow="edit-save"]');ok(x["b"]<=844-336 and s["hit"],f"iPhone keyboard: editor sits above it {x['b']}")
    await c.close();await b.close()
  print(sum(x for x,_ in R),"of",len(R));print([t for x,t in R if not x])
asyncio.run(main())
