import{s as c}from"./index-DpAwH6VP.js";
/* UAT shift clock v6 (uatcap6): beat() restores screen counts for a LIVE matching shift BEFORE any older-reply discard (one decision table in beat()). v5 (uatcap5): EVERY storage write and EVERY deferred callback/rejection is guarded by the shift id + generation it was started for (helpers alive/setPend/restore). v4 (uatcap4): the stop INTENT is written synchronously on every stop path (no await before it); only then a bounded final report and the End call.
   v3: serialized End with persisted pending-End intent, generation re-checks after every await.
   Base v2: explicit state machine (idle, running, ending, stopped, capped).
   One day-total rule: a shift counts toward the Bogota day it STARTED. todayBase = sum of that day's other sessions.
   Monotonic time, generation id per shift, sequence per heartbeat, fail-closed history, retried End. */
const KEY="ow-uat-shift",IDLE=6e4,BEAT=3e4,BEATFIN=4e3,CAP=7200,TZ=18e6,DAY=864e5,RETRY=5e3,WATCH=15e3;
const EVT=["pointerdown","keydown","scroll","touchstart","wheel"];
let lastMono=0;const now=()=>{const t=Date.now();if(t>lastMono)lastMono=t;return lastMono};
const dayStart=t=>{const b=new Date(t-TZ);return Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())+TZ};
const stored=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const keep=t=>{try{t?localStorage.setItem(KEY,t):localStorage.removeItem(KEY)}catch{}window.dispatchEvent(new Event("ow-uat-shift"))};
const PEND="ow-uat-end";
const keepPend=v=>{try{v?localStorage.setItem(PEND,JSON.stringify(v)):localStorage.removeItem(PEND)}catch{}};
/* A pending End is only honoured for the shift id still stored; anything else is stale and dropped. */
const readPendRaw=()=>{try{const r=localStorage.getItem(PEND);return r?JSON.parse(r):null}catch{return null}};
const readPend=()=>{try{const r=localStorage.getItem(PEND);if(!r)return null;const p=JSON.parse(r);if(p&&p.sid&&p.sid===stored())return{sid:String(p.sid),auto:p.auto===!0};localStorage.removeItem(PEND)}catch{}return null};
/* uatcap5 guards. alive: the shift (id+generation) this async callback was started for is still THIS tab's live shift.
   setPend: write a stop intent ONLY for the shift that is still the stored active shift, and never over another session's intent. */
