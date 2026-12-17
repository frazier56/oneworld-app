import json,sys,time
from playwright.sync_api import sync_playwright
out=[];fails=0
def chk(name,cond,info=""):
    global fails
    out.append(("PASS" if cond else "FAIL",name,str(info)[:260]))
    if not cond: fails+=1
SETUP=r"""
async()=>{
 window.__mode='native';window.__n=0;
 const orig=HTMLCanvasElement.prototype.toBlob;
 HTMLCanvasElement.prototype.toBlob=function(cb,type,q){const m=window.__mode;
   if(m==='native')return orig.call(this,cb,type,q);
   window.__n=(window.__n||0)+1;
   const synth=(n,ty)=>new Blob([new Uint8Array(n)],{type:ty});
   if(m==='partial_null'&&window.__n>1)return cb(null);
   if(m==='first_big_then_null')return window.__n===1?cb(synth(2500389,type)):cb(null);
   if(m==='bigger')return cb(synth(6*1024*1024,type));
   if(m==='gif_type')return cb(synth(1000,'image/gif'));
   if(m==='partial_null'||m==='first_big_then_null'||m==='all_succeed')return orig.call(this,cb,type,q);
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
 S.logo1_5=await mkf('logo15.png','image/png',655,655,true);
 S.logoUndec3=new File([new Uint8Array(3*1024*1024).map((_,i)=>i*37&255)],'bad.png',{type:'image/png'});
 S.pngAsPhoto=new File([S.logoPng],'big.png',{type:'image/png'});
 window.__S=S;
 const sizes={};for(const k in S)sizes[k]=S[k].size;return sizes}
"""

GO=r"""
async([kind,name,mode])=>{
 window.__mode=mode;window.__n=0;window.__attempts=[];window.__uploads=[];
 if(!window.__wrapped){window.__wrapped=1;const of=C.storage.from;C.storage.from=(bk)=>{const s=of(bk);const cap=bk==='media'?2*1024*1024:5*1024*1024;s.upload=async(p,f,o)=>{window.__attempts.push({bk,size:f.size,over:f.size>cap});if(f.size>cap)return{error:{message:'413 Payload too large'}};window.__uploads.push({size:f.size,type:f.type,name:f.name});return{error:null}};return s}}
 const f=window.__S[name];let o;
 try{o=kind==='photo'?await dW('u1',f,window.__lang||'en'):await qU('u1',f)}catch(e){o={thrown:String(e)}}
 const r={o,att:window.__attempts,up:window.__uploads};window.__mode='native';return r}
"""

MB=1024*1024
CAP={"photo":5*MB,"logo":2*MB}
BAD=["mb","limit","límite","big","grande","pesa","large","size","tamaño"]
def nosize(m): return not any(k in (m or "").lower() for k in BAD)
MODES=["native","null","throws","zero","png_for_webp","png_for_jpeg","png_for_lossy","partial_null","first_big_then_null","bigger","gif_type"]
PHOTO=["photo46","heicDec12","heicUndec12","gif","tinyPhoto","tinyHeic","photo3","pngAsPhoto"]
LOGO=["logoPng","logoWebp","tinyLogo","logo1_5","logoUndec3"]
UNDEC={"heicUndec12","logoUndec3"}
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":800},is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    pg.goto("file:///tmp/ps3/work/harness_built.html")
    S=pg.evaluate(SETUP)
    print("sizes MB",{k:round(v/MB,2) for k,v in S.items()})
    chk("fixture: Max logo is 4.2-4.4MB transparent PNG",4.2*MB<=S["logoPng"]<=4.4*MB,S["logoPng"])
    for lang in ("en","es"):
        pg.evaluate("l=>{window.__lang=l}",lang)
        for kind,names in (("photo",PHOTO),("logo",LOGO)):
            cap=CAP[kind]
            for name in names:
                src=S[name]
                for mode in MODES:
                    r=pg.evaluate(GO,[kind,name,mode])
                    t=f"[{lang} {kind} {name} {mode}]"
                    o=r["o"];att=r["att"];up=r["up"]
                    over=[a for a in att if a["over"]]
                    rows.append((lang,kind,name,mode,"UPLOAD %d"%up[0]["size"] if up else "ERR "+str(o.get("error"))[:40]))
                    chk(t+" never attempts an upload over the storage limit (no 413)",len(over)==0,att)
                    if up:
                        u=up[0]
                        chk(t+" uploaded bytes within limit and >0 with url",0<u["size"]<=cap and (("url" in o)),(u,o))
                    else:
                        m=o.get("error","") if isinstance(o,dict) else ""
                        if kind=="photo":
                            if name in UNDEC: ok=("couldn't read" in m.lower() or "no pudimos leer" in m.lower())
                            else: ok=("browser" in m.lower() or "navegador" in m.lower())
                            chk(t+" no upload: friendly message, no size words",ok and nosize(m),m)
                        else:
                            want="decode" if name in UNDEC else "encode"
                            chk(t+" no upload: error code "+want,m==want,m)
                    if src.size if False else S[name]<=cap and name not in UNDEC:
                        pass
                    # a source already within the limit must always upload (never an error)
                    if S[name]<=cap and name not in UNDEC:
                        chk(t+" source within limit always uploads (<= source size)",len(up)==1 and up[0]["size"]<=max(S[name],cap),(up,o))
                    if S[name]<=cap and name in UNDEC:
                        chk(t+" undecodable source within limit uploads as before",len(up)==1,(up,o))
    chk("no page errors",len(errs)==0,errs)
    b.close()
import collections
print("MATRIX (en only) kind/input/mode -> outcome")
for r in rows:
    if r[0]=="en": print(*r[1:])
fails_=[o for o in out if o[0]=="FAIL"]
for o in fails_[:40]: print(*o)
print("FAILS",fails,"TOTAL",len(out))
sys.exit(1 if fails else 0)
