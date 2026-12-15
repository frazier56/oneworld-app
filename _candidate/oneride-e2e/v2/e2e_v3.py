import hashlib,base64,os,glob,subprocess,json
R='/tmp/relob/'
OLD_E='index-DpAwH6VP.js'; OLD_R='RideDetail-58TTOM8P.js'; OLD_V='Vehicle-Ct2QWs1M.js'; OLD_B='20261214190328-9a09e01'
def sub1(s,old,new,label):
    n=s.count(old); assert n==1,(label,n); return s.replace(old,new)
e=open(R+OLD_E,encoding='utf8').read()
# --- review sheet: focus, status, pending catalog, snooze failure
e=sub1(e,'children:a.jsx("div",{className:"max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-3xl','children:a.jsx("div",{ref:E=>{E&&!E.dataset.owf&&(E.dataset.owf="1",E.setAttribute("tabindex","-1"),E.focus({preventScroll:!0}))},className:"max-h-[92svh] w-full max-w-md overflow-y-auto outline-none rounded-t-3xl','focus')
e=sub1(e,'v?a.jsx("p",{className:"py-10 text-center text-[16px] font-extrabold",children:u(n,"Thanks — your review is in."','v?a.jsx("p",{role:"status",className:"py-10 text-center text-[16px] font-extrabold",children:u(n,"Thanks — your review is in."','thanks')
e=sub1(e,'[owSub,owSetSub]=m.useState(null),','[owSub,owSetSub]=m.useState(null),[owCat,owSetCat]=m.useState(!1),','catstate')
e=sub1(e,'.order("sort").then(({data:P})=>{E&&h(P??[])}),()=>{E=!1}','.order("sort").then(({data:P})=>{E&&(h(P??[]),owSetCat(!0))},()=>{E&&(h([]),owSetCat(!0))}),()=>{E=!1}','catfx')
e=sub1(e,'async function _(){if(!r||p||r<=3&&x.length>0&&o.length===0)return;','async function _(){if(!r||p||r<=3&&(!owCat||x.length>0&&o.length===0))return;','guard')
e=sub1(e,'disabled:p||!r||r<=3&&x.length>0&&o.length===0,onClick:()=>void _()','disabled:p||!r||r<=3&&(!owCat||x.length>0&&o.length===0),onClick:()=>void _()','btn')
e=sub1(e,'r>0&&r<=3&&x.length>0&&o.length===0&&a.jsx("p",{role:"status"','r>0&&r<=3&&!owCat&&a.jsx("p",{role:"status",className:"mt-2 text-center text-[12.5px] font-bold opacity-70",children:u(n,"Loading reasons…","Cargando motivos…")}),r>0&&r<=3&&x.length>0&&o.length===0&&a.jsx("p",{role:"status"','pendhint') if 'r>0&&r<=3&&x.length>0&&o.length===0&&a.jsx("p",{role:"status"' in e else e
e=sub1(e,'async function S(){p||(g(!0),await C.rpc("snooze_review_prompt",{p_prompt:e.prompt_id}),g(!1),t())}','async function S(){if(!p){g(!0),b(null);try{const{error:E}=await C.rpc("snooze_review_prompt",{p_prompt:e.prompt_id});if(g(!1),E){b(u(n,"That didn\'t go through. Try again.","No se envió. Intente de nuevo."));return}t()}catch{g(!1),b(u(n,"That didn\'t go through. Try again.","No se envió. Intente de nuevo."))}}}','snooze')
# --- RideDetail: focus panel, one geo at a time, verified emergency contacts only
r=open(R+OLD_R,encoding='utf8').read()
r=sub1(r,'const[g,s]=m.useState(!1),[l,w]=m.useState(null);function share(){w(null);if(!navigator.geolocation){w("nogeo");return}navigator.geolocation.getCurrentPosition(','const[g,s]=m.useState(!1),[l,w]=m.useState(null),owP=m.useRef(null),owG=m.useRef(!1);m.useEffect(()=>{g&&owP.current&&owP.current.focus()},[g]);function share(){if(owG.current)return;w(null);if(!navigator.geolocation){w("nogeo");return}owG.current=!0;navigator.geolocation.getCurrentPosition(','share')
r=sub1(r,'w(_&&_.name==="AbortError"?null:"err")}},()=>w("nogeo"),','w(_&&_.name==="AbortError"?null:"err")}finally{owG.current=!1}},()=>{owG.current=!1;w("nogeo")},','geo')
r=sub1(r,'g&&a.jsxs(a.Fragment,{children:[a.jsx(le,{ride:e,lang:o}),a.jsx("button",{type:"button",onClick:share','g&&a.jsxs("div",{ref:owP,tabIndex:-1,role:"group","aria-label":t(o,"Emergency help","Ayuda de emergencia"),className:"space-y-2 outline-none",children:[a.jsx(le,{ride:e,lang:o}),a.jsx("button",{type:"button",onClick:share','panel')
r=sub1(r,'Xe={CO:"123",US:"911",PR:"911",CA:"911",MX:"911",PA:"911",CR:"911",SV:"911",AR:"911",PE:"105",CL:"133",EC:"911",VE:"911",DO:"911",BR:"190",GB:"999",AU:"000",NZ:"111",IN:"112",JP:"110",CN:"110",RU:"112",TH:"191"}','Xe={CO:"123",US:"911",PR:"911",CA:"911",MX:"911",GB:"999",AU:"000",NZ:"111"}','xe')
r=sub1(r,'s=i?Xe[i]??"112":null,d=s?','s=i?Xe[i]??null:null,d=s?','s')
r=sub1(r,'i?null:a.jsx("p",{className:"text-[12.5px]","data-ow":"ride-emergency-unknown"','s?null:a.jsx("p",{className:"text-[12.5px]","data-ow":"ride-emergency-unknown"','unk')
r=sub1(r,'We could not confirm this trip\'s country. Call your local emergency number.','We do not have a verified emergency number for this trip\'s country. Call your local emergency number.','unkcopy') if 'We could not confirm this trip\'s country. Call your local emergency number.' in r else r
r=r.replace('No pudimos confirmar el país del viaje. Llame al número de emergencias local.','No tenemos un número de emergencias verificado para el país del viaje. Llame al número de emergencias local.')
# --- Vehicle: newer write wins over an older read; explicit hint after a rejection
v=open(R+OLD_V,encoding='utf8').read()
v=sub1(v,'[owIn,owSetIn]=l.useState([]);if(l.useEffect','[owIn,owSetIn]=l.useState([]),owW=l.useRef(0);if(l.useEffect','w')
v=sub1(v,'if(!c)return;let u=!0;return K(e.id).then(j=>{u&&v(j)}),()=>{u=!1}','if(!c)return;let u=!0;const t0=owW.current;return K(e.id).then(j=>{u&&owW.current===t0&&v(j)}),()=>{u=!1}','read')
v=sub1(v,'{d(!0),h(null);try{const u=await Q(r.concat(owIn));v(u),','{d(!0),h(null),owW.current++;try{const u=await Q(r.concat(owIn));owW.current++,v(u),','write')
v=sub1(v,'children:X(o,i.reason)})','children:X(o,i.reason)+" "+t(o,"Add your photos again: 3 outside and 3 inside.","Agregue sus fotos de nuevo: 3 por fuera y 3 por dentro.")})','rej')
def h8(t): return base64.urlsafe_b64encode(hashlib.sha256(t.encode('utf8')).digest()).decode()[:8]
PH='index-@@ENTRY@@.js'
r_ph=r.replace(OLD_E,PH); v_ph=v.replace(OLD_E,PH)
assert OLD_E not in r_ph and PH in v_ph
nr='RideDetail-'+h8(r_ph)+'.js'; nv='Vehicle-'+h8(v_ph)+'.js'
e=e.replace(OLD_R,nr).replace(OLD_V,nv)
nb='20261215170000-e2e-'+h8(e)[:7].lower()
assert e.count(OLD_B)==1; e=e.replace(OLD_B,nb)
ne='index-'+h8(e)+'.js'
open(R+ne,'w',encoding='utf8',newline='').write(e)
open(R+nr,'w',encoding='utf8',newline='').write(r_ph.replace(PH,ne))
open(R+nv,'w',encoding='utf8',newline='').write(v_ph.replace(PH,ne))
subprocess.check_call(['git','checkout','origin/main','--',OLD_E,OLD_R,OLD_V],cwd=R)
n=0
skip={OLD_E,ne,nr,nv}
files=subprocess.check_output(['git','grep','-l','-a',OLD_E,'origin/main','--','.'],cwd=R).decode().split('\n')
for f in files:
    f=f.replace('origin/main:','')
    if not f or os.path.basename(f) in skip and '/' not in f: continue
    p=R+f
    t=open(p,encoding='utf8',errors='surrogateescape').read()
    if OLD_E in t:
        open(p,'w',encoding='utf8',errors='surrogateescape',newline='').write(t.replace(OLD_E,ne)); n+=1
open(R+'app-version.json','w',newline='').write(json.dumps({"buildId":nb,"builtAt":"2026-12-15T17:00:00.000Z"},separators=(',',':')))
print(ne,nr,nv,nb,n)
