#!/usr/bin/env python3
"""combined3d on combined3c (bca291dd): multi-word spaced variants; clearing Pickup forgets the remembered pickup. Never deletes a chunk.
Usage: python3 build_combined3d.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0); OLDPA=re.search(r'PlacesAny-[A-Za-z0-9_-]+\.js',idx).group(0)
pa=rd(OLDPA)
old=pa[pa.index('function owSp(q){'):pa.index('\n',pa.index('function owSp(q){'))]
new=('function owSp(q){const toks=String(q||"").trim().split(/\\s+/).filter(Boolean),k=toks.reduce((b,t,i)=>/^\\p{L}{8,30}$/u.test(t)&&(b<0||t.length>toks[b].length)?i:b,-1);if(k<0)return[];const s=toks[k],n=s.length,V=/[aeiouáéíóúü]/i,out=[];'
 'for(let i=3;i<=n-3;i++){const L=s.slice(0,i),R2=s.slice(i);if(!V.test(L)||!V.test(R2))continue;out.push({t:L+" "+R2,sc:Math.min(i,n-i)+(V.test(L[i-1])&&!V.test(R2[0])?4:0)})}'
 'return out.sort((a,b)=>b.sc-a.sc).slice(0,3).map(x=>{const c=toks.slice();c[k]=x.t;return c.join(" ")})}')
pa=pa.replace(old,new)
pan='PlacesAny-'+h8(pa)+'.js'
rq=rd(OLDREQ).replace(OLDPA,pan)
rq=once(rq,'else if(OWPKp.current)sessionStorage.setItem("ow_ride_pucleared_"+P,"1")','else if(OWPKp.current){sessionStorage.setItem("ow_ride_pucleared_"+P,"1");localStorage.removeItem("ow_ride_lastpu_"+P);OWPKs.current=null}')
rqn='Request-Rc'+h8(rq)+'.js'
idx=idx.replace(OLDREQ,rqn).replace(OLDPA,pan); assert idx.count(rqn)==2 and idx.count(pan)==2
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1; idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
w(pan,pa); w(rqn,rq); w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T02:30:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'places':pan}))
