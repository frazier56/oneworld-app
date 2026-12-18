import{s as DB}from"./index-DpAwH6VP.js";
/* Saved places: app-wide sign-out owner. Loaded by the host at boot (one dynamic import) and by SavedHome. One idempotent wipe.
   Policy: on sign-out EVERY cached saved place, its delete queue, its upload queue, sync flag and hidden-recent list are removed from this device, and every in-flight sync of the signed-out session is invalidated (session generation). Edits that were still waiting to upload are discarded with them (privacy first); the Saved screen warns while any are waiting. */
const PFX=["ow_sp_saved_v1_","ow_sp_saved_del_v1_","ow_sp_saved_sync_v1_","ow_sp_saved_out_v1_","ow_sp_hid_"];
function owSpGen(){try{return Number(window.__owSpGen)||0}catch{return 0}}
function owSpWipe(){try{window.__owSpGen=owSpGen()+1}catch{}try{for(const k of Object.keys(localStorage))if(PFX.some(p=>k.indexOf(p)===0))localStorage.removeItem(k)}catch{}try{window.dispatchEvent(new Event("ow-sp-signout"))}catch{}}
try{if(typeof window!=="undefined"&&!window.__owSpClean){window.__owSpClean=1;
DB.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT")owSpWipe()});
/* Signed out while the app was closed: nothing may remain. Only a clean read that says "no session" counts (an offline refresh failure is not a sign-out). */
DB.auth.getSession().then(r=>{if(r&&!r.error&&r.data&&!r.data.session&&(typeof navigator==="undefined"||navigator.onLine!==!1))owSpWipe()}).catch(()=>{})}}catch{}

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
export{owSpWipe,owSpGen,owSpPending};
