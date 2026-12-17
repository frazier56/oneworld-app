// Exhaustive test of the Start-screen state machine (owSpStep) extracted from the built RideDetail chunk. Usage: node reducer_exhaustive.test.mjs <path to RideDetail chunk>
import fs from 'fs';
const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.indexOf('function owSpInit()'), b=src.indexOf('function owLkRem(');
if(a<0||b<0) throw new Error('machine not found');
const {owSpInit,owSpLive,owSpStep}=new Function(src.slice(a,b)+';return {owSpInit,owSpLive,owSpStep}')();
let ok=0,bad=0;const ck=(n,v,x)=>{if(v)ok++;else{bad++;console.log('FAIL',n,JSON.stringify(x).slice(0,300))}};
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
// the two clocks can disagree: a lock is live only while BOTH clocks say so
const T=[[0,0],[30000,30000],[60001,60001],[60001,10],[10,60001],[900001,900001],[3e6,10],[10,3e6]];
const EV=[{t:'ok'},{t:'wrong',msg:'w'},{t:'locked',secs:60},{t:'locked',secs:900},{t:'required'},{t:'far',m:850},{t:'far',m:null},{t:'farNo'},{t:'state',msg:'s'},{t:'net',msg:'n'},{t:'tick'},{t:'reset'},{t:'zzz'}];
const mk=(s,ev,[np,nw])=>owSpStep(s,{...ev,np,nw});
// reachable (state,time) nodes by BFS, depth 4. Clocks only move forward (both np and nw), as real clocks do.
const fwd=(tm,t)=>tm[0]>=t[0]&&tm[1]>=t[1];
let seen=new Map([['init',{s:owSpInit(),t:[0,0]}]]);let frontier=[...seen.values()];
for(let d=0;d<4;d++){const nx=[];for(const f of frontier)for(const ev of EV)for(const tm of T){if(!fwd(tm,f.t))continue;const s=mk(f.s,ev,tm);const k=JSON.stringify(s)+'|'+tm;if(!seen.has(k)){const node={s,t:tm};seen.set(k,node);nx.push(node)}}frontier=nx}
console.log('reachable (state,time) nodes explored:',seen.size);
let n=0;
for(const {s,t} of seen.values())for(const ev of EV)for(const tm of T){
  if(!fwd(tm,t))continue;
  const r=mk(s,ev,tm),live=owSpLive(r.lk,tm[0],tm[1]);n++;
  ck('I1 a live lock never coexists with the distance confirmation',!(live&&r.far),{s,ev,tm,r});
  if(['ok','wrong','locked','required','state','reset'].includes(ev.t)) ck('I7 '+ev.t+' closes the distance confirmation',r.far===null,{s,ev,r});
  if(ev.t==='ok'||ev.t==='reset') ck('I2 '+ev.t+' returns the initial state',same(r,owSpInit()),{r});
  if(ev.t==='locked') ck('I6 locked => PIN entry, no confirmation, deadline set, no stale message',r.need===true&&r.far===null&&!!r.lk&&r.msg===null,{r});
  if(ev.t==='required') ck('required => PIN entry, lock dropped',r.need===true&&r.lk===null&&r.far===null,{r});
  if(ev.t==='wrong') ck('wrong => PIN entry, lock dropped, message kept',r.need===true&&r.lk===null&&r.msg==='w',{r});
  if(ev.t==='net') ck('I8 a network error keeps the confirmation open (the user can retry)',same(r.far,s.far)&&r.msg==='n',{s,r});
  if(ev.t==='farNo') ck('farNo only closes the confirmation',r.far===null&&same(r.lk,s.lk)&&r.need===s.need,{s,r});
  if(ev.t==='far'){const wasLive=owSpLive(s.lk,tm[0],tm[1]);ck('I9 far while a lock is live is ignored; otherwise opens',wasLive?same(r,s):(r.far&&r.far.m===ev.m),{s,r,wasLive})}
  if(ev.t==='tick'){const wasLive=owSpLive(s.lk,tm[0],tm[1]);
    ck('I5 tick while live changes nothing (same object)',!s.lk||!wasLive?true:r===s,{s});
    if(s.lk&&!wasLive) ck('I4 tick after expiry: lock dropped, confirmation closed, message cleared, PIN entry kept',r.lk===null&&r.far===null&&r.msg===null&&r.need===s.need,{s,r});
    ck('I10 tick never opens the confirmation',!(r.far&&!s.far),{s,r})}
  if(ev.t==='zzz') ck('unknown events change nothing',r===s,{});
}
// the exact sequence from Max's finding, event by event
let s=owSpInit();const E=(ev,tm)=>{s=mk(s,ev,tm)};
E({t:'required'},[0,0]);ck('M1 PIN entry after "PIN required"',s.need&&!s.far&&!s.lk,s);
E({t:'far',m:850},[1000,1000]);ck('M2 distance confirmation open',!!s.far,s);
E({t:'locked',secs:60},[2000,2000]);ck('M3 lock closes the confirmation, shows PIN entry (Start anyway gone)',s.far===null&&s.need&&owSpLive(s.lk,2000,2000),s);
E({t:'tick'},[2000+65000,2000+65000]);ck('M4 after 65 s: unlocked, PIN entry (no stale confirmation)',s.lk===null&&s.far===null&&s.need,s);
console.log(`${ok} pass ${bad} fail over ${n} (state,event,time) combinations`);process.exit(bad?1:0);
