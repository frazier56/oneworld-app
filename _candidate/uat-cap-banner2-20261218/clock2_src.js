import{s as c}from"./index-DpAwH6VP.js";
/* UAT shift clock v2: explicit state machine (idle, running, ending, stopped, capped).
   One day-total rule: a shift counts toward the Bogota day it STARTED. todayBase = sum of that day's other sessions.
   Monotonic time, generation id per shift, sequence per heartbeat, fail-closed history, retried End. */
const KEY="ow-uat-shift",IDLE=6e4,BEAT=3e4,CAP=7200,TZ=18e6,DAY=864e5,RETRY=5e3,WATCH=15e3;
const EVT=["pointerdown","keydown","scroll","touchstart","wheel"];
let lastMono=0;const now=()=>{const t=Date.now();if(t>lastMono)lastMono=t;return lastMono};
const dayStart=t=>{const b=new Date(t-TZ);return Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())+TZ};
const stored=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const keep=t=>{try{t?localStorage.setItem(KEY,t):localStorage.removeItem(KEY)}catch{}window.dispatchEvent(new Event("ow-uat-shift"))};
let st={sid:stored(),activeSeconds:0,running:!1,todayBase:0,capHit:!1,phase:stored()?"running":"idle",histErr:!1,endPending:!1};
const subs=new Set;
let gen=0,seq=0,applied=0,server=0,lastAct=0,screens=0,path="",beatT=null,tickT=null,watchT=null,retryT=null,endBusy=!1,shiftDay=0;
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
  let r;try{r=await c.rpc("uat_beat2",{p_session:sid,p_screens:n})}catch{screens+=n;return}
  if(g!==gen||st.sid!==sid||st.endPending)return;
  if(q<applied)return;applied=q;
  const{data:v,error:o}=r||{};
  if(o){o.code==="P0002"&&finish(!1);return}
  const x=Number(v)||0;if(x<server)return;
  server=x;emit({activeSeconds:Math.max(st.activeSeconds,x),running:!0});
  overCap()&&endShift(!0)
}
async function tryEnd(sid){
  try{const{data:d,error:o}=await c.rpc("uat_end_shift",{p_session:sid});
    if(o)return o.code==="P0002"?{ok:!0,secs:st.activeSeconds}:{ok:!1};
    return{ok:!0,secs:Number(d)||0}
  }catch{return{ok:!1}}
}
async function finish(auto){
  const done=st.activeSeconds;
  timersOff();retryT!=null&&window.clearInterval(retryT);retryT=null;gen++;
  hist={...hist,base:hist.base+done};
  keep(null);
  if(auto)capMark=shiftDay;
  const cp=hist.base>=CAP||capMark===dayStart(now());
  emit({sid:null,running:!1,activeSeconds:0,endPending:!1,todayBase:hist.base,capHit:cp,phase:cp?"capped":"stopped"});
  await loadHist()
}
async function endShift(auto){
  const sid=st.sid;if(!sid)return 0;
  if(endBusy)return st.activeSeconds;
  endBusy=!0;
  try{
    if(!auto&&!st.endPending)await beat();
    if(st.sid!==sid)return 0;
    timersOff();emit({phase:"ending",endPending:!0,running:!1});
    const r=await tryEnd(sid);
    if(r.ok){await finish(auto);return r.secs}
    if(retryT==null)retryT=window.setInterval(async()=>{
      if(st.sid!==sid){window.clearInterval(retryT);retryT=null;return}
      const x=await tryEnd(sid);
      if(x.ok){window.clearInterval(retryT);retryT=null;await finish(auto)}
    },RETRY);
    return st.activeSeconds
  }finally{endBusy=!1}
}
function begin(sid,active,day){
  gen++;seq=applied=0;server=active;shiftDay=day;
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
  if(beatT!=null||st.endPending)return;
  const sid=st.sid;
  c.from("uat_sessions").select("active_seconds, ended_at, started_at").eq("id",sid).maybeSingle().then(async({data:t})=>{
    if(st.sid!==sid||gen!==g0)return;
    if(t&&t.ended_at){await finish(!1);return}
    const day=dayStart(t&&t.started_at?Date.parse(t.started_at)||now():now());
    gen++;seq=applied=0;server=t?Number(t.active_seconds)||0:0;shiftDay=day;
    emit({activeSeconds:server,running:!0,phase:"running"});timersOn();
    await loadHist(day);overCap()&&endShift(!0)
  }).catch(()=>{})
}
const fmt=t=>{const n=Math.floor(t/3600),u=Math.floor(t%3600/60),o=t%60;return`${n}:${String(u).padStart(2,"0")}:${String(o).padStart(2,"0")}`};
export{CAP as K,start as a,get as c,endShift as e,fmt as f,resume as r,sub as s};
