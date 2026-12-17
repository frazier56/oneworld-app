#!/usr/bin/env python3
"""Apply the start-PIN client (v3: Start screen as one state machine, no overlay outlives its state) to a production tree. Usage: apply_client_startpin3.py <tree> <new-build-id>
Reads the RideDetail chunk that the tree's index currently imports, patches OwStart (driver) and adds OwPin (rider),
writes a NEW content-hashed chunk (old chunk kept), repoints the index, and sets u2 + app-version.json to <new-build-id>.
Works on any main that still has the OwStart source block (asserts every edit matches exactly once)."""
import sys, re, json, hashlib, base64, os
tree, bid = sys.argv[1], sys.argv[2]
idx_p = os.path.join(tree, 'index-WguBc3sX.js')
idx = open(idx_p, encoding='utf-8').read()
mm = re.findall(r'import\("\./(RideDetail-[A-Za-z0-9_-]+\.js)"\)', idx)
assert len(mm) == 1, mm
old = mm[0]
src = open(os.path.join(tree, old), encoding='utf-8').read()

def once(s, a, b):
    assert s.count(a) == 1, ('expected exactly one match', a[:60], s.count(a))
    return s.replace(a, b)

# ---- 1) driver: OwStart ----
i0 = src.index('function OwStart({ride:e,other:i,lang:r,onChanged:ch}){')
i1 = src.index('/* ---- D2b: rider sees the driver\'s dot and minutes away ---- */')
NEW_START = r'''/* ---- Start PIN screen = ONE state machine (owSpStep). The driver's Start screen has exactly these pieces of state: far (the distance confirmation overlay), need (PIN entry), lk (the lock deadline) and msg.
   RULES (class fix, startpin3): (1) every wait the PIN service announces is an ABSOLUTE deadline on two clocks (performance.now and Date.now) and the screen is unlocked when EITHER clock says the wait is over;
   (2) NO OVERLAY OUTLIVES THE STATE THAT CREATED IT: the distance confirmation is closed by every event that changes the PIN or lock state or the ride state (lock received, lock expired, wrong PIN, PIN required, started, a ride-state error)
   and can never be opened while a lock is live; (3) after a lock ends the screen returns to PIN entry; (4) the SERVER stays authoritative: once the local deadline passes the next Start tap is sent and the server answers (still locked => a new deadline).
   Events carry their own clock readings (np, nw) so the step is a pure function. ---- */
function owSpInit(){return{far:null,need:!1,lk:null,msg:null}}
function owSpLive(lk,np,nw){return!!lk&&Math.max(0,Math.min(lk.p-np,lk.w-nw))>0}
function owSpStep(s,ev){
const np=ev.np,nw=ev.nw;
switch(ev.t){
case"ok":return owSpInit();
case"wrong":return{far:null,need:!0,lk:null,msg:ev.msg};
case"locked":return{far:null,need:!0,lk:{p:np+ev.secs*1e3,w:nw+ev.secs*1e3},msg:null};
case"required":return{far:null,need:!0,lk:null,msg:null};
case"far":return owSpLive(s.lk,np,nw)?s:{...s,far:{m:ev.m},msg:null};
case"farNo":return{...s,far:null};
case"state":return{...s,far:null,msg:ev.msg};
case"net":return{...s,msg:ev.msg};
case"tick":return s.lk&&!owSpLive(s.lk,np,nw)?{...s,lk:null,far:null,msg:null}:s;
case"reset":return owSpInit();
default:return s}}
function owLkRem(lk){return lk?Math.max(0,Math.min(lk.p-performance.now(),lk.w-Date.now())):0}
function owLkText(r,rem){if(rem>6e4){const n=String(Math.ceil(rem/6e4));return c(r,"Too many wrong PINs. Try again in {0} minutes.","Demasiados PIN incorrectos. Intente de nuevo en {0} minutos.",[n])}return t(r,"Too many wrong PINs. Try again in less than a minute.","Demasiados PIN incorrectos. Intente de nuevo en menos de un minuto.")}
function OwStart({ride:e,other:i,lang:r,onChanged:ch}){
const [busy,setBusy]=m.useState(!1),[pin,setPin]=m.useState(""),[,bump]=m.useState(0),lock=m.useRef(!1);
const [s,dp]=m.useReducer(owSpStep,null,owSpInit);
const send=(tp,x)=>dp({t:tp,...(x||{}),np:performance.now(),nw:Date.now()});
const rem=owLkRem(s.lk),locked=!!s.lk&&rem>0,far=locked?null:s.far,need=s.need,msg=s.msg;
m.useEffect(()=>{send("reset");setPin("")},[e.id]);
m.useEffect(()=>{if(!s.lk)return;const tick=()=>{send("tick");bump(n=>n+1)},vis=()=>{if(document.visibilityState!=="hidden")tick()};const iv=setInterval(tick,1e3);document.addEventListener("visibilitychange",vis);window.addEventListener("focus",tick);window.addEventListener("online",tick);window.addEventListener("pageshow",tick);return()=>{clearInterval(iv);document.removeEventListener("visibilitychange",vis);window.removeEventListener("focus",tick);window.removeEventListener("online",tick);window.removeEventListener("pageshow",tick)}},[s.lk]);
async function go(override){if(lock.current)return;lock.current=!0;setBusy(!0);
try{const pos=await owGeoOnce(1e4);
/* the first tap sends NO p_pin, so an older server (no PIN) starts the ride exactly as before; p_pin is sent only once a PIN was typed */
const args={p_request:e.id,p_lat:pos?pos.lat:null,p_lng:pos?pos.lng:null,p_override:!!override};
if(need&&/^\d{4}$/.test(pin))args.p_pin=pin;
const{data:dd,error:x}=await OWS.rpc("ride_start",args);
if(x)throw x;
const rs=typeof dd==="string"?dd:"";
if(/^pin_wrong:/.test(rs)){const left=+rs.split(":")[1];setPin("");send("wrong",{msg:c(r,"That PIN is wrong. {0} tries left.","Ese PIN es incorrecto. Quedan {0} intentos.",[String(left)])});return}
if(/^pin_locked:/.test(rs)){const mn=+rs.split(":")[1]||15;setPin("");send("locked",{secs:mn*60});return}
send("ok");setPin("");try{owNavAuto(e)}catch{}ch&&ch()}
catch(x){const q=String(x&&x.message||"");
if(/start pin locked/i.test(q)){const mm=/for (\d+) minutes/i.exec(q);setPin("");send("locked",{secs:(mm?+mm[1]:15)*60})}
else if(/start pin required/i.test(q))send("required");
else if(/too far from pickup/i.test(q)){const mm=/\((\d+)\)/.exec(q);send("far",{m:mm?+mm[1]:null})}
else if(/arrived first/i.test(q))send("state",{msg:t(r,"Tap Arrived first.","Toque Llegué primero.")});
else if(/not paid/i.test(q))send("state",{msg:t(r,"The rider hasn't paid yet.","El pasajero aún no ha pagado.")});
else if(/not booked/i.test(q)){send("state",{msg:t(r,"This ride is no longer booked.","Este viaje ya no está reservado.")});ch&&ch()}
else send("net",{msg:t(r,"Couldn't start the ride. Check your connection and try again.","No se pudo iniciar el viaje. Revise su conexión e intente de nuevo.")})}
finally{setTimeout(()=>{lock.current=!1;setBusy(!1)},800)}}
const pinOk=/^\d{4}$/.test(pin),shown=locked?owLkText(r,rem):msg;
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-start","data-ow-phase":busy?"submitting":locked?"locked":far?"confirming-distance":need?"pin-entry":"idle",children:[
!far&&!need&&a.jsx("button",{type:"button",disabled:busy,onClick:()=>void go(!1),"data-ow":"ride-start-btn",className:"btn-primary min-h-[44px] w-full disabled:opacity-50",children:busy?t(r,"Checking where you are…","Revisando dónde está…"):t(r,"Start ride","Iniciar viaje")}),
!far&&need&&a.jsxs("div",{"data-ow":"ride-start-pin-entry",className:"space-y-2",children:[
a.jsx("p",{className:"text-[13px] font-bold",children:t(r,"Ask the rider for their 4-digit PIN","Pida al pasajero su PIN de 4 dígitos")}),
a.jsxs("div",{style:{display:"flex",gap:"8px",alignItems:"center",flexWrap:"nowrap"},children:[
a.jsx("input",{type:"text",inputMode:"numeric",pattern:"[0-9]*",maxLength:4,autoComplete:"one-time-code",value:pin,disabled:busy||locked,"data-ow":"ride-start-pin-input","aria-label":t(r,"Rider's 4-digit PIN","PIN de 4 dígitos del pasajero"),onChange:ev=>setPin(String(ev.target.value||"").replace(/\D/g,"").slice(0,4)),className:"ow-edge rounded-xl border",style:{minWidth:0,flex:"1 1 auto",minHeight:"44px",textAlign:"center",fontSize:"22px",fontWeight:800,letterSpacing:".35em",background:"transparent",color:"inherit"}}),
a.jsx("button",{type:"button",disabled:busy||locked||!pinOk,onClick:()=>void go(!1),"data-ow":"ride-start-pin-go",className:"btn-primary disabled:opacity-50",style:{minHeight:"44px",flex:"0 0 auto",paddingLeft:"16px",paddingRight:"16px"},children:busy?t(r,"Checking…","Revisando…"):t(r,"Start ride","Iniciar viaje")})]})]}),
far&&a.jsxs("div",{role:"alertdialog","data-ow":"ride-start-far",className:"rounded-2xl border-2 border-amber-500/60 bg-amber-500/10 p-3 space-y-2",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:far.m!=null?c(r,"You're {0} m from the pickup point. Start anyway?","Está a {0} m del punto de recogida. ¿Iniciar de todos modos?",[String(far.m)]):t(r,"We couldn't read your location. Start anyway?","No pudimos leer su ubicación. ¿Iniciar de todos modos?")}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(r,"We record that you started the ride away from the pickup point.","Queda registrado que inició el viaje lejos del punto de recogida.")}),
a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
a.jsx("button",{type:"button",disabled:busy,onClick:()=>send("farNo"),"data-ow":"ride-start-no",className:"ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",children:t(r,"Not yet","Todavía no")}),
a.jsx("button",{type:"button",disabled:busy||locked,onClick:()=>void go(!0),"data-ow":"ride-start-yes",className:"btn-primary min-h-[44px] disabled:opacity-50",children:t(r,"Start anyway","Iniciar igual")})]})]}),
shown&&a.jsx("p",{role:"alert","data-ow":"ride-start-msg",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300",children:shown})]})}

/* ---- Start PIN: the rider reads a 4-digit PIN here and tells it to the driver (server: ride_my_start_pin). A failed read never shows an empty or wrong PIN.
   The read is repeated (quietly) whenever the screen comes back (focus, visible, online, page restored), and the ride status changes. ---- */
function OwPin({ride:e,lang:r}){
const [st,setSt]=m.useState({k:"load"}),seq=m.useRef(0);
const load=m.useCallback(q=>{const my=++seq.current;if(!q)setSt({k:"load"});
Promise.resolve(OWS.rpc("ride_my_start_pin",{p_ride:e.id})).then(({data:d,error:x})=>{if(my!==seq.current)return;
if(x){const s=String(x.message||"")+" "+String(x.code||"");
/* an older server has no such function: the feature is simply absent, not an error */
if(/PGRST202|42883|Could not find the function|does not exist/i.test(s)){setSt({k:"none"});return}
setSt(p=>q&&p.k==="ok"?p:{k:"fail"});return}
const row=Array.isArray(d)?d[0]:d;
if(row&&row.pin===null){setSt({k:"none"});return}
if(row&&typeof row.pin==="string"&&/^\d{4}$/.test(row.pin)){setSt({k:"ok",pin:row.pin});return}
setSt(p=>q&&p.k==="ok"?p:{k:"fail"})}).catch(()=>{if(my===seq.current)setSt(p=>q&&p.k==="ok"?p:{k:"fail"})})},[e.id]);
m.useEffect(()=>{load();return()=>{seq.current++}},[e.id,e.status]);
m.useEffect(()=>{const back=()=>{if(document.visibilityState!=="hidden")load(!0)};document.addEventListener("visibilitychange",back);window.addEventListener("focus",back);window.addEventListener("online",back);window.addEventListener("pageshow",back);return()=>{document.removeEventListener("visibilitychange",back);window.removeEventListener("focus",back);window.removeEventListener("online",back);window.removeEventListener("pageshow",back)}},[load]);
if(st.k==="none")return null;
if(st.k==="load")return a.jsx("p",{"data-ow":"ride-start-pin-loading",className:"text-[12.5px] leading-snug opacity-60",children:t(r,"Loading your PIN…","Cargando su PIN…")});
if(st.k==="fail")return a.jsxs("div",{"data-ow":"ride-start-pin-fail",className:"space-y-1",children:[
a.jsx("p",{role:"alert",className:"text-[13px] font-bold",children:t(r,"PIN unavailable right now.","PIN no disponible por ahora.")}),
a.jsx("button",{type:"button",onClick:()=>load(),"data-ow":"ride-start-pin-retry",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Try again","Intentar de nuevo")})]});
return a.jsxs("div",{"data-ow":"ride-start-pin",className:"ow-edge rounded-2xl border-2",style:{padding:"12px",textAlign:"center"},children:[
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(r,"Your start PIN. Tell it to your driver once you are in the car.","Su PIN de inicio. Dígaselo a su conductor cuando esté en el carro.")}),
a.jsx("p",{"data-ow":"ride-start-pin-value","aria-label":t(r,"Start PIN","PIN de inicio"),style:{fontSize:"34px",fontWeight:800,letterSpacing:".3em",marginTop:"4px",paddingLeft:".3em"},children:st.pin})]})}

'''
src = src[:i0] + NEW_START + src[i1:]

