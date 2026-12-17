import json,re,unicodedata
def norm(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
CLS={'r':'regular','c':'comfort','s':'small_suv','l':'large_suv','v':'van','b':'bus'}
BODY={'r':'car','c':'sedan','s':'suv','l':'suv','v':'van','b':'bus'}
SEATS={'r':5,'c':5,'s':5,'l':7,'v':8,'b':25}
rows={};order=[]
def add(make,model,cls,lux,seats,mk,y0=1980,y1=2035,src='seed'):
    k=(norm(make),norm(model),y0,y1,mk)
    if not k[1] or k in rows: return
    rows[k]=(make,model,y0,y1,seats,BODY[cls],CLS[cls],lux,mk,src)
d=json.load(open('client_cat.json'))
d['OW_CAT_BASE']=[[mm,[t for t in tt if not(mm=='toyota' and t=='coaster')],c,l] for mm,tt,c,l in d['OW_CAT_BASE']]
for key,mk in (('OW_CAT_BASE','both'),('OW_CAT_CO','co'),('OW_CAT_US','us')):
    for make,toks,c,lux in d[key]:
        for t in toks: add(make,t,c,bool(lux),SEATS[c],mk,src='client')
for l in open('extras.txt'):
    l=l.rstrip('\n')
    if not l: continue
    p=l.split('|');make,toks,c,seats=p[0],p[1].split(','),p[2],int(p[3]);lux=len(p)>4 and p[4]=='L'
    for t in toks:
        y0,y1=1980,2035
        if '@' in t:
            t,r=t.split('@');y0,y1=map(int,r.split('-'))
        add(make,t.strip(),c,lux,seats,'both',y0,y1)
OV={('porsche','cayenne'):('s',5),('porsche','panamera'):('c',4),('porsche','taycan'):('c',4),('bmw','x5'):('s',5),('bmw','x6'):('s',5),('bmw','m x5'):('s',5),('bmw','x5 m'):('s',5),('bmw','x6 m'):('s',5),('bentley','bentayga'):('s',5),('bentley','flying spur'):('c',4),('bentley','continental gt'):('c',4),('lamborghini','urus'):('s',5),('aston martin','dbx'):('s',5),('porsche','cayenne coupe'):('s',5),('porsche','cayenne e hybrid'):('s',5),('porsche','cayenne turbo'):('s',5),('porsche','macan ev'):('s',5),('bentley','bentayga ewb'):('s',5),('bentley','mulsanne'):('c',4),('lamborghini','huracan'):('c',2),('lamborghini','aventador'):('c',2),('aston martin','db11'):('c',4),('aston martin','vantage'):('c',2),('aston martin','dbs'):('c',4),('tesla','cybertruck'):('r',5),('bentley','continental flying spur'):('c',4)}
for k in list(rows):
    ov=OV.get((k[0],k[1]))
    if ov:
        c,sv=ov;m,md,y0,y1,_,_,_,lux,mk,src=rows[k];rows[k]=(m,md,y0,y1,sv,BODY[c],CLS[c],lux,mk,src)
# coaster plain -> bus (remove van duplicate)
rows.pop((norm('toyota'),norm('coaster'),1980,2035,'both'),None) if False else None
# Lee's example explicit
rows.pop((norm('lexus'),norm('tx 350'),1980,2035,'both'),None)
add('lexus','tx 350','l',True,7,'both',2024,2035);add('lexus','tx','l',True,7,'both',2024,2035)
def q(s):return "'"+s.replace("'","''")+"'"
out=[]
for k,(make,model,y0,y1,seats,body,cls,lux,mk,src) in rows.items():
    out.append("(%s,%s,%s,%s,%d,%d,%s,%s,%s,%s,%s)"%(q(norm(make)),q(norm(model)),q(make),q(model),y0,y1,seats,q(body),q(cls),'true' if lux else 'false',q(mk)))
print(len(out))
open('catalog_values.sql','w').write(",\n".join(out))

# ---- compact grouped output
from collections import OrderedDict
g=OrderedDict()
for k,(make,model,y0,y1,seats,body,cls,lux,mk,src) in rows.items():
    g.setdefault((make,cls,seats,lux,mk,y0,y1),[]).append(model)
lines=[]
for (make,cls,seats,lux,mk,y0,y1),ms in g.items():
    lines.append("(%s,%s,%s,%d,%s,%s,%d,%d)"%(q(make),q(",".join(ms)),q(cls),seats,'true' if lux else 'false',q(mk),y0,y1))
open('catalog_compact.sql','w').write(",\n".join(lines))
print(len(lines),sum(len(l) for l in lines))
