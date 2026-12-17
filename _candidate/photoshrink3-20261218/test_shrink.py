import json,sys,time,base64
from playwright.sync_api import sync_playwright
out=[];fails=0
def chk(name,cond,info=""):
    global fails
    out.append(("PASS" if cond else "FAIL",name,info))
    if not cond: fails+=1
GEN=r"""
async()=>{
 const noise=(w,h,alpha)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const id=x.createImageData(w,h);const d=id.data;const a=new Uint32Array(d.buffer);for(let i=0;i<a.length;i++){const r=(Math.random()*0xffffffff)>>>0;a[i]=alpha?r:(r|0xff000000)>>>0}x.putImageData(id,0,0);return c};
 const blob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
 const mk=async(name,w,h,type,q,alpha)=>{const b=await blob(noise(w,h,alpha),type,q);return new File([b],name,{type})};
 window.__mk=mk;window.__blob=blob;return true}
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for w in (390,):
      for lang in ("en","es"):
        ctx=b.new_context(viewport={"width":w,"height":800},is_mobile=True,has_touch=True)
        pg=ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        pg.goto("file:///tmp/ps3/work/harness_built.html")
        pg.evaluate(GEN)
        tag=f"[{lang}]"
        # 1 small photo untouched
        r=pg.evaluate("""async(l)=>{window.__uploads=[];const f=await window.__mk('small.jpg',400,300,'image/jpeg',.9,false);const o=await dW('u1',f,l);return{o,size:f.size,up:window.__uploads}}""",lang)
        chk(tag+" small photo uploads as-is",("url" in r["o"]) and r["up"][0]["size"]==r["size"],str(r["up"]))
        # 2 12MB PNG photo
        r=pg.evaluate("""async(l)=>{window.__uploads=[];const f=await window.__mk('big.png',2400,1900,'image/png',undefined,false);const t0=performance.now();const o=await dW('u1',f,l);return{o,size:f.size,up:window.__uploads,ms:performance.now()-t0}}""",lang)
        chk(tag+" source png >=12MB",r["size"]>=12*1024*1024,str(r["size"]))
        chk(tag+" 12MB png shrinks and uploads",("url" in r["o"]) and len(r["up"])==1 and r["up"][0]["size"]<=4.5*1024*1024 and r["up"][0]["type"]=="image/jpeg" and r["up"][0]["path"].endswith(".jpg"),str(r["up"])+" ms=%d"%r["ms"])
        # 3 12MB JPEG photo
        r=pg.evaluate("""async(l)=>{window.__uploads=[];const f=await window.__mk('big.jpeg',4000,4000,'image/jpeg',1,false);const o=await dW('u1',f,l);return{o,size:f.size,up:window.__uploads}}""",lang)
        chk(tag+" source jpeg >=12MB",r["size"]>=12*1024*1024,str(r["size"]))
        chk(tag+" 12MB jpeg shrinks and uploads",("url" in r["o"]) and r["up"][0]["size"]<=4.5*1024*1024,str(r["up"]))
        # 4 longest side <= 2048 for upload
        r=pg.evaluate("""async(l)=>{window.__uploads=[];window.__files=[];const orig=C.storage.from;C.storage.from=(bk)=>{const s=orig(bk);const up=s.upload;s.upload=async(p,f,o)=>{window.__files.push(f);return up(p,f,o)};return s};const f=await window.__mk('big.png',3000,2000,'image/png',undefined,false);const o=await dW('u1',f,l);const bm=await createImageBitmap(window.__files[0]);const res={w:bm.width,h:bm.height};C.storage.from=orig;return res}""",lang)
        chk(tag+" longest side <=2048 and aspect kept",max(r["w"],r["h"])<=2048 and abs(r["w"]/r["h"]-1.5)<0.02,str(r))
        # 5 EXIF orientation 6 honoured
        r=pg.evaluate("""async(l)=>{
          const c=document.createElement('canvas');c.width=300;c.height=200;const x=c.getContext('2d');x.fillStyle='#f00';x.fillRect(0,0,150,200);x.fillStyle='#00f';x.fillRect(150,0,150,200);
          const jb=new Uint8Array(await (await window.__blob(c,'image/jpeg',.95)).arrayBuffer());
          const exif=new Uint8Array([0xFF,0xE1,0x00,0x24,0x45,0x78,0x69,0x66,0,0,0x49,0x49,0x2A,0,8,0,0,0,1,0,0x12,1,3,0,1,0,0,0,6,0,0,0,0,0,0,0,0,0]);
          const all=new Uint8Array(jb.length+exif.length);all.set(jb.slice(0,2),0);all.set(exif,2);all.set(jb.slice(2),2+exif.length);
          // pad so it is over the 2MB skip threshold: append a large comment segment is overkill; call owPsPhoto path by naming heic? use direct shrink through big noise instead
          const f0=new File([all],'o.jpg',{type:'image/jpeg'});
          const bm0=await createImageBitmap(f0,{imageOrientation:'from-image'});
          return{w0:bm0.width,h0:bm0.height}}""",lang)
        chk(tag+" browser applies EXIF orientation (precondition)",r["w0"]==200 and r["h0"]==300,str(r))
        # 6 real EXIF big photo: orientation 6 big JPEG
        r=pg.evaluate("""async(l)=>{
          window.__uploads=[];window.__files=[];const orig=C.storage.from;C.storage.from=(bk)=>{const s=orig(bk);const up=s.upload;s.upload=async(p,f,o)=>{window.__files.push(f);return up(p,f,o)};return s};
          const c=document.createElement('canvas');c.width=3000;c.height=2000;const x=c.getContext('2d');const id=x.createImageData(3000,2000);const a=new Uint32Array(id.data.buffer);for(let i=0;i<a.length;i++){a[i]=((Math.random()*0xffffffff)>>>0|0xff000000)>>>0}x.putImageData(id,0,0);
          const jb=new Uint8Array(await (await window.__blob(c,'image/jpeg',1)).arrayBuffer());
          const exif=new Uint8Array([0xFF,0xE1,0x00,0x24,0x45,0x78,0x69,0x66,0,0,0x49,0x49,0x2A,0,8,0,0,0,1,0,0x12,1,3,0,1,0,0,0,6,0,0,0,0,0,0,0,0,0]);
          const all=new Uint8Array(jb.length+exif.length);all.set(jb.slice(0,2),0);all.set(exif,2);all.set(jb.slice(2),2+exif.length);
          const f=new File([all],'rot.jpg',{type:'image/jpeg'});
          const o=await dW('u1',f,l);const bm=await createImageBitmap(window.__files[0]);C.storage.from=orig;return{size:f.size,w:bm.width,h:bm.height,ok:'url' in o}}""",lang)
        chk(tag+" EXIF rotated big photo comes out portrait (200x300 orientation applied)",r["ok"] and r["h"]>r["w"],str(r))
        # 7 HEIC garbage > 5MB -> friendly decode message, never size
        r=pg.evaluate("""async(l)=>{window.__uploads=[];const f=new File([new Uint8Array(7*1024*1024).map((_,i)=>i*31&255)],'IMG_1.heic',{type:'image/heic'});const o=await dW('u1',f,l);return{o,up:window.__uploads}}""",lang)
        msg=r["o"].get("error","")
        chk(tag+" undecodable 7MB heic: friendly message, nothing uploaded",("error" in r["o"]) and len(r["up"])==0 and not any(k in msg.lower() for k in ["mb","limit","límite","big","grande","pesa"]),msg)
        exp="We couldn't read that photo" if lang=="en" else "No pudimos leer esa foto"
        chk(tag+" message language",exp in msg,msg)
        # 8 undecodable small heic still uploads as before
        r=pg.evaluate("""async(l)=>{window.__uploads=[];const f=new File([new Uint8Array(300*1024).map((_,i)=>i*7&255)],'IMG_2.heic',{type:'image/heic'});const o=await dW('u1',f,l);return{o,up:window.__uploads}}""",lang)
        chk(tag+" small undecodable heic uploads unchanged",("url" in r["o"]) and len(r["up"])==1,str(r))
        # 9 unsupported type still rejected
        r=pg.evaluate("""async(l)=>{const f=new File([new Uint8Array(1000)],'a.pdf',{type:'application/pdf'});return await dW('u1',f,l)}""",lang)
        chk(tag+" unsupported type still rejected",("error" in r) and "isn't supported" in r["error"] or "no es compatible" in r["error"],str(r))
        # 10 logo: small as-is
        r=pg.evaluate("""async()=>{window.__uploads=[];const f=await window.__mk('logo.png',200,200,'image/png',undefined,true);const o=await qU('u1',f);return{o,size:f.size,up:window.__uploads}}""")
        chk(tag+" small logo as-is",("url" in r["o"]) and r["up"][0]["size"]==r["size"],str(r)[:200])
        # 11 logo big PNG with transparency
        r=pg.evaluate("""async()=>{window.__uploads=[];window.__files=[];const orig=C.storage.from;C.storage.from=(bk)=>{const s=orig(bk);const up=s.upload;s.upload=async(p,f,o)=>{window.__files.push(f);return up(p,f,o)};return s};
          const c=document.createElement('canvas');c.width=2200;c.height=1800;const x=c.getContext('2d');const id=x.createImageData(2200,1800);const a=new Uint32Array(id.data.buffer);for(let i=0;i<a.length;i++){a[i]=(Math.random()*0xffffffff)>>>0}x.putImageData(id,0,0);x.clearRect(0,0,500,400);
          const pb=await window.__blob(c,'image/png');const f=new File([pb],'big-logo.png',{type:'image/png'});
          const o=await qU('u1',f);const up=window.__uploads[0];const bm=await createImageBitmap(window.__files[0]);const c2=document.createElement('canvas');c2.width=bm.width;c2.height=bm.height;const x2=c2.getContext('2d');x2.drawImage(bm,0,0);const px=x2.getImageData(5,5,1,1).data;C.storage.from=orig;return{o,size:f.size,up,w:bm.width,h:bm.height,alpha:px[3]}}""")
        chk(tag+" source logo >=2MB",r["size"]>=2*1024*1024,str(r["size"]))
        chk(tag+" big logo shrinks <=2MB, side<=1024, transparency kept",("url" in r["o"]) and r["up"]["size"]<=2*1024*1024 and max(r["w"],r["h"])<=1024 and r["alpha"]<10 and r["up"]["type"] in ("image/png","image/webp"),str(r)[:300])
        # 12 12MB logo jpeg
        r=pg.evaluate("""async()=>{window.__uploads=[];const f=await window.__mk('l.jpg',4000,3500,'image/jpeg',1,false);const o=await qU('u1',f);return{o,size:f.size,up:window.__uploads}}""")
        chk(tag+" 12MB jpeg logo shrinks",r["size"]>=12*1024*1024 and ("url" in r["o"]) and r["up"][0]["size"]<=2*1024*1024,str(r)[:200])
        # 13 undecodable big logo -> decode error, not size
        r=pg.evaluate("""async()=>{window.__uploads=[];const f=new File([new Uint8Array(3*1024*1024).map((_,i)=>i*13&255)],'x.png',{type:'image/png'});const o=await qU('u1',f);return{o,up:window.__uploads}}""")
        chk(tag+" undecodable 3MB logo gives decode error (not size)",r["o"].get("error")=="decode" and len(r["up"])==0,str(r))
        # 14 wrong logo type still type error
        r=pg.evaluate("""async()=>{const f=new File([new Uint8Array(100)],'x.gif',{type:'image/gif'});return await qU('u1',f)}""")
        chk(tag+" gif logo still type error",r.get("error")=="type",str(r))
        chk(tag+" no page errors",len(errs)==0,str(errs))
        ctx.close()
    b.close()
for o in out: print(*o)
print("FAILS",fails,"TOTAL",len(out))
sys.exit(1 if fails else 0)
