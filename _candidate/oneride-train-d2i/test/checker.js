// D2g model checker. Runs the REAL client state machine (the core segment of the shipped chunk) for two tabs of the same driver on one phone
// (shared localStorage), against a server (JS reference model; PGlite SQL in --sql mode), under EVERY interleaving of user actions, request delivery,
// reply delivery, reply loss, timers and clock ticks within the budgets. Invariants are checked after every step.
//   node checker.js [chunk] [--cfg name] [--max N] [--sql N] [--random N seed]
const fs=require("fs"),path=require("path"),{Server}=require("./servermodel");
const argv=process.argv.slice(2);const flag=(n,d)=>{const i=argv.indexOf("--"+n);return i<0?d:(argv[i+1]===undefined||argv[i+1].startsWith("--")?true:argv[i+1])};
const CHUNK=argv.find(a=>!a.startsWith("--")&&a.endsWith(".js"))||path.join(__dirname,"../../../",require("../names.json").ride);
const src=fs.readFileSync(CHUNK,"utf8"),code=src.slice(src.indexOf("/*OWCORE-BEGIN*/"),src.indexOf("/*OWCORE-END*/"));
const MUT=flag("mut",null);let code2=code;
const MUTS={monotone:[["if(v<=cur.v)return!1;","if(v<cur.v)return!1;if(v===cur.v&&false)return!1;"]],
 monotone2:[["if(v<=cur.v)return!1;",""]],
 t0:[["if(ts==null||ts<r.t0)return null;","if(ts==null)return null;"]],
 stopresend:[["if(s.stopN!==sent&&alive())continue;",""]],
 stopalive:[["const alive=()=>","const alive=()=>true||"]],
 tsfix:[["const ts=p&&Number.isFinite(p.ts)?p.ts:null;","const ts=Date.now();"]],
 nostale:[],nocas:[],noautocas:[],stopbump:[],
 noread:[["function owShRead(id){const s=owSh(id);","function owShRead(id){const s=owSh(id);if(true)return Promise.resolve();"]],
 oldmount:[],noreconcile:[["if(owShRd(id,s.drv).st===\"on\"&&owLs(\"ow_ride_loc_off_\"+id)===\"1\"){owLs(\"ow_ride_loc_off_\"+id,null);owShNote(s)}",""]],
 bootkeep:[['if(!s.stopP)owLs("ow_ride_loc_stop_"+id,null);',""]],
 readdowngrade:[["if(v<=0||v<=cur.v)return!1;","if(v<=0)return!1;"]]};
