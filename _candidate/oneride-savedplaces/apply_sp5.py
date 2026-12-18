#!/usr/bin/env python3
"""SAVEDPLACES5: derive Request-Sph5.js / SavedHome-Sph5.js / SavedCleanup-Sph5.js from the SAVEDPLACES4 chunks and repoint the host.
usage: apply_sp5.py <repo>   (repo = built-output checkout that already contains Request-Sph4.js, SavedHome-Sph4.js, SavedCleanup-Sph3.js and the SAVEDPLACES4 host)
Every anchor must occur exactly once. Old chunks are left untouched (old fingerprinted chunks stay live)."""
import sys,os,json,re
repo=sys.argv[1]; BUILD="20261218670000-savedplaces5"
def rd(n): return open(os.path.join(repo,n),encoding="utf-8").read()
def wr(n,s): open(os.path.join(repo,n),"w",encoding="utf-8").write(s)
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:120]); return s.replace(a,b)

# ---------------- Request (block 1: per-role selection generation + Request/session fence)
r=rd("Request-Sph4.js")
r=sub(r,'import{OWSHBlock}from"./SavedHome-Sph4.js"','import{OWSHBlock}from"./SavedHome-Sph5.js"')
# drop-off: every deliberate typed edit / list selection advances the generation (OWSPdq); pickup: OWSHqk
r=sub(r,'value:u,onChange:z,placeholder:a(e,"Search for an address","Buscar dirección")}),t.jsx(OWSHBlock','value:u,onChange:OWSHzd,placeholder:a(e,"Search for an address","Buscar dirección")}),t.jsx(OWSHBlock')
r=sub(r,'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current["dr"]','onSelectParts:s=>{OWSPdq.current++;const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current["dr"]')
r=sub(r,'onChange:s=>{U(s),OWT.current++,setPV(null),OWDG.current.pu&&OWDG.current.pu.pin&&delete OWDG.current.pu}','onChange:s=>{OWSHqk.current++,U(s),OWT.current++,setPV(null),OWDG.current.pu&&OWDG.current.pu.pin&&delete OWDG.current.pu}')
r=sub(r,'onSelectParts:s=>{const id=s&&s.placeId,fl=s&&typeof s.full=="string"?s.full.trim():"";if(!id||!fl)return;s.guard&&(OWDG.current["pu"]','onSelectParts:s=>{const id=s&&s.placeId,fl=s&&typeof s.full=="string"?s.full.trim():"";if(!id||!fl)return;OWSHqk.current++;s.guard&&(OWDG.current["pu"]')
# the OWSHzd setter for typed Drop-off edits; legacy list pick of Pickup (OWSPpk) advances the pickup generation
r=sub(r,'OWSHqk=r.useRef(0),OWSHpk=(rl,p)=>{','OWSHqk=r.useRef(0),OWSHzd=v=>{OWSPdq.current++,z(v)},OWSHpl=p=>{OWSHqk.current++,OWSPpk(p)},OWSHpk=(rl,p)=>{')
r=sub(r,'show:OWSPfa,onPick:OWSPpk})','show:OWSPfa,onPick:OWSHpl})')
# swap (return trip), GPS / pin fills, pin confirm, un-pin, restore-from-state / draft: all deliberate replacements
r=sub(r,'setLG(o),setRT(!1),OWT.current++,','setLG(o),setRT(!1),OWSHqk.current++,OWSPdq.current++,OWT.current++,')
r=sub(r,'const OWSPfill=(l,c,ll)=>{if(!OWSPOK(c,Ne()))return!1;OWT.current++,U(l),','const OWSPfill=(l,c,ll)=>{if(!OWSPOK(c,Ne()))return!1;OWSHqk.current++,OWT.current++,U(l),')
r=sub(r,'if(g&&g.pin){delete OWDG.current.pu;OWT.current++;U("");','if(g&&g.pin){delete OWDG.current.pu;OWSHqk.current++;OWT.current++;U("");')
r=sub(r,'OWT.current++;OWDG.current.pu={...g,_l:v.l.trim()};U(v.l);','OWSHqk.current++;OWT.current++;OWDG.current.pu={...g,_l:v.l.trim()};U(v.l);')
r=sub(r,'r.useEffect(()=>{UN&&UN.pu&&(U(UN.pu),','r.useEffect(()=>{UN&&UN.pu&&(OWSHqk.current++,OWSPdq.current++,U(UN.pu),')
r=sub(r,'D.pu&&U(D.pu);Array.isArray(D.st)&&N(D.st);','OWSHqk.current++,OWSPdq.current++;D.pu&&U(D.pu);Array.isArray(D.st)&&N(D.st);')
# Request/session fence: any scope (account) change, unmount, or app-wide sign-out kills every in-flight saved lookup of both roles
r=sub(r,'r.useEffect(()=>{setOWCO(!1)},[OWK]);return t.jsxs("div",{className:"pb-10"','r.useEffect(()=>{const f=()=>{OWSHqk.current++,OWSPdq.current++};f(),window.addEventListener("ow-sp-signout",f);return()=>{window.removeEventListener("ow-sp-signout",f),f()}},[P]);r.useEffect(()=>{setOWCO(!1)},[OWK]);return t.jsxs("div",{className:"pb-10"')
wr("Request-Sph5.js",r)

