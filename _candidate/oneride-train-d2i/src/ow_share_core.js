/*OWCORE-BEGIN*/
/* ---- D2i (on top of D2h): an explicit Share/Stop is the driver's intent for THIS document and THIS tap. D2j: an unresolved Stop (no server answer) survives a reload as an Off claim and is re-sent only if a successful read shows the SAME session still On (as a new command; server order decides);
 a screen always shows what the SERVER says (owShRead on load, focus, visible, online and every 5 s while open), applied only if its version is not older than the highest seen. ---- */
/* ---- D2h: location sharing ordered by the SERVER, never by a device clock. The server numbers every state change (version); every reply carries {state,session,version,session_age_ms}.
 This phone keeps ONE shared record per ride (localStorage ow_ride_srv_<ride>, read by every tab); a reply may only move it FORWARD (higher version).
 Stop and an explicit Share are UNCONDITIONAL (arrival order at the server decides). Each tab numbers its own Share/Stop commands 1,2,3 (a counter, no clock) with a per-tab client id: the server ignores a duplicate or older command of the same client.
 An automatic start / join carries the version it last saw and is refused if anything newer happened. A fix is only sent if it was acquired after this session began (session age comes from the server, measured on the phone clock only). ---- */
const OWSH=new Map();
function owSh(id){let s=OWSH.get(id);if(!s){s={drv:"",busy:!1,startP:null,stopP:null,sfail:!1,fail:!1,tries:0,timer:0,wake:null,seq:0,tapSeq:0,subs:new Set()};OWSH.set(id,s)}return s}
/* this tab's client id (stable for the life of the tab; another tab or phone has another one) */
function owShCid(){if(!OWSH.cid){let u="";try{u=(OWS&&OWS.cid)||(typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():"")}catch{}if(!u){const h=n=>{let r="";for(let i=0;i<n;i++)r+=Math.floor(Math.random()*16).toString(16);return r};u=h(8)+"-"+h(4)+"-4"+h(3)+"-a"+h(3)+"-"+h(12)}OWSH.cid=u}return OWSH.cid}
function owShNote(s){s.subs.forEach(f=>{try{f()}catch{}})}
function owShMsg(er){return String(er&&er.message||"")+" "+String(er&&er.code||"")}
function owShKey(id){return"ow_ride_srv_"+id}
/* the shared record. Another driver (shared phone) never reads this driver's record. */
function owShRd(id,drv){try{const j=JSON.parse(owLs(owShKey(id))||"null");if(j&&Number.isFinite(j.v)&&String(j.drv||"")===String(drv||""))return j}catch{}return{v:0,st:null,sess:null,t0:0,drv:String(drv||"")}}
/* a reply moves the record forward only. Equal or lower version = old news, ignored. t0 = when this session began, in THIS phone's clock (receive time minus the age the server reported). */
function owShAdopt(id,r,tRecv){const s=owSh(id);if(!r||r.version==null||!Number.isFinite(Number(r.version)))return!1;
const v=Number(r.version),cur=owShRd(id,s.drv);if(v<=0||v<=cur.v)return!1;
const on=r.state==="on"&&!!r.session,age=Number.isFinite(Number(r.session_age_ms))?Math.max(0,Number(r.session_age_ms)):0,rec=JSON.stringify({v,st:on?"on":"off",sess:on?r.session:null,t0:on?tRecv-age:0,drv:String(s.drv||"")});
owLs(owShKey(id),rec);for(let i=0;i<3;i++){const x=owShRd(id,s.drv);if(x.v>=v)break;owLs(owShKey(id),rec)}
try{window.dispatchEvent(new Event("storage"))}catch{}
/* a newer On from the server (another device shared after this phone stopped) is the truth: stop claiming Off, unless this phone has a Stop of its own still in flight */
if(on&&owLs("ow_ride_loc_stop_"+id)!=="1"&&owLs("ow_ride_loc_off_"+id)==="1")owLs("ow_ride_loc_off_"+id,null);
owShNote(s);return!0}
/* D2i: once per document. A stored pending Stop (from before a reload) is NEVER re-sent: it is dropped here. What the screen shows then comes from the server (owShRead). */
/* D2j: a Stop whose server answer never came back (503 / closed before it committed) is kept across a reload as "unresolved": the phone stays Off and never rearms the GPS watch. It is NOT blindly re-sent: a successful read resolves it (owShReconcile). */
function owShBoot(id){const s=owSh(id);if(s.booted)return;s.booted=!0;if(!s.stopP&&owLs("ow_ride_loc_stop_"+id)==="1")owLs("ow_ride_loc_off_"+id,"1");owShNote(s)}
/* D2i: what the server says, with no side effect (ride_share_state is read-only). Single flight. A failed read changes nothing. */
function owShRead(id){const s=owSh(id);if(s.readP)return s.readP;s.lastRead=Date.now();
s.readP=Promise.resolve().then(()=>OWS.rpc("ride_share_state",{p_request:id})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(v.error||!v.data||v.data.version==null)return;owShAdopt(id,v.data,t);owShReconcile(id)}).finally(()=>{s.readP=null;owShNote(s)});return s.readP}
/* the highest version seen says On and this document has no Stop of its own in flight: stop claiming Off (the server never got that Stop, or another device shared after it) */
function owShReconcile(id){const s=owSh(id);if(s.stopP)return;
if(owLs("ow_ride_loc_stop_"+id)==="1"){/* unresolved Stop + a successful read: server Off or a newer session than the one this Stop was for = resolved; same session still On = the Stop never committed, send it again as a NEW command (server order decides) */
const r0=owShRd(id,s.drv),ss=owLs("ow_ride_loc_ss_"+id)||"";if(r0.st==="on"&&r0.sess&&String(r0.sess)===ss){owShStop(id);return}owLs("ow_ride_loc_stop_"+id,null);owLs("ow_ride_loc_ss_"+id,null)}
if(owShRd(id,s.drv).st==="on"&&owLs("ow_ride_loc_off_"+id)==="1"){owLs("ow_ride_loc_off_"+id,null);owShNote(s)}}
/* focus / visible / online / the 5 s poll all call this: at most one read a second */
function owShPoke(id){const s=owSh(id);if(s.readP)return s.readP;if(Date.now()-(s.lastRead||0)<1e3)return Promise.resolve();return owShRead(id)}
/* what the screen and the GPS watch may do right now (one answer, from the shared record + this phone's own flags): the session id to publish with, or null */
function owShArmed(id,drv,elig,okKey){if(!elig||owLs(okKey)!=="1"||owLs("ow_ride_loc_off_"+id)==="1"||owLs("ow_ride_loc_stop_"+id)==="1")return null;const r=owShRd(id,drv);return r.st==="on"&&r.sess?r.sess:null}
/* start. force=false is the automatic start / join: it carries the version this tab last saw and the server refuses it if anything newer happened (a Stop!).
 force=true is the driver's own Share tap: unconditional on the server (it always records), numbered by this tab's own counter (tap.seq), single flight per tab. */