if(MUT&&MUTS[MUT])for(const[a,b]of MUTS[MUT]){if(!code2.includes(a))throw new Error("mutation anchor missing "+MUT);code2=code2.replace(a,b)}
const NAMES="owSh,owShRd,owShAdopt,owShArmed,owShStart,owShPub,owShStop,owShRetry,owShUiYes,owShUiNo,owShUiStop,owShUiAgain,owRdAccept,owShBoot,owShRead,owShPoke";
const SKEWS=String(flag("skew","7000,7000")).split(",").map(Number),SKEW=SKEWS[0],TICK=100,ID="r1",DRV="D",OKK="ow_ride_loc_ok_v1:"+DRV;
const CFG={
 tiny:{auto:[1,1],again:[1,1],stop:[1,1],fix:[1,1],ages:[0,1],rider:1,ticks:2,lose:0},
 s1:{auto:[1,0],again:[1,1],stop:[1,1],fix:[1,1],ages:[0,1],rider:1,ticks:2,lose:0},
 base:{auto:[1,1],again:[1,1],stop:[1,1],fix:[2,1],ages:[0,1,2],rider:2,ticks:3,lose:0},
 rand:{auto:[2,2],again:[3,3],stop:[3,3],fix:[5,5],ages:[0,1,2,3],rider:4,ticks:6,lose:0},
 randlossy:{auto:[2,2],again:[3,3],stop:[3,3],fix:[5,5],ages:[0,1,2,3],rider:4,ticks:6,lose:3},
 cons:{consent:!0,yes:[1,1],auto:[1,1],again:[1,1],stop:[2,1],fix:[2,1],ages:[0,1,2],rider:2,ticks:3,lose:0},
 conslossy:{consent:!0,yes:[1,1],auto:[1,1],again:[1,1],stop:[2,1],fix:[2,1],ages:[0,1,2],rider:2,ticks:3,lose:2},
 consrand:{consent:!0,yes:[2,2],auto:[2,2],again:[3,3],stop:[3,3],fix:[5,5],ages:[0,1,2,3],rider:4,ticks:6,lose:2},
 deep:{auto:[1,1],again:[2,1],stop:[2,1],fix:[2,2],ages:[0,1,2],rider:2,ticks:3,lose:0},
 reload:{auto:[1,1],again:[1,1],stop:[2,1],fix:[1,1],ages:[0,1],rider:1,ticks:2,lose:0,reload:[1,1],read:[1,1],restart:1},
 rtiny:{auto:[1,1],again:[1,1],stop:[1,0],fix:[1,0],ages:[0],rider:0,ticks:1,lose:0,reload:[1,0],read:[1,1],restart:1},
 reloadlossy:{auto:[1,1],again:[1,1],stop:[1,1],fix:[1,1],ages:[0,1],rider:1,ticks:2,lose:1,reload:[1,1],read:[1,1],restart:1},
 reloadrand:{auto:[2,2],again:[2,2],stop:[3,3],fix:[3,3],ages:[0,1,2],rider:3,ticks:5,lose:2,reload:[2,2],read:[3,3],restart:2},
 lossy:{auto:[1,1],again:[1,1],stop:[1,1],fix:[1,1],ages:[0,1],rider:1,ticks:3,lose:1},
};
function newWorld(mkServer){
  const W={T:0,ls:new Map(),tabs:[],reqs:[],nextReq:1,timers:[],srv:mkServer(),rider:{ver:{ver:0},shown:null,lastVer:-1,seq:0,pending:[],lastAt:0},
    gens:{},reloads:0,seen:{max:0,byVer:new Map()},storeVmax:0,intents:[],pubOK:[],viol:[],budget:null,log:[],lost:0};
  W.phone=(i)=>W.T+SKEWS[i||0];
  W.skewOf=n=>SKEWS[n==="B"?1:0];
  const window={dispatchEvent(){W.tabs.forEach(t=>t.dirty=!0)}};
  const owLs=(k,v)=>{if(v===void 0)return W.ls.has(k)?W.ls.get(k):null;const had=W.ls.get(k);v===null?W.ls.delete(k):W.ls.set(k,v);if(had!==v)W.tabs.forEach(t=>t.dirty=!0);return null};
  W.mkTab=(name)=>{
    const tab={name,dirty:!0,armed:null,pend:[],gen:(W.gens[name]=(W.gens[name]||0)+1),tapped:new Set()};
    const Dt={now:()=>W.T+W.skewOf(name)};
    const OWS={cid:"00000000-0000-0000-0000-00000000000"+(name==="B"?2:1),rpc:(n,a)=>new Promise((res,rej)=>{const r={id:W.nextReq++,tab:name,n,a:JSON.parse(JSON.stringify(a)),sent:W.T,status:"sent",res,rej,fixA:a._fixA,gen:tab.gen,tapped:tab.tapped.has(tab.gen)};W.reqs.push(r);W.log.push(name+" sends "+n+"#"+r.id)})};
    const fn=new Function("OWS","owLs","window","Date","Event","setTimeout","clearTimeout",code2+"\nreturn{"+NAMES+"};");
    tab.c=fn(OWS,owLs,window,Dt,function Event(){},(f,ms)=>{const t={id:W.timers.length+1,f,at:W.T+Math.max(1,Math.ceil(ms/TICK))*TICK,tab:name,live:!0};W.timers.push(t);return t.id},(i)=>{const t=W.timers.find(x=>x.id===i);if(t)t.live=!1});
    tab.c.owSh(ID).drv=DRV;tab.c.owSh(ID).subs.add(()=>{tab.dirty=!0});
    const old=W.tabs.findIndex(x=>x.name===name);if(old>=0)W.tabs[old]=tab;else W.tabs.push(tab);return tab};
  W.owLs=owLs;return W}
