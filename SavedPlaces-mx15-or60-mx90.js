import{OWMq}from"./OwMarquee-mx15-or60.js";
import{s as OWDB,bN as OWMP,a as R,j as X,W as T}from"./index-DpAwH6VP.js";
import{owSpBuild as BUILD,owSpRank as RANK,owSpHidParse as HP,owSpHidAdd as HA,owSpPickGeo as PG,owSpSplit as SPLIT,owSpFillOk as FILLOK,owSpGuard as GUARD,owSpPick as PICK2,owSpFix as FIX2,owSpGen as GEN,owSpMsg as MSG2}from"./SavedPlacesCore-vid1.js";
const OWPRE=(p,ll)=>p&&typeof p.label==="string"&&p.label.trim()&&typeof p.c==="string"&&p.ll&&Math.abs(p.ll.lat-ll.lat)*111320<3&&Math.abs(p.ll.lng-ll.lng)*111320*Math.cos(ll.lat*Math.PI/180)<3?{label:p.label,c:p.c}:null;
const SEL="pickup, dropoff, created_at, status";
function lsGet(k){try{return localStorage.getItem(k)}catch{return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch{}}
function OWSPPL(uid){
const[st,setSt]=R.useState({s:"load",rows:null}),[hid,setHid]=R.useState(()=>HP(lsGet("ow_sp_hid_"+uid))),[n,setN]=R.useState(0);
R.useEffect(()=>{if(!uid){setSt({s:"off",rows:null});return}
let on=!0;setSt(x=>x.s==="ok"?x:{s:"load",rows:null});
const tm=setTimeout(()=>{on&&setSt(x=>x.s==="ok"?x:{s:"err",rows:null})},1e4);
(async()=>{try{const{data,error}=await OWDB.from("ride_requests").select(SEL).eq("rider_id",uid).order("created_at",{ascending:!1}).limit(80);if(!on)return;if(error)throw error;clearTimeout(tm);setSt({s:"ok",rows:Array.isArray(data)?data:[]})}catch{if(!on)return;clearTimeout(tm);setSt(x=>x.s==="ok"?x:{s:"err",rows:null})}})();
return()=>{on=!1;clearTimeout(tm)}},[uid,n]);
R.useEffect(()=>{let sub;try{const r=OWDB.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT"){try{Object.keys(localStorage).filter(k=>k.indexOf("ow_sp_hid_")===0).forEach(k=>localStorage.removeItem(k))}catch{}setHid({})}});sub=r&&r.data&&r.data.subscription}catch{}return()=>{try{sub&&sub.unsubscribe()}catch{}}},[]);
const list=R.useMemo(()=>st.s==="ok"?BUILD(st.rows,hid):[],[st,hid]);
const hide=R.useCallback(k=>{setHid(m=>{const x=HA(m,k,Date.now());lsSet("ow_sp_hid_"+uid,JSON.stringify(x));return x})},[uid]);
const retry=R.useCallback(()=>setN(v=>v+1),[]);
return{s:st.s,list,hide,retry}}
const PINL=l=>l==="es"||l==="co"?"Pin en el mapa":"Pin on the map";
/* Session latch: a run belongs to the route it started on. Navigation intent (link click, history, page hide) or a changed path retires it for good; re-entering the same route cannot revive it. */
function arm(gen,p0){const ck=()=>{if(location.pathname!==p0)gen.abort()},cl=ev=>{try{const a=ev.target&&ev.target.closest&&ev.target.closest("a[href]");if(a){const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!==p0)gen.abort()}}catch{}},ph=()=>gen.abort(),iv=setInterval(ck,150);window.addEventListener("popstate",ck);window.addEventListener("hashchange",ck);window.addEventListener("pagehide",ph);document.addEventListener("click",cl,!0);const off=()=>{clearInterval(iv);window.removeEventListener("popstate",ck);window.removeEventListener("hashchange",ck);window.removeEventListener("pagehide",ph);document.removeEventListener("click",cl,!0)};gen.subs.push(off);return off}
function OWSPLC(tk,lr,fill,auto,lang,unpin){
const[s,setS]=R.useState("idle"),[held,setHeld]=R.useState(!1),hr=R.useRef(!1),hold=R.useCallback(v=>{hr.current=!!v;setHeld(!!v)},[]),[at,setAt]=R.useState(""),[acc,setAcc]=R.useState(null),seq=R.useRef(0),gn=R.useRef(null),tm=R.useRef(0),au=R.useRef(!1),ex=R.useRef(!1),mg=R.useRef(null),ti=R.useRef(null),pm0=R.useRef(""),fl=R.useRef(fill),ao=R.useRef(auto),lg=R.useRef(lang),up=R.useRef(unpin),g0=R.useRef("");fl.current=fill;ao.current=auto;lg.current=lang;up.current=unpin;
const deny=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state==="denied"}}catch{}return!1},gone=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});/* mx90: gone = refused, or allowed at the start and taken away since. "prompt" after a good position is an iPhone that never says "granted". */return p.state==="denied"||g0.current==="granted"&&p.state!=="granted"}}catch{}return!1};
const kill=R.useCallback(()=>{const g=gn.current;gn.current=null;g&&g.abort()},[]),cl=()=>{if(tm.current){clearTimeout(tm.current);tm.current=0}};
const run=R.useCallback(async(man,quiet)=>{const SS=quiet?(v=>{(v==="ok"||v==="approx"||v==="pin"||v==="away"||v==="denied")&&setS(v)}):setS;
if(!man){if(!ao.current||lr.current!==""||au.current||ex.current||tk.current!==ti.current||location.pathname!==pm0.current||mg.current&&!mg.current.dead||gn.current&&!gn.current.dead)return;au.current=!0}else{ex.current=!0;cl()}
kill();const gen=GEN();gn.current=gen;if(man)mg.current=gen;const p0=location.pathname,off=arm(gen,p0);let pm=null;const id=++seq.current,t0=tk.current,own=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0&&(man||lr.current==="")},ok=()=>own()&&(!pm||pm.state!=="denied");
/* Obsolete work ends quietly: only the owner of the latest run may change the status line. */
const bail=st=>{if(id===seq.current)SS(st||"idle")};
SS("find");
try{
try{if(navigator.permissions&&navigator.permissions.query){pm=await navigator.permissions.query({name:"geolocation"});g0.current=pm.state;pm.onchange=()=>{if(pm&&g0.current==="granted"&&pm.state!=="granted")gen.abort()}}}catch{pm=null}
if(!own()){bail();return}
if(pm&&pm.state==="denied"){SS("denied");return}
if(!navigator.geolocation){SS("fail");return}
const pos=await FIX2(navigator,ok,gen);
if(!ok()){bail(man&&own()&&pm&&pm.state==="denied"?"denied":void 0);return}
if(pos.e){if(man&&!quiet&&pos.e.code===1)try{const M=await import("./OwLoc-upd1.js");if(M.locMode()==="app"){const r=await M.locEnable();if(!own())return;if(r==="ok"){setTimeout(()=>RR.current&&RR.current(!0),0);return}}}catch{}SS(pos.e.code===1?"denied":"fail");return}
const c=pos.p.coords,g=await OWMP(),pt={lat:c.latitude,lng:c.longitude};
if(!ok()){bail();return}
if(await gone()){bail((await deny())?"denied":"idle");return}
if(!ok()){bail();return}
const pk=await PICK2(g,pt,c.accuracy,ok);
if(!ok()){bail();return}
if(await gone()){bail((await deny())?"denied":"idle");return}
if(!ok()){bail();return}
if(!pk){SS("fail");return}
if(pk.unresolved){const L=PINL(lg.current);if(!fl.current(L,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy,pin:!0})){SS("away");return}setAt(L);setAcc(c.accuracy);SS("pin");return}if(!fl.current(pk.label,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy})){SS("away");return}setAt(pk.label.trim());setAcc(c.accuracy);SS(pk.approx?"approx":"ok")
}catch{id===seq.current&&!gen.dead&&SS("fail")}finally{try{pm&&(pm.onchange=null)}catch{}off();if(mg.current===gen)mg.current=null;if(gn.current===gen&&id!==seq.current)gn.current=null}},[tk,lr,kill]);
const RR=R.useRef(null);RR.current=run;const mv=R.useCallback(async(ll,pre)=>{if(!ll||!Number.isFinite(ll.lat)||!Number.isFinite(ll.lng))return!1;ex.current=!0;cl();kill();const gen=GEN();gn.current=gen;const p0=location.pathname,off=arm(gen,p0),id=++seq.current,t0=tk.current,ok=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0};try{const g=await OWMP();if(!ok())return!1;const pk=OWPRE(pre,ll)||await PICK2(g,ll,15,ok);if(!ok()||!pk)return!1;if(pk.unresolved){const L=PINL(lg.current);if(!fl.current(L,pk.c,{lat:ll.lat,lng:ll.lng,acc:15,pin:!0}))return!1;setAt(L);setAcc(15);setS("pin");return!0}if(!fl.current(pk.label,pk.c,{lat:ll.lat,lng:ll.lng,acc:15}))return!1;setAt(pk.label.trim());setAcc(15);setS("moved");return!0}catch{return!1}finally{off()}},[tk,kill]);
/* A pin shown without a street address is only valid while location permission stays granted. */
R.useEffect(()=>{if(s!=="pin")return;let pm=null,on=!0;(async()=>{try{if(navigator.permissions&&navigator.permissions.query){pm=await navigator.permissions.query({name:"geolocation"});if(!on){pm.onchange=null;return}pm.onchange=()=>{if(pm&&pm.state!=="granted"){setS("idle");setAt("");try{up.current&&up.current()}catch{}}}}}catch{}})();return()=>{on=!1;try{pm&&(pm.onchange=null)}catch{}}},[s]);
R.useEffect(()=>{ti.current=tk.current;pm0.current=location.pathname;tm.current=setTimeout(()=>{tm.current=0;run(!1)},350);return()=>{cl();kill();seq.current++}},[]);
const sR=R.useRef(s),aR=R.useRef(at);sR.current=s;aR.current=at;R.useEffect(()=>{let hid=0;const f=()=>{if(document.hidden){hid=Date.now();return}if(!hid||Date.now()-hid<3e4)return;hid=0;const st=sR.current;if((st==="ok"||st==="approx"||st==="pin")&&aR.current&&String(lr.current||"").trim()===aR.current)run(!0,!0)};document.addEventListener("visibilitychange",f);return()=>document.removeEventListener("visibilitychange",f)},[]);return{s,at,acc,run:()=>run(!0),mv,stop:kill,hold,held,hr}}
async function OWSPREV(la,lo){try{const g=await OWMP();return await new Promise(res=>{const tm=setTimeout(()=>res(null),7e3);try{new g.maps.Geocoder().geocode({location:{lat:la,lng:lo}},(r,st)=>{clearTimeout(tm);const x=st==="OK"&&Array.isArray(r)?r:[];for(const a of x){const co=(a.address_components||[]).find(y=>Array.isArray(y.types)&&y.types.includes("country"));if(co&&typeof co.short_name==="string"&&/^[A-Za-z]{2}$/.test(co.short_name)){res(co.short_name.toUpperCase());return}}res(null)})}catch{clearTimeout(tm);res(null)}})}catch{return null}}
const BTN="ow-tap text-[12.5px] font-bold underline underline-offset-4 text-teal-deep dark:text-teal";
function OWSPNote(o){const{e,g,cur,onMove,onRun}=o,s=g.s,here=(s==="ok"||s==="approx"||s==="moved"||s==="pin")&&cur===g.at;
const warn=s==="denied"||s==="fail"||s==="away",nat=(()=>{try{const c=window.Capacitor;return!!(c&&c.isNativePlatform&&c.isNativePlatform())}catch{return!1}})(),ua=typeof navigator<"u"?navigator.userAgent:"";
const msg=s==="denied"&&!nat?(/iPhone|iPad/.test(ua)?T(e,"Location is blocked. On your iPhone open Settings, Privacy & Security, Location Services, and allow your browser. Then reload this page.","La ubicación está bloqueada. En su iPhone abra Ajustes, Privacidad y seguridad, Localización, y permítala para su navegador. Luego recargue esta página."):/Android/.test(ua)?T(e,"Location is blocked. Tap the icon at the left of the web address, then Permissions, then Location, and allow it.","La ubicación está bloqueada. Toque el ícono a la izquierda de la dirección web, luego Permisos, luego Ubicación, y permítala."):T(e,"Location is blocked. Click the icon at the left of the web address and allow Location.","La ubicación está bloqueada. Haga clic en el ícono a la izquierda de la dirección web y permita Ubicación.")):MSG2(e,s,here,g.acc);
const lk=s==="find"||!onRun?"":String(cur||"")===""?T(e,"Use current location","Usar ubicación actual"):(g.at&&cur===g.at?(typeof innerWidth<"u"&&innerWidth<=340?T(e,"Refresh location","Actualizar ubicación"):T(e,"Refresh current location","Actualizar ubicación actual")):"");
if(!msg&&!onMove&&!lk)return null;
return X.jsxs("div",{role:"status","aria-live":"polite",style:{marginTop:6,display:"flex",flexWrap:"wrap",alignItems:"center",columnGap:12},children:[msg?X.jsx("span",{"data-ow":warn?"ride-loc-warn":void 0,className:warn?"text-[13px] font-bold":"text-[12.5px] opacity-70",style:warn?{flex:"1 1 100%",lineHeight:1.35,paddingTop:4}:void 0,children:msg}):null,lk?X.jsx("button",{type:"button","data-ow":"ride-refresh-loc",onClick:onRun,className:BTN,style:{display:"inline-flex",alignItems:"center",minHeight:44,whiteSpace:"nowrap"},children:lk}):null,/* mx15 (Lee): Move pin shares the row with the refresh link, at the right; it wraps under only when the row is too narrow */onMove?X.jsxs("div",{"data-ow":"ride-pin-line",style:{display:"inline-flex",flex:"0 0 auto",marginLeft:(msg||lk)?"auto":0,alignItems:"center",gap:8,minHeight:44},children:[X.jsx("button",{type:"button","data-ow":"ride-move-pin",onClick:onMove,className:BTN,style:{display:"inline-flex",alignItems:"center",gap:4,minHeight:44,whiteSpace:"nowrap"},children:[X.jsxs("svg",{key:"i",width:14,height:14,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2.2,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[X.jsx("path",{d:"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"}),X.jsx("circle",{cx:12,cy:9.5,r:2.5})]}),T(e,"Move pin","Mover pin")]}),o.right||null]}):null]})}
function OWSPList(o){const{e,role,other,typed,pl,onPick,show}=o;
const q=String(typed==null?"":typed).trim();
if(!show||q.length>=3)return null;
if(pl.s==="err")return X.jsxs("div",{role:"status",style:{marginTop:6,display:"flex",flexWrap:"wrap",alignItems:"center",columnGap:12},children:[X.jsx("span",{className:"text-[12.5px] opacity-70",children:T(e,"Saved places unavailable. You can still type an address.","Lugares guardados no disponibles. Aún puede escribir una dirección.")}),X.jsx("button",{type:"button",onClick:pl.retry,className:BTN,children:T(e,"Retry","Reintentar")})]});
if(pl.s!=="ok")return null;
const{fr:fr0,rc:rc0}=RANK(pl.list,role,other,q),fr=fr0.slice(0,rc0.length?1:2),rc=rc0.slice(0,2-fr.length); /* move1: two in all */
if(!fr.length&&!rc.length)return null;
const row=(p,freq)=>{const sp=SPLIT(p.label),n=role==="drop"?p.nD:p.nP;
return X.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginTop:6},children:[
X.jsxs("button",{type:"button",onClick:()=>onPick(p),className:"ow-edge text-left min-w-0 flex-1 border rounded-xl px-3 py-2",style:{minHeight:44},children:[
X.jsx(OWMq,{as:"span",k:sp.main,s:{display:"block",fontSize:13.5,fontWeight:600},c:sp.main}),
(sp.rest||freq)?X.jsx(OWMq,{as:"span",k:(sp.main||"")+"s",s:{display:"block",fontSize:11,opacity:.65},c:freq?T(e,"Used "+n+" times","Usado "+n+" veces")+(sp.rest?" · "+sp.rest:""):sp.rest}):null]}),
X.jsx("button",{type:"button",onClick:()=>pl.hide(p.k),"aria-label":T(e,"Remove "+sp.main,"Quitar "+sp.main),className:"ow-tap ow-edge grid h-12 w-12 shrink-0 place-items-center rounded-xl border text-[20px] leading-none",children:"×"})]},p.k)};
const head=(txt)=>X.jsx("div",{className:"text-[11px] font-extrabold opacity-65",style:{marginTop:10,textTransform:"uppercase",letterSpacing:".04em"},children:txt});
const kids=[];
if(fr.length){kids.push(X.jsx("div",{children:head(T(e,"Frequent places","Lugares frecuentes"))},"fh"));fr.forEach(p=>kids.push(row(p,!0)))}
if(rc.length){kids.push(X.jsx("div",{children:head(T(e,"Recent","Recientes"))},"rh"));rc.forEach(p=>kids.push(row(p,!1)))}
return X.jsx("div",{className:"overflow-y-auto",style:{maxHeight:300},children:kids})}
function OWSPPIN(o){const{e,lat,lng,onMove}=o,ref=R.useRef(null),[bad,setBad]=R.useState(!1);
R.useEffect(()=>{let on=!0;setBad(!1);OWMP().then(g=>{if(!on||!ref.current||!g||!g.maps)return;const c={lat,lng},m=new g.maps.Map(ref.current,{center:c,zoom:17,disableDefaultUI:!0,gestureHandling:"none",keyboardShortcuts:!1,clickableIcons:!1});new g.maps.Marker({position:c,map:m,clickable:!1})}).catch(()=>{on&&setBad(!0)});return()=>{on=!1}},[lat,lng]);
return X.jsxs("div",{"data-ow":"ride-pin-map-wrap",style:{marginTop:8,position:"relative"},children:[X.jsx("div",{ref:ref,role:"img","data-ow":"ride-pin-map","data-lat":lat.toFixed(5),"data-lng":lng.toFixed(5),"aria-label":T(e,"Map showing your pickup pin","Mapa con su pin de recogida"),style:{height:212,borderRadius:16,overflow:"hidden",background:"rgba(128,128,128,.14)"}}),onMove&&!bad?X.jsx("button",{type:"button","data-ow":"ride-pin-map-move","aria-label":T(e,"Move pin","Mover pin"),onClick:onMove,style:{position:"absolute",inset:0,background:"transparent",border:0,borderRadius:16,cursor:"pointer"}}):null,bad?X.jsx("p",{role:"status",className:"text-[12.5px] opacity-70",style:{margin:"6px 0 0"},children:T(e,"The map could not load. Check the pin position here: "+lat.toFixed(5)+", "+lng.toFixed(5),"No se pudo cargar el mapa. Revise la posición del pin aquí: "+lat.toFixed(5)+", "+lng.toFixed(5))}):null]})}
async function OWSPDROP(ll,pre){try{const pk0=OWPRE(pre,ll),g=pk0?null:await OWMP(),pk=pk0||await PICK2(g,ll,15,()=>!0);if(!pk||pk.unresolved||!pk.label||!pk.c)return null;return{label:pk.label.trim(),c:pk.c}}catch{return null}}
export{OWSPDROP,OWSPPIN,OWSPPL,OWSPLC,OWSPNote,OWSPList,OWSPREV,FILLOK as OWSPOK,GUARD as OWSPGD};
