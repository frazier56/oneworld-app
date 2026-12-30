import{OWMq}from"./OwMarquee-mx15-or60.js";
import{s as DB,a as R,j as X,W as T,d as DOM}from"./index-DpAwH6VP.js";
import{P as AC}from"./PlacesAny-mx19-or60-mx91-or62.js";
import{owSpPlace as PLACE,owSpDist as DIST,owSpSplit as SPLIT}from"./SavedPlacesCore-vid1c.js";
/* SAVEDPLACES7: online-only. Saved places live in ride_saved_places (owner-only row policies) and nowhere on the device: no localStorage, no upload queue, no tombstones, no sign-out hook. A write is shown only after the server accepted it; a failed read never clears what is already on screen. */
const MAXP=30,TBL="ride_saved_places",SEL="id,kind,label,lat,lng,country,cs,updated_at";
function uuid(){try{if(crypto&&typeof crypto.randomUUID==="function")return crypto.randomUUID()}catch{}const h="0123456789abcdef";let s="";for(let i=0;i<36;i++)s+=(i===8||i===13||i===18||i===23)?"-":i===14?"4":i===19?h[8+((Math.random()*4)|0)]:h[(Math.random()*16)|0];return s}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/* SAVEDPLACES8: one stable id per owner and favorite (home, work, or the normalized place), so a lost reply followed by the same Add can only ever upsert the same row. */
function h128(str){let h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;for(let i=0,k;i<str.length;i++){k=str.charCodeAt(i);h1=h2^Math.imul(h1^k,597399067);h2=h3^Math.imul(h2^k,2869860233);h3=h4^Math.imul(h3^k,951274213);h4=h1^Math.imul(h4^k,2716044179)}h1=Math.imul(h3^(h1>>>18),597399067);h2=Math.imul(h4^(h2>>>22),2869860233);h3=Math.imul(h1^(h3>>>17),951274213);h4=Math.imul(h2^(h4>>>19),2716044179);return[(h1^h2^h3^h4)>>>0,(h2^h1)>>>0,(h3^h1)>>>0,(h4^h1)>>>0]}
function detId(uid,kind,key){const a=h128("sp8|"+uid+"|"+kind+"|"+key),b=h128("sp8b|"+key+"|"+kind+"|"+uid),x=a.concat(b).map(n=>n.toString(16).padStart(8,"0")).join("");const v="89ab"[parseInt(x[16],16)&3];return x.slice(0,8)+"-"+x.slice(8,12)+"-5"+x.slice(13,16)+"-"+v+x.slice(17,20)+"-"+x.slice(20,32)}
function norm(o){if(!o||typeof o!=="object")return null;const p=PLACE({label:o.label,country:o.c,cs:o.cs,lat:o.lat,lng:o.lng});if(!p)return null;const id=typeof o.id==="string"&&UUID.test(o.id)?o.id.toLowerCase():null;if(!id)return null;return{id,kind:o.kind==="home"||o.kind==="work"?o.kind:"place",label:p.label,k:p.k,c:p.c,cs:p.cs,lat:p.lat,lng:p.lng,t:Number.isFinite(o.t)?o.t:0}}
function fromRows(a){if(!Array.isArray(a))return[];const out=[],seen=new Set();for(const r of a){const x=norm({id:r&&r.id,kind:r&&r.kind,label:r&&r.label,lat:r&&r.lat,lng:r&&r.lng,c:r&&r.country,cs:r&&r.cs,t:Date.parse(r&&r.updated_at)});if(!x)continue;if(x.kind==="place"){if(seen.has(x.id)||out.filter(y=>y.kind==="place").length>=MAXP)continue;seen.add(x.id);out.push(x);continue}const i=out.findIndex(y=>y.kind===x.kind);if(i<0)out.push(x);else if(x.t>out[i].t)out[i]=x}return out}
function same(x,p){return!!x&&!!p&&(x.k===p.k||(x.lat!=null&&p.lat!=null&&x.lng!=null&&p.lng!=null&&DIST(x,p)<60))}
const MISSING=new Set(["PGRST205","PGRST204","42P01","42501"]);
function gone(r){return!!r&&(r.status===404||r.status===403||(r.error&&MISSING.has(r.error.code)))}
/* Modal stack: the top dialog owns touch, keyboard and focus; everything else on the page is inert while it is open. */
const STACK=[];
function focusables(el){return Array.from(el.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(x=>x.getClientRects().length>0||x===document.activeElement)}
let RET=null,LAST=null,CLOSED=[],RT=0;
try{document.addEventListener("click",ev=>{try{LAST=ev.target&&ev.target.closest?ev.target.closest("button,a,[role=button],input"):null}catch{LAST=null}},!0)}catch{}
function vis(x){try{return!!x&&x.isConnected&&x.getClientRects().length>0&&!x.closest("[inert]")}catch{return!1}}
function inv0(el){const a=document.activeElement;if(a&&a!==document.body&&!el.contains(a)&&vis(a))return a;return LAST&&!el.contains(LAST)&&vis(LAST)?LAST:null}
function fallback(){for(const s of["[data-ow=saved-open]","[data-ow=saved-home]","#ride-dropoff","#ride-pickup","main button","button"]){try{const x=document.querySelector(s);if(vis(x)){x.focus();if(document.activeElement===x)return}}catch{}}}
function restore(){RT=0;const cl=CLOSED;CLOSED=[];const t=STACK[STACK.length-1];try{if(t&&t.isConnected){const c=cl.slice().reverse().map(x=>x.inv).find(x=>x&&x.isConnected&&t.contains(x)&&x.getClientRects().length>0);(c||focusables(t)[0]||t).focus();return}if(RET){const id=RET;RET=null;const x=document.getElementById(id);if(vis(x)){x.focus();return}}RET=null;const els=cl.map(x=>x.el),c=cl.map(x=>x.inv).find(x=>x&&vis(x)&&!els.some(e=>e.contains(x)));if(c){c.focus();return}fallback()}catch{}}
function useModal(ref){R.useEffect(()=>{const el=ref.current;if(!el)return;const inv=inv0(el);STACK.push(el);const marked=[];try{for(const ch of Array.from(document.body.children)){if(ch===el||ch.tagName==="SCRIPT"||ch.tagName==="STYLE"||ch.tagName==="LINK")continue;ch.__owInert=(ch.__owInert||0)+1;if(ch.__owInert===1){ch.__owInertWas=[ch.hasAttribute("inert"),ch.getAttribute("aria-hidden")];ch.setAttribute("inert","");ch.setAttribute("aria-hidden","true")}marked.push(ch)}}catch{}
const top=()=>STACK[STACK.length-1]===el,kd=ev=>{if(ev.key!=="Tab"||!top())return;const f=focusables(el),a=document.activeElement;if(!f.length){ev.preventDefault();el.focus();return}if(!el.contains(a)){ev.preventDefault();f[0].focus();return}const i=f.indexOf(a);if(ev.shiftKey&&i<=0){ev.preventDefault();f[f.length-1].focus()}else if(!ev.shiftKey&&i===f.length-1){ev.preventDefault();f[0].focus()}},fi=ev=>{if(!top())return;const t=ev.target;if(!t||el.contains(t)||(t.closest&&t.closest("[role=listbox]")))return;const f=focusables(el);(f[0]||el).focus()};
document.addEventListener("keydown",kd,!0);document.addEventListener("focusin",fi,!0);if(!el.contains(document.activeElement)){try{el.focus()}catch{}}
return()=>{document.removeEventListener("keydown",kd,!0);document.removeEventListener("focusin",fi,!0);const i=STACK.lastIndexOf(el);if(i>=0)STACK.splice(i,1);for(const ch of marked){try{if(--ch.__owInert<=0){ch.__owInert=0;const w=ch.__owInertWas||[!1,null];if(!w[0])ch.removeAttribute("inert");if(w[1]==null)ch.removeAttribute("aria-hidden");else ch.setAttribute("aria-hidden",w[1])}}catch{}}CLOSED.push({el,inv});if(!RT)RT=setTimeout(restore,0)}},[ref])}
let LOCK=0,PREV="";
function lock(){if(LOCK++===0){try{PREV=document.body.style.overflow;document.body.style.overflow="hidden"}catch{}}}
function unlock(){if(LOCK>0&&--LOCK===0){try{document.body.style.overflow=PREV}catch{}}}
function OWSHuse(uid){
const[S,setS]=R.useState(()=>({s:uid?"load":"off",items:[],note:"",off:!1,stale:!1})),ref=R.useRef([]),st=R.useRef(S),cur=R.useRef({uid,n:0}),ver=R.useRef(0),ld=R.useRef(0),bz=R.useRef({}),lk=R.useRef({});
st.current=S;
const alive=t=>!!t&&!!t.uid&&t.n===cur.current.n&&t.uid===cur.current.uid;
const put=p=>{if(p.items)ref.current=p.items;setS(x=>({...x,...p}))};
const load=R.useCallback(async(t,quiet)=>{if(!alive(t))return;const v=ver.current,id=++ld.current;
let r=null;try{r=await DB.from(TBL).select(SEL).eq("user_id",t.uid).limit(80)}catch{r={error:{code:"net"}}}
if(!alive(t)||id!==ld.current)return;
if(r.error){/* a failed read never clears what is already shown */
const g=gone(r);setS(x=>({...x,s:x.s==="ok"?"ok":"err",off:g,stale:x.s==="ok"}));return}
if(v!==ver.current){/* a write finished while this read was in flight: read again instead of applying a stale snapshot */
return load(t,quiet)}
put({s:"ok",items:fromRows(r.data),off:!1,stale:!1})},[]);
R.useEffect(()=>{cur.current={uid,n:cur.current.n+1};ver.current++;ld.current++;bz.current={};lk.current={};ref.current=[];
setS({s:uid?"load":"off",items:[],note:"",off:!1,stale:!1});
const t={...cur.current};
if(uid)load(t,!1);
return()=>{cur.current={uid:null,n:cur.current.n+1}}},[uid,load]);
R.useEffect(()=>{if(!uid)return;
const f=()=>{if(document.visibilityState==="hidden")return;load({...cur.current},!0)};
window.addEventListener("online",f);document.addEventListener("visibilitychange",f);
let sub;try{const r=DB.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT"){cur.current={uid:null,n:cur.current.n+1};ver.current++;ld.current++;ref.current=[];setS({s:"off",items:[],note:"",off:!1,stale:!1});try{window.dispatchEvent(new Event("ow-sp-signout"))}catch{}}});sub=r&&r.data&&r.data.subscription}catch{}
return()=>{window.removeEventListener("online",f);document.removeEventListener("visibilitychange",f);try{sub&&sub.unsubscribe()}catch{}}},[uid,load]);
/* One write per key at a time: a second tap while the first is on the wire is ignored, never sent twice. */
const mut=R.useCallback(async(key,fn)=>{const t={...cur.current};if(!t.uid)return{ok:!1,why:"bad"};if(bz.current[key])return{ok:!1,why:"busy"};bz.current[key]=1;ver.current++;try{return await fn(t)}catch{return{ok:!1,why:"net"}}finally{if(bz.current)delete bz.current[key];ver.current++}},[]);
const save=R.useCallback((kind,pl)=>{const p=PLACE({label:pl&&pl.label,country:pl&&pl.c,cs:pl&&pl.cs,lat:pl&&pl.lat,lng:pl&&pl.lng});
if(!p)return Promise.resolve({ok:!1,why:"bad"});
return mut(kind==="place"?"place":kind,async t=>{
if(st.current.s!=="ok")return{ok:!1,why:"load"};
const c=ref.current;
if(kind==="place"){const d=c.find(x=>x.kind==="place"&&same(x,p));if(d)return{ok:!0,item:d,dup:!0};if(c.filter(x=>x.kind==="place").length>=MAXP)return{ok:!1,why:"full"}}
const prev=kind==="place"?null:c.find(x=>x.kind===kind),now=Date.now();
let id=prev?prev.id:detId(t.uid,kind,kind==="place"?p.k:"");
const row=i=>({id:i,user_id:t.uid,kind,label:p.label,lat:p.lat,lng:p.lng,country:p.c,cs:p.cs,updated_at:new Date(now).toISOString()});
let r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"});
if(r.error&&!prev&&kind==="place"&&(r.error.code==="23505"||r.error.code==="42501")){/* the derived id belongs to someone else: use a random one */id=uuid();r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"})}
if(r.error&&r.error.code==="23505"&&kind!=="place"){/* Home/Work was set from another phone: take over that row instead of failing */
const q=await DB.from(TBL).select("id").eq("user_id",t.uid).eq("kind",kind).limit(1);
const ex=q&&!q.error&&Array.isArray(q.data)&&q.data[0]&&q.data[0].id;
if(ex&&UUID.test(ex)){id=String(ex).toLowerCase();r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"})}}
if(!alive(t))return{ok:!1,why:"stale"};
if(r.error&&(!r.error.code||r.status===0||r.status>=500||r.status===408)){/* the reply may have been lost after the row was written: look before saying anything */
let q=null;try{q=await DB.from(TBL).select(SEL).eq("id",id).eq("user_id",t.uid).limit(1)}catch{q={error:{code:"net"}}}
if(!alive(t))return{ok:!1,why:"stale"};
if(q&&!q.error&&Array.isArray(q.data)){const rw=q.data[0];if(rw&&String(rw.id).toLowerCase()===id&&rw.label===p.label)r={error:null};else return{ok:!1,why:"net"}}else return{ok:!1,why:"unk"}}
if(r.error){if(gone(r))setS(x=>({...x,off:!0}));return{ok:!1,why:"net"}}
const it={id,kind,label:p.label,k:p.k,c:p.c,cs:p.cs,lat:p.lat,lng:p.lng,t:now};
put({items:ref.current.filter(x=>x.id!==id&&(kind==="place"||x.kind!==kind)).concat([it]),note:""});
return{ok:!0,item:it}})},[mut]);
const remove=R.useCallback(id=>{if(!ref.current.some(x=>x.id===id))return Promise.resolve({ok:!0});
return mut("rm"+id,async t=>{const r=await DB.from(TBL).delete().eq("id",id).eq("user_id",t.uid);
if(!alive(t))return{ok:!1,why:"stale"};
if(r.error){if(gone(r))setS(x=>({...x,off:!0}));return{ok:!1,why:"net"}}
put({items:ref.current.filter(x=>x.id!==id),note:""});return{ok:!0}})},[mut]);
const once=R.useCallback((k,fn)=>{if(lk.current[k])return;lk.current[k]=1;setTimeout(()=>{if(lk.current)delete lk.current[k]},450);fn()},[]);
const retry=R.useCallback(()=>{setS(x=>({...x,note:"",s:x.s==="err"?"load":x.s}));load({...cur.current},!1)},[load]);
const setNote=R.useCallback(n=>setS(x=>({...x,note:n})),[]);
return{s:S.s,items:S.items,note:S.note,off:S.off,stale:S.stale,retry,setNote,home:S.items.find(x=>x.kind==="home")||null,work:S.items.find(x=>x.kind==="work")||null,places:S.items.filter(x=>x.kind==="place"),save,remove,once}}

const IC=(d,fill)=>X.jsx("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:fill?"currentColor":"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:X.jsx("path",{d})});
const I_HOME=()=>IC("M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5"),I_WORK=()=>X.jsxs("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[X.jsx("rect",{x:3,y:7,width:18,height:13,rx:2}),X.jsx("path",{d:"M9 7V5h6v2M3 13h18"})]}),I_STAR=f=>IC("M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.4l-5.4 3 1-6.1L3.2 10l6.1-.9z",f),I_PEN=()=>IC("M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"),I_PLUS=()=>IC("M12 5v14M5 12h14"),I_BACK=()=>IC("M19 12H5M11 6l-6 6 6 6");
function theme(){let d=!1;try{d=document.documentElement.classList.contains("dark")}catch{}return d?{bg:"#08090B",fg:"#F3F4F6",line:"rgba(255,255,255,.14)",chip:"rgba(255,255,255,.1)"}:{bg:"#FAFAF8",fg:"#0B0F1A",line:"rgba(11,15,26,.12)",chip:"rgba(11,15,26,.07)"}}
/* The sheet always intercepts touch (backdrop from first paint). During the first 450 ms only its ACTIONS are ignored, so a late tap from the control underneath is swallowed instead of reaching the page. */
function Sheet(o){const ref=R.useRef(null);useModal(ref);return X.jsx("div",{ref,tabIndex:-1,role:"dialog","aria-modal":"true","aria-label":o.lbl,style:{position:"fixed",inset:0,zIndex:o.z,pointerEvents:"auto",overflowY:"auto",background:o.c.bg,color:o.c.fg,WebkitOverflowScrolling:"touch",outline:"none"},children:X.jsx("div",{style:{maxWidth:520,margin:"0 auto",padding:"12px 16px 120px"},children:o.kids})})}
const SHEET=(c,z,kids,lbl)=>X.jsx(Sheet,{c,z,kids,lbl});
const BACK=(e,fn)=>X.jsx("button",{type:"button",onClick:fn,"aria-label":T(e,"Back","Atrás"),className:"ow-tap",style:{width:44,height:44,display:"grid",placeItems:"center",marginLeft:-8,background:"transparent",color:"inherit",border:0},children:I_BACK()},"back");
function useLive(){const[l,setL]=R.useState(!1),r=R.useRef(!1);R.useEffect(()=>{const t=setTimeout(()=>{r.current=!0;setL(!0)},450);return()=>clearTimeout(t)},[]);return[l,r]}
function OWSHEditor(o){const{e,kind,ex,scope,countries,bias,onSave,onRemove,onClose}=o,c=theme(),[live,lr]=useLive(),[val,setVal]=R.useState(ex?ex.label:""),[err,setErr]=R.useState(""),[busy,setBusy]=R.useState(!1),done=R.useRef(!1),mt=R.useRef(!0),[pend,setPend]=R.useState(null);
R.useEffect(()=>{mt.current=!0;return()=>{mt.current=!1}},[]);
R.useEffect(()=>{lock();const t=setTimeout(()=>{try{const i=document.getElementById("ride-saved-input");i&&i.focus()}catch{}},80);return()=>{clearTimeout(t);unlock()}},[]);
const G=fn=>ev=>{if(!lr.current){try{ev&&ev.preventDefault&&ev.preventDefault()}catch{}return}fn(ev)};
const title=kind==="home"?(ex?T(e,"Edit home","Editar casa"):T(e,"Add home","Agregar casa")):kind==="work"?(ex?T(e,"Edit work","Editar trabajo"):T(e,"Add work","Agregar trabajo")):T(e,"Add a place","Agregar un lugar");
const bad=w=>w==="full"?T(e,"You can save up to "+MAXP+" places. Remove one first.","Puede guardar hasta "+MAXP+" lugares. Quita uno primero."):w==="load"?T(e,"Saved places are still loading. Try again in a moment.","Los lugares guardados aún se están cargando. Intente de nuevo en un momento."):w==="unk"?T(e,"We could not confirm it saved. Tap Retry. It will not be saved twice.","No pudimos confirmar el guardado. Toque Reintentar. No se guardará dos veces."):w==="net"?T(e,"Could not save. Check your connection and try again.","No se pudo guardar. Revise su conexión e intente de nuevo."):T(e,"That address cannot be saved. Pick another.","No se puede guardar esa dirección. Elija otra.");

const doSave=async pl=>{if(done.current||!lr.current)return;
done.current=!0;setBusy(!0);setErr("");setPend(null);
const r=await onSave(pl);
if(!mt.current)return;
setBusy(!1);
if(!r.ok){done.current=!1;if(r.why==="busy"||r.why==="stale")return;setPend(pl);setErr(bad(r.why));return}
onClose(r)};
const sel=async s=>{const id=s&&s.placeId,fl=s&&typeof s.full==="string"?s.full.trim():"";
if(!id||!fl||done.current||!lr.current)return;
const g=s.guard||{},cc=String(g.country||"").toUpperCase(),ok=/^[A-Z]{2}$/.test(cc);
doSave({label:fl,c:ok?cc:null,cs:ok?"place":null,lat:g.lat,lng:g.lng})};

const rm=async()=>{if(busy||!lr.current)return;setBusy(!0);setErr("");const r=await onRemove();if(!mt.current)return;setBusy(!1);if(r&&!r.ok&&r.why!=="busy"&&r.why!=="stale")setErr(T(e,"Could not remove it. Try again.","No se pudo quitar. Intente de nuevo."))};

return SHEET(c,152,[BACK(e,G(()=>onClose(null))),
X.jsx("h2",{style:{fontSize:26,fontWeight:800,margin:"4px 0 14px"},children:title},"h"),
X.jsx(AC,{scope,variant:"any",countries,bias,id:"ride-saved-input",ariaLabel:title,value:val,onChange:v=>{setVal(v);setErr("");setPend(null)},onSelectParts:sel,placeholder:T(e,"Search for an address","Buscar dirección")},"ac"),
err?X.jsxs("div",{style:{marginTop:10},children:[X.jsx("p",{role:"alert",style:{fontSize:13.5,fontWeight:600,margin:0},children:err}),pend?X.jsx("button",{type:"button",onClick:G(()=>doSave(pend)),"data-ow":"saved-save-retry",className:"ow-tap ow-edge border rounded-full",style:{marginTop:10,minHeight:44,padding:"0 20px",fontSize:14,fontWeight:700,background:"transparent",color:"inherit"},children:T(e,"Retry","Reintentar")}):null]},"er"):busy?X.jsx("p",{role:"status","data-ow":"saved-saving",style:{marginTop:10,fontSize:13.5,opacity:.7},children:T(e,"Saving…","Guardando…")},"sv"):null,
ex&&kind!=="place"?X.jsx("button",{type:"button",onClick:G(rm),"aria-busy":busy,"data-ow":"saved-remove",className:"ow-tap ow-edge border rounded-full",style:{marginTop:18,minHeight:44,padding:"0 20px",fontSize:14,fontWeight:700,background:"transparent",color:"inherit"},children:kind==="home"?T(e,"Remove home","Quitar casa"):T(e,"Remove work","Quitar trabajo")},"rm"):null],title)}
function OWSHScreen(o){const{e,st,pl,onClose,onUse,onEdit,onAdd}=o,c=theme(),[live,lr]=useLive(),hd=R.useRef(null);
R.useEffect(()=>{lock();try{hd.current&&hd.current.focus()}catch{}return unlock},[]);
const G=fn=>ev=>{if(!lr.current){try{ev&&ev.preventDefault&&ev.preventDefault()}catch{}return}fn(ev)};
const ttl=T(e,"Saved places","Lugares guardados"),sub=t=>{const s=SPLIT(t);return s.rest?s.main+", "+s.rest:s.main};
const row=(p)=>X.jsxs("div",{style:{display:"flex",alignItems:"center",gap:6,minHeight:68,borderBottom:"1px solid "+c.line},children:[X.jsxs("button",{type:"button",onClick:G(p.onClick),"aria-label":p.aria,"data-ow":p.d,className:"ow-tap",style:{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:14,textAlign:"left",background:"transparent",color:"inherit",padding:"10px 0",minHeight:64,border:0},children:[X.jsx("span",{style:{width:44,height:44,flex:"0 0 44px",borderRadius:12,display:"grid",placeItems:"center",background:c.chip},children:p.icon}),X.jsxs("span",{style:{minWidth:0,flex:1},children:[X.jsx("span",{style:{display:"block",fontSize:16,fontWeight:700},children:p.title}),p.sub?X.jsx("span",{style:{display:"block",fontSize:13.5,opacity:.7,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:p.sub}):null]})]}),p.right||null]},p.key);
const pen=(k,lbl)=>X.jsx("button",{type:"button",onClick:G(()=>onEdit(k)),"aria-label":lbl,"data-ow":"saved-edit-"+k,className:"ow-tap",style:{width:44,height:44,flex:"0 0 44px",display:"grid",placeItems:"center",background:"transparent",color:"inherit",border:0},children:I_PEN()});
const star=(on,lbl,fn,d)=>X.jsx("button",{type:"button",onClick:G(fn),"aria-label":lbl,"aria-pressed":on,"data-ow":d,className:"ow-tap",style:{width:44,height:44,flex:"0 0 44px",display:"grid",placeItems:"center",background:"transparent",color:"inherit",border:0},children:I_STAR(on)});
const head=(t,k)=>X.jsx("div",{style:{marginTop:22,marginBottom:2,fontSize:12,fontWeight:800,opacity:.65,textTransform:"uppercase",letterSpacing:".04em"},children:t},k);
const h=st.home,w=st.work,kids=[BACK(e,G(onClose)),X.jsx("h2",{ref:hd,tabIndex:-1,style:{fontSize:30,fontWeight:800,margin:"4px 0 10px",outline:"none"},children:ttl},"h2"),
row({key:"h",d:"saved-row-home",icon:I_HOME(),title:T(e,"Home","Casa"),sub:h?sub(h.label):T(e,"Add home","Agregar casa"),aria:h?T(e,"Use Home: ","Usar Casa: ")+h.label:T(e,"Add home","Agregar casa"),onClick:()=>h?onUse(h):onEdit("home"),right:h?pen("home",T(e,"Edit home","Editar casa")):null}),
row({key:"w",d:"saved-row-work",icon:I_WORK(),title:w?T(e,"Work","Trabajo"):T(e,"Add work","Agregar trabajo"),sub:w?sub(w.label):null,aria:w?T(e,"Use Work: ","Usar Trabajo: ")+w.label:T(e,"Add work","Agregar trabajo"),onClick:()=>w?onUse(w):onEdit("work"),right:w?pen("work",T(e,"Edit work","Editar trabajo")):null}),
row({key:"a",d:"saved-row-add",icon:I_PLUS(),title:T(e,"Add a place","Agregar un lugar"),aria:T(e,"Add a place","Agregar un lugar"),onClick:onAdd})];
const msgS={role:"status",style:{padding:"12px 0",display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"}};
if(st.s==="err")kids.push(X.jsxs("div",{...msgS,"data-ow":"saved-load-error",children:[X.jsx("span",{style:{fontSize:13.5,opacity:.8},children:st.off?T(e,"Saved places are not available right now.","Los lugares guardados no están disponibles ahora."):T(e,"Could not load your saved places.","No pudimos cargar sus lugares guardados.")}),X.jsx("button",{type:"button",onClick:G(st.retry),"data-ow":"saved-load-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]},"un"));
else if(st.stale)kids.push(X.jsxs("div",{...msgS,"data-ow":"saved-stale",children:[X.jsx("span",{style:{fontSize:13.5,opacity:.8},children:T(e,"Could not refresh. Showing the last saved places we loaded.","No se pudo actualizar. Mostrando los últimos lugares guardados que cargamos.")}),X.jsx("button",{type:"button",onClick:G(st.retry),"data-ow":"saved-stale-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]},"un"));
else if(st.s==="load")kids.push(X.jsx("p",{role:"status","data-ow":"saved-loading",style:{padding:"12px 0",fontSize:13.5,opacity:.7},children:T(e,"Loading saved places…","Cargando lugares guardados…")},"un"));
if(st.note)kids.push(X.jsx("p",{role:"alert","data-ow":"saved-note",style:{padding:"8px 0",fontSize:13.5,fontWeight:600},children:st.note==="remove"?T(e,"Could not remove it. Try again.","No se pudo quitar. Intente de nuevo."):T(e,"Could not save. Check your connection and try again.","No se pudo guardar. Revise su conexión e intente de nuevo.")},"nt"));
if(st.places.length){kids.push(head(T(e,"Saved","Guardados"),"sh"));st.places.slice().sort((a,b)=>b.t-a.t).forEach(p=>{const s=SPLIT(p.label);kids.push(row({key:"s"+p.id,d:"saved-place",icon:I_STAR(!0),title:s.main,sub:s.rest||null,aria:T(e,"Use ","Usar ")+p.label,onClick:()=>onUse(p),right:star(!0,T(e,"Remove "+s.main+" from saved","Quitar "+s.main+" de guardados"),()=>st.once("tg",async()=>{st.setNote("");const r=await st.remove(p.id);if(!r.ok&&r.why!=="busy"&&r.why!=="stale")st.setNote("remove")}),"saved-unstar")}))})}
const rc=(pl&&pl.s==="ok"&&Array.isArray(pl.list)?pl.list:[]).filter(x=>!st.items.some(s=>same(s,x))).slice().sort((a,b)=>b.last-a.last).slice(0,10);
kids.push(head(T(e,"Recent addresses","Direcciones recientes"),"rh"));
if(pl&&pl.s==="err")kids.push(X.jsxs("div",{role:"status",style:{padding:"12px 0",display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"},children:[X.jsx("span",{style:{fontSize:13.5,opacity:.7},children:T(e,"Recent addresses unavailable.","Direcciones recientes no disponibles.")}),X.jsx("button",{type:"button",onClick:G(pl.retry),className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0},children:T(e,"Retry","Reintentar")})]},"re"));
else if(pl&&pl.s==="load")kids.push(X.jsx("p",{role:"status",style:{padding:"12px 0",fontSize:13.5,opacity:.7},children:T(e,"Loading recent addresses…","Cargando direcciones recientes…")},"rl"));
else if(!rc.length&&pl&&pl.s==="ok")kids.push(X.jsx("p",{style:{padding:"12px 0",fontSize:13.5,opacity:.7},children:T(e,"Your recent rides will show here.","Tus viajes recientes aparecerán aquí.")},"rn"));
rc.forEach(p=>{const s=SPLIT(p.label);kids.push(row({key:"r"+p.k,d:"saved-recent",icon:X.jsx("svg",{width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round","aria-hidden":"true",focusable:"false",children:X.jsx("path",{d:"M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"})}),title:s.main,sub:s.rest||null,aria:T(e,"Use ","Usar ")+p.label,onClick:()=>onUse(p),right:star(!1,T(e,"Save "+s.main,"Guardar "+s.main),()=>st.once("tg",async()=>{st.setNote("");const r=await st.save("place",{label:p.label,c:p.c,cs:p.cs,lat:p.lat,lng:p.lng});if(!r.ok&&r.why!=="busy"&&r.why!=="stale")st.setNote("save")}),"saved-star")}))});

kids.push(X.jsx("div",{style:{position:"fixed",left:0,right:0,bottom:20,display:"flex",justifyContent:"center",pointerEvents:"none"},children:X.jsxs("button",{type:"button",onClick:G(onAdd),"data-ow":"saved-add-pill",className:"ow-tap ow-edge border rounded-full",style:{pointerEvents:"auto",display:"inline-flex",alignItems:"center",gap:10,minHeight:52,padding:"0 26px",fontSize:16,fontWeight:700,background:c.bg,color:c.fg,boxShadow:"0 6px 22px rgba(0,0,0,.18)"},children:[I_PLUS(),T(e,"Add a place","Agregar un lugar")]})},"pill"));
return SHEET(c,150,kids,ttl)}
/* Role is read ONCE, when a shortcut or the Saved screen is opened, and travels with the action (the editor's own autofocus can no longer change it). */
function OWSHBlock(o){const{e,uid,scope,pl,roleRef,onPick,countries,bias}=o,st=OWSHuse(uid),[scr,setScr]=R.useState(null),[ed,setEd]=R.useState(null),btn=R.useRef(null),was=R.useRef(!1);
const snap=()=>roleRef&&roleRef.current==="pick"?"pick":"drop";
const use=R.useCallback((it,rl)=>{if(STACK.length)RET=rl==="pick"?"ride-pickup":"ride-dropoff";onPick(rl==="pick"?"pick":"drop",{label:it.label,c:it.c,cs:it.cs,lat:it.lat,lng:it.lng,sv:typeof it.id==="string"&&UUID.test(it.id)});setScr(null);setEd(null)},[onPick]);
R.useEffect(()=>{if(!scr&&!ed)return;const f=ev=>{if(ev.key!=="Escape")return;if(ed)setEd(null);else setScr(null)};document.addEventListener("keydown",f);return()=>document.removeEventListener("keydown",f)},[scr,ed]);

if(!uid)return null;
const pill=(d,icon,title,subt,fn,lbl,rf)=>X.jsxs("button",{type:"button",ref:rf,"data-ow":d,onClick:fn,"aria-label":lbl,className:"ow-tap ow-edge border rounded-full",style:{display:"inline-flex",alignItems:"center",gap:8,minHeight:44,padding:"6px 14px",flex:"0 0 auto",maxWidth:d==="saved-home"&&subt?"40%":"none",scrollSnapAlign:"start",whiteSpace:"nowrap",textAlign:"left",background:"transparent",color:"inherit"},children:[icon,X.jsxs("span",{style:{display:"flex",flexDirection:"column",minWidth:0},children:[X.jsx("span",{style:{fontSize:13.5,fontWeight:700,lineHeight:1.15},children:title}),subt?X.jsx(OWMq,{as:"span",k:subt,s:{display:"block",fontSize:11,opacity:.65,lineHeight:1.25,maxWidth:d==="saved-home"?"100%":100},c:subt}):null]})]},d);
const h=st.home,w=st.work;
return X.jsxs(R.Fragment,{children:[X.jsxs("div",{"data-ow":"saved-row","aria-busy":st.s==="load",style:{display:"flex",flexWrap:"nowrap",gap:8,marginTop:8,padding:"2px 2px 4px",overflowX:"auto",overflowY:"hidden",WebkitOverflowScrolling:"touch",overscrollBehaviorX:"contain",scrollbarWidth:"none",msOverflowStyle:"none",scrollSnapType:"x proximity",maxWidth:"100%",minWidth:0,opacity:st.s==="load"?.6:1},children:[X.jsx("style",{children:'[data-ow="saved-row"]::-webkit-scrollbar{display:none;width:0;height:0}'},"sty"),
pill("saved-home",I_HOME(),h?T(e,"Home","Casa"):T(e,"Add home","Agregar casa"),h?SPLIT(h.label).main:null,()=>st.once("home",()=>{if(st.s!=="ok"){st.s==="err"&&st.retry();return}const rl=snap();h?use(h,rl):setEd({kind:"home",via:!0,role:rl})}),h?T(e,"Home: ","Casa: ")+h.label:T(e,"Add home","Agregar casa")),
pill("saved-work",I_WORK(),w?T(e,"Work","Trabajo"):T(e,"Add work","Agregar trabajo"),w?SPLIT(w.label).main:null,()=>st.once("work",()=>{if(st.s!=="ok"){st.s==="err"&&st.retry();return}const rl=snap();w?use(w,rl):setEd({kind:"work",via:!0,role:rl})}),w?T(e,"Work: ","Trabajo: ")+w.label:T(e,"Add work","Agregar trabajo")),
pill("saved-open",I_STAR(!1),T(e,"Save a place","Guardar un lugar"),null,()=>st.once("open",()=>setScr(snap())),T(e,"Saved places","Lugares guardados"),btn)]}),st.s==="err"?X.jsxs("div",{role:"status","data-ow":"saved-row-error",style:{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",marginTop:6},children:[X.jsx("span",{style:{fontSize:12.5,opacity:.75},children:T(e,"Could not load your saved places.","No pudimos cargar sus lugares guardados.")}),X.jsx("button",{type:"button",onClick:st.retry,"data-ow":"saved-row-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]}):st.s==="ok"&&st.stale?X.jsxs("div",{role:"status","data-ow":"saved-row-stale",style:{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",marginTop:6},children:[X.jsx("span",{style:{fontSize:12.5,opacity:.75},children:T(e,"Could not refresh. Showing the last saved places we loaded.","No se pudo actualizar. Mostrando los últimos lugares guardados que cargamos.")}),X.jsx("button",{type:"button",onClick:st.retry,"data-ow":"saved-row-stale-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]}):null,
scr?DOM.createPortal(X.jsx(OWSHScreen,{e,st,pl,onClose:()=>setScr(null),onUse:it=>use(it,scr),onEdit:k=>setEd({kind:k,via:!1,role:scr}),onAdd:()=>setEd({kind:"place",via:!1,role:scr})}),document.body):null,
ed?DOM.createPortal(X.jsx(OWSHEditor,{e,kind:ed.kind,ex:ed.kind==="home"?h:ed.kind==="work"?w:null,scope,countries,bias,onSave:p=>st.save(ed.kind,p),onRemove:async()=>{const x=ed.kind==="home"?h:w;if(!x)return{ok:!0};const r=await st.remove(x.id);if(r.ok)setEd(null);return r},onClose:r=>{const v=ed.via,rl=ed.role;setEd(null);if(r&&r.ok&&v&&r.item)use(r.item,rl)}},ed.kind+(ed.via?"v":"s")),document.body):null]})}
export{OWSHBlock,OWSHuse};