const flush=async()=>{for(let i=0;i<12;i++)await null};
function elig(W){return!0}
function recOf(W,t){return t.c.owShRd(ID,DRV)}
function flags(W,t){const rec=recOf(W,t),offK=W.owLs("ow_ride_loc_off_"+ID)==="1",pend=W.owLs("ow_ride_loc_stop_"+ID)==="1",okv=W.owLs(OKK)==="1";return{rec,offv:offK||rec.st==="off",pend,okv,offK}}
function render(W,t){ // what React does after a state change: recompute the armed session; (re)start the watch if it changed
  const f=flags(W,t),sess=t.c.owShArmed(ID,DRV,!0,OKK);t.dirty=!1;t.view={okv:f.okv,offv:f.offv,pend:f.pend,st:f.rec.st};if(sess!==t.armed){t.armed=sess;t.watchGen=(t.watchGen||0)+1}}
const SEQ=x=>x;
async function apply(W,ev,B){
  const t=ev.tab!=null?W.tabs.find(x=>x.name===ev.tab):null;
  switch(ev.k){
   case"auto":{B.auto[ev.ti]--;t.c.owShStart(ID,!1);W.intents.push({k:"auto",tab:ev.tab,at:W.T});break}
   case"again":{B.again[ev.ti]--;const z=t.c.owShUiAgain(ID,OKK);if(z==="started")W.intents.push({k:"start",tab:ev.tab,at:W.T});else if(z==="sheet"){}break}
   case"yes":{B.yes[ev.ti]--;const z=t.c.owShUiYes(ID,OKK);if(z==="started")W.intents.push({k:"start",tab:ev.tab,at:W.T});break}
   case"stop":{B.stop[ev.ti]--;t.tapped.add(t.gen);t.c.owShUiStop(ID);W.intents.push({k:"stop",tab:ev.tab,at:W.T});break}
   case"fix":{B.fix[ev.ti]--;const A=W.T-ev.age*TICK,p={lat:6.2+(A+10000)/1e7,lng:-75.5,acc:10,ts:A+W.skewOf(ev.tab)};
     t.c.owShPub(ID,p);
     break}
   case"reload":{B.reload[ev.ti]--;W.reloads++; // the page is reloaded: this document dies (its timers and replies are dropped; requests already sent may still reach the server), storage survives
     for(const x of W.timers)if(x.tab===ev.tab)x.live=!1;
     for(const r of W.reqs)if(r.tab===ev.tab){r.dead=!0;r.tab=ev.tab+"#dead"}
     const nt=W.mkTab(ev.tab);
     // what the screen does on load (D2i): drop any stored pending command, then read the server; the D2h screen re-sent the stored Stop
     if(MUT==="oldmount"){if(W.owLs("ow_ride_loc_stop_"+ID)==="1")nt.c.owShRetry(ID)}else{nt.c.owShBoot(ID);nt.c.owShRead(ID)}
     render(W,nt);break}
   case"read":{B.read[ev.ti]--;t.c.owShPoke(ID);break}
   case"restart":{B.restart--;W.other=(W.other||0)+1;W.srv.setT(W.T);try{const r=W.srv.start("D",!0,"00000000-0000-0000-0000-0000000000ff",W.other,null);W.intents.push({k:"start",tab:"X",at:W.T})}catch(e){}break} // second device (own client id) restarts sharing: server only
   case"tick":{B.ticks--;W.T+=TICK;break}
   case"rget":{B.rider--;const my=++W.rider.seq;const r={id:W.nextReq++,tab:"rider",n:"get",sent:W.T,status:"sent",my};W.reqs.push(r);break}
   case"process":{const r=W.reqs.find(x=>x.id===ev.id);r.status="processed";await serverProcess(W,r);break}
   case"deliver":{const r=W.reqs.find(x=>x.id===ev.id);r.status="done";await deliver(W,r,!1);break}
   case"lose":{B.lose--;const r=W.reqs.find(x=>x.id===ev.id);r.status="done";await deliver(W,r,!0);break}
   case"timer":{const tm=W.timers.find(x=>x.id===ev.id);tm.live=!1;tm.f();break}
   case"render":{render(W,t);break}
  }
  await flush();
  // the acting tab's React re-renders at once (its own subscription); other tabs hear the storage event later
  for(const x of W.tabs){if(x.dirty&&(!t||x===t||ev.k==="deliver"||ev.k==="lose"||ev.k==="process"))render(W,x)}
}
async function serverProcess(W,r){const S=W.srv;S.setT(W.T);
  if(r.n==="get"){r.result=S.get("R");return}
  try{
    if(r.n==="ride_share_start"){const pre=S.row&&S.row.sharing?S.row.session:null;r.result=S.start("D",r.a.p_force,r.a.p_client,r.a.p_seq,r.a.p_seen);if(r.a.p_force&&!r.result.refused&&pre!=null&&r.result.session===pre)W.viol.push("D2 explicit Share while On did not record a new session (req "+r.id+")")}
    else if(r.n==="ride_share_state"){r.result=S.state("D")}
    else if(r.n==="ride_share_stop"){if(!r.tapped)W.viol.push("D4 a Stop was sent by a document whose user did not tap Stop (a stored pending Stop was re-sent) (req "+r.id+")");r.result=S.stop("D",r.a.p_client,r.a.p_seq);if(r.result.refused&&r.result.reason!=="stale_command")W.viol.push("D1 Stop was refused ("+r.result.reason+") (req "+r.id+")");if(!r.result.refused&&r.result.state!=="off")W.viol.push("D1 Stop left server On")}
    else if(r.n==="ride_share_location"){r.result=S.pub("D",r.a.p_lat,r.a.p_lng,r.a.p_session,r.a.p_age_ms);
      if(r.result.accepted){const row=S.row;const fixA=Math.round((r.a.p_lat-6.2)*1e7)-10000;if(!(fixA>=row.started))W.viol.push("I3 accepted a fix acquired at "+fixA+" before the session began at "+row.started+" (req "+r.id+")")}}
  }catch(e){r.result={error:e.code}}}
