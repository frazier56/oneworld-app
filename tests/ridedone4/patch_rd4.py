import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90])
    s=s.replace(a,b)
# --- 1 instance-owned authority context (replaces module-global OWG)
rep('''const OWG={s:!1,id:"",cur:""};
function owLc(x){return String(x==null?"":x).toLowerCase()}
function owStale(id){return OWG.s&&owLc(OWG.id)===owLc(id)}
function owOk(id){return owLc(OWG.cur)===owLc(id)&&!owStale(id)}
function owGate(v,id){OWG.s=!!v;OWG.id=String(id==null?"":id)}''','''/* RIDEDONE4: the ride-view authority context is owned by ONE mounted ride view (never a module global). A late reply from another ride, or from an unmounted view, can only touch its own context. */
const OWM=new Map();
function owLc(x){return String(x==null?"":x).toLowerCase()}
function owNewCtx(){return{id:"",gen:0,ep:0,s:!1,alive:!0,lk:null,rd:0,snap:null,stl:""}}
function owBind(c,id){id=String(id==null?"":id);if(c.id!==id){if(c.id&&OWM.get(owLc(c.id))===c)OWM.delete(owLc(c.id));c.id=id;c.gen++;c.ep++;c.s=!1;c.lk=null;c.snap=null;c.stl=""}if(c.alive&&id)OWM.set(owLc(id),c)}
function owDrop(c){c.alive=!1;c.gen++;c.ep++;c.lk=null;c.snap=null;c.s=!1;if(c.id&&OWM.get(owLc(c.id))===c)OWM.delete(owLc(c.id))}
function owCx(id){const c=OWM.get(owLc(id));return c&&c.alive?c:null}
function owStale(id){const c=owCx(id);return c?c.s:!1}
function owOk(id){const c=owCx(id);return!!c&&!c.s}
function owGate(c,v,id){if(!c||!c.alive||c.id!==String(id==null?"":id))return!1;c.s=!!v;if(v)c.ep++;return!0}
/* canonical eligibility snapshot from the last AUTHORITATIVE read; the epoch moves when anything that decides who may act changes, or when a read fails */
function owPub(c,u,uid){if(!c||!c.alive)return;const r=u&&u.ride,n=r?{st:r.status,drv:String(r.booked_driver_id||""),rid:String(r.rider_id||""),due:r.completion_due_at||"",held:!!r.completion_held_at,uid:String(uid||"")}:null,o=c.snap;if(!n||!o||o.st!==n.st||o.drv!==n.drv||o.rid!==n.rid||o.due!==n.due||o.held!==n.held||o.uid!==n.uid)c.ep++;c.snap=n}
function owLock(id){const c=owCx(id);if(!c||c.lk)return null;return c.lk={}}
function owFree(id,tk){const c=owCx(id);c&&c.lk===tk&&(c.lk=null)}
function owBusy(id){const c=owCx(id);return!!(c&&c.lk)}
function owReading(id){const c=owCx(id);return!!(c&&c.rd>0)}
function owStartTok(e){const c=owCx(e.id),n=c&&c.snap;if(!c||c.s||!n||n.st!=="booked"||!n.drv||n.drv!==n.uid||n.drv!==String(e.booked_driver_id||""))return null;return{c,gen:c.gen,ep:c.ep}}
function owStartLive(k,e){const c=k&&k.c,n=c&&c.snap;return!!c&&c.alive&&!c.s&&c.gen===k.gen&&c.ep===k.ep&&owCx(e.id)===c&&!!n&&n.st==="booked"&&n.drv===n.uid}
function owNearElig(id){const c=owCx(id),n=c&&c.snap;return!!c&&!c.s&&!!n&&n.st==="in_progress"&&!n.due&&!n.held&&n.drv===n.uid}''')
# --- 2 owPt: finite non-negative accuracy; flag whether the platform gave a real timestamp
rep('acc:Number.isFinite(p.coords.accuracy)?p.coords.accuracy:null,ts:Number.isFinite(p.timestamp)?p.timestamp:Date.now()}','acc:Number.isFinite(p.coords.accuracy)&&p.coords.accuracy>=0?p.coords.accuracy:null,ts:Number.isFinite(p.timestamp)?p.timestamp:Date.now(),tsOk:Number.isFinite(p.timestamp)}')
# --- 3 OwNear: reject fixes without a real timestamp; fresh permission check at dispatch
rep('const inv=()=>{lv.current={ok:!1,gen:lv.current.gen+1};setNr("")};','const inv=()=>{lv.current={ok:!1,gen:lv.current.gen+1,vf:lv.current.vf};setNr("")};')
rep('let dead=!1,watching=!1,wid=0,stop=()=>{},tm=null,poll=null,last=0,st=null,seq=0;','''let dead=!1,watching=!1,wid=0,stop=()=>{},tm=null,poll=null,last=0,st=null,seq=0;
/* dispatch gate: a fresh permission read at the moment of the gesture. Denied, timed out, a different gesture generation, no fresh valid fix, or an ineligible snapshot = no write. */
const perm=()=>new Promise(res=>{try{const n=owNativeGeo();
if(n){if(typeof n.checkPermissions!=="function"){res(!1);return}n.checkPermissions().then(r=>res(!!r&&r.location==="granted"),()=>res(!1));return}
if(!navigator.permissions||typeof navigator.permissions.query!=="function"||!navigator.geolocation){res(!1);return}
navigator.permissions.query({name:"geolocation"}).then(p=>res(p.state==="granted"),()=>res(!1))}catch{res(!1)}}),
vf=gn=>new Promise(res=>{let dn=!1;const fin=v=>{if(!dn){dn=!0;clearTimeout(t0);res(v)}},t0=setTimeout(()=>fin(!1),2500);
perm().then(g=>{const L=lv.current,fx=L.fx,now=Date.now();fin(!!g&&!dead&&watching&&L.ok&&L.gen===gn&&!!fx&&Number.isFinite(fx.ts)&&fx.ts<=now+3e3&&now-fx.ts<=6e4&&owNearElig(e.id))},()=>fin(!1))});
lv.current.vf=vf;''')
rep('if(!Number.isFinite(ts)||ts<=last)return;','if(!p.tsOk||!Number.isFinite(ts)||ts<=last){if(!p.tsOk){clr();inv()}return}')
rep('p.acc!=null&&p.acc<=100&&d<=150;\nif(ok){lv.current.ok=!0;setNr(key);','p.acc!=null&&p.acc>=0&&p.acc<=100&&d<=150;\nif(ok){lv.current.ok=!0;lv.current.fx={ts};setNr(key);')
# --- 4 OwSlide: dispatch only after the fresh check passes
rep('function fire(){if(bz.current||lk.current)return;if(lv&&!lv.current.ok){setDx(0);return}lk.current=!0;setTimeout(()=>{lk.current=!1;if(!bz.current)setDx(0)},1300);try{onDone()}catch{}}','''function fire(gn){if(bz.current||lk.current)return;if(lv&&!lv.current.ok){setDx(0);return}lk.current=!0;
const go=()=>{setTimeout(()=>{lk.current=!1;if(!bz.current)setDx(0)},1300);try{onDone()}catch{}};
if(!lv){go();return}
const vf=lv.current.vf;if(typeof vf!=="function"){lk.current=!1;setDx(0);return}
vf(gn).then(ok=>{if(!ok||bz.current){lk.current=!1;setDx(0);return}go()},()=>{lk.current=!1;setDx(0)})}''')
rep('if(dxr.current>=d.mx*.9){setDx(d.mx);fire()}else setDx(0)}','if(dxr.current>=d.mx*.9){setDx(d.mx);fire(d.gn)}else setDx(0)}')
rep('{setDx(0);return}fire()}},className:"absolute flex','{setDx(0);return}fire(g!=null?g:lv?lv.current.gen:0)}},className:"absolute flex')
# --- 5 et: shared per-ride lock; settlement checks the same context, deduplicates by ride+deadline
rep('async function j(){if(!owOk(e.id))return;v(!0),y(null);try{await We(e.id)}','async function j(){if(!owOk(e.id))return;const OWtk=owLock(e.id);if(!OWtk)return;v(!0),y(null);try{await We(e.id)}')
rep('v(!1)}finally{l()}}m.useEffect(()=>{!p||_>0||N||OWsl0||!owOk(e.id)||De(e.id).catch(()=>{}).finally(l)},[p,_,N,e.id,OWsl0]);','''v(!1)}finally{owFree(e.id,OWtk);l()}}const[OWb,OWsb]=m.useState(0);m.useEffect(()=>{if(!p||_>0||N||OWsl0||s||!owOk(e.id))return;
const cx=owCx(e.id),sn=cx&&cx.snap;
if(!sn||sn.st!=="in_progress"||sn.held||!sn.due||sn.due!==(e.completion_due_at||"")||Date.now()<new Date(sn.due).getTime())return;
if(owBusy(e.id)||owReading(e.id)){const tm=setTimeout(()=>OWsb(n=>n+1),800);return()=>clearTimeout(tm)}
const key=e.id+"|"+sn.due;if(cx.stl===key)return;const tk=owLock(e.id);if(!tk)return;cx.stl=key;const k0=cx.gen;
De(e.id).catch(()=>{if(cx.gen===k0&&cx.stl===key)cx.stl=""}).finally(()=>{owFree(e.id,tk);l()})},[p,_,N,e.id,OWsl0,s,OWb,e.completion_due_at]);''')
# --- 6 OwStart.go: validate the live snapshot after the location continuation
rep('async function go(override){if(lock.current)return;if(!owOk(e.id)){send("state",{msg:t(r,"Retry the ride view first.","Reintente la vista del viaje primero.")});return}lock.current=!0;setBusy(!0);\ntry{const pos=await owGeoOnce(1e4);if(!owOk(e.id)){','async function go(override){if(lock.current)return;const OWk=owStartTok(e);if(!OWk){send("state",{msg:t(r,"Retry the ride view first.","Reintente la vista del viaje primero.")});return}const OWtk=owLock(e.id);if(!OWtk)return;lock.current=!0;setBusy(!0);\ntry{const pos=await owGeoOnce(1e4);if(!owStartLive(OWk,e)){')
rep('finally{setTimeout(()=>{lock.current=!1;setBusy(!1)},800)}}\nconst pinOk','finally{owFree(e.id,OWtk);setTimeout(()=>{lock.current=!1;setBusy(!1)},800)}}\nconst pinOk')
# --- 7 page: instance-owned context, reads publish into it, writes take the lock
rep('OWlk=m.useRef(e),OWss=v=>{owGate(v,OWid.current);OWsetSt(v)};OWG.cur=e;m.useEffect(()=>()=>{OWG.cur="";OWG.s=!1;OWG.id=""},[]);','OWlk=m.useRef(e),OWc=m.useRef(null);OWc.current||(OWc.current=owNewCtx());owBind(OWc.current,e);const OWss=v=>{if(!owGate(OWc.current,v,OWid.current))return;OWsetSt(v)};m.useEffect(()=>{const c=OWc.current;c.alive=!0;owBind(c,OWid.current);return()=>owDrop(c)},[]);')
rep('const OWt=++OWq.current,OWok=()=>OWt===OWq.current&&OWid.current===e;','const OWt=++OWq.current,OWg=OWc.current.gen,OWok=()=>OWt===OWq.current&&OWid.current===e&&OWc.current.alive&&OWc.current.gen===OWg;OWc.current.rd++;')
rep('s(u);OWss(!1);','s(u);owPub(OWc.current,u,i);OWss(!1);')
rep('catch{if(OWok()){OWss(!0);s(pr=>pr&&pr.ride&&String(pr.ride.id).toLowerCase()===String(e).toLowerCase()?pr:null)}}},[e,i]);','catch{if(OWok()){OWss(!0);s(pr=>pr&&pr.ride&&String(pr.ride.id).toLowerCase()===String(e).toLowerCase()?pr:null)}}finally{OWc.current.rd=Math.max(0,OWc.current.rd-1)}},[e,i]);m.useEffect(()=>{const c=OWc.current;c.ep++;c.snap=null},[i]);')
rep('if(!l){w(!0),v(null);try{await u()}catch(k){','if(!l){const OWi0=OWid.current,OWtk=owLock(OWi0);if(!OWtk)return;w(!0),v(null);try{await u()}catch(k){')
rep('finally{await p(),w(!1)}}}const OWsn','finally{await p(),w(!1),owFree(OWi0,OWtk)}}}const OWsn')
# --- 8 trip share: Create link disabled with an explanation while stale
rep('a.jsx("button",{type:"button",disabled:busy,onClick:()=>void create(),"data-ow":"trip-share-yes"','a.jsx("button",{type:"button",disabled:busy||!owOk(e.id),onClick:()=>void create(),"data-ow":"trip-share-yes"')
rep('a.jsx("button",{type:"button",disabled:busy,onClick:()=>setPh("idle"),"data-ow":"trip-share-no"','!owOk(e.id)&&a.jsx("p",{role:"status","data-ow":"trip-share-stale",style:{gridColumn:"1 / -1"},className:"text-[12.5px] font-bold",children:t(r,"Refresh the ride view first. We could not confirm it.","Actualice la vista del viaje primero. No pudimos confirmarla.")}),\na.jsx("button",{type:"button",disabled:busy,onClick:()=>setPh("idle"),"data-ow":"trip-share-no"')
open(dst,'w').write(s);print('ok')