# ---- 2) rider: mount OwPin before the driver Start button ----
OLD_MOUNT = '!o&&e.status==="booked"&&O&&a.jsx(OwStart,{ride:e,other:i,lang:r,onChanged:l})'
NEW_MOUNT = 'o&&e.status==="booked"&&a.jsx(OwPin,{ride:e,lang:r}),' + OLD_MOUNT
src = once(src, OLD_MOUNT, NEW_MOUNT)

# ---- write the new chunk (content-hashed name), repoint the index ----
h = base64.urlsafe_b64encode(hashlib.sha256(src.encode('utf-8')).digest()).decode()[:8]
new = 'RideDetail-' + h + '.js'
open(os.path.join(tree, new), 'w', encoding='utf-8').write(src)
assert idx.count(old) == 2, idx.count(old)
idx = idx.replace(old, new)
assert len(re.findall(r'u2="[^"]*"', idx)) == 1
idx = re.sub(r'u2="[^"]*"', 'u2="%s"' % bid, idx)
open(idx_p, 'w', encoding='utf-8').write(idx)
v = json.load(open(os.path.join(tree, 'app-version.json')))
v['buildId'] = bid
v['builtAt'] = '2026-12-18T20:00:00.000Z'
open(os.path.join(tree, 'app-version.json'), 'w').write(json.dumps(v))
print('old', old, '-> new', new, 'build', bid)
