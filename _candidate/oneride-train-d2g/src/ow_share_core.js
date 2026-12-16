/*OWCORE-BEGIN*/
/* ---- D2g: location sharing is a VERSIONED STATE MACHINE. The server (ride_location_sharing) numbers every state change (version). Every reply carries
 {state,session,version,session_age_ms}. This phone keeps ONE shared record per ride (localStorage ow_ride_srv_<ride>, read by every tab) and a reply may only
 move it FORWARD (higher version). A Start carries the version it last saw (compare-and-swap): if anything newer happened (a Stop!) the server refuses it and says what is true.
 Stop always wins. A fix is only sent if it was acquired after this session began (session age comes from the server, measured on the phone clock only). ---- */
const OWSH=new Map();
function owSh(id){let s=OWSH.get(id);if(!s){s={drv:"",busy:!1,startP:null,stopP:null,sfail:!1,fail:!1,tries:0,timer:0,wake:null,subs:new Set()};OWSH.set(id,s)}return s}
function owShNote(s){s.subs.forEach(f=>{try{f()}catch{}})}
function owShMsg(er){return String(er&&er.message||"")+" "+String(er&&er.code||"")}
function owShKey(id){return"ow_ride_srv_"+id}
/* the shared record. Another driver (shared phone) never reads this driver's record. */
function owShRd(id,drv){try{const j=JSON.parse(owLs(owShKey(id))||"null");if(j&&Number.isFinite(j.v)&&String(j.drv||"")===String(drv||""))return j}catch{}return{v:0,st:null,sess:null,t0:0,drv:String(drv||"")}}
/* a reply moves the record forward only. Equal or lower version = old news, ignored. t0 = when this session began, in THIS phone's clock (receive time minus the age the server reported). */
function owShAdopt(id,r,tRecv){const s=owSh(id);if(!r||r.version==null||!Number.isFinite(Number(r.version)))return!1;
const v=Number(r.version),cur=owShRd(id,s.drv);if(v<=cur.v)return!1;
const on=r.state==="on"&&!!r.session,age=Number.isFinite(Number(r.session_age_ms))?Math.max(0,Number(r.session_age_ms)):0,rec=JSON.stringify({v,st:on?"on":"off",sess:on?r.session:null,t0:on?tRecv-age:0,drv:String(s.drv||"")});
owLs(owShKey(id),rec);for(let i=0;i<3;i++){const x=owShRd(id,s.drv);if(x.v>=v)break;owLs(owShKey(id),rec)}
try{window.dispatchEvent(new Event("storage"))}catch{}
owShNote(s);return!0}
/* what the screen and the GPS watch may do right now (one answer, from the shared record + this phone's own flags): the session id to publish with, or null */
function owShArmed(id,drv,elig,okKey){if(!elig||owLs(okKey)!=="1"||owLs("ow_ride_loc_off_"+id)==="1"||owLs("ow_ride_loc_stop_"+id)==="1")return null;const r=owShRd(id,drv);return r.st==="on"&&r.sess?r.sess:null}
/* every tap of the driver (Share, Stop) takes the next INTENT number, shared by all tabs of this phone. A Share that had to wait (behind another request) is abandoned if a later tap happened meanwhile:
 the driver's latest tap always wins, locally and on the server (every Share/Stop carries its intent number; the server refuses an older one). */
