import{s as OWDB,bN as OWMP,a as R,j as X,W as T}from"./index-DpAwH6VP.js";
import{owSpBuild as BUILD,owSpRank as RANK,owSpHidParse as HP,owSpHidAdd as HA,owSpPickGeo as PG,owSpSplit as SPLIT,owSpFillOk as FILLOK,owSpGuard as GUARD,owSpPick as PICK2,owSpFix as FIX2,owSpMsg as MSG2}from"./SavedPlacesCore-Loc1.js";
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
function OWSPLC(tk,lr,fill,auto,lang){
const[s,setS]=R.useState("idle"),[at,setAt]=R.useState(""),[acc,setAcc]=R.useState(null),seq=R.useRef(0),fl=R.useRef(fill),ao=R.useRef(auto),lg=R.useRef(lang);fl.current=fill;ao.current=auto;
const deny=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state==="denied"}}catch{}return!1},gone=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state!=="granted"}}catch{}return!1};
const run=R.useCallback(async man=>{
const id=++seq.current,t0=tk.current,stale=()=>id!==seq.current||tk.current!==t0||(!man&&lr.current!=="");
if(!man&&(!ao.current||lr.current!==""))return;
setS("find");
try{
if(await deny()){setS(stale()?"idle":"denied");return}
if(!navigator.geolocation){setS(stale()?"idle":"fail");return}
const pos=await FIX2(navigator);
if(stale()){setS("idle");return}
if(pos.e){setS(pos.e.code===1?"denied":"fail");return}
const c=pos.p.coords,g=await OWMP(),pt={lat:c.latitude,lng:c.longitude};
if(await gone()){setS(stale()?"idle":(await deny())?"denied":"idle");return}
if(stale()){setS("idle");return}
const pk=await PICK2(g,pt,c.accuracy);
if(await gone()){setS(stale()?"idle":(await deny())?"denied":"idle");return}
if(stale()){setS("idle");return}
if(!pk){setS("fail");return}
if(!fl.current(pk.label,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy})){setS("away");return}setAt(pk.label.trim());setAcc(c.accuracy);setS(pk.approx?"approx":"ok")
}catch{id===seq.current&&setS("fail")}},[tk,lr]);
const mv=R.useCallback(async ll=>{if(!ll||!Number.isFinite(ll.lat)||!Number.isFinite(ll.lng))return;const id=++seq.current,t0=tk.current;try{const g=await OWMP(),pk=await PICK2(g,ll,15);if(id!==seq.current||tk.current!==t0||!pk)return;if(!fl.current(pk.label,pk.c,{lat:ll.lat,lng:ll.lng,acc:15}))return;setAt(pk.label.trim());setAcc(15);setS("moved")}catch{}},[tk]);
R.useEffect(()=>{const t=setTimeout(()=>run(!1),350);return()=>clearTimeout(t)},[]);
return{s,at,acc,run:()=>run(!0),mv}}
async function OWSPREV(la,lo){try{const g=await OWMP();return await new Promise(res=>{const tm=setTimeout(()=>res(null),7e3);try{new g.maps.Geocoder().geocode({location:{lat:la,lng:lo}},(r,st)=>{clearTimeout(tm);const x=st==="OK"&&Array.isArray(r)?r:[];for(const a of x){const co=(a.address_components||[]).find(y=>Array.isArray(y.types)&&y.types.includes("country"));if(co&&typeof co.short_name==="string"&&/^[A-Za-z]{2}$/.test(co.short_name)){res(co.short_name.toUpperCase());return}}res(null)})}catch{clearTimeout(tm);res(null)}})}catch{return null}}
const BTN="ow-tap text-[12.5px] font-bold underline underline-offset-4 text-teal-deep dark:text-teal";
function OWSPNote(o){const{e,g,cur}=o,s=g.s,here=(s==="ok"||s==="approx"||s==="moved")&&cur===g.at;
const msg=MSG2(e,s,here,g.acc);
const btn=s!=="find"&&!here;
if(!msg&&!btn)return null;
return X.jsxs("div",{role:"status","aria-live":"polite",style:{marginTop:6,display:"flex",flexWrap:"wrap",alignItems:"center",columnGap:12},children:[msg?X.jsx("span",{className:"text-[12.5px] opacity-70",children:msg}):null,btn?X.jsx("button",{type:"button",onClick:g.run,className:BTN,children:T(e,"Use my location","Usar mi ubicación")}):null]})}
function OWSPList(o){const{e,role,other,typed,pl,onPick,show}=o;
const q=String(typed==null?"":typed).trim();
if(!show||q.length>=3)return null;
if(pl.s==="err")return X.jsxs("div",{role:"status",style:{marginTop:6,display:"flex",flexWrap:"wrap",alignItems:"center",columnGap:12},children:[X.jsx("span",{className:"text-[12.5px] opacity-70",children:T(e,"Saved places unavailable. You can still type an address.","Lugares guardados no disponibles. Aún puedes escribir una dirección.")}),X.jsx("button",{type:"button",onClick:pl.retry,className:BTN,children:T(e,"Retry","Reintentar")})]});
if(pl.s!=="ok")return null;
const{fr,rc}=RANK(pl.list,role,other,q);
if(!fr.length&&!rc.length)return null;
const row=(p,freq)=>{const sp=SPLIT(p.label),n=role==="drop"?p.nD:p.nP;
return X.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginTop:6},children:[
X.jsxs("button",{type:"button",onClick:()=>onPick(p),className:"ow-edge text-left min-w-0 flex-1 border rounded-xl px-3 py-2",style:{minHeight:44},children:[
X.jsx("span",{className:"truncate text-[13.5px] font-semibold",style:{display:"block"},children:sp.main}),
(sp.rest||freq)?X.jsx("span",{className:"truncate text-[11px] opacity-65",style:{display:"block"},children:freq?T(e,"Used "+n+" times","Usado "+n+" veces")+(sp.rest?" · "+sp.rest:""):sp.rest}):null]}),
X.jsx("button",{type:"button",onClick:()=>pl.hide(p.k),"aria-label":T(e,"Remove "+sp.main,"Quitar "+sp.main),className:"ow-tap ow-edge grid h-12 w-12 shrink-0 place-items-center rounded-xl border text-[20px] leading-none",children:"×"})]},p.k)};
const head=(txt)=>X.jsx("div",{className:"text-[11px] font-extrabold opacity-65",style:{marginTop:10,textTransform:"uppercase",letterSpacing:".04em"},children:txt});
const kids=[];
if(fr.length){kids.push(X.jsx("div",{children:head(T(e,"Frequent places","Lugares frecuentes"))},"fh"));fr.forEach(p=>kids.push(row(p,!0)))}
if(rc.length){kids.push(X.jsx("div",{children:head(T(e,"Recent","Recientes"))},"rh"));rc.forEach(p=>kids.push(row(p,!1)))}
return X.jsx("div",{className:"overflow-y-auto",style:{maxHeight:300},children:kids})}
export{OWSPPL,OWSPLC,OWSPNote,OWSPList,OWSPREV,FILLOK as OWSPOK,GUARD as OWSPGD};
