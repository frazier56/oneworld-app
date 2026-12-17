#!/usr/bin/env python3
"""returnlayout1 = production ca43d76b + Lee's 17 Dec 2:26 a.m. ET screenshot correction:
(1) 'Is there a return trip?' toggle is the FIRST control of the schedule block (above any date/time), as in the older forms.
(2) No  -> nothing else shows (one-way = pick up as soon as possible; the app submits a pickup ~2-7 min ahead, kept ahead of now every 15 s; the confirm line says 'As soon as possible').
(3) Yes -> Pickup date + Pickup time, then Return date + Return time, then the existing note.
(4) Hour : minute : AM/PM always on ONE row (scoped CSS around the shared time picker; shared index untouched).
Return-leg form (LG) is unchanged: Date + Time shown, no toggle. Only the Request chunk content changes. Usage: python3 build_returnlayout1.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
rq=rd(OLDREQ)
# module-level helpers
rq=once(rq,'const OWFOC=s=>{','const OWASn=()=>{const d=new Date(Date.now()+12e4);d.setMinutes(Math.ceil(d.getMinutes()/5)*5,0,0);return d},OWTCSS="[data-ow=ride-time-row]>div{flex-wrap:nowrap!important;gap:4px!important}[data-ow=ride-time-row]>div>button[class*=\\"92px\\"]{width:auto!important;flex:1 1 0!important;min-width:0!important;padding-left:8px!important;padding-right:6px!important}[data-ow=ride-time-row]>div>span{flex:0 0 auto}[data-ow=ride-time-row] [data-ow=ampm-toggle] button{min-width:38px!important;padding-left:8px!important;padding-right:8px!important}";const OWFOC=s=>{')
# state: stable as-soon-as-possible time (only used when there is no return trip and this is not the return leg)
rq=once(rq,'[LG,setLG]=r.useState(null),','[LG,setLG]=r.useState(null),[owAs,owSAs]=r.useState(()=>OWASn()),')
rq=once(rq,'b=new Date(`${E}T${$||"08:00"}`),S=ge(','b=!LG&&!RT?owAs:new Date(`${E}T${$||"08:00"}`),S=ge(')
rq=once(rq,'[H,O]=r.useState(!1);r.useEffect(()=>{p!=null&&!H&&C(String(p))},[p,H]);','[H,O]=r.useState(!1);r.useEffect(()=>{const id=setInterval(()=>owSAs(c=>c.getTime()<Date.now()+6e4?OWASn():c),15e3);return()=>clearInterval(id)},[]);r.useEffect(()=>{p!=null&&!H&&C(String(p))},[p,H]);')
rq=once(rq,'const se=b.toLocaleString(','const se=!LG&&!RT?a(e,"As soon as possible","Lo antes posible"):b.toLocaleString(')
# layout
old_pick='t.jsx(f,{label:LG?a(e,"Date","Fecha"):a(e,"Pickup date","Fecha de recogida"),lang:e,children:t.jsx(he,{value:E,onChange:OWKP(J),min:X(new Date)})}),t.jsx(f,{label:LG?a(e,"Time","Hora"):a(e,"Pickup time","Hora de recogida"),lang:e,children:t.jsx(xe,{value:$,onChange:OWKP(K),defaultTime:"08:00"})}),'
tog_start='!LG&&t.jsx(f,{label:a(e,"Is there a return trip?","¿Hay viaje de regreso?"),lang:e,children:t.jsx("div",{className:"space-y-1.5",children:t.jsx(je,{value:RT?"yes":"no",onChange:s=>setRT(s==="yes"),options:[{value:"no",label:a(e,"No","No")},{value:"yes",label:a(e,"Yes","Sí")}]})})}),'
assert rq.count(old_pick+tog_start)==1
new_pick=('t.jsx("style",{"data-ow":"ride-time-css",children:OWTCSS}),(LG||RT)&&t.jsxs("div",{"data-ow":"ride-pickup-fields",className:"space-y-3",children:[t.jsx(f,{label:LG?a(e,"Date","Fecha"):a(e,"Pickup date","Fecha de recogida"),lang:e,children:t.jsx(he,{value:E,onChange:OWKP(J),min:X(new Date)})}),t.jsx(f,{label:LG?a(e,"Time","Hora"):a(e,"Pickup time","Hora de recogida"),lang:e,children:t.jsx("div",{"data-ow":"ride-time-row",children:t.jsx(xe,{value:$,onChange:OWKP(K),defaultTime:"08:00"})})})]}),')
rq=rq.replace(old_pick+tog_start,tog_start+new_pick)
rq=once(rq,'t.jsx(f,{label:a(e,"Return time","Hora de regreso"),lang:e,children:t.jsx(xe,{value:owRK,onChange:OWKP(owSRK),defaultTime:"08:00"})})','t.jsx(f,{label:a(e,"Return time","Hora de regreso"),lang:e,children:t.jsx("div",{"data-ow":"ride-time-row",children:t.jsx(xe,{value:owRK,onChange:OWKP(owSRK),defaultTime:"08:00"})})})')
rqn='Request-Rc'+h8(rq)+'.js'
assert rqn!=OLDREQ
idx=idx.replace(OLDREQ,rqn)
mm=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(mm)==1; idx=idx.replace('u2="'+mm[0]+'"','u2="'+BID+'"')
for n,t in((rqn,rq),('index-WguBc3sX.js',idx)): w(n,t)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T09:30:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'old':OLDREQ}))
