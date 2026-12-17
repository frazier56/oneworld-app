import sys,json,os
# usage: apply_photoshrink3.py <main_index> <out_index> <buildId> <builtAt> <out_version.json> [old_u2]
src,dst=sys.argv[1],sys.argv[2]
here=os.path.dirname(os.path.abspath(__file__))
s=open(src).read()
h=open(os.path.join(here,'helper.js')).read().rstrip('\n')+"\n"
def rep(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80])
    return s.replace(a,b)
a1='const lW=["jpg","jpeg","png","gif","webp","heic","heif"],cW=5*1024*1024;async function dW(e,t,n="en"){var c,d;const r=(t.name.split(".").pop()??"").toLowerCase();'
b1=h+'const lW=["jpg","jpeg","png","gif","webp","heic","heif"],cW=5*1024*1024;async function dW(e,t,n="en"){var c,d;let r=(t.name.split(".").pop()??"").toLowerCase();'
s=rep(s,a1,b1)
a2='if(t.size>cW)return{error:be(n,"That photo is {0} MB. The limit is 5 MB — try a smaller one.","Esa foto pesa {0} MB y el límite es 5 MB. Intente con una más pequeña.",[(t.size/1024/1024).toFixed(1)])};'
b2='{const owS=await owPsPhoto(t);if(owS.error)return{error:owS.error==="encode"?u(n,"This browser couldn\'t prepare that photo. Try another browser or save it as a JPG.","Este navegador no pudo preparar esa foto. Pruebe otro navegador o guárdela como JPG."):u(n,"We couldn\'t read that photo. Save it as a JPG or PNG and try again.","No pudimos leer esa foto. Guárdela como JPG o PNG e inténtelo de nuevo.")};t=owS.file,r=(t.name.split(".").pop()??"").toLowerCase()}if(t.size>cW)return{error:u(n,"This browser couldn\'t prepare that photo. Try another browser or save it as a JPG.","Este navegador no pudo preparar esa foto. Pruebe otro navegador o guárdela como JPG.")};'
s=rep(s,a2,b2)
a3='if(t.size>FU)return{error:"size"};'
b3='{const owS=await owPsLogo(t);if(owS.error)return{error:owS.error};t=owS.file}if(t.size>FU)return{error:"encode"};'
s=rep(s,a3,b3)
a4='X.error==="type"?u(n,"Use a PNG, JPG or WebP image.","Use una imagen PNG, JPG o WebP."):X.error==="size"?'
b4='X.error==="type"?u(n,"Use a PNG, JPG or WebP image.","Use una imagen PNG, JPG o WebP."):X.error==="decode"?u(n,"We couldn\'t read that image. Try a different PNG, JPG or WebP.","No pudimos leer esa imagen. Pruebe otra PNG, JPG o WebP."):X.error==="encode"?u(n,"This browser couldn\'t prepare that image. Try another browser or a different PNG, JPG or WebP.","Este navegador no pudo preparar esa imagen. Pruebe otro navegador u otra PNG, JPG o WebP."):X.error==="size"?'
s=rep(s,a4,b4)
old='const u2="'+(sys.argv[6] if len(sys.argv)>6 else "20261218140000-uatcap6")+'"'
new='const u2="'+sys.argv[3]+'"'
s=rep(s,old,new)
open(dst,'w').write(s)
v={"buildId":sys.argv[3],"builtAt":sys.argv[4]}
open(sys.argv[5],'w').write(json.dumps(v)+"\n")
