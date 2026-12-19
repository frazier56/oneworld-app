import re,sys
M='/home/claude/rd2/main/'
src=open(M+'RideDetail-Qr2-pc4.js').read()
d1=open('/home/claude/rd2/done1.js').read()
# reuse DONE1's helper block, then replace OwNear / OwSlide
a=d1.index('/*RIDEDONE1-START*/');b=d1.index('/*RIDEDONE1-END*/')+len('/*RIDEDONE1-END*/\n')
old=d1[a:b]
s=src
def rep(o,n,cnt=1):
    global s
    assert s.count(o)==cnt,(o[:90],s.count(o))
    s=s.replace(o,n)
def sub(o,n):
    global old
    assert old.count(o)==1,(o[:90],old.count(o))
    old=old.replace(o,n)
old=old.replace('RIDEDONE1','RIDEDONE2')
# ---- new OwNear
i0=old.index('/* Driver is "near"');i1=old.index('function OwSlide(')
NEAR=r'''/* "Near" needs LIVE granted location permission (never stored consent), a fresh, accurate, in-order fix, and the same ride/driver/drop-off. Anything uncertain = plain control. */
function OwNear(e,isRider){
const drv=e.booked_driver_id||"",dp=owNavPt(e.dropoff),hasPt=!!dp&&dp.lat!=null,
active=!isRider&&e.status==="in_progress"&&!e.completion_due_at&&!e.completion_held_at&&hasPt,
la=hasPt?dp.lat:0,ln=hasPt?dp.lng:0,key=e.id+"|"+drv+"|"+la+"|"+ln,[nr,setNr]=m.useState("");
m.useEffect(()=>{setNr("");if(!active)return;
let dead=!1,watching=!1,stop=()=>{},tm=null,poll=null,last=0,st=null,seq=0;
const clr=()=>{if(tm){clearTimeout(tm);tm=null}},
off=()=>{watching=!1;clr();try{stop()}catch{}stop=()=>{};setNr("")},
on=p=>{if(dead||!watching||!p)return;const ts=Number(p.ts),now=Date.now();
if(!Number.isFinite(ts)||ts<=last)return;
if(ts>now+5e3){clr();setNr("");return}
last=ts;clr();const d=owHav(p.lat,p.lng,la,ln),age=now-ts,ok=Number.isFinite(d)&&age<=6e4&&p.acc!=null&&p.acc<=100&&d<=150;
setNr(ok?key:"");if(ok)tm=setTimeout(()=>{if(!dead)setNr("")},Math.max(1,6e4-age))},
apply=g=>{if(dead)return;if(g&&!watching){watching=!0;stop=owGeoWatch(on,()=>{if(dead)return;setNr("");chk()})}else if(!g&&watching)off()},
chk=()=>{if(dead)return;const q=++seq,got=g=>{if(!dead&&q===seq)apply(!!g)};
try{const n=owNativeGeo();
if(n){if(typeof n.checkPermissions!=="function"){got(!1);return}n.checkPermissions().then(r=>got(r&&r.location==="granted"),()=>got(!1));return}
if(!navigator.permissions||typeof navigator.permissions.query!=="function"||!navigator.geolocation){got(!1);return}
navigator.permissions.query({name:"geolocation"}).then(p=>{if(dead||q!==seq)return;if(st&&st!==p)st.onchange=null;st=p;p.onchange=()=>chk();got(p.state==="granted")},()=>got(!1))}catch{got(!1)}};
const vis=()=>{document.visibilityState==="visible"&&chk()};
document.addEventListener("visibilitychange",vis);poll=setInterval(chk,3e3);chk();
return()=>{dead=!0;seq++;clr();clearInterval(poll);document.removeEventListener("visibilitychange",vis);try{if(st)st.onchange=null}catch{}try{stop()}catch{}stop=()=>{}}},[active,key]);
return active&&nr===key}
'''
old=old[:i0]+NEAR+old[i1:]
# ---- OwSlide scope
sub('function OwSlide({label,busyLabel,busy,onDone,lang:r}){','function OwSlide({label,busyLabel,busy,onDone,sk,lang:r}){')
sub('bz.current=!!busy;','bz.current=!!busy;const skr=m.useRef(sk);skr.current=sk;')
sub('m.useEffect(()=>{if(!busy){setDx(0);setDg(!1)}},[busy]);','m.useEffect(()=>{if(!busy){setDx(0);setDg(!1)}},[busy]);\nm.useEffect(()=>{dr.current=null;lk.current=!1;setDx(0);setDg(!1)},[sk]);')
sub('dr.current={x:ev.clientX-dxr.current,id:ev.pointerId,mx:mx()};','dr.current={x:ev.clientX-dxr.current,id:ev.pointerId,mx:mx(),sk:skr.current};')
sub('dr.current=null;setDg(!1);if(dxr.current>=d.mx*.9){setDx(d.mx);fire()}else setDx(0)}','dr.current=null;setDg(!1);if(d.sk!==skr.current||bz.current){setDx(0);return}if(dxr.current>=d.mx*.9){setDx(d.mx);fire()}else setDx(0)}')
sub('function move(ev){const d=dr.current;if(!d||d.id!==ev.pointerId)return;','function move(ev){const d=dr.current;if(!d||d.id!==ev.pointerId)return;if(d.sk!==skr.current){dr.current=null;setDg(!1);setDx(0);return}')
sub('onClick:ev=>{if(ev.detail===0)fire()}','onKeyDown:ev=>{if(ev.repeat)ev.preventDefault()},onClick:ev=>{if(ev.detail===0)fire()}')
COMP=old
# ---- page edits (same as DONE1, on Qr2)
rep('function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){',COMP+'function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){')
rep('const O=!!(e.driver_arrived_at||e.driver_started_at),x=new Date(e.pickup_at)','const OWnr=OwNear(e,o),OWsk=e.id+"|"+(o?"r":"d")+"|"+e.status+"|"+(e.completion_due_at?1:0)+(e.completion_held_at?1:0),O=!!(e.driver_arrived_at||e.driver_started_at),x=new Date(e.pickup_at)')
rep('let E=null,R=null,n=null;return e.status==="completed"','let E=null,R=null,n=null,OWsl=null;return e.status==="completed"')
rep('o||(n={step:"completed",label:t(r,"Complete ride","Terminar viaje")})','o||(OWnr?OWsl={step:"completed",label:t(r,"Slide to complete","Deslice para terminar"),busyLabel:t(r,"Completing\u2026","Terminando\u2026")}:n={step:"completed",label:t(r,"Complete ride","Terminar viaje")})')
og='o&&p&&!N&&a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[a.jsx("button",{type:"button",disabled:s,onClick:()=>void j(),className:"ow-tap min-h-[44px] rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300",children:t(r,"Not completed","No terminado")}),a.jsx("button",{type:"button",disabled:s,onClick:()=>b("confirm_completed"),className:"btn-primary min-h-[44px] disabled:opacity-50",children:t(r,"Completed","Terminado")})]}),'
ng='o&&p&&!N&&a.jsx("button",{type:"button",disabled:s,onClick:()=>void j(),className:"ow-tap min-h-[44px] w-full rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300",children:t(r,"Not completed","No terminado")}),'
rep(og,ng)
rep('a.jsx(OwQrBtn,{ride:e,isRider:o,lang:r})]})}const tt=','a.jsx(OwQrBtn,{ride:e,isRider:o,lang:r}),OWsl&&a.jsx(OwSlideBar,{children:a.jsx(OwSlide,{label:OWsl.label,busyLabel:OWsl.busyLabel,busy:s,sk:OWsk,onDone:()=>b(OWsl.step),lang:r})}),o&&p&&!N&&a.jsx(OwSlideBar,{children:a.jsx(OwSlide,{label:t(r,"Slide to confirm","Deslice para confirmar"),busyLabel:t(r,"Confirming\u2026","Confirmando\u2026"),busy:s,sk:OWsk,onDone:()=>b("confirm_completed"),lang:r})})]})}const tt=')
# ---- inherited: reread failure keeps last same-ride state + read-only Retry; other-ride state never leaks
rep('const[OWrb,OWsetRb]=m.useState(!1);','const[OWrb,OWsetRb]=m.useState(!1),[OWst,OWsetSt]=m.useState(!1),OWlk=m.useRef(e);')
rep('const OWt=++OWq.current,OWok=()=>OWt===OWq.current&&OWid.current===e;try{OWvgo();','const OWt=++OWq.current,OWok=()=>OWt===OWq.current&&OWid.current===e;if(OWlk.current!==e){OWlk.current=e;b(null);y(null);v(null);OWsetSt(!1)}try{OWvgo();')
rep('if(!OWok())return;s(u);if(','if(!OWok())return;s(u);OWsetSt(!1);if(')
rep('}catch{OWok()&&s(null)}},[e,i]);','}catch{if(OWok()){OWsetSt(!0);s(pr=>pr&&pr.ride&&String(pr.ride.id).toLowerCase()===String(e).toLowerCase()?pr:null)}}},[e,i]);')
SN='''const OWsn=OWst?a.jsxs("div",{role:"status","data-ow":"ride-reread-failed",className:"mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-500/50 px-3 py-2 text-[13px] font-bold",children:[a.jsx("span",{children:t(o,"Couldn't refresh this ride. Showing the last saved view.","No se pudo actualizar este viaje. Se muestra la \u00faltima vista guardada.")}),a.jsx("button",{type:"button","data-ow":"ride-reread-retry",disabled:OWrb,onClick:()=>{OWrb||(OWsetRb(!0),p().finally(()=>OWsetRb(!1)))},className:"ow-tap min-h-[44px] shrink-0 rounded-xl border px-3",children:t(o,"Retry","Reintentar")})]}):null;'''
rep('if(r===void 0)return a.jsxs("div",{children:',SN+'if(r===void 0||r&&r.ride&&String(r.ride.id).toLowerCase()!==String(e).toLowerCase())return a.jsxs("div",{children:')
rep('if(r===null)return a.jsxs("div",{className:"pb-10",children:[a.jsx(U,{children:t(o,"Ride","Viaje")}),','if(r===null)return a.jsxs("div",{className:"pb-10",children:[a.jsx(U,{children:t(o,"Ride","Viaje")}),OWsn,')
rep('return a.jsxs("div",{className:"pb-10",children:[a.jsx(U,{children:t(o,"Ride","Viaje")}),a.jsxs("section",{className:"card mt-4 !p-4"','return a.jsxs("div",{className:"pb-10",children:[a.jsx(U,{children:t(o,"Ride","Viaje")}),OWsn,a.jsxs("section",{className:"card mt-4 !p-4"')
rep('lang:o,busy:l,dispute:','lang:o,busy:l||OWst,dispute:')
rep('busy:l||O,','busy:l||O||OWst,')
open('/home/claude/rd2/out/RideDetail-Done2.js','w').write(s)
print('ok',len(src),len(s))
