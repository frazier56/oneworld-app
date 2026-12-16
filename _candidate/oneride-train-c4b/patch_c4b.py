import sys,hashlib,base64
src,out=sys.argv[1],sys.argv[2]
s=open(src).read()
old='i.disabled=!1,i.removeAttribute("aria-disabled")'
new='(()=>{const k=Object.keys(i).find(x=>x.indexOf("__reactProps$")===0),d=k?!!i[k].disabled:!0;i.disabled=d,i.removeAttribute("aria-disabled")})()'
assert s.count(old)==1
s=s.replace(old,new)
open(out,'w').write(s)
h=base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest())[:8].decode()
print(h)
