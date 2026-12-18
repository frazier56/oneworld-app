/* SAVEDPLACES6: pending-loss preflight for the explicit sign-out action (self-contained: no dynamic or static import, so it is ready the moment the host runs). */
function OWSPcount(u){try{const R=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,rd=k=>{try{return localStorage.getItem(k)}catch{return null}};
let it=[];try{const a=JSON.parse(rd("ow_sp_saved_v1_"+u)||"[]");if(Array.isArray(a))it=a.filter(x=>x&&typeof x.id==="string"&&R.test(x.id)&&typeof x.label==="string"&&x.label.trim()&&Number.isFinite(Number(x.lat))&&Number.isFinite(Number(x.lng))).map(x=>x.id.toLowerCase())}catch{}
let o=null;const s=rd("ow_sp_saved_out_v1_"+u);if(s!=null){try{const a=JSON.parse(s);o=Array.isArray(a)?a.filter(x=>typeof x==="string"&&R.test(x)).map(x=>x.toLowerCase()):[]}catch{o=[]}}
let t=0;try{const a=JSON.parse(rd("ow_sp_saved_del_v1_"+u)||"[]");if(Array.isArray(a)){const L=[];for(const x of a){const id=typeof x==="string"?x:x&&x.id;if(typeof id!=="string"||!R.test(id))continue;const l=id.toLowerCase();if(L.some(y=>y.id===l))continue;L.push({id:l,a:x&&x.a?1:0})}t=L.slice(-100).filter(x=>!x.a).length}}catch{}
return t+(o==null?it.length:o.filter(id=>it.indexOf(id)>=0).length)}catch{return 0}}
function OWSPpre(own,gen){let u=null,g0=0;try{u=own();g0=gen()}catch{return!0}if(!u)return!0;if(OWSPcount(u)<=0)return!0;if(window.__owSpDlg)return Promise.resolve(!1);
return new Promise(res=>{window.__owSpDlg=1;let done=0,timer=0,unsub=null;const E=(()=>{try{return String(document.documentElement.lang||"").toLowerCase().indexOf("es")===0}catch{return!1}})(),dark=(()=>{try{return document.documentElement.classList.contains("dark")}catch{return!1}})(),bg=dark?"#14171C":"#FAFAF8",fg=dark?"#F3F4F6":"#0B0F1A",line=dark?"rgba(255,255,255,.35)":"rgba(11,15,26,.4)",n=OWSPcount(u);
const prev=document.activeElement,marked=[],loc=location.pathname+location.search;
const w=document.createElement("div");w.setAttribute("data-ow-sp-dlg","1");w.setAttribute("role","alertdialog");w.setAttribute("aria-modal","true");w.setAttribute("aria-labelledby","ow-sp-dlg-t");w.setAttribute("aria-describedby","ow-sp-dlg-d");
w.style.cssText="position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55);pointer-events:auto";
const box=document.createElement("div");box.style.cssText="width:100%;max-width:360px;border-radius:20px;padding:20px;background:"+bg+";color:"+fg+";border:1px solid "+line+";box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:inherit";
const h=document.createElement("h2");h.id="ow-sp-dlg-t";h.style.cssText="font-size:18px;font-weight:800;margin:0 0 8px";h.textContent=E?"¿Cerrar sesión y perder lugares guardados?":"Sign out and lose saved places?";
const p=document.createElement("p");p.id="ow-sp-dlg-d";p.style.cssText="font-size:14px;line-height:1.4;margin:0 0 16px;opacity:.85";
p.textContent=E?(n===1?"1 cambio de lugares guardados aún no se guarda en línea.":n+" cambios de lugares guardados aún no se guardan en línea.")+" Si cierras sesión ahora, se eliminarán de este teléfono.":(n===1?"1 saved-place change is not saved online yet.":n+" saved-place changes are not saved online yet.")+" If you sign out now, they will be deleted from this phone.";
const mk=(t,main)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.style.cssText="display:block;width:100%;min-height:48px;margin-top:8px;border-radius:14px;font-size:15px;font-weight:700;border:2px solid "+(main?"#14B8A6":line)+";background:"+(main?"#14B8A6":"transparent")+";color:"+(main?"#0B0F1A":fg)+";cursor:pointer";return b};
const stay=mk(E?"Seguir con la sesión":"Stay signed in",!0),go=mk(E?"Cerrar sesión de todos modos":"Sign out anyway",!1);
box.appendChild(h);box.appendChild(p);box.appendChild(stay);box.appendChild(go);w.appendChild(box);
const back=()=>{try{if(prev&&prev!==document.body&&prev.isConnected&&prev.focus)prev.focus()}catch{}};
const finish=(ok,refocus)=>{if(done)return;done=1;
document.removeEventListener("keydown",kd,!0);window.removeEventListener("storage",chk);window.removeEventListener("popstate",chk);window.removeEventListener("hashchange",chk);window.removeEventListener("pagehide",chk);window.removeEventListener("ow-sp-signout",chk);clearInterval(timer);try{unsub&&unsub()}catch{}
try{w.remove()}catch{}for(const ch of marked){try{if(--ch.__owInertG<=0){ch.__owInertG=0;if(!ch.__owInertGW)ch.removeAttribute("inert");if(ch.__owInertGA==null)ch.removeAttribute("aria-hidden");else ch.setAttribute("aria-hidden",ch.__owInertGA)}}catch{}}
window.__owSpDlg=0;if(refocus)back();
let cur=null,cg=-1;try{cur=own();cg=gen()}catch{}
res(ok&&cur===u&&cg===g0)};
/* auth change, owner change, route disposal, pending drained elsewhere: the confirmation is stale, dismiss without signing out */
function chk(){if(done)return;let c=null,cg=-1;try{c=own();cg=gen()}catch{}
if(c!==u||cg!==g0||OWSPcount(u)<=0||location.pathname+location.search!==loc||(prev&&prev!==document.body&&prev.tagName!=="BODY"&&!prev.isConnected))finish(!1,!1)}
function kd(ev){if(done)return;if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();finish(!1,!0);return}if(ev.key==="Tab"){const f=[stay,go],i=f.indexOf(document.activeElement);ev.preventDefault();f[ev.shiftKey?(i<=0?1:0):(i<0||i===1?0:1)].focus()}}
stay.addEventListener("click",()=>finish(!1,!0));
go.addEventListener("click",()=>finish(!0,!1));
try{for(const ch of Array.from(document.body.children)){if(ch.tagName==="SCRIPT"||ch.tagName==="STYLE"||ch.tagName==="LINK")continue;ch.__owInertG=(ch.__owInertG||0)+1;if(ch.__owInertG===1){ch.__owInertGW=ch.hasAttribute("inert");ch.__owInertGA=ch.getAttribute("aria-hidden");ch.setAttribute("inert","");ch.setAttribute("aria-hidden","true")}marked.push(ch)}}catch{}
document.body.appendChild(w);document.addEventListener("keydown",kd,!0);
window.addEventListener("storage",chk);window.addEventListener("popstate",chk);window.addEventListener("hashchange",chk);window.addEventListener("pagehide",chk);window.addEventListener("ow-sp-signout",chk);
try{const r=C.auth.onAuthStateChange((ev,s)=>{if(done)return;const id=s&&s.user?s.user.id:null;if(ev==="SIGNED_OUT"||id!==u){finish(!1,!1);return}/* same owner (token refresh, tab focus): the host moved its own generation, follow it */try{g0=gen()}catch{}});unsub=()=>r.data.subscription.unsubscribe()}catch{}
timer=setInterval(chk,250);stay.focus()})}
