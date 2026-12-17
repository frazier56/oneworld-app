
import sys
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

BAD=["mb","limit","límite","big","grande","pesa","large","size","tamaño"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":800},locale="es-CO",is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    pg.goto("file:///tmp/ps2/work/harness_built.html")
    pg.evaluate(SETUP)
    for mode in ("null","throws","zero"):
        r=pg.evaluate("async(m)=>{window.__mode=m;const o=await dW('u1',window.__S.photo46,'es');window.__mode='native';return o}",mode)
        m=r.get("error","")
        chk("[es "+mode+"] 46MB photo: Spanish browser message, no size words","navegador" in m.lower() and not any(k in m.lower() for k in BAD),m)
    r=pg.evaluate("async()=>await dW('u1',window.__S.heicUndec12,'es')")
    m=r.get("error","")
    chk("[es] undecodable heic: Spanish decode message, no size words","No pudimos leer esa foto" in m and not any(k in m.lower() for k in BAD),m)
    r=pg.evaluate("async()=>{const o=await dW('u1',window.__S.gif,'es');return o}")
    chk("[es native] 6.5MB animated gif uploads (still of first frame)","url" in r,r)
    chk("no page errors",not errs,errs)
    b.close()
for o in out: print(*o)
print("FAILS",fails,"TOTAL",len(out))
sys.exit(1 if fails else 0)
