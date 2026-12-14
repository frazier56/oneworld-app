// Model check (v12): ONE device, two overlapping saves (attempt A, attempt B started later). All statement-level interleavings of the gated
// DB steps x B-start offsets x B-outcome (ok / category write rejected). Real client code, real Postgres.
import {makeC,sql} from "./pgc.mjs";import {load,mirror} from "./lib.mjs";import {AsyncLocalStorage} from "async_hooks";
const SNIP=process.env.SNIP,DB=process.env.MDB||"t11",UID="o1",als=new AsyncLocalStorage();
const INIT=[["Electrician","home",false,false],["Notary","other",true,false],["Electrician","food",true,false],["Electrician",null,true,false],["Electrician","home",false,true],["",null,false,false],["Photographer","music",true,false]];
const ACTS={T1:E=>{E.type("Photographer")},T2:E=>{E.type("Plumber")},P1:E=>{E.pick("food")},P2:E=>{E.pick("music")},PO:E=>{E.pick("other")},C:E=>{E.pick(null)}};
const AA=["T1","T2","P1"],BB=["T2","P1","P2","PO","C"],MODES=["ok","bfail"];
const CA=makeC(DB),CB=makeC(DB);const R={from:t=>als.getStore().C.from(t),functions:{invoke:(a,b)=>als.getStore().C.functions.invoke(a,b)}};
const rowq=async()=>(await sql(DB,"select profession_category c from public.profiles where id=$1",[UID]))[0];
function mkDev(id,C){const d={id,pending:null,finished:false,started:false,waiters:[],steps:0,err:null};const notify=()=>{const w=d.waiters;d.waiters=[];w.forEach(f=>f())};
 C._st.hook=async op=>{if(!(op[0]==="update"||/profession_category/.test(op[1])))return;await new Promise(res=>{d.pending={op,res};notify()})};
 d.settle=()=>new Promise(res=>{if(d.pending||d.finished||!d.started)res();else d.waiters.push(res)});d.notify=notify;return d}
async function run(init,a,b,mode,kstart,choices){await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[UID,...init]);
 CA._st.hook=null;CB._st.hook=null;CA._st.denyWriteCat=false;CB._st.denyWriteCat=mode==="bfail";const M=load(SNIP,R);M.owPCcfg&&(M.owPCcfg.wq=60);const E=mirror(M,R,UID,"en","v12");await als.run({C:CA},()=>E.load());const A=mkDev("A",CA),B=mkDev("B",CB);const c0=CB._st.calls.length;
 let seenCat=new Set(),cur=(await rowq()).c||null;seenCat.add(cur);
 A.started=true;A.p=als.run({C:CA},async()=>{try{ACTS[a](E);await E.save("A")}catch(e){A.err=e}A.finished=true;A.notify()});
 let bstart=false,aSteps=0;const startB=()=>{bstart=true;B.started=true;B.p=als.run({C:CB},async()=>{try{ACTS[b](E);await E.save("B")}catch(e){B.err=e}B.finished=true;B.notify()})};
 if(kstart===0)startB();let k=0;const branch=[],chosen=[];
 for(;;){await Promise.all([A.settle(),B.settle()]);if(!bstart&&(aSteps>=kstart||A.finished)){startB();await B.settle()}
  const ready=[A,B].filter(d=>d.pending);const idle=()=>A.finished&&B.finished&&(M.owPCs.act||[]).length===0;if(!ready.length){if(!bstart||idle())break;await new Promise(r=>setTimeout(r,5));if(![A,B].some(d=>d.pending)&&idle())break;continue}
  let idx=0;if(ready.length>1){idx=choices[k]??0;branch.push(ready.length);chosen.push(idx);k++}
  const d=ready[idx],p=d.pending;d.pending=null;if(d===A)aSteps++;if(p.op[0]==="select"&&/profession_category/.test(p.op[1]))d.lastSel=cur;p.res();await d.settle();cur=(await rowq()).c||null;seenCat.add(cur)}
 await Promise.all([A.p,B.p||Promise.resolve()]);if(A.err||B.err)throw A.err||B.err;B.wrote=CB._st.calls.slice(c0).some(c=>c[0]==="update"&&"profession_category"in c[1]);return{E,A,B,branch,chosen,seenCat,M,final:(await rowq()).c||null}}
let runs=0,bad=0;const fails=[];
function check(E,A,B,mode,res){const bugs=[],S=E.S,h=S.hist||[];const bi=h.findIndex(x=>x[2]==="B");
 if(S.busy!==false)bugs.push("Save left pending");
 if(bi>=0&&h.slice(bi).some(x=>x[2]==="A"))bugs.push("superseded attempt A touched UI state after B started: "+JSON.stringify(h.slice(bi).filter(x=>x[2]==="A")));
 if(mode==="bfail"&&B.wrote&&S.saved)bugs.push("Saved tick although B's category write was rejected");
 if(S.saved&&!(res.final!==undefined&&S.n.__cat===res.final&&(res.final===null||res.seenCat.has(res.final)))&&!(B.lastSel!==undefined&&S.n.__cat===B.lastSel&&res.seenCat.has(S.n.__cat)))bugs.push("tick/category not B's committed re-read: shows "+S.n.__cat+" B read "+B.lastSel);
 if(S.saved&&S.n.__catR!==true)bugs.push("tick without a confirmed re-read");
 if(!S.saved&&!S.msg&&bi>=0)bugs.push("B finished with neither tick nor message");
 return bugs}
const t0=Date.now();
for(const init of INIT)for(const a of AA)for(const b of BB)for(const mode of MODES)for(const kstart of [0,1,2,3,4]){let choices=[];
 for(;;){let res;try{res=await run(init,a,b,mode,kstart,choices)}catch(e){bad++;fails.push({init,a,b,mode,kstart,err:String(e)});break}
  runs++;const bugs=check(res.E,res.A,res.B,mode,res);if(bugs.length){bad++;if(fails.length<10)fails.push({init,a,b,mode,kstart,bugs,choices:res.chosen})}
  let i=res.branch.length-1;const ch=res.chosen;while(i>=0&&ch[i]+1>=res.branch[i])i--;if(i<0)break;choices=ch.slice(0,i);choices.push(ch[i]+1)}}
console.log(`MODEL-O: ${runs} interleavings, ${bad} violations, ${((Date.now()-t0)/1000).toFixed(0)}s`);for(const f of fails.slice(0,6))console.log(JSON.stringify(f));
CA._pool.end();CB._pool.end();process.exit(bad?1:0)