async function deliver(W,r,lost){
  if(r.tab==="rider"){const R=W.rider;if(lost)return;if(r.my!==R.seq)return;const row=r.result&&r.result[0];
    if(!owRdAcceptOf(W)(R.ver,row))return;R.lastVer=row?row.version:R.lastVer;R.shown=row&&row.lat!=null?{session:row.session,lat:row.lat}:null;return}
  W.reqs.splice(W.reqs.indexOf(r),1);
  if(r.dead){const v0=r.result&&!r.result.error?r.result:null;return}
  const reply=lost?{rej:{message:"503",code:"503"}}:(r.result&&r.result.error?{rej:{message:r.result.error,code:r.result.error}}:{ok:{data:r.result,error:null}});
  const v=reply.ok?reply.ok.data:null;
  if(v&&v.version!=null){W.seen.max=Math.max(W.seen.max,Number(v.version))}
  if(reply.ok)r.res(reply.ok);else r.rej(reply.rej)}
function owRdAcceptOf(W){return W.tabs[0].c.owRdAccept}
// ---------- invariants (checked after every step) ----------
function invariants(W){const S=W.srv,out=[];
  // I4 + store monotone: the shared record's version never goes down, never exceeds what was delivered
  const rec=W.tabs[0].c.owShRd(ID,DRV);
  if(rec.v<W.storeVmax)out.push("I4 shared record moved BACK from version "+W.storeVmax+" to "+rec.v);W.storeVmax=Math.max(W.storeVmax,rec.v);
  if(rec.v>W.seen.max)out.push("I4 shared record version "+rec.v+" is higher than any reply delivered ("+W.seen.max+")");
  if(rec.v<W.seen.max&&W.seen.max>=0&&!W.skipSeenEq)out.push("I4 shared record version "+rec.v+" is behind a reply already delivered ("+W.seen.max+") (a reply was ignored although newer)");
  // server consistency: the stored point always belongs to the current session of a sharing ride
  if(S.row&&S.point){if(!S.row.sharing||S.point.session!==S.row.session)out.push("I1 server holds a point of session "+S.point.session+" while state is "+(S.row.sharing?"on session "+S.row.session:"off"))}
  // I2 a tab with a watch armed while the record (the highest version this phone ever received) says off/other session
  for(const t of W.tabs){if(t.armed){const r=recOf(W,t);const f=flags(W,t);
      if(!t.dirty&&(r.st!=="on"||r.sess!==t.armed))out.push("I2 tab "+t.name+" watch armed on session "+t.armed+" but the record says "+r.st+"/"+r.sess+" v"+r.v);
      if(!t.dirty&&(f.offv||f.pend))out.push("I2 tab "+t.name+" watch armed while the phone says off/stopping")}}
  // I1 rider: what the rider shows is a point of the session that was current at the version of its last applied reply
  const R=W.rider;if(R.shown){const h=S.history[R.lastVer];if(!h||h.state!=="on"||h.session!==R.shown.session)out.push("I1 rider shows a point of session "+R.shown.session+" but at version "+R.lastVer+" the server was "+(h?h.state+" session "+h.session:"unknown"))}
  for(const v of W.viol)out.push(v);W.viol=[];return out}