function owShStart(id,force,tap){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1")return Promise.resolve();
if(force&&s.tapSeq!==tap.seq)return Promise.resolve();
if(s.startP)return force?s.startP.then(()=>owShStart(id,!0,tap)):s.startP;
const rec=owShRd(id,s.drv);
if(force&&rec.st==="on"&&rec.v>tap.v)return Promise.resolve();
s.sfail=!1;
const args={p_request:id,p_force:!!force,p_client:owShCid(),p_seq:force?tap.seq:null,p_seen:force&&tap&&tap.v!=null?tap.v:rec.v};
s.startP=Promise.resolve().then(()=>OWS.rpc("ride_share_start",args)).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(v.error){s.sfail=!/not open|not your ride|55000|42501/i.test(owShMsg(v.error));if(force&&s.sfail&&(s.rtries||0)<4&&s.tapSeq===tap.seq){const k=++s.rtries>0?s.rtries:1;clearTimeout(s.rt);s.rt=setTimeout(()=>{owShStart(id,!0,tap)},Math.min(8e3,1e3*k))}return}
if(!v.data||v.data.version==null){s.sfail=!0;return}
s.rtries=0;owShAdopt(id,v.data,t)}).finally(()=>{s.startP=null;owShNote(s)});owShNote(s);return s.startP}
/* publish one fix {lat,lng,acc,ts}. Returns null (nothing sent) or a promise of the server's verdict. */
function owShPub(id,p){const s=owSh(id),r=owShRd(id,s.drv);
if(r.st!=="on"||!r.sess||s.busy||s.stopP||owLs("ow_ride_loc_stop_"+id)==="1"||owLs("ow_ride_loc_off_"+id)==="1")return null;
const ts=p&&Number.isFinite(p.ts)?p.ts:null;if(ts==null||ts<r.t0)return null;
s.busy=!0;const sess=r.sess,age=Math.max(0,Math.round(Date.now()-ts));
const pr=Promise.resolve().then(()=>OWS.rpc("ride_share_location",{p_request:id,p_lat:p.lat,p_lng:p.lng,p_accuracy:p.acc==null?null:Math.round(p.acc),p_session:sess,p_age_ms:age})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(!v.error&&v.data&&v.data.version!=null)owShAdopt(id,v.data,t);return v}).finally(()=>{s.busy=!1});return pr}
/* stop: sent at once, never waits for a publish, UNCONDITIONAL on the server, retries here until confirmed (survives unmount). The retry reuses the same number, so the server ignores a duplicate. */
function owShStop(id,n){const s=owSh(id),k="ow_ride_loc_stop_"+id;if(n==null)n=++s.seq;s.stopN=n;s.tapSeq=n;if(owLs(k)!=="1")owLs("ow_ride_loc_ss_"+id,String(owShRd(id,s.drv).sess||""));owLs(k,"1");owLs("ow_ride_loc_off_"+id,"1");if(s.stopP){owShNote(s);return s.stopP}s.fail=!1;
const alive=()=>s.tapSeq===s.stopN;
s.stopP=(async()=>{try{for(;;){
if(!alive())return;
const sent=s.stopN,x=await Promise.resolve().then(()=>OWS.rpc("ride_share_stop",{p_request:id,p_client:owShCid(),p_seq:sent})).then(v=>v&&v.error?{error:v.error}:{ok:!0,d:v&&v.data},er=>({error:er||{}}));
if(!x.error){const t=Date.now();if(x.d&&x.d.version!=null)owShAdopt(id,x.d,t);
/* a Stop ignored as a duplicate while the server is On means ANOTHER device shared after it: show the truth (On), do not keep claiming Off */
if(x.d&&x.d.refused&&x.d.state==="on")owLs("ow_ride_loc_off_"+id,null);
/* this Stop reached the server, but a newer On from another device arrived after it: the record is the truth */
{const r2=owShRd(id,s.drv);if(alive()&&x.d&&x.d.version!=null&&r2.st==="on"&&r2.v>Number(x.d.version))owLs("ow_ride_loc_off_"+id,null)}
if(s.stopN!==sent&&alive())continue;if(alive()){owLs(k,null);owLs("ow_ride_loc_ss_"+id,null)}s.tries=0;s.fail=!1;return}
s.fail=!0;owShNote(s);const n2=++s.tries;if(n2>12)return;
await new Promise(r=>{s.wake=r;s.timer=setTimeout(r,Math.min(3e4,2e3*n2))});s.wake=null}}
finally{s.stopP=null;owShNote(s)}})();owShNote(s);return s.stopP}
function owShRetry(id){const s=owSh(id);s.tries=0;if(s.stopP){clearTimeout(s.timer);s.wake&&s.wake()}else owShStop(id)}
/* the driver's taps (the screen calls these; the checker calls the same code). Every tap takes this tab's next number. */
function owShTap(id){const s=owSh(id),tap={seq:++s.seq,v:owShRd(id,s.drv).v};s.tapSeq=tap.seq;return tap}
function owShUiYes(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const tap=owShTap(id);owLs(okKey,"1");owLs("ow_ride_loc_off_"+id,null);owShStart(id,!0,tap);return"started"}
function owShUiNo(id){owLs("ow_ride_loc_off_"+id,"1")}
function owShUiStop(id){if(owLs("ow_ride_loc_stop_"+id)==="1"&&owSh(id).stopP)return;owShStop(id,owShTap(id).seq)}
function owShUiAgain(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const tap=owShTap(id);owLs("ow_ride_loc_off_"+id,null);if(owLs(okKey)!=="1")return"sheet";owShStart(id,!0,tap);return"started"}
/* rider side: a reply older (lower version) than one already applied is ignored; one row per reply, with or without a point */
function owRdAccept(ref,row){const vv=row&&row.version!=null&&Number.isFinite(Number(row.version))?Number(row.version):null;if(vv!=null){if(vv<ref.ver)return!1;ref.ver=vv}return!0}
/*OWCORE-END*/
