import sys
SRC='/home/claude/rd3/o/Done2.js'; OUT='/home/claude/rd3/out/RideDetail-Done3.js'
s=open(SRC).read()
def rep(o,n,cnt=1):
    global s
    assert s.count(o)==cnt,(o[:100],s.count(o))
    s=s.replace(o,n)
rep('/*RIDEDONE2-START*/','/*RIDEDONE3-START*/'); rep('/*RIDEDONE2-END*/','/*RIDEDONE3-END*/')
# ---- 1. one authorization-freshness gate (module level, read live by every action path)
rep('/*RIDEDONE3-START*/\n','''/*RIDEDONE3-START*/
const OWG={s:!1,id:"",cur:""};
function owLc(x){return String(x==null?"":x).toLowerCase()}
function owStale(id){return OWG.s&&owLc(OWG.id)===owLc(id)}
function owOk(id){return owLc(OWG.cur)===owLc(id)&&!owStale(id)}
function owGate(v,id){OWG.s=!!v;OWG.id=String(id==null?"":id)}
''')
# ---- 2. OwNear rewrite
i0=s.index('function OwNear(e,isRider){'); i1=s.index('function OwSlide(')
NEAR=r'''function OwNear(e,isRider,lv){
const drv=e.booked_driver_id||"",dp=owNavPt(e.dropoff),hasPt=!!dp&&dp.lat!=null,
active=!isRider&&e.status==="in_progress"&&!e.completion_due_at&&!e.completion_held_at&&hasPt,
la=hasPt?dp.lat:0,ln=hasPt?dp.lng:0,key=e.id+"|"+drv+"|"+la+"|"+ln,[nr,setNr]=m.useState("");
m.useEffect(()=>{
const inv=()=>{lv.current={ok:!1,gen:lv.current.gen+1};setNr("")};
inv();if(!active)return;
let dead=!1,watching=!1,wid=0,stop=()=>{},tm=null,poll=null,last=0,st=null,seq=0;
const clr=()=>{if(tm){clearTimeout(tm);tm=null}},
off=()=>{watching=!1;wid++;clr();try{stop()}catch{}stop=()=>{};inv()},
on=(w,p)=>{if(dead||!watching||w!==wid||!p)return;const ts=Number(p.ts),now=Date.now();
if(!Number.isFinite(ts)||ts<=last)return;
if(ts>now+3e3){clr();inv();return}
last=ts;clr();const d=owHav(p.lat,p.lng,la,ln),age=now-ts,ok=Number.isFinite(d)&&age<=6e4&&p.acc!=null&&p.acc<=100&&d<=150;
if(ok){lv.current.ok=!0;setNr(key);tm=setTimeout(()=>{if(!dead)inv()},Math.max(1,6e4-age))}else inv()},
apply=g=>{if(dead)return;if(g&&!watching){watching=!0;const w=++wid;stop=owGeoWatch(p=>on(w,p),()=>{if(dead||w!==wid||!watching)return;off();chk()});if(w!==wid){try{stop()}catch{}stop=()=>{}}}else if(!g&&watching)off()},
den=()=>{if(dead)return;seq++;off();chk()},
chk=()=>{if(dead)return;const q=++seq,got=g=>{if(!dead&&q===seq)apply(!!g)};
try{const n=owNativeGeo();
if(n){if(typeof n.checkPermissions!=="function"){got(!1);return}n.checkPermissions().then(r=>got(r&&r.location==="granted"),()=>got(!1));return}
if(!navigator.permissions||typeof navigator.permissions.query!=="function"||!navigator.geolocation){got(!1);return}
navigator.permissions.query({name:"geolocation"}).then(p=>{if(dead||q!==seq)return;if(st&&st!==p)st.onchange=null;st=p;p.onchange=()=>den();got(p.state==="granted")},()=>got(!1))}catch{got(!1)}};
const vis=()=>{document.visibilityState==="visible"&&chk()};
document.addEventListener("visibilitychange",vis);poll=setInterval(chk,3e3);chk();
return()=>{dead=!0;seq++;wid++;clr();clearInterval(poll);document.removeEventListener("visibilitychange",vis);try{if(st)st.onchange=null}catch{}try{stop()}catch{}stop=()=>{};lv.current={ok:!1,gen:lv.current.gen+1}}},[active,key]);
return active&&nr===key}
'''
s=s[:i0]+NEAR+s[i1:]
# ---- 3. OwSlide: same live generation at release and keyboard closeout; freshness lock
rep('function OwSlide({label,busyLabel,busy,onDone,sk,lang:r}){','function OwSlide({label,busyLabel,busy,onDone,sk,lv,ds,lang:r}){')
rep('bz.current=!!busy;const skr=m.useRef(sk);skr.current=sk;','bz.current=!!busy||!!ds;const skr=m.useRef(sk);skr.current=sk;const kg=m.useRef(null);')
rep('function fire(){if(bz.current||lk.current)return;','function fire(){if(bz.current||lk.current)return;if(lv&&!lv.current.ok){setDx(0);return}')
rep('mx:mx(),sk:skr.current};','mx:mx(),sk:skr.current,gn:lv?lv.current.gen:0};')
rep('if(d.sk!==skr.current||bz.current){setDx(0);return}if(dxr.current>=d.mx*.9)','if(d.sk!==skr.current||bz.current||(lv&&(!lv.current.ok||lv.current.gen!==d.gn))){dr.current=null;setDx(0);return}if(dxr.current>=d.mx*.9)')
rep('disabled:!!busy,"aria-label":label,','disabled:!!busy||!!ds,"aria-label":label,')
rep('onKeyDown:ev=>{if(ev.repeat)ev.preventDefault()},onClick:ev=>{if(ev.detail===0)fire()}','onKeyDown:ev=>{if(ev.repeat){ev.preventDefault();return}if(ev.key==="Enter"||ev.key===" ")kg.current=lv?lv.current.gen:0},onBlur:()=>{kg.current=null},onClick:ev=>{if(ev.detail===0){const g=kg.current;kg.current=null;if(lv&&(!lv.current.ok||(g!=null&&g!==lv.current.gen))){setDx(0);return}fire()}}')
# ---- 4. et: gate the timer, Not-completed, hold sheet; wire live generation + lock to the slides
rep('function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){','function et({ride:e,isRider:o,other:i,lang:r,busy:s,stale:OWsl0,dispute:d,onMark:b,onChanged:l}){')
rep('async function j(){v(!0),y(null);','async function j(){if(!owOk(e.id))return;v(!0),y(null);')
rep('m.useEffect(()=>{!p||_>0||N||De(e.id).catch(()=>{}).finally(l)},[p,_,N,e.id]);','m.useEffect(()=>{!p||_>0||N||OWsl0||!owOk(e.id)||De(e.id).catch(()=>{}).finally(l)},[p,_,N,e.id,OWsl0]);')
rep('const OWnr=OwNear(e,o),OWsk=','const OWlv=m.useRef({ok:!1,gen:0}),OWnr=OwNear(e,o,OWlv),OWsk=')
rep('busy:s,sk:OWsk,onDone:()=>b(OWsl.step),lang:r}','busy:s,ds:OWsl0,lv:OWlv,sk:OWsk,onDone:()=>b(OWsl.step),lang:r}')
rep('busy:s,sk:OWsk,onDone:()=>b("confirm_completed"),lang:r}','busy:s,ds:OWsl0,sk:OWsk,onDone:()=>b("confirm_completed"),lang:r}')
rep('o&&e.completion_held_at&&d&&!d.reason_code&&a.jsx(Ze,','o&&e.completion_held_at&&d&&!d.reason_code&&!OWsl0&&a.jsx(Ze,')
# ---- 5. OwStart.go: live same-ride gate before AND after the location wait; controls locked while stale
rep('async function go(override){if(lock.current)return;lock.current=!0;setBusy(!0);\ntry{const pos=await owGeoOnce(1e4);','async function go(override){if(lock.current)return;if(!owOk(e.id)){send("state",{msg:t(r,"Retry the ride view first.","Reintente la vista del viaje primero.")});return}lock.current=!0;setBusy(!0);\ntry{const pos=await owGeoOnce(1e4);if(!owOk(e.id)){send("state",{msg:t(r,"Retry the ride view first.","Reintente la vista del viaje primero.")});return}')
rep('!far&&!need&&a.jsx("button",{type:"button",disabled:busy,onClick:()=>void go(!1)','!far&&!need&&a.jsx("button",{type:"button",disabled:busy||!owOk(e.id),onClick:()=>void go(!1)')
rep('disabled:busy||locked||!pinOk,onClick:()=>void go(!1)','disabled:busy||locked||!pinOk||!owOk(e.id),onClick:()=>void go(!1)')
rep('disabled:busy||locked,onClick:()=>void go(!0)','disabled:busy||locked||!owOk(e.id),onClick:()=>void go(!0)')
# ---- 6. class sweep: other client actions off the cached view
rep('async function send(k){if(lock.current)return;lock.current=!0;setBusy(!0);setErr(null);','async function send(k){if(lock.current||!owOk(e.id))return;lock.current=!0;setBusy(!0);setErr(null);')
rep('disabled:busy,onClick:()=>void send(k)','disabled:busy||!owOk(e.id),onClick:()=>void send(k)')
rep('async function create(){if(lock.current)return;','async function create(){if(lock.current||!owOk(e.id))return;')
rep('async function toggleDest(){if(!o||lock.current)return;','async function toggleDest(){if(!o||lock.current||!owOk(e.id))return;')
rep('disabled:!loaded||busy,onClick:()=>{setErr(null);setPh("consent")}','disabled:!loaded||busy||!owOk(e.id),onClick:()=>{setErr(null);setPh("consent")}')
rep('function again(){const z=owShUiAgain(id,okK);','function again(){if(!owOk(id))return;const z=owShUiAgain(id,okK);')
rep('function owShStart(id,force,tap){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1")return Promise.resolve();','function owShStart(id,force,tap){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1")return Promise.resolve();\nif(owStale(id)){s.sfail=!0;return Promise.resolve()}')
# ---- 7. report submit (rt)
rep('async function x(){if(!(!O||P||!h)){T(!0),_(null);','async function x(){if(!(!O||P||!h)){if(!owOk(e)){_(t(s,"Retry the ride view first.","Reintente la vista del viaje primero."));return}T(!0),_(null);')
rep('disabled:P||!O,onClick:()=>void x()','disabled:P||!O||!owOk(e),onClick:()=>void x()')
# ---- 8. page: one gate state, set synchronously; every R mutation checks it live
rep('[OWst,OWsetSt]=m.useState(!1),OWlk=m.useRef(e);','[OWst,OWsetSt]=m.useState(!1),OWlk=m.useRef(e),OWss=v=>{owGate(v,OWid.current);OWsetSt(v)};OWG.cur=e;m.useEffect(()=>()=>{OWG.cur="";OWG.s=!1;OWG.id=""},[]);')
rep('if(OWlk.current!==e){OWlk.current=e;b(null);y(null);v(null);OWsetSt(!1)}','if(OWlk.current!==e){OWlk.current=e;b(null);y(null);v(null);OWss(!1)}')
rep('if(!OWok())return;s(u);OWsetSt(!1);','if(!OWok())return;s(u);OWss(!1);')
rep('if(OWok()){OWsetSt(!0);s(pr=>','if(OWok()){OWss(!0);s(pr=>')
rep('async function R(u){if(!l){w(!0),v(null);','async function R(u){if(owStale(OWid.current)){v(t(o,"Retry the ride view first.","Reintente la vista del viaje primero."));return}if(!l){w(!0),v(null);')
rep('lang:o,busy:l||OWst,dispute:','lang:o,busy:l||OWst,stale:OWst,dispute:')
rep('lang:o,busy:l,car:d,open:F,trip:H,','lang:o,busy:l||OWst,car:d,open:F,trip:H,')
rep('lang:o,busy:l,open:F,route:P,riderName:','lang:o,busy:l||OWst,open:F,route:P,riderName:')
open(OUT,'w').write(s); print('ok',len(s))