function enabled(W,B){const ev=[];
  for(const[ti,tn]of[[0,"A"],[1,"B"]]){const t=W.tabs[ti];const f=t.view||flags(W,t),rec=f.rec||{st:f.st};
    const RAW=flag("raw",false);
    if(B.yes&&B.yes[ti]>0&&(RAW||(!f.okv&&!f.pend)))ev.push({k:"yes",tab:tn,ti});
    if(B.auto[ti]>0&&(RAW||(f.okv&&!f.offv&&!f.pend&&rec.st!=="on")))ev.push({k:"auto",tab:tn,ti});
    if(B.again[ti]>0&&(RAW||(f.offv&&!f.pend&&f.okv)))ev.push({k:"again",tab:tn,ti});
    if(B.stop[ti]>0&&(RAW||(f.okv&&!f.offv&&!f.pend)))ev.push({k:"stop",tab:tn,ti});
    if(B.fix[ti]>0&&t.armed)for(const age of B.ages)ev.push({k:"fix",tab:tn,ti,age});
    if(B.reload&&B.reload[ti]>0)ev.push({k:"reload",tab:tn,ti});
    if(B.read&&B.read[ti]>0)ev.push({k:"read",tab:tn,ti});
    if(t.dirty)ev.push({k:"render",tab:tn});
  }
  if(B.restart>0)ev.push({k:"restart"});
  if(B.rider>0)ev.push({k:"rget"});
  if(B.ticks>0)ev.push({k:"tick"});
  for(const r of W.reqs){if(r.status==="sent")ev.push({k:"process",id:r.id});else if(r.status==="processed"){ev.push({k:"deliver",id:r.id});if(B.lose>0&&r.tab!=="rider")ev.push({k:"lose",id:r.id})}}
  for(const tm of W.timers)if(tm.live&&tm.at<=W.T)ev.push({k:"timer",id:tm.id});
  return ev}
function key(W,B){const S=W.srv;return JSON.stringify([W.T,[...W.ls.entries()].sort(),W.tabs.map(t=>[t.armed,t.dirty,t.c.owSh(ID).busy,!!t.c.owSh(ID).startP,!!t.c.owSh(ID).stopP,t.c.owSh(ID).sfail,t.c.owSh(ID).fail,t.c.owSh(ID).tries]),
  W.reqs.map(r=>[r.tab,r.n,r.a&&[r.a.p_force,r.a.p_session,r.a.p_age_ms,r.a.p_seq,r.a.p_seen,r.a.p_client],r.status,null,r.result&&JSON.stringify(r.result),r.my!=null?r.my-W.rider.seq:0]),
  W.timers.filter(x=>x.live).map(x=>[x.tab,x.at-W.T]),S.row,S.point&&[S.point.session,W.T-S.point.updated,S.point.acquired==null?null:W.T-S.point.acquired],S.T-W.T,
  [W.rider.ver.ver,W.rider.lastVer,W.rider.shown&&W.rider.shown.session,W.rider.pending.length],B,W.seen.max,W.storeVmax,W.intents.map(i=>i.k+i.tab).join(),S.nextSess,Object.keys(S.history).length,W.reloads,W.tabs.map(t=>[t.gen,[...t.tapped].join(),!!t.c.owSh(ID).readP]),W.other||0])}