const alive=(sid,g)=>st.sid===sid&&gen===g;
const setPend=(sid,auto)=>{const s=stored();if(s!==sid)return!1;const p=readPendRaw();if(p&&p.sid&&p.sid!==sid)return!1;keepPend({sid,auto:!!auto});return!0};
const restore=(n,sid,g)=>{if(n>0&&alive(sid,g))screens+=n};
const sleep=ms=>new Promise(r=>{const i=window.setInterval(()=>{window.clearInterval(i);r()},ms)});
const p0=readPend();
let st={sid:stored(),activeSeconds:0,running:!1,todayBase:0,capHit:!1,phase:stored()?(p0?"ending":"running"):"idle",histErr:!1,endPending:!!p0};
const subs=new Set;
let gen=0,seq=0,applied=0,server=0,lastAct=0,screens=0,path="",beatT=null,tickT=null,watchT=null,retryT=null,endBusy=!1,loopOn=!1,shiftDay=0,pendAuto=!1;
let hist={day:0,base:0,ok:!1,loading:null};let capMark=-1;
function emit(p){st={...st,...p};subs.forEach(f=>f(st))}
function get(){return st}
function sub(f){subs.add(f);f(st);if(watchT==null)watchT=window.setInterval(watch,WATCH);return()=>{subs.delete(f);if(!subs.size&&watchT!=null){window.clearInterval(watchT);watchT=null}}}
async function loadHist(d){
  if(d==null)d=dayStart(now());
  if(hist.loading){if(hist.loadDay===d)return hist.loading;try{await hist.loading}catch{}}
  const p=(async()=>{
    try{
      const{data:u,error:ue}=await c.auth.getUser(),id=u&&u.user&&u.user.id;
      if(ue||!id)throw 0;
      const{data:t,error:x}=await c.from("uat_sessions").select("id,active_seconds").eq("tester_id",id).gte("started_at",new Date(d).toISOString()).lt("started_at",new Date(d+DAY).toISOString());
      if(x||!Array.isArray(t))throw 0;
      const own=st.sid,base=t.filter(z=>z.id!==own).reduce((a,z)=>a+(Number(z.active_seconds)||0),0);
      hist={day:d,base,ok:!0,loading:null};
      emit({todayBase:base,histErr:!1,capHit:st.sid?st.capHit:(base>=CAP||capMark===d),phase:st.sid?st.phase:((base>=CAP||capMark===d)?"capped":"stopped")});
      return!0
    }catch{hist={...hist,ok:!1,loading:null};emit({histErr:!0});return!1}
  })();
  hist.loading=p;hist.loadDay=d;return p
}
function watch(){
  if(st.sid)return;
  const d=dayStart(now());
  if((!hist.ok||hist.day!==d)&&!hist.loading)loadHist(d)
}
function act(){
  lastAct=now();
  if(location.pathname!==path){path=location.pathname;screens+=1}
  if(!st.running&&st.sid&&!st.endPending)emit({running:!0})
}
function timersOn(){
  if(beatT!=null)return;
  EVT.forEach(n=>window.addEventListener(n,act,{passive:!0,capture:!0}));
  beatT=window.setInterval(beat,BEAT);tickT=window.setInterval(tick,1e3);act()
}
function timersOff(){
  beatT!=null&&window.clearInterval(beatT);tickT!=null&&window.clearInterval(tickT);beatT=tickT=null;
  EVT.forEach(n=>window.removeEventListener(n,act,!0))
}
function overCap(){return st.sid&&!st.endPending&&hist.ok&&hist.base+st.activeSeconds>=CAP}
function tick(){
  if(!st.sid||st.endPending)return;
  const a=now()-lastAct<IDLE;
  if(a!==st.running)emit({running:a});
  else if(a&&st.activeSeconds<server+35){emit({activeSeconds:st.activeSeconds+1});overCap()&&endShift(!0)}
}
async function beat(){
  if(!st.sid||st.endPending)return;
  if(!hist.ok&&!hist.loading)loadHist(shiftDay);
  if(!(now()-lastAct<IDLE)){st.running&&emit({running:!1});return}
  const g=gen,q=++seq,sid=st.sid,n=screens;screens=0;
  let r;try{r=await c.rpc("uat_beat2",{p_session:sid,p_screens:n})}catch{restore(n,sid,g);return}
  /* uatcap6: ONE decision table for every beat outcome. live = same shift id AND generation as when the beat started; ord = this reply is not older than one already applied.
     (a) delivered (no error): the server has the screen counts, nothing is re-added; its TIME/STATE result is used only if live, not ending and ord.
     (b) error response (not P0002): the counts were NOT delivered, so they go back to a LIVE shift FIRST, whatever the ordering or ending state; a different shift never gets them.
     (c) P0002 (session already ended on the server): finish the shift only if live, not ending and ord; the counts die with that session.
     (d) thrown: same as (b). */
  const live=alive(sid,g),ord=q>=applied;
  if(live&&!st.endPending&&ord)applied=q;
  const{data:v,error:o}=r||{};
  if(o){o.code==="P0002"?(live&&!st.endPending&&ord&&finish(!1,sid,g)):restore(n,sid,g);return}
  if(!live||st.endPending||!ord)return;
  const x=Number(v)||0;if(x<server)return;
  server=x;emit({activeSeconds:Math.max(st.activeSeconds,x),running:!0});
  overCap()&&endShift(!0)
}
/* Bounded final activity report for a MANUAL End. Runs only AFTER the stop intent is stored and the timers are off, so a slow or
   held heartbeat can never delay or lose the stop. It never blocks longer than BEATFIN. */
async function finalBeat(sid,g){
  const n=screens;screens=0;
  try{
    await Promise.race([
      c.rpc("uat_beat2",{p_session:sid,p_screens:n}).then(r=>{
        if(!alive(sid,g))return;
        const{data:v,error:o}=r||{};if(o){restore(n,sid,g);return}
        const x=Number(v)||0;if(x>=server){server=x;emit({activeSeconds:Math.max(st.activeSeconds,x)})}
      }).catch(()=>{restore(n,sid,g)}),
      sleep(BEATFIN)
    ])
  }catch{restore(n,sid,g)}
}
/* pagehide while a stop is in progress: re-write the intent so a closed or discarded tab can never lose it. A plain pagehide of a
   RUNNING shift (reload, tab switch) does not end it: the shift stays resumable. */