# ---------------- SavedCleanup (block 2: pending-loss confirmation before voluntary sign-out; pending count helper)
c=rd("SavedCleanup-Sph3.js")
GUARD=r'''
/* Pending-loss guard (SAVEDPLACES5). Counts saved-place edits that exist only on this phone (same rule as the Saved screen: unacknowledged deletes + items waiting in the upload queue; a never-synced store counts every item). */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function owSpPending(){let n=0;try{for(const k of Object.keys(localStorage)){if(k.indexOf("ow_sp_saved_v1_")!==0)continue;const u=k.slice(15);let it=[];try{const a=JSON.parse(localStorage.getItem(k)||"[]");it=Array.isArray(a)?a.filter(x=>x&&typeof x.id==="string"&&UUID.test(x.id)&&typeof x.label==="string"&&x.label.trim()):[]}catch{}
let o=null;try{const s=localStorage.getItem("ow_sp_saved_out_v1_"+u);if(s!=null){const a=JSON.parse(s);o=Array.isArray(a)?a.filter(x=>typeof x==="string").map(x=>x.toLowerCase()):[]}}catch{o=[]}
let t=0;try{const a=JSON.parse(localStorage.getItem("ow_sp_saved_del_v1_"+u)||"[]");if(Array.isArray(a))t=a.filter(x=>typeof x==="string"||(x&&!x.a)).length}catch{}
n+=t+(o==null?it.length:it.filter(x=>o.indexOf(x.id.toLowerCase())>=0).length)}}catch{}return n}
let BYPASS=0,OPEN=0;
function es(){try{return String(document.documentElement.lang||"").toLowerCase().indexOf("es")===0}catch{return!1}}
function askLeave(btn,n){OPEN=1;const E=es(),dark=(()=>{try{return document.documentElement.classList.contains("dark")}catch{return!1}})(),bg=dark?"#14171C":"#FAFAF8",fg=dark?"#F3F4F6":"#0B0F1A",line=dark?"rgba(255,255,255,.35)":"rgba(11,15,26,.4)";
const prev=document.activeElement,marked=[];
const w=document.createElement("div");w.setAttribute("data-ow-sp-dlg","1");w.setAttribute("role","alertdialog");w.setAttribute("aria-modal","true");w.setAttribute("aria-labelledby","ow-sp-dlg-t");w.setAttribute("aria-describedby","ow-sp-dlg-d");
w.style.cssText="position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55);pointer-events:auto";
const box=document.createElement("div");box.style.cssText="width:100%;max-width:360px;border-radius:20px;padding:20px;background:"+bg+";color:"+fg+";border:1px solid "+line+";box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:inherit";
const h=document.createElement("h2");h.id="ow-sp-dlg-t";h.style.cssText="font-size:18px;font-weight:800;margin:0 0 8px";h.textContent=E?"¿Cerrar sesión y perder lugares guardados?":"Sign out and lose saved places?";
const p=document.createElement("p");p.id="ow-sp-dlg-d";p.style.cssText="font-size:14px;line-height:1.4;margin:0 0 16px;opacity:.85";
p.textContent=E?(n===1?"1 cambio de lugares guardados aún no se guarda en línea.":n+" cambios de lugares guardados aún no se guardan en línea.")+" Si cierras sesión ahora, se eliminarán de este teléfono.":(n===1?"1 saved-place change is not saved online yet.":n+" saved-place changes are not saved online yet.")+" If you sign out now, they will be deleted from this phone.";
const mk=(t,main)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.style.cssText="display:block;width:100%;min-height:48px;margin-top:8px;border-radius:14px;font-size:15px;font-weight:700;border:2px solid "+(main?"#14B8A6":line)+";background:"+(main?"#14B8A6":"transparent")+";color:"+(main?"#0B0F1A":fg)+";cursor:pointer";return b};
const stay=mk(E?"Seguir con la sesión":"Stay signed in",!0),go=mk(E?"Cerrar sesión de todos modos":"Sign out anyway",!1);
box.appendChild(h);box.appendChild(p);box.appendChild(stay);box.appendChild(go);w.appendChild(box);
const close=()=>{document.removeEventListener("keydown",kd,!0);try{w.remove()}catch{}for(const ch of marked){try{if(--ch.__owInertG<=0){ch.__owInertG=0;if(!ch.__owInertGW)ch.removeAttribute("inert");if(ch.__owInertGA==null)ch.removeAttribute("aria-hidden");else ch.setAttribute("aria-hidden",ch.__owInertGA)}}catch{}}OPEN=0};
const back=()=>{try{if(prev&&prev.isConnected&&prev.focus)prev.focus();else btn.isConnected&&btn.focus()}catch{}};
const kd=ev=>{if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();close();back();return}if(ev.key==="Tab"){const f=[stay,go],i=f.indexOf(document.activeElement);ev.preventDefault();f[ev.shiftKey?(i<=0?1:0):(i<0||i===1?0:1)].focus()}};
stay.addEventListener("click",()=>{close();back()});
go.addEventListener("click",()=>{close();BYPASS=1;try{btn.click()}finally{BYPASS=0}});
try{for(const ch of Array.from(document.body.children)){if(ch.tagName==="SCRIPT"||ch.tagName==="STYLE"||ch.tagName==="LINK")continue;ch.__owInertG=(ch.__owInertG||0)+1;if(ch.__owInertG===1){ch.__owInertGW=ch.hasAttribute("inert");ch.__owInertGA=ch.getAttribute("aria-hidden");ch.setAttribute("inert","");ch.setAttribute("aria-hidden","true")}marked.push(ch)}}catch{}
document.body.appendChild(w);document.addEventListener("keydown",kd,!0);stay.focus()}
const SO=/^\s*(sign out|cerrar sesi[oó]n)/i;
try{if(typeof document!=="undefined"&&!window.__owSpGuard){window.__owSpGuard=1;document.addEventListener("click",ev=>{if(BYPASS||OPEN)return;try{const b=ev.target&&ev.target.closest?ev.target.closest("button,a,[role=button]"):null;if(!b||b.closest("[data-ow-sp-dlg]")||!SO.test(b.textContent||""))return;const n=owSpPending();if(n<=0)return;ev.preventDefault();ev.stopImmediatePropagation();askLeave(b,n)}catch{}},!0)}}catch{}
'''
c=sub(c,'export{owSpWipe,owSpGen};',GUARD+'export{owSpWipe,owSpGen,owSpPending};')
wr("SavedCleanup-Sph5.js",c)