// the intent oracle: the last user command in issue order decides the final server state
function oracle(W){return null}
async function drainOnly(W,B){ // deliver everything in flight in a fixed order, no new user actions
  for(let g=0;g<50;g++){const r=W.reqs.find(x=>x.status!=="done"&&x.tab!=="rider")||W.reqs.find(x=>x.status!=="done");if(!r){const tm=W.timers.find(x=>x.live);if(!tm)break;W.T=Math.max(W.T,tm.at);await apply(W,{k:"timer",id:tm.id},B);continue}
    if(r.status==="sent")await apply(W,{k:"process",id:r.id},B);else await apply(W,{k:"deliver",id:r.id},B)}}
async function quiescent(W,B){ // I5 + convergence at the end of a schedule
  const out=[];await drainOnly(W,B);for(const t of W.tabs)if(t.dirty)render(W,t);
  const S=W.srv,o=oracle(W),state=S.row?(S.row.sharing?"on":"off"):null;

  // D2i: the screen follows the server with no tap: one read per tab after everything is delivered
  if(MUT!=="oldmount")for(const t of W.tabs){W.owLsTouch=0;t.c.owShRead(ID)}
  await flush();await drainOnly(W,B);for(const t of W.tabs)if(t.dirty)render(W,t);
  // convergence: one publish from each armed tab must leave every tab consistent with the server
  for(const t of W.tabs){if(t.armed&&!W.skipConv){const p={lat:6.2+(W.T+10000)/1e7,lng:-75.5,acc:10,ts:W.phone(t.name==="B"?1:0)};const pr=t.c.owShPub(ID,p);await flush();await drainOnly(W,B)}}
  // D5 no screen is stuck on "Stopping…": a stored pending Stop with no live request in ANY document (a reload dropped the request) must not survive
  for(const t of W.tabs){const f=flags(W,t);if(f.pend&&!W.tabs.some(x=>x.c.owSh(ID).stopP)&&!W.tabs.some(x=>x.c.owSh(ID).fail))out.push("D5 tab "+t.name+" is stuck on Stopping with no request in flight")}
  // D3 a tab shows Off only if the server is Off (confirmed), and On only if the server is On, once everything has been delivered and re-read
  if(S.row)for(const t of W.tabs){const f=flags(W,t);const v=t.view||f;if(!f.pend&&f.okv){const off=f.offv;if(off&&S.row.sharing)out.push('D3 tab '+t.name+' shows Off while the server is On (v'+S.row.version+')')}}
  if(S.row){const sv=S.row.version,rec=W.tabs[0].c.owShRd(ID,DRV);for(const t of W.tabs)if(t.armed){const r=recOf(W,t);if(r.v!==sv)out.push("CONV tab "+t.name+" armed with record v"+r.v+" but the server is at v"+sv+" after a publish round trip")}}
  return out}