function owShIntent(id){const n=Math.max((parseInt(owLs("ow_ride_int_"+id)||"0",10)||0)+1,Date.now());owLs("ow_ride_int_"+id,String(n));return n}
function owShLive(id,n){return n==null||owLs("ow_ride_int_"+id)===String(n)}
/* start. force=false is the automatic start; force=true is the driver's own tap (intent n) and carries the version this phone last saw. Single flight per tab. */
function owShStart(id,force,n){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1"||!owShLive(id,n))return Promise.resolve();
if(s.startP)return force?s.startP.then(()=>owShStart(id,!0,n)):s.startP;
return owShStart2(id,force,n)}
function owShStart2(id,force,n){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1"||!owShLive(id,n))return Promise.resolve();if(s.startP)return force?s.startP.then(()=>owShStart2(id,!0,n)):s.startP;
if(force&&owShRd(id,s.drv).st==="on")return Promise.resolve();
s.sfail=!1;
s.startP=Promise.resolve().then(()=>OWS.rpc("ride_share_start",{p_request:id,p_force:!!force,p_intent:force?n:null})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(v.error){s.sfail=!/not open|not your ride|55000|42501/i.test(owShMsg(v.error));if(force&&s.sfail&&(s.rtries||0)<4&&owShLive(id,n)){const k=++s.rtries>0?s.rtries:1;clearTimeout(s.rt);s.rt=setTimeout(()=>{owShStart(id,!1,n)},Math.min(8e3,1e3*k))}return}
if(!v.data||v.data.version==null){s.sfail=!0;return}
s.rtries=0;owShAdopt(id,v.data,t)}).finally(()=>{s.startP=null;owShNote(s)});owShNote(s);return s.startP}
/* publish one fix {lat,lng,acc,ts}. Returns null (nothing sent) or a promise of the server's verdict. */
function owShPub(id,p){const s=owSh(id),r=owShRd(id,s.drv);
if(r.st!=="on"||!r.sess||s.busy||s.stopP||owLs("ow_ride_loc_stop_"+id)==="1"||owLs("ow_ride_loc_off_"+id)==="1")return null;
const ts=p&&Number.isFinite(p.ts)?p.ts:null;if(ts==null||ts<r.t0)return null;
s.busy=!0;const sess=r.sess,age=Math.max(0,Math.round(Date.now()-ts));
const pr=Promise.resolve().then(()=>OWS.rpc("ride_share_location",{p_request:id,p_lat:p.lat,p_lng:p.lng,p_accuracy:p.acc==null?null:Math.round(p.acc),p_session:sess,p_age_ms:age})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(!v.error&&v.data&&v.data.version!=null)owShAdopt(id,v.data,t);return v}).finally(()=>{s.busy=!1});return pr}
/* stop: sent at once, never waits for a publish, always wins on the server, retries here until confirmed (survives unmount).
 A retry is abandoned if the driver tapped Share after the Stop (a newer intent): an old Stop must never undo a newer Share. */
function owShStop(id,n){const s=owSh(id),k="ow_ride_loc_stop_"+id;if(n==null)n=parseInt(owLs("ow_ride_int_"+id)||"0",10)||0;s.stopN=n;owLs(k,"1");owLs("ow_ride_loc_off_"+id,"1");if(s.stopP){owShNote(s);return s.stopP}s.fail=!1;
const alive=()=>owLs("ow_ride_int_"+id)===String(s.stopN)||(parseInt(owLs("ow_ride_int_"+id)||"0",10)||0)<=s.stopN;
s.stopP=(async()=>{try{for(;;){
if(!alive())return;
const sent=s.stopN,x=await Promise.resolve().then(()=>OWS.rpc("ride_share_stop",{p_request:id,p_intent:sent})).then(v=>v&&v.error?{error:v.error}:{ok:!0,d:v&&v.data},er=>({error:er||{}}));
if(!x.error){const t=Date.now();if(x.d&&x.d.version!=null)owShAdopt(id,x.d,t);if(s.stopN!==sent&&alive())continue;if(alive())owLs(k,null);s.tries=0;s.fail=!1;return}
s.fail=!0;owShNote(s);const n2=++s.tries;if(n2>12)return;
await new Promise(r=>{s.wake=r;s.timer=setTimeout(r,Math.min(3e4,2e3*n2))});s.wake=null}}
finally{s.stopP=null;owShNote(s)}})();owShNote(s);return s.stopP}
function owShRetry(id){const s=owSh(id);s.tries=0;if(s.stopP){clearTimeout(s.timer);s.wake&&s.wake()}else owShStop(id)}
/* the driver's taps (the screen calls these; the checker calls the same code) */
function owShUiYes(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const n=owShIntent(id);owLs(okKey,"1");owLs("ow_ride_loc_off_"+id,null);owShStart(id,!0,n);return"started"}
function owShUiNo(id){owLs("ow_ride_loc_off_"+id,"1")}
function owShUiStop(id){if(owLs("ow_ride_loc_stop_"+id)==="1"&&owSh(id).stopP)return;owShStop(id,owShIntent(id))}
function owShUiAgain(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const n=owShIntent(id);owLs("ow_ride_loc_off_"+id,null);if(owLs(okKey)!=="1")return"sheet";owShStart(id,!0,n);return"started"}
/* rider side: a reply older (lower version) than one already applied is ignored; one row per reply, with or without a point */
function owRdAccept(ref,row){const vv=row&&row.version!=null&&Number.isFinite(Number(row.version))?Number(row.version):null;if(vv!=null){if(vv<ref.ver)return!1;ref.ver=vv}return!0}
/*OWCORE-END*/