# ---------------- SavedHome (block 2 copy + live pending count; block 3 focus)
h=rd("SavedHome-Sph4.js")
h=sub(h,'import{owSpGen as GEN}from"./SavedCleanup-Sph3.js";','import{owSpGen as GEN}from"./SavedCleanup-Sph5.js";')
# live owner-scoped pending count regardless of table status (off = table absent/denied -> local-only copy)
h=sub(h,'return{items,mem,pend:off?0:pend,retry:sync,','return{items,mem,pend,off,retry:sync,')
OLD_UN=h[h.index('if(st.pend>0)kids.push('):h.index('if(st.places.length){kids.push(head(')]
NEW_UN='if(st.pend>0)kids.push(X.jsxs("div",{role:"status","data-ow":"saved-unsynced","data-kind":st.off?"local":"pending",style:{padding:"12px 0",display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"},children:[X.jsx("span",{style:{fontSize:13.5,opacity:.8},children:st.off?T(e,"Saved on this phone only for now. Signing out will delete them.","Guardado solo en este teléfono por ahora. Si cierras sesión, se eliminarán."):T(e,"Some changes are not saved online yet. If you sign out first, they will be lost.","Algunos cambios aún no se guardan en línea. Si cierras sesión antes, se perderán.")}),X.jsx("button",{type:"button",onClick:G(st.retry),"data-ow":"saved-sync-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0},children:T(e,"Retry","Reintentar")})]},"un"));\n'
h=h.replace(OLD_UN,NEW_UN)
# focus: per-layer invoker capture, restore after inert cleanup, visible fallback, selection returns to the intended Request field
OLD_MODAL_HEAD='function useModal(ref){R.useEffect(()=>{const el=ref.current;if(!el)return;STACK.push(el);const marked=[];'
FOCUS_HELP='''let RET=null,LAST=null,CLOSED=[],RT=0;
try{document.addEventListener("click",ev=>{try{LAST=ev.target&&ev.target.closest?ev.target.closest("button,a,[role=button],input"):null}catch{LAST=null}},!0)}catch{}
function vis(x){try{return!!x&&x.isConnected&&x.getClientRects().length>0&&!x.closest("[inert]")}catch{return!1}}
function inv0(el){const a=document.activeElement;if(a&&a!==document.body&&!el.contains(a)&&vis(a))return a;return LAST&&!el.contains(LAST)&&vis(LAST)?LAST:null}
function fallback(){for(const s of["[data-ow=saved-open]","[data-ow=saved-home]","#ride-dropoff","#ride-pickup","main button","button"]){try{const x=document.querySelector(s);if(vis(x)){x.focus();if(document.activeElement===x)return}}catch{}}}
function restore(){RT=0;const cl=CLOSED;CLOSED=[];const t=STACK[STACK.length-1];try{if(t&&t.isConnected){const c=cl.slice().reverse().map(x=>x.inv).find(x=>x&&x.isConnected&&t.contains(x)&&x.getClientRects().length>0);(c||focusables(t)[0]||t).focus();return}if(RET){const id=RET;RET=null;const x=document.getElementById(id);if(vis(x)){x.focus();return}}RET=null;const els=cl.map(x=>x.el),c=cl.map(x=>x.inv).find(x=>x&&vis(x)&&!els.some(e=>e.contains(x)));if(c){c.focus();return}fallback()}catch{}}
'''
h=sub(h,OLD_MODAL_HEAD,FOCUS_HELP+'function useModal(ref){R.useEffect(()=>{const el=ref.current;if(!el)return;const inv=inv0(el);STACK.push(el);const marked=[];')
OLD_TAIL='setTimeout(()=>{try{const t=STACK[STACK.length-1];if(t&&t.isConnected&&!t.contains(document.activeElement))(focusables(t)[0]||t).focus()}catch{}},0)}},[ref])}'
assert h.count(OLD_TAIL)==1
h=h.replace(OLD_TAIL,'CLOSED.push({el,inv});if(!RT)RT=setTimeout(restore,0)}},[ref])}')
# the screen-closing focus effect must not fight the central restore (it focused the Saved pill after any screen close, even when a selection returns to a field)
h=sub(h,'R.useEffect(()=>{if(scr){was.current=!0;return}if(was.current){was.current=!1;try{btn.current&&btn.current.focus()}catch{}}},[scr]);','')
h=sub(h,'const use=R.useCallback((it,rl)=>{onPick(','const use=R.useCallback((it,rl)=>{if(STACK.length)RET=rl==="pick"?"ride-pickup":"ride-dropoff";onPick(')
wr("SavedHome-Sph5.js",h)

# ---------------- host + manifest (ONE build id)
cands=[f for f in os.listdir(repo) if f.startswith("index-") and f.endswith(".js")]
host=[f for f in cands if "Request-Sph4.js" in open(os.path.join(repo,f),errors="ignore").read()]
assert len(host)==1,host
H=rd(host[0])
assert H.count("Request-Sph4.js")==2,H.count("Request-Sph4.js")
H=H.replace("Request-Sph4.js","Request-Sph5.js")
H=sub(H,'import("./SavedCleanup-Sph3.js")','import("./SavedCleanup-Sph5.js")')
H=sub(H,'20261218650000-savedplaces4',BUILD)
wr(host[0],H)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T11:50:00.000Z"},separators=(",",":")))
print("ok",host[0],BUILD)
