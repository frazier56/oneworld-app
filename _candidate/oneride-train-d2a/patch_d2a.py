#!/usr/bin/env python3
"""Train D2a: ride-day quick replies, live message alert + vibrate, ride timing line, maps link.
Screens only. No database change. Exact-string asserts on the built chunk."""
import hashlib, base64, json, re, sys, os
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OLD_RD = "RideDetail-iC4vprn4.js"
OLD_ENTRY = "index-WguBc3sX.js"
SHIM = "index-DpAwH6VP.js"

rd = open(f"{R}/{OLD_RD}", encoding="utf-8").read()
entry = open(f"{R}/{OLD_ENTRY}", encoding="utf-8").read()

COMP = r'''
const OWQ_T=[["I'll be right there","Ya voy para allá"],["I'm here waiting on you","Estoy aquí esperando"],["I can't see you","No logro verle"]];
function OwQuick({ride:e,isRider:o,other:i,lang:r,onChanged:ch0}){
const me=o?e.rider_id:e.booked_driver_id,to=o?e.booked_driver_id:e.rider_id,
[conv,setConv]=m.useState(null),[sent,setSent]=m.useState(null),[err,setErr]=m.useState(null),[busy,setBusy]=m.useState(!1),[last,setLast]=m.useState(null),[tick,setTick]=m.useState(()=>Date.now()),lock=m.useRef(!1),chRef=m.useRef(ch0);
chRef.current=ch0;
m.useEffect(()=>{const q=setInterval(()=>setTick(Date.now()),3e4);return()=>clearInterval(q)},[]);
m.useEffect(()=>{if(!me||!to||me===to)return;let dead=!1;
OWS.from("messages").select("content,conversation_id").contains("metadata",{ride_request_id:e.id}).neq("sender_id",me).is("deleted_at",null).order("created_at",{ascending:!1}).limit(1).then(({data:d})=>{if(dead||!d||!d[0])return;setLast(String(d[0].content||"").split("\n")[0]);setConv(c=>c||d[0].conversation_id)},()=>{});
let c=null;try{c=OWS.channel("owride-"+e.id+"-"+Math.random().toString(36).slice(2,8)).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},p=>{const n=p&&p.new;if(!n||n.sender_id===me)return;const md=n.metadata||{};if(md.ride_request_id!==e.id)return;setLast(String(n.content||"").split("\n")[0]);setConv(n.conversation_id);try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch{}try{chRef.current&&chRef.current()}catch{}}).subscribe()}catch{}
return()=>{dead=!0;try{c&&OWS.removeChannel(c)}catch{}}},[e.id,me,to]);
if(!me||!to||me===to||e.status!=="booked"&&e.status!=="in_progress")return null;
async function findConv(){const{data:d,error:x}=await OWS.from("conversations").select("id,participant_ids,last_message_at").contains("participant_ids",[me,to]).order("last_message_at",{ascending:!1,nullsFirst:!1}).limit(5);if(x)throw x;const c=(d||[]).find(z=>(z.participant_ids||[]).length===2);return c?c.id:null}
async function send(k){if(lock.current)return;lock.current=!0;setBusy(!0);setErr(null);
try{const c=conv||await findConv();if(!c){setErr(t(r,"Open Messages to start the chat, then try again.","Abra Mensajes para iniciar el chat y vuelva a intentar."));return}
setConv(c);const x=OWQ_T[k][r==="en"?0:1],res=await OWSEND(c,me,x+"\nhttps://app.oneworldlabs.ai/rides/r/"+e.id,{metadata:{ride_request_id:e.id,event:"quick_reply"}});
if(res&&res.error)throw new Error(res.error);setSent(k);setTimeout(()=>setSent(null),4e3)}
catch{setErr(t(r,"Couldn't send. Check your connection and try again.","No se pudo enviar. Revise su conexión e intente de nuevo."))}
finally{setTimeout(()=>{lock.current=!1;setBusy(!1)},1500)}}
const pk=e.pickup||{},q=encodeURIComponent(pk.lat!=null&&pk.lng!=null?pk.lat+","+pk.lng:pk.label||""),
mins=e.driver_on_way_at&&!e.driver_arrived_at?Math.max(0,Math.round((tick-new Date(e.driver_on_way_at).getTime())/6e4)):null;
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-quick",children:[
mins!=null&&a.jsx("p",{className:"text-[12.5px] opacity-60","aria-live":"polite",children:c(r,"{0} left {1} min ago.","{0} salió hace {1} min.",[i,String(mins)])}),
last&&a.jsx("p",{className:"rounded-xl bg-ink/[0.04] px-3 py-2 text-[13px] font-semibold dark:bg-white/[0.06]","aria-live":"polite",children:i+": "+last}),
a.jsx("p",{className:"text-[12.5px] font-bold opacity-70",children:t(r,"Quick message","Mensaje rápido")}),
a.jsx("div",{className:"flex flex-wrap gap-2",children:OWQ_T.map((z,k)=>a.jsx("button",{type:"button",disabled:busy,onClick:()=>void send(k),className:"ow-tap ow-edge min-h-[44px] rounded-xl border px-3 py-2 text-[13.5px] font-semibold disabled:opacity-50",children:sent===k?t(r,"Sent ✓","Enviado ✓"):z[r==="en"?0:1]},k))}),
err&&a.jsx("p",{role:"alert",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300",children:err}),
a.jsxs("div",{className:"flex flex-wrap gap-3 text-[13px] font-bold",children:[
a.jsx(ae,{to:oe("oneride",conv?"/messages/"+conv:"/messages"),className:"ow-tap min-h-[44px] inline-flex items-center underline",children:t(r,"Open messages","Abrir mensajes")}),
q&&a.jsx("a",{href:"https://www.google.com/maps/search/?api=1&query="+q,target:"_blank",rel:"noopener noreferrer",className:"ow-tap min-h-[44px] inline-flex items-center underline",children:t(r,"Open pickup in Maps","Abrir recogida en Mapas")})]})]})}
'''.strip("\n")

