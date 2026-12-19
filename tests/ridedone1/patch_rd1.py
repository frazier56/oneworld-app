import re,sys,shutil
R='/home/claude/rd1/'
src=open(R+'RideDetail-Ver3-pc2.js').read()
s=src
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:80],s.count(old))
    s=s.replace(old,new)

COMP=r'''/*RIDEDONE1-START*/
function owHav(a1,o1,a2,o2){const R=6371e3,d=Math.PI/180,x=(a2-a1)*d,y=(o2-o1)*d,q=Math.sin(x/2)**2+Math.cos(a1*d)*Math.cos(a2*d)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(q)))}
/* Driver is "near" only from a position the app is already allowed to read. Never starts a new permission prompt. */
function OwNear(e,isRider){
const drv=e.booked_driver_id||"",dp=owNavPt(e.dropoff),hasPt=!!dp&&dp.lat!=null,
active=!isRider&&e.status==="in_progress"&&!e.completion_due_at&&!e.completion_held_at&&hasPt,
la=hasPt?dp.lat:0,ln=hasPt?dp.lng:0,[near,setNear]=m.useState(!1);
m.useEffect(()=>{if(!active){setNear(!1);return}
let dead=!1,stop=()=>{};
const go=()=>{if(dead)return;stop=owGeoWatch(p=>{if(dead)return;const d=owHav(p.lat,p.lng,la,ln),fresh=Date.now()-(p.ts||0)<=6e4,acc=p.acc==null||p.acc<=100;setNear(!!(fresh&&acc&&d<=150))},()=>{if(!dead)setNear(!1)})};
let ok=!1;try{ok=!!drv&&owLs(OWLOC_OK+":"+drv)==="1"}catch{}
if(ok)go();else if(navigator.permissions&&navigator.permissions.query){try{navigator.permissions.query({name:"geolocation"}).then(st=>{if(!dead&&st&&st.state==="granted")go()}).catch(()=>{})}catch{}}
return()=>{dead=!0;try{stop()}catch{}}},[active,e.id,drv,la,ln]);
return active&&near}
function OwSlide({label,busyLabel,busy,onDone,lang:r}){
const tr=m.useRef(null),lk=m.useRef(!1),dr=m.useRef(null),dxr=m.useRef(0),bz=m.useRef(!!busy),[dx,setDx0]=m.useState(0),[dg,setDg]=m.useState(!1);
bz.current=!!busy;
const red=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches,TH=44,PD=4;
const setDx=v=>{dxr.current=v;setDx0(v)};
const mx=()=>Math.max(1,(tr.current?tr.current.clientWidth:0)-TH-PD*2-2);
m.useEffect(()=>{if(!busy){setDx(0);setDg(!1)}},[busy]);
function fire(){if(bz.current||lk.current)return;lk.current=!0;setTimeout(()=>{lk.current=!1;if(!bz.current)setDx(0)},1300);try{onDone()}catch{}}
function down(ev){if(bz.current||lk.current)return;if(ev.button!=null&&ev.button!==0)return;try{ev.currentTarget.setPointerCapture(ev.pointerId)}catch{}dr.current={x:ev.clientX-dxr.current,id:ev.pointerId,mx:mx()};setDg(!0)}
function move(ev){const d=dr.current;if(!d||d.id!==ev.pointerId)return;setDx(Math.min(d.mx,Math.max(0,ev.clientX-d.x)))}
function up(ev){const d=dr.current;if(!d||d.id!==ev.pointerId)return;dr.current=null;setDg(!1);if(dxr.current>=d.mx*.9){setDx(d.mx);fire()}else setDx(0)}
function cancel(){dr.current=null;setDg(!1);if(!bz.current)setDx(0)}
const tm=red||dg?"none":"left .18s ease",tw=red||dg?"none":"width .18s ease";
return a.jsxs("div",{ref:tr,"data-ow":"ride-slide",className:"relative w-full select-none overflow-hidden rounded-full border",style:{height:TH+PD*2+"px",borderColor:"rgba(20,184,166,.75)",background:"rgba(20,184,166,.14)",touchAction:"pan-y"},children:[
a.jsx("div",{"aria-hidden":"true",style:{position:"absolute",left:0,top:0,bottom:0,width:dx+TH+PD*2+"px",background:"rgba(20,184,166,.35)",transition:tw}}),
a.jsx("span",{"aria-live":"polite","data-ow":"ride-slide-label",className:"pointer-events-none absolute inset-0 flex items-center justify-center text-center text-[14px] font-bold",style:{paddingLeft:TH+PD*2+4+"px",paddingRight:"14px",whiteSpace:"nowrap"},children:busy?busyLabel:label}),
a.jsx("button",{type:"button",disabled:!!busy,"aria-label":label,"data-ow":"ride-slide-thumb",onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:cancel,onClick:ev=>{if(ev.detail===0)fire()},className:"absolute flex items-center justify-center rounded-full disabled:opacity-60",style:{width:TH+"px",height:TH+"px",top:PD+"px",left:PD+dx+"px",background:"#14B8A6",color:"#0B0F1A",touchAction:"none",transition:tm,cursor:"grab"},children:a.jsx("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:3,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:a.jsx("path",{d:"M6 5l7 7-7 7M13 5l7 7-7 7"})})})]})}
function OwSlideBar({children}){return a.jsx("div",{"data-ow":"ride-slide-bar",style:{position:"sticky",bottom:"calc(env(safe-area-inset-bottom,0px) + 84px)",zIndex:20,padding:"4px",borderRadius:"28px",background:"var(--ow-surface-1,rgba(250,250,248,.96))",boxShadow:"0 4px 18px rgba(11,15,26,.18)"},children})}
/*RIDEDONE1-END*/
'''
rep('function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){',COMP+'function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){')
rep('const O=!!(e.driver_arrived_at||e.driver_started_at),x=new Date(e.pickup_at)','const OWnr=OwNear(e,o),O=!!(e.driver_arrived_at||e.driver_started_at),x=new Date(e.pickup_at)')
rep('let E=null,R=null,n=null;return e.status==="completed"','let E=null,R=null,n=null,OWsl=null;return e.status==="completed"')
rep('o||(n={step:"completed",label:t(r,"Complete ride","Terminar viaje")})','o||(OWnr?OWsl={step:"completed",label:t(r,"Slide to complete","Deslice para terminar"),busyLabel:t(r,"Completing\u2026","Terminando\u2026")}:n={step:"completed",label:t(r,"Complete ride","Terminar viaje")})')
old_grid='o&&p&&!N&&a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[a.jsx("button",{type:"button",disabled:s,onClick:()=>void j(),className:"ow-tap min-h-[44px] rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300",children:t(r,"Not completed","No terminado")}),a.jsx("button",{type:"button",disabled:s,onClick:()=>b("confirm_completed"),className:"btn-primary min-h-[44px] disabled:opacity-50",children:t(r,"Completed","Terminado")})]}),'
new_grid='o&&p&&!N&&a.jsx("button",{type:"button",disabled:s,onClick:()=>void j(),className:"ow-tap min-h-[44px] w-full rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300",children:t(r,"Not completed","No terminado")}),'
rep(old_grid,new_grid)
rep('a.jsx(OwQuick,{ride:e,isRider:o,other:i,lang:r,onChanged:l})]})}const tt=','a.jsx(OwQuick,{ride:e,isRider:o,other:i,lang:r,onChanged:l}),OWsl&&a.jsx(OwSlideBar,{children:a.jsx(OwSlide,{label:OWsl.label,busyLabel:OWsl.busyLabel,busy:s,onDone:()=>b(OWsl.step),lang:r})}),o&&p&&!N&&a.jsx(OwSlideBar,{children:a.jsx(OwSlide,{label:t(r,"Slide to confirm","Deslice para confirmar"),busyLabel:t(r,"Confirming\u2026","Confirmando\u2026"),busy:s,onDone:()=>b("confirm_completed"),lang:r})})]})}const tt=')
open(R+'RideDetail-Done1.js','w').write(s)
# host
h=open(R+'index-WguBc3sX.js').read()
assert h.count('RideDetail-Ver3-pc2.js')==2
h=h.replace('RideDetail-Ver3-pc2.js','RideDetail-Done1.js')
assert h.count('20261219012000-carsummary1')==1
h=h.replace('20261219012000-carsummary1','20261219020000-ridedone1')
open(R+'index-WguBc3sX.js','w').write(h)
v=open(R+'app-version.json').read().replace('20261219012000-carsummary1','20261219020000-ridedone1').replace('2026-12-19T01:20:00.000Z','2026-12-19T02:00:00.000Z')
open(R+'app-version.json','w').write(v)
print('ok',len(src),len(s))
