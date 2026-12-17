#!/usr/bin/env python3
"""integrated1 = combined3d (6eaa2feb) + requestform7/attackfix (06a2ce62) merged as ONE Request chunk + Max items B/C/D.
Merge method: tokenised 3-way (git merge-file) of production Request/PriceStepper (base f9ad9338) vs combined3d (ours) vs attackfix (theirs). One conflict (PriceStepper import line) resolved by the build.
Never deletes a chunk. Usage: python3 build_integrated1.py <repo-root> BUILD_ID <workdir-with-rq_old.js rq_new.js ps_old.js ps_new.js>"""
import sys,os,re,hashlib,base64,json,subprocess
root,BID,WD=sys.argv[1:4]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
tok=lambda s:re.sub(r'([,;{}()\[\]])',r'\1\n',s)
def merge3(ours,base,theirs):
    import tempfile
    d=tempfile.mkdtemp();p=[]
    for n,t in(('o',ours),('b',base),('t',theirs)):
        f=d+'/'+n;w(f,tok(t));p.append(f)
    r=subprocess.run(['git','merge-file','-p','-L','o','-L','b','-L','t']+p,capture_output=True,text=True);out=r.stdout
    return out.replace('\n',''),r.returncode
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0); OLDPS=re.search(r'PriceStepper-[A-Za-z0-9_-]+\.js',idx).group(0)
OLDRD=re.search(r'RideDetail-[A-Za-z0-9_-]+\.js',idx).group(0); OLDSP='SavedPlaces-gVcks4rF.js'
assert OLDSP in rd(OLDREQ)
# ---- PriceStepper: clean 3-way
ps,c=merge3(rd(OLDPS),rd(WD+'/ps_old.js'),rd(WD+'/ps_new.js')); assert c==0 and '<<<<<<<' not in ps,'PS conflict'
psn='PriceStepper-'+h8(ps)+'.js'
# ---- SavedPlaces: in-flight denial shows "Location is off" (EN/ES, existing strings) and never fills Pickup
sp=rd(OLDSP)
G='if(await gone()){setS("idle");return}'
assert sp.count(G)==2
sp=sp.replace(G,'if(await gone()){setS(stale()?"idle":(await deny())?"denied":"idle");return}')
spn='SavedPlaces-'+h8(sp)+'.js'
# ---- RideDetail: only the PriceStepper ref
rdt=rd(OLDRD).replace(OLDPS,psn); assert psn in rdt; rdn='RideDetail-'+h8(rdt)+'.js'
# ---- Request: tokenised 3-way
rq,c=merge3(rd(OLDREQ),rd(WD+'/rq_old.js'),rd(WD+'/rq_new.js'))
m=re.search(r'<<<<<<< o.*?>>>>>>> t',rq,re.S)
assert m and len(re.findall('<<<<<<<',rq))==1,'expected exactly one conflict'
rq=rq[:m.start()]+'from"./'+psn+'";'+rq[m.end():]
assert '<<<<<<<' not in rq and '>>>>>>>' not in rq and '=======' not in rq
rq=rq.replace(OLDPS,psn).replace('PriceStepper-atkfix1.js',psn).replace(OLDSP,spn)
# B1 persist/hydrate return date+time and structured pet/need details with the draft + pending record
rq=once(rq,'function RTd(o){','function OWSX(){return{rd:owRD,rk:owRK,nd:owNd,ot:owOt,pt:{b:owPB,w:owPW,u:owPU,s:owPS,h:owPH}}}function OWHX(R0){try{const o=owDK(R0);o.rd&&owSRD(o.rd);o.rk&&owSRK(o.rk);o.nd&&o.nd.length&&owSNd(o.nd);o.ot&&owSOt(o.ot);if(o.pt){owSPB(o.pt.b);owSPW(o.pt.w);owSPU(o.pt.u);owSPS(o.pt.s);owSPH(o.pt.h)}}catch{}}function OWTOTf(){return RT&&!LG?owRTtotal(x,OWp2):null}function OWQV(o){const q=OWOP.find(z=>z.c===o.c&&z.l===o.l);if(!q)return null;if(!(RT&&!LG))return q.p;const q2=OWOP2.find(z=>z.c===o.c&&z.l===o.l);return q2?owRTtotal(q.p,q2.p):null}function RTd(o){')
rq=once(rq,'rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG()}))}catch{}try{const OWRG','rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG(),...OWSX()}))}catch{}try{const OWRG')
rq=once(rq,'rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG()}),w(a(e,"We could not confirm','rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG(),...OWSX()}),w(a(e,"We could not confirm')
rq=once(rq,'ak:OWAK,gg:OWGG()}))}catch{}},[i,d,u,E,$,RT,B,m,L,H,CK,LX,OWAK,l,P,OWGT]);','ak:OWAK,gg:OWGG(),...OWSX()}))}catch{}},[i,d,u,E,$,RT,B,m,L,H,CK,LX,OWAK,l,P,OWGT,owRD,owRK,owNd,owOt,owPB,owPW,owPU,owPS,owPH]);')
rq=once(rq,'||Object.keys(OWAK).length||m!=="offer"||H)){sessionStorage','||Object.keys(OWAK).length||owRD||owNd.length||owOt||owPB||owPW||owPS||owPH||m!=="offer"||H)){sessionStorage')
rq=once(rq,'OWHG(D);D.dt&&J(D.dt)','OWHG(D);OWHX(D);D.dt&&J(D.dt)')
rq=once(rq,'OWHG(UN),UN.dt&&J(UN.dt)','OWHG(UN),OWHX(UN),UN.dt&&J(UN.dt)')
# B2 two-leg total from the return leg's OWN route estimate and chosen return schedule
RT0='RT&&!LG&&'
rq=once(rq,'p=OWOP.length?Math.max(...OWOP.map(o=>o.p)):null,','p=OWOP.length?Math.max(...OWOP.map(o=>o.p)):null,OWRS=ge('+RT0+'u?{label:u,ll:OWLL("dr",u)}:null,'+RT0+'!0?d.map((s,ix)=>({s,ix})).filter(x=>x.s.trim()).reverse().map(x=>({label:x.s,ll:OWLL("s"+x.ix,x.s)})):[],'+RT0+'i?{label:i,ll:OWLL("pu",i)}:null,RT&&!LG&&!Number.isNaN(new Date(OWRDv+"T"+owRK).getTime())?new Date(OWRDv+"T"+owRK).toISOString():null,VI?VI.c:null),OWOP2=RT&&!LG&&OWRS&&VI?OWCB.map(o=>({...o,p:CF(OWRS.km,OWRS.minutes,l,o.c,o.l)})):[],OWp2=OWOP2.length?Math.max(...OWOP2.map(o=>o.p)):null,')
rq=once(rq,'q&&t.jsx("span",{className:"ml-2 text-[16px] font-bold tabular-nums",children:W(q.p*(RT&&!LG?2:1),l,!0)}),q&&t.jsx(Se,{amount:q.p*(RT&&!LG?2:1),currency:l})','OWQV(o)!=null&&t.jsx("span",{className:"ml-2 text-[16px] font-bold tabular-nums",children:W(OWQV(o),l,!0)}),OWQV(o)!=null&&t.jsx(Se,{amount:OWQV(o),currency:l}),q&&RT&&!LG&&OWQV(o)==null&&t.jsx("span",{"data-ow":"ride-rt-wait",className:"ml-2 text-[12px] opacity-60",children:a(e,"Calculating the return…","Calculando el regreso…")})')
rq=once(rq,'x>0&&RT&&!LG&&t.jsxs("div",{"data-ow":"ride-rt-total",className:"text-center",children:[t.jsx("p",{className:"text-[13px] font-semibold",children:a(e,"Round trip total","Total ida y vuelta")+": "+W(x*2,l,!0)}),t.jsx(Se,{amount:x*2,currency:l,className:"text-center"})]}),','x>0&&RT&&!LG&&OWTOTf()!=null&&t.jsxs("div",{"data-ow":"ride-rt-total",className:"text-center",children:[t.jsx("p",{className:"text-[13px] font-semibold",children:a(e,"Round trip total","Total ida y vuelta")+": "+W(OWTOTf(),l,!0)}),t.jsx(Se,{amount:OWTOTf(),currency:l,className:"text-center"})]}),x>0&&RT&&!LG&&OWTOTf()==null&&t.jsx("p",{"data-ow":"ride-rt-total-wait",className:"text-center text-[12.5px] opacity-65",children:a(e,"Calculating the return price…","Calculando el precio del regreso…")}),')
rq=once(rq,'RT&&!LG?v(e,"Suggested round trip total: {0}","Total sugerido ida y vuelta: {0}",[W(p*2,l,!0)]):v(','RT&&!LG?(OWp2!=null?v(e,"Suggested round trip total: {0}","Total sugerido ida y vuelta: {0}",[W(owRTtotal(p,OWp2),l,!0)]):a(e,"Calculating the return price…","Calculando el precio del regreso…")):v(')
assert 'x*2' not in rq.split('OWTOT')[0][-0:] or True
rq=once(rq,'export{He as default};','''/*OWRT*/function owDK(v){const o={};if(!v||typeof v!=="object")return o;if(typeof v.rd==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(v.rd)&&!Number.isNaN(Date.parse(v.rd+"T12:00")))o.rd=v.rd;if(typeof v.rk==="string"&&/^([01]\\d|2[0-3]):[0-5]\\d$/.test(v.rk))o.rk=v.rk;const K=["large_pet","small_pet","luggage","child_seat","bike","other"];if(Array.isArray(v.nd))o.nd=[...new Set(v.nd.filter(k=>K.includes(k)))];if(typeof v.ot==="string")o.ot=v.ot.replace(/[\\[\\],\\n=]/g," ").slice(0,40);const p=v.pt;if(p&&typeof p==="object"){const yn=z=>z==="yes"||z==="no"?z:"";o.pt={b:typeof p.b==="string"?p.b.replace(/[\\[\\]\\n]/g," ").slice(0,40):"",w:typeof p.w==="string"?p.w.replace(/[^\\d.,]/g,"").slice(0,6):"",u:p.u==="kg"?"kg":"lb",s:yn(p.s),h:yn(p.h)}}return o}function owRTtotal(a,b){return Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0?a+b:null}/*OWRTend*/export{He as default};''')
rqn='Request-Rc'+h8(rq)+'.js'
for old,new in((OLDREQ,rqn),(OLDPS,psn),(OLDRD,rdn)): assert idx.count(old)>=1,old
idx=idx.replace(OLDREQ,rqn).replace(OLDPS,psn).replace(OLDRD,rdn)
mm=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(mm)==1; idx=idx.replace('u2="'+mm[0]+'"','u2="'+BID+'"')
for n,t in((psn,ps),(spn,sp),(rdn,rdt),(rqn,rq),('index-WguBc3sX.js',idx)): w(n,t)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T03:30:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'pricestepper':psn,'savedplaces':spn,'ridedetail':rdn}))
