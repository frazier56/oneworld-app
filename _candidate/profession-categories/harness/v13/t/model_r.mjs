// Model check (v13): the standalone editor, Done / re-open boundary. Attempt A on editor E1, attempt B on a NEW editor E2 (same module state = same tab).
// ALL DB steps of both saves are gated (pre-read, INITIAL title/profile PATCH, category PATCH, read-backs, re-assert writes) and released in every order;
// B starts after k of A's steps; an extra choice lets B's queue wait (cap) run out. Real k() from the entry, real client code, real Postgres.
import {makeC,sql} from "./pgc.mjs";import {load,u} from "./lib.mjs";import {standalone} from "./standalone.mjs";import {AsyncLocalStorage} from "async_hooks";
const SNIP=process.env.SNIP,ENTRY=process.env.ENTRY,DB=process.env.MDB||"t11",UID="r1",als=new AsyncLocalStorage();
const INIT=(process.env.INITS?process.env.INITS.split(","):["0","1","2"]).map(i=>[["Electrician","home",false,false],["Notary","other",true,false],["Electrician","food",true,false]][+i]);
const AA={A1:E=>{E.type("Photographer")},A2:E=>{E.type("Photographer");E.pick("food")}};
const BB={B1:E=>{E.type("Plumber")},B2:E=>{E.type("Wedding DJ");E.pick("music")}};const BT={B1:"Plumber",B2:"Wedding DJ"};
const MODES=["ok","bfail"],WQ=60;
const CA=makeC(DB),CB=makeC(DB);const R={from:t=>als.getStore().C.from(t),functions:{invoke:(a,b)=>als.getStore().C.functions.invoke(a,b)},auth:{getUser:async()=>({data:{user:{id:UID}}})}};
const rowq=async()=>(await sql(DB,"select job_title t,profession_category c,profession_category_manual m from public.profiles where id=$1",[UID]))[0];
const sl=ms=>new Promise(r=>setTimeout(r,ms));
function mkDev(id,C){const d={id,pending:null,finished:false,started:false,gate:false,waiters:[],err:null};const notify=()=>{const w=d.waiters;d.waiters=[];w.forEach(f=>f())};
 C._st.hook=async op=>{if(!d.gate)return;await new Promise(res=>{d.pending={op,res};notify()})};
 d.settle=()=>new Promise(res=>{if(d.pending||d.finished||!d.started)return res();d.waiters.push(res);setTimeout(res,40)});d.notify=notify;return d}
async function run(init,a,b,mode,kstart,choices){await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[UID,...init]);
 CA._st.calls.length=0;CB._st.calls.length=0;CA._st.denyWriteCat=false;CB._st.denyWriteCat=mode==="bfail";
 const M=load(SNIP,R);M.owPCcfg&&(M.owPCcfg.wq=WQ);const E1=standalone(ENTRY,M,R,UID,"en",u),E2=standalone(ENTRY,M,R,UID,"en",u);const A=mkDev("A",CA),B=mkDev("B",CB);
 await als.run({C:CA},()=>E1.open());AA[a](E1);
 A.started=true;A.gate=true;A.p=als.run({C:CA},async()=>{try{await E1.click()}catch(e){A.err=e}A.finished=true;A.notify()});
 let bstart=false,aSteps=0,waited=false;const startB=()=>{bstart=true;B.started=true;B.p=als.run({C:CB},async()=>{try{await E2.open();BB[b](E2);B.gate=true;await E2.click()}catch(e){B.err=e}B.finished=true;B.notify()})};
 if(kstart===0)startB();let k=0;const branch=[],chosen=[];
 for(;;){await Promise.all([A.settle(),B.settle()]);if(!bstart&&(aSteps>=kstart||A.finished)){startB();await B.settle()}
  const ready=[A,B].filter(d=>d.pending);const wopt=bstart&&!B.finished&&!B.pending&&!waited;
  if(!ready.length&&!wopt){if(!bstart||(A.finished&&B.finished&&(M.owPCs.act||[]).length===0))break;await sl(5);if(![A,B].some(d=>d.pending)&&A.finished&&B.finished&&(M.owPCs.act||[]).length===0)break;continue}
  const n=ready.length+(wopt?1:0);let idx=0;if(n>1){idx=choices[k]??0;branch.push(n);chosen.push(idx);k++}
  if(idx>=ready.length){waited=true;await sl(WQ+90);continue}
  const d=ready[idx],p=d.pending;d.pending=null;if(d===A)aSteps++;p.res();await d.settle()}
 await Promise.all([A.p,B.p||Promise.resolve()]);await sl(30);if(A.err||B.err)throw A.err||B.err;
 const Bw=CB._st.calls.some(c=>c[0]==="update"&&c[1].job_title===BT[b]);return{E1,E2,A,B,Bw,branch,chosen,M}}
function check(r,b,mode,row){const bugs=[],S=r.E2.S;
 if(S.busy!==false)bugs.push("B Save left pending");
 if(r.Bw&&row.t!==BT[b])bugs.push("title: DB has "+row.t+" not B's "+BT[b]);
 if(S.saved){if(row.t!==BT[b])bugs.push("Saved but title not B's");if(row.c!==(S.n.__cat||null))bugs.push("Saved but UI cat "+S.n.__cat+" != DB "+row.c);if(b==="B2"&&(row.c!=="music"||row.m!==true))bugs.push("Saved but Music lost: "+JSON.stringify(row));if(mode==="bfail"&&b==="B2")bugs.push("Saved though B's category write was rejected")}
 if(!S.saved&&!S.msg&&r.Bw)bugs.push("B finished with neither tick nor message");
 return bugs}
let runs=0,bad=0;const fails=[];const t0=Date.now();
const part=process.env.PART?process.env.PART.split("/").map(Number):[0,1];let combo=0;
for(const init of INIT)for(const a of Object.keys(AA))for(const b of Object.keys(BB))for(const mode of MODES)for(const kstart of [0,1,2,3]){if(combo++%part[1]!==part[0])continue;let choices=[];
 for(;;){let res;try{res=await run(init,a,b,mode,kstart,choices)}catch(e){bad++;fails.push({init,a,b,mode,kstart,err:String(e)});break}
  runs++;const row=await rowq();const bugs=check(res,b,mode,row);if(bugs.length){bad++;if(fails.length<10)fails.push({init,a,b,mode,kstart,bugs,choices:res.chosen})}
  let i=res.branch.length-1;const ch=res.chosen;while(i>=0&&ch[i]+1>=res.branch[i])i--;if(i<0)break;choices=ch.slice(0,i);choices.push(ch[i]+1)}}
console.log(`MODEL-R: ${runs} interleavings, ${bad} violations, ${((Date.now()-t0)/1000).toFixed(0)}s`);for(const f of fails.slice(0,6))console.log(JSON.stringify(f));
CA._pool.end();CB._pool.end();process.exit(bad?1:0)
