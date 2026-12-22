from PIL import Image
import sys,os
A=os.path.join(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'),'')
def mk(src,out,box=None,w=900,q=74):
  im=Image.open(A+src).convert('RGB')
  if box: W,H=im.size;im=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H)))
  if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
  im.save(A+'ow-nx-%s-next1.webp'%out,quality=q,method=6)
for s,o,b in(("samples/juan/h2.jpg","view",None),("samples/juan/h7.jpg","dusk",None),("samples/juan/j3.jpg","desk",None),("samples/juan/h6.jpg","living",None),("samples/juan/j8.jpg","house",None),("samples/juan/h9.jpg","counter",None),("samples/juan/juan.jpg","pro",None),("pdm-test/rav4-ext1.jpg","suv",None),("pdm-test/mazda3-ext1.jpg","car",None),("v/agentes-3/poster.jpg","night",(0,0.02,1,.8)),("samples/aria/aria.jpg","aria",(.12,.0,.88,.76))): mk(s,o,b,160 if o=="aria" else 900)
