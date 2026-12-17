import json,sys,time
from playwright.sync_api import sync_playwright
out=[];fails=0
def chk(name,cond,info=""):
    global fails
    out.append(("PASS" if cond else "FAIL",name,str(info)[:260]))
    if not cond: fails+=1
SETUP=r"""
async()=>{
 window.__mode='native';
 const orig=HTMLCanvasElement.prototype.toBlob;
 HTMLCanvasElement.prototype.toBlob=function(cb,type,q){const m=window.__mode;
   if(m==='native')return orig.call(this,cb,type,q);
   if(m==='null')return cb(null);
   if(m==='throws')throw new Error('nope');
   if(m==='zero')return cb(new Blob([],{type:type}));
   if(m==='png_for_webp'&&type==='image/webp')return orig.call(this,cb,'image/png');
   if(m==='png_for_jpeg'&&type==='image/jpeg')return orig.call(this,cb,'image/png');
   if(m==='png_for_lossy'&&(type==='image/webp'||type==='image/jpeg'))return orig.call(this,cb,'image/png');
   return orig.call(this,cb,type,q)};
 window.__orig=orig;
 const noise=(w,h,alpha)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const id=x.createImageData(w,h);const a=new Uint32Array(id.data.buffer);for(let i=0;i<a.length;i++){const r=(Math.random()*0xffffffff)>>>0;a[i]=alpha?r:(r|0xff000000)>>>0}x.putImageData(id,0,0);if(alpha)x.clearRect(0,0,300,300);return c};
 const blob=(c,t,q)=>new Promise(r=>orig.call(c,r,t,q));
 const mkf=async(name,type,w,h,alpha,q)=>new File([await blob(noise(w,h,alpha),type,q)],name,{type});
 const S={};
 S.logoPng=await mkf('logo.png','image/png',1100,1100,true);
 S.logoWebp=await mkf('logo.webp','image/webp',1500,1500,true,1);
 S.photo46=await mkf('big.jpg','image/jpeg',4150,4150,false,1);
 S.heicDec12=await mkf('IMG_9.heic','image/heic',1910,1910,false,1);
 S.heicDec12=new File([S.heicDec12],'IMG_9.heic',{type:'image/heic'});
 S.heicUndec12=new File([new Uint8Array(12*1024*1024).map((_,i)=>i*31&255)],'IMG_8.heic',{type:'image/heic'});
 S.tinyLogo=await mkf('tiny.png','image/png',160,160,true);
 S.tinyPhoto=await mkf('tiny.jpg','image/jpeg',700,500,false,.9);
 S.tinyHeic=new File([await blob(noise(500,400,false),'image/jpeg',.9)],'IMG_7.heic',{type:'image/heic'});
 S.photo3=await mkf('mid.jpg','image/jpeg',1250,950,false,1);
 // animated GIF (uncompressed LZW): frame1 all red (index0), frame2 all blue (index1)
 const mkGif=(w,h)=>{const parts=[];const P=(...a)=>parts.push(new Uint8Array(a));const enc=s=>new Uint8Array([...s].map(c=>c.charCodeAt(0)));
  parts.push(enc('GIF89a'));P(w&255,w>>8,h&255,h>>8,0xF7,0,0);
  const g=new Uint8Array(768);g.fill(128);g[0]=255;g[1]=0;g[2]=0;g[3]=0;g[4]=0;g[5]=255;parts.push(g);
  P(0x21,0xFF,0x0B);parts.push(enc('NETSCAPE2.0'));P(3,1,0,0,0);
  for(const idx of [0,1]){P(0x21,0xF9,4,0,10,0,0,0);P(0x2C,0,0,0,0,w&255,w>>8,h&255,h>>8,0);P(8);
    const total=w*h;let bits=0,nb=0;const bytes=[];const wr=(code)=>{bits|=code<<nb;nb+=9;while(nb>=8){bytes.push(bits&255);bits>>=8;nb-=8}};
    let n=0;while(n<total){wr(256);const k=Math.min(254,total-n);for(let i=0;i<k;i++)wr(idx);n+=k}
    wr(257);if(nb>0)bytes.push(bits&255);
    const data=new Uint8Array(bytes);for(let i=0;i<data.length;i+=255){const ch=data.subarray(i,Math.min(i+255,data.length));parts.push(new Uint8Array([ch.length]));parts.push(ch)}P(0)}
  P(0x3B);return new Blob(parts,{type:'image/gif'})};
 S.gif=new File([mkGif(2000,1500)],'anim.gif',{type:'image/gif'});
 window.__S=S;
 const sizes={};for(const k in S)sizes[k]=S[k].size;return sizes}
"""
GO=r"""
async([kind,name,mode])=>{
 window.__mode=mode;window.__uploads=[];window.__files=[];
 if(!window.__wrapped){window.__wrapped=1;const of=C.storage.from;C.storage.from=(bk)=>{const s=of(bk);const up=s.upload;s.upload=async(p,f,o)=>{window.__files.push(f);return up(p,f,o)};return s}}
 const f=window.__S[name];let o;
 try{o=kind==='photo'?await dW('u1',f,'en'):await qU('u1',f)}catch(e){o={thrown:String(e)}}
 const res={o,up:window.__uploads.map(u=>({size:u.size,type:u.type,name:u.name}))};
 if(window.__files[0]){try{const bm=await createImageBitmap(window.__files[0]);res.w=bm.width;res.h=bm.height;const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');x.drawImage(bm,0,0);res.px=Array.from(x.getImageData(3,3,1,1).data);res.cx=Array.from(x.getImageData(bm.width>>1,bm.height>>1,1,1).data)}catch(e){res.decodeErr=String(e)}}
 window.__mode='native';return res}
"""
MB=1024*1024
BAD=["mb","limit","límite","big","grande","pesa","large","size","tamaño"]
def nosize(msg): return not any(k in (msg or "").lower() for k in BAD)
MODES=["native","png_for_webp","png_for_jpeg","png_for_lossy","null","throws","zero"]
NOENC=("null","throws","zero")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":800},is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    pg.goto("file:///tmp/ps3/work/harness_built.html")
    S=pg.evaluate(SETUP)
    print("SOURCES",{k:round(v/MB,2) for k,v in S.items()})
    chk("source sizes: logo png 4-5MB",4.0*MB<=S["logoPng"]<=5.2*MB,S["logoPng"]/MB)
    chk("source sizes: webp logo >2MB",S["logoWebp"]>2*MB,S["logoWebp"]/MB)
    chk("source sizes: 46MB jpeg",S["photo46"]>=45*MB,S["photo46"]/MB)
    chk("source sizes: heic-simulated >=12MB",S["heicDec12"]>=11.5*MB and S["heicUndec12"]>=12*MB,(S["heicDec12"],S["heicUndec12"]))
    chk("source sizes: gif >5MB",S["gif"]>5*MB,S["gif"]/MB)
    chk("source sizes: 3MB photo 2.5-4.5MB",2.5*MB<=S["photo3"]<=4.5*MB,S["photo3"]/MB)
    def go(kind,name,mode): return pg.evaluate(GO,[kind,name,mode])
    for mode in MODES:
        t=f"[{mode}]"
        # A: 4.2MB transparent PNG logo
        r=go("logo","logoPng",mode)
        if mode in NOENC:
            chk(t+" A 4.2MB transparent png logo: encode message, nothing uploaded",r["o"].get("error")=="encode" and not r["up"],r["o"])
        else:
            u=r["up"][0] if r["up"] else {}
            chk(t+" A 4.2MB transparent png logo -> png <=1.9MB, alpha kept, side<=1024",len(r["up"])==1 and u["type"]=="image/png" and u["size"]<=1.9*MB and max(r.get("w",9999),r.get("h",9999))<=1024 and r.get("px",[0,0,0,255])[3]<10,(r["up"],r.get("w"),r.get("h"),r.get("px"),r["o"]))
        # B: 46MB jpeg photo
        r=go("photo","photo46",mode)
        if mode in NOENC:
            m=r["o"].get("error","")
            chk(t+" B 46MB jpeg: friendly browser message (no size words), nothing uploaded",bool(m) and "browser" in m.lower() and nosize(m) and not r["up"],m)
        elif mode in ("png_for_jpeg","png_for_lossy"):
            u=r["up"][0] if r["up"] else {}
            chk(t+" B 46MB jpeg: falls back to png <=4.5MB, name .png, no error",len(r["up"])==1 and u["type"]=="image/png" and u["name"].endswith(".png") and u["size"]<=4.5*MB and "url" in r["o"],(r["up"],r["o"]))
        else:
            u=r["up"][0] if r["up"] else {}
            chk(t+" B 46MB jpeg -> jpeg <=4.5MB side<=2048",len(r["up"])==1 and u["type"]=="image/jpeg" and u["size"]<=4.5*MB and max(r.get("w",9999),r.get("h",9999))<=2048,(r["up"],r.get("w"),r.get("h")))
        # C: heic decodable 12MB and undecodable 12MB
        r=go("photo","heicDec12",mode)
        if mode in NOENC:
            m=r["o"].get("error","")
            chk(t+" C1 12MB decodable heic: friendly browser message, nothing uploaded",bool(m) and "browser" in m.lower() and nosize(m) and not r["up"],m)
        else:
            u=r["up"][0] if r["up"] else {}
            ok=len(r["up"])==1 and u["size"]<=4.5*MB and u["name"].endswith(".png" if mode in ("png_for_jpeg","png_for_lossy") else ".jpg")
            chk(t+" C1 12MB decodable heic -> shrinks to expected format <=4.5MB",ok,(r["up"],r["o"]))
        r=go("photo","heicUndec12",mode)
        m=r["o"].get("error","")
        chk(t+" C2 12MB undecodable heic: decode message (read failure), no size words, nothing uploaded",("couldn't read" in m) and nosize(m) and not r["up"],m)
        # D: tiny files never enlarged / untouched
        for nm,kind in (("tinyLogo","logo"),("tinyPhoto","photo"),("tinyHeic","photo")):
            r=go(kind,nm,mode)
            u=r["up"][0] if r["up"] else {}
            chk(t+f" D {nm} not enlarged and uploaded",len(r["up"])==1 and 0<u["size"]<=S[nm] and "error" not in r["o"],(r["up"],S[nm]))
        # E: animated gif 6.8MB -> first frame
        r=go("photo","gif",mode)
        if mode in NOENC:
            m=r["o"].get("error","")
            chk(t+" E animated gif 6.8MB: friendly browser message, nothing uploaded",bool(m) and "browser" in m.lower() and nosize(m) and not r["up"],m)
        else:
            u=r["up"][0] if r["up"] else {}
            cx=r.get("cx",[0,0,0,0])
            want=".png" if mode in ("png_for_jpeg","png_for_lossy") else ".jpg"
            chk(t+" E animated gif -> still of FIRST frame (red), <=4.5MB, name "+want,len(r["up"])==1 and u["name"].endswith(want) and u["size"]<=4.5*MB and cx[0]>180 and cx[2]<80,(r["up"],cx))
        # F: 3MB photo
        r=go("photo","photo3",mode)
        if mode in NOENC:
            chk(t+" F 3MB photo uploaded unchanged (was accepted before)",len(r["up"])==1 and r["up"][0]["size"]==S["photo3"] and "url" in r["o"],(r["up"],S["photo3"]))
        else:
            chk(t+" F 3MB photo uploads (processed or as-is, never an error)",len(r["up"])==1 and "url" in r["o"] and r["up"][0]["size"]<=S["photo3"],(r["up"],S["photo3"]))
        # G: webp logo
        r=go("logo","logoWebp",mode)
        if mode in NOENC:
            chk(t+" G 2MB+ webp logo: encode message, nothing uploaded",r["o"].get("error")=="encode" and not r["up"],(r["o"],S["logoWebp"]/MB))
        else:
            u=r["up"][0] if r["up"] else {}
            exp="image/png" if mode in ("png_for_webp","png_for_lossy") else "image/webp"
            chk(t+" G webp logo -> "+exp+" <=1.9MB, alpha kept",len(r["up"])==1 and u["type"]==exp and u["size"]<=1.9*MB and r.get("px",[0,0,0,255])[3]<10,(r["up"],r.get("px"),r["o"]))
    chk("no page errors",len(errs)==0,errs)
    b.close()
for o in out: print(*o)
print("FAILS",fails,"TOTAL",len(out))
sys.exit(1 if fails else 0)
