// Train D2c: fixes for Max's D2b hold. Reads the D2b chunks from git HEAD (eca03778), writes patched copies to /tmp/d2c/work/.
const fs=require("fs"),cp=require("child_process");
const R="/tmp/d2c/",W=R+"work/";fs.mkdirSync(W,{recursive:true});
const N=JSON.parse(fs.readFileSync(R+"_candidate/oneride-train-d2b/names.json","utf8"));
const base=(f)=>cp.execSync("git show eca0377889c805d50c78cf09e133572faf49f997:"+f,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,90));return s.split(a).join(b)};
const out={};
// ---------- RideDetail: location sharing (per-driver consent, honest stop) + stale rider marker ----------
{let s=base(N.nw.ride);
const i=s.indexOf("function OwShare({ride:e,other:i,lang:r}){"),j=s.indexOf("/* ---- D2b: driver starts the ride");
if(i<0||j<0||j<i)throw new Error("OwShare bounds");
s=s.slice(0,i)+fs.readFileSync(R+"_candidate/oneride-train-d2c/src/ow_share.js","utf8")+s.slice(j);
s=rep(s,'loc&&mapOk&&a.jsx("div",{ref:box,"data-ow":"ride-live-map"','loc&&!stale&&mapOk&&a.jsx("div",{ref:box,"data-ow":"ride-live-map"');
out.ride=s}
// ---------- PlacesAny: stale result can never be chosen, even when focus leaves first ----------
{let s=base(N.nw.places);
s=rep(s,'onBlur:e=>{M.current&&e.relatedTarget&&M.current.contains(e.relatedTarget)||(h.current++,owSP(!1))}','onBlur:e=>{M.current&&e.relatedTarget&&M.current.contains(e.relatedTarget)||(owPR.current&&(R([]),f(!1)),h.current++,owSP(!1))}');
out.places=s}
// ---------- data: a client-side Luxury flag is never trusted ----------
{let s=base(N.nw.data);
s=rep(s,'return{...r,vehicle_class:v?v.c:null,is_luxury:v?v.l:!1}','return{...r,vehicle_class:v?v.c:null,is_luxury:!1}');
s=rep(s,'if(!pv||pv.c!==r.vehicleClass||!!pv.l!==!!r.luxury)throw','if(!pv||pv.c!==r.vehicleClass)throw');
s=rep(s,'JSON.stringify({c,l:!!l})','JSON.stringify({c,l:!1})');
out.data=s}
// ---------- Request: per-driver real classes and prices; Change keeps the draft ----------
{let s=base(N.nw.request);
s=rep(s,'OWDC=(()=>{let b=0,l=!1;for(const q of h){const x=Math.max(0,CL.indexOf(q.vehicle_class||"regular"));x>b&&(b=x),q.is_luxury&&(l=!0)}return{c:CL[b],l}})(),CK=OWDC.c,LX=OWDC.l,',
'OWCB=(()=>{const mp=new Map;for(const q of h){const c0=CL.includes(q.vehicle_class)?q.vehicle_class:"regular",l0=!!q.is_luxury;mp.set(c0+"|"+(l0?1:0),{c:c0,l:l0,w:CF(50,20,"USD",c0,l0)})}const arr=[...mp.values()].sort((x,y)=>y.w-x.w);return arr.length?arr:[{c:"regular",l:!1,w:0}]})(),OWDC=OWCB[0],CK=OWDC.c,LX=OWDC.l,');
s=rep(s,'p=S&&VI?CF(S.km,S.minutes,l,CK,LX):null,','OWOP=S&&VI?OWCB.map(o=>({...o,p:CF(S.km,S.minutes,l,o.c,o.l)})):[],p=OWOP.length?Math.max(...OWOP.map(o=>o.p)):null,');
s=rep(s,'children:h.some(y=>y.ow_cls)?v(e,"Set by your driver\'s car: {0}.","Según el carro de su conductor: {0}.",[CN(e,CK,LX)]):','children:h.some(y=>y.ow_cls)?(OWCB.length>1?v(e,"Priced by each driver\'s car: {0}.","Según el carro de cada conductor: {0}.",[OWCB.map(o=>{const q=OWOP.find(z=>z.c===o.c&&z.l===o.l);return CN(e,o.c,o.l)+(q?" "+W(q.p,l):"")}).join(" · ")]):v(e,"Set by your driver\'s car: {0}.","Según el carro de su conductor: {0}.",[CN(e,CK,LX)])):');
s=rep(s,'OWCF=r.useRef(""),','OWCF=r.useRef(""),OWKEEP=r.useRef(!1),');
s=rep(s,'r.useEffect(()=>()=>{try{sessionStorage.removeItem("ow_ride_draft_"+P)}catch{}},[]);','r.useEffect(()=>()=>{try{OWKEEP.current||sessionStorage.removeItem("ow_ride_draft_"+P)}catch{}},[]);');
s=rep(s,'t.jsx(fe,{to:ne,className:"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold",','t.jsx(fe,{to:ne,onClick:()=>{OWKEEP.current=!0},className:"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold",');
out.request=s}
// ---------- Home: an older Save's acknowledgement never marks newer visible values Saved ----------
{let s=base(N.nw.home);
s=rep(s,'touched=R.useRef({}),lock=R.useRef(!1)','touched=R.useRef({}),cur=R.useRef({}),lock=R.useRef(!1)');
s=rep(s,'const mark=k=>{touched.current[k]=!0,setMsg(null),setErr(null)};','cur.current={city,on,away};const mark=k=>{touched.current[k]=!0,setMsg(null),setErr(null)};');
s=rep(s,'if(r&&r.error)throw r.error;setMsg(!0),clearTimeout(tm.current),tm.current=setTimeout(()=>setMsg(null),4e3)}','if(r&&r.error)throw r.error;{const k=cur.current,same=(k.city||"").trim()===c&&!!k.on===!!on&&(k.away||"")===(away||"");setMsg(same?!0:"stale"),clearTimeout(tm.current),same&&(tm.current=setTimeout(()=>setMsg(null),4e3))}}');
s=rep(s,'msg&&e.jsx("p",{role:"status","data-ow":"presence-saved",className:"text-[13px] font-bold text-teal-deep dark:text-teal",children:s(a,"Saved ✓","Guardado ✓")}),','msg===!0&&e.jsx("p",{role:"status","data-ow":"presence-saved",className:"text-[13px] font-bold text-teal-deep dark:text-teal",children:s(a,"Saved ✓","Guardado ✓")}),msg==="stale"&&e.jsx("p",{role:"status","data-ow":"presence-stale",className:"text-[13px] font-semibold opacity-80",children:s(a,"That saved your earlier entry. You changed it since. Tap Save again.","Se guardó su entrada anterior. Usted la cambió después. Toque Guardar de nuevo.")}),');
out.home=s}
// ---------- host: new build id; refresh the shim as well as the host on Update ----------
{let h=base("index-0RHgsk4i.js");
h=rep(h,'u2="20261216233000-traind2b"','u2="20261216235500-traind2c"');
h=rep(h,'fetch(import.meta.url,{cache:"reload"}).catch(()=>{})','Promise.all([fetch(import.meta.url,{cache:"reload"}).catch(()=>{}),fetch("/index-DpAwH6VP.js",{cache:"reload"}).catch(()=>{})])',2);
out.host=h}
// unchanged importers (cascade-renamed by finalize)
for(const k of["drivers","history","vehicle","price"])out[k]=base(N.nw[k]);
for(const k in out)fs.writeFileSync(W+k+".js",out[k]);
console.log("patched",Object.keys(out).join(","));