function onHide(e){
  if(!e||e.type!=="pagehide")return;
  if(st.sid&&(st.endPending||endBusy||loopOn))setPend(st.sid,pendAuto)
}
try{window.addEventListener("pagehide",onHide)}catch{}
async function tryEnd(sid){
  try{const{data:d,error:o}=await c.rpc("uat_end_shift",{p_session:sid});
    if(o)return o.code==="P0002"?{ok:!0,secs:st.activeSeconds}:{ok:!1};
    return{ok:!0,secs:Number(d)||0}
  }catch{return{ok:!1}}
}
async function finish(auto,sid,g){
  /* A stale acknowledgement (shift changed or generation moved on while we waited) must never clear the current shift. */
  if(sid!==void 0&&(st.sid!==sid||gen!==g))return;
  const done=st.activeSeconds;
  timersOff();retryT!=null&&window.clearInterval(retryT);retryT=null;gen++;{const pe=readPendRaw();if(!pe||pe.sid===(sid!==void 0?sid:st.sid))keepPend(null)}
  hist={...hist,base:hist.base+done};
  /* Cross-tab safe: only clear the stored shift id / pending End if they still belong to the shift we are finishing
     (another tab may already have ended it and started the next one). */
  const cur=sid!==void 0?sid:st.sid,sk=stored();
  if(sk==null||sk===cur)keep(null);
  if(auto)capMark=shiftDay;
  const cp=hist.base>=CAP||capMark===dayStart(now());
  emit({sid:null,running:!1,activeSeconds:0,endPending:!1,todayBase:hist.base,capHit:cp,phase:cp?"capped":"stopped"});
  await loadHist()
}
/* ONE sequential retry loop per pending End. Attempts never overlap; after every await the captured shift id and
   generation are re-checked, so an acknowledgement that arrives late (after another path ended the shift, or after the next
   shift started) is dropped and can never clear or stop a different shift. */
async function endLoop(sid,g,auto,now1){
  if(loopOn)return;loopOn=!0;
  try{
    let first=!!now1;
    for(;;){
      if(!first)await sleep(RETRY);first=!1;
      if(st.sid!==sid||gen!==g)return;
      const r=await tryEnd(sid);
      if(st.sid!==sid||gen!==g)return;
      if(r.ok){await finish(auto,sid,g);return}
    }
  }finally{loopOn=!1}
}
async function endShift(auto){
  const sid=st.sid;if(!sid)return 0;
  if(endBusy||loopOn)return st.activeSeconds;
  endBusy=!0;const g=gen,was=st.endPending;
  try{
    /* 1. STOP INTENT FIRST, synchronously: nothing is awaited before these four lines. From here a reload resumes the End, never the shift. */
    pendAuto=!!auto;setPend(sid,auto);timersOff();
    emit({phase:"ending",endPending:!0,running:!1});
    /* 2. bounded final activity report (manual End only), AFTER the intent is stored */
    if(!auto&&!was)await finalBeat(sid,g);
    if(st.sid!==sid||gen!==g)return 0;
    /* 3. the End call; on failure ONE serialized retry loop */
    const r=await tryEnd(sid);
    if(st.sid!==sid||gen!==g)return 0;
    if(r.ok){await finish(auto,sid,g);return r.secs}
    endLoop(sid,g,auto);
    return st.activeSeconds
  }finally{endBusy=!1}
}
function begin(sid,active,day){
  gen++;seq=applied=0;server=active;shiftDay=day;screens=0;pendAuto=!1;
  keep(sid);
  emit({sid,activeSeconds:active,running:!0,capHit:!1,endPending:!1,phase:"running"});
  timersOn()
}
async function start(){
  if(st.sid)return null;
  const ok=await loadHist();
  if(!ok)return"HIST";
  if(hist.base>=CAP){emit({capHit:!0,phase:"capped"});return"CAP"}
  const day=hist.day,{data:t,error:o}=await c.rpc("uat_start_shift");
  if(o||!t)return o&&o.message||"Could not start";
  begin(String(t),0,day);return null
}
function resume(){
  const g0=gen;
  if(!st.sid){loadHist();return}
  const pd=readPend();
  if(pd&&pd.sid===st.sid){
    /* An End was pending when the page closed: keep it pending and retry. Never restart this shift. */
    pendAuto=pd.auto;st.endPending||emit({endPending:!0,phase:"ending",running:!1});
    if(!loopOn&&!endBusy)endLoop(st.sid,gen,pd.auto,!0);
    return
  }
  if(beatT!=null||st.endPending)return;
  const sid=st.sid;
  c.from("uat_sessions").select("active_seconds, ended_at, started_at").eq("id",sid).maybeSingle().then(async({data:t})=>{
    if(st.sid!==sid||gen!==g0)return;
    if(t&&t.ended_at){await finish(!1,sid,g0);return}
    const day=dayStart(t&&t.started_at?Date.parse(t.started_at)||now():now());
    gen++;seq=applied=0;server=t?Number(t.active_seconds)||0:0;shiftDay=day;
    emit({activeSeconds:server,running:!0,phase:"running"});timersOn();
    await loadHist(day);overCap()&&endShift(!0)
  }).catch(()=>{})
}
const fmt=t=>{const n=Math.floor(t/3600),u=Math.floor(t%3600/60),o=t%60;return`${n}:${String(u).padStart(2,"0")}:${String(o).padStart(2,"0")}`};
export{CAP as K,start as a,get as c,endShift as e,fmt as f,resume as r,sub as s};