def sub1(s, old, new, what):
    assert s.count(old) == 1, f"{what}: expected 1 match, got {s.count(old)}"
    return s.replace(old, new)

# 1) imports: add supabase client (s) and sendMessage (c4) from the shared entry via the shim
rd = sub1(rd, 'eD as ye,X as ve,aH as je,ai as we}from"./index-DpAwH6VP.js"',
              'eD as ye,X as ve,aH as je,ai as we,s as OWS,c4 as OWSEND}from"./index-DpAwH6VP.js"', "import")
# 2) component definition goes right before `function et({`
rd = sub1(rd, "function et({", COMP + "\nfunction et({", "component def")
# 3) render it inside the ride card, before the SOS block
old = '(e.status==="in_progress"||e.status==="booked"&&O)&&a.jsx(OwSos,{ride:e,lang:r})]})}'
new = ('(e.status==="in_progress"||e.status==="booked"&&O)&&a.jsx(OwSos,{ride:e,lang:r}),'
       'a.jsx(OwQuick,{ride:e,isRider:o,other:i,lang:r,onChanged:l})]})}')
rd = sub1(rd, old, new, "render")

h = base64.urlsafe_b64encode(hashlib.sha256(rd.encode()).digest()).decode()[:8].replace("_", "x")
NEW_RD = f"RideDetail-{h}.js"
entry2 = entry
assert entry2.count(OLD_RD) == 2, entry2.count(OLD_RD)
entry2 = entry2.replace(OLD_RD, NEW_RD)
h2 = base64.urlsafe_b64encode(hashlib.sha256(entry2.encode()).digest()).decode()[:8].replace("_", "x")
NEW_ENTRY = f"index-{h2}.js"
open(f"{R}/{NEW_RD}", "w", encoding="utf-8").write(rd)
open(f"{R}/{NEW_ENTRY}", "w", encoding="utf-8").write(entry2)
open(f"{R}/{SHIM}", "w", encoding="utf-8").write(f'export*from"./{NEW_ENTRY}";\n')
open(f"{R}/app-version.json", "w").write(json.dumps({"buildId": "20261216230000-traind2a", "builtAt": "2026-12-16T23:00:00.000Z"}, separators=(",", ":")) + "\n")
print(NEW_RD, NEW_ENTRY)