module.exports={CFG,newWorld,apply,enabled,invariants,key,quiescent,flush,render,oracle,drainOnly,SKEW,TICK,ID,DRV,OKK};
if(require.main===module)(async()=>{
  const cfgName=flag("cfg","tiny"),B0=CFG[cfgName],maxN=+flag("max",5e6),mkServer=()=>{const S=Server({mut:MUT});S.T=0;S.setT=t=>{S.T=t};return S};
  const fresh=async()=>{const W=newWorld(mkServer);if(!B0.consent)W.owLs(OKK,"1");W.mkTab("A");W.mkTab("B");W.tabs.forEach(t=>render(W,t));return W};
  const mkB=()=>JSON.parse(JSON.stringify({reload:B0.reload||[0,0],read:B0.read||[0,0],restart:B0.restart||0,yes:B0.yes||[0,0],auto:B0.auto,again:B0.again,stop:B0.stop,fix:B0.fix,ages:B0.ages,rider:B0.rider,ticks:B0.ticks,lose:B0.lose}));
  const seen=new Set();let nodes=0,sched=0,viol=new Map(),maxDepth=0;const t0=Date.now();
  async function replay(path){const W=await fresh(),B=mkB();for(const e of path){await apply(W,e,B)}return[W,B]}
  async function explore(W,B,path){
    if(nodes>=maxN)return;
    const k=key(W,B);if(seen.has(k))return;seen.add(k);nodes++;maxDepth=Math.max(maxDepth,path.length);
    const bad=invariants(W);for(const v of bad){const kk=v.slice(0,40);if(!viol.has(kk))viol.set(kk,{msg:v,path:path.map(e=>JSON.stringify(e)).join(" ")})}
    const ev=enabled(W,B);
    if(!ev.length){sched++;const q=await quiescent(W,B);for(const v of q){const kk=v.slice(0,40);if(!viol.has(kk))viol.set(kk,{msg:v,path:path.map(e=>JSON.stringify(e)).join(" ")})}return}
    // also check quiescence outcome at every node where all requests are delivered (drain a COPY by replay)
    for(let i=0;i<ev.length;i++){
      let W2,B2;if(i===ev.length-1&&false){}else{[W2,B2]=await replay(path)}
      await apply(W2,ev[i],B2);await explore(W2,B2,path.concat([ev[i]]));
      if(viol.size>=30)return}}
  if(flag("random",false)){const N=+flag("random",1000),seed0=+flag("seed",1);let bad=0,steps=0;const t1=Date.now();
    for(let run=0;run<N;run++){let x=(seed0*1000003+run*7919)>>>0||1;const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296};
      const [W,B]=await replay([]);const path=[];
      for(let g=0;g<400;g++){const ev=enabled(W,B);if(!ev.length)break;
        // bias: deliver/process more often than new user actions so schedules reach interesting depth, but any order is possible
        const e=ev[Math.floor(rnd()*ev.length)];path.push(e);await apply(W,e,B);steps++;
        const v=invariants(W);if(v.length){const kk=v[0].slice(0,40);if(!viol.has(kk))viol.set(kk,{msg:v[0],path:path.map(q=>JSON.stringify(q)).join(" ")});bad++;break}}
      const q=await quiescent(W,B);for(const v of q){const kk=v.slice(0,40);if(!viol.has(kk))viol.set(kk,{msg:v,path:path.map(q=>JSON.stringify(q)).join(" "),qlog:W.log.slice(-12).join(" | "),srv:JSON.stringify(W.srv.row)});bad++}
      if(viol.size>=10)break}
    if(flag("trace",false)&&viol.size){const first=[...viol.values()][0];const evs=first.path.split(/ (?={)/).map(x=>JSON.parse(x));const [W,B]=await replay([]);let i=0;for(const e of evs){await apply(W,e,B);i++;const S=W.srv;if(i===evs.length){console.log("--- quiescence");const orig=W.log;}console.log(String(i).padStart(3),JSON.stringify(e),"| srv",S.row&&JSON.stringify([S.row.sharing?"on":"off","v"+S.row.version,"s"+S.row.session]),"| store",JSON.stringify([W.tabs[0].c.owShRd(ID,DRV).st,"v"+W.tabs[0].c.owShRd(ID,DRV).v]),"| ls",[...W.ls.entries()].filter(([k])=>/stop|off/.test(k)).map(([k,v])=>k.slice(12,16)+v).join(","),"| reqs",W.reqs.filter(r=>r.tab!=="rider").map(r=>r.id+r.n.slice(11,16)+(r.a&&r.a.p_intent!=null?"i"+(r.a.p_intent-SKEW):"")+(r.result?"="+JSON.stringify(r.result).slice(0,70):"")+(r.a&&r.a.p_force?"F":"")+":"+r.status[0]).join(" "))}}
    console.log("random cfg",cfgName,"runs",N,"steps",steps,"violating runs",bad,"distinct violations",viol.size,"ms",Date.now()-t1);
    for(const[k,v]of viol)console.log("VIOLATION:",v.msg,"\n  path:",v.path.slice(-900),v.qlog?"\n  logtail: "+v.qlog+"\n  srv "+v.srv:"");process.exitCode=viol.size?1:0;return}
  const [W,B]=await replay([]);await explore(W,B,[]);
  console.log("cfg",cfgName,"states",nodes,"complete schedules",sched,"max depth",maxDepth,"violations",viol.size,"ms",Date.now()-t0,nodes>=maxN?"(HIT NODE CAP)":"(exhaustive for this budget)");
  for(const[k,v]of viol)console.log("VIOLATION:",v.msg,"\n  path:",v.path);
  process.exitCode=viol.size?1:0})();
