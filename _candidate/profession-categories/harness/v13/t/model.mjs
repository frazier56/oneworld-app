// Model check: ALL statement-level interleavings of two devices (read / write steps gated), real client code, real Postgres 16 + real trigger.
import {makeC,sql} from "./pgc.mjs";import {load,mirror,u} from "./lib.mjs";import {guided} from "./guided.mjs";
const SNIP=process.env.SNIP,DB=process.env.MDB||"t10",VER=process.env.VER||"v10",UID="m1";
const only=process.env.ONLY?process.env.ONLY.split(","):null,part=process.env.PART?process.env.PART.split("/").map(Number):[0,1];
const INIT=[["Electrician","home",false,false],["Notary","other",true,false],["Electrician","food",true,false],["Electrician",null,true,false],["Electrician","home",false,true],["",null,false,false],["Photographer","music",true,false]];
const ACTS={T1:E=>{E.type("Photographer")},T2:E=>{E.type("Plumber")},T3:E=>{E.type("Chef")},P1:E=>{E.pick("food")},P2:E=>{E.pick("music")},PO:E=>{E.pick("other")},C:E=>{E.pick(null)}};
const INF={"Photographer":"photo","Plumber":"home","Chef":"food","Electrician":"home","":null};
const names=Object.keys(ACTS),pairs=[];for(let i=0;i<names.length;i++)for(let j=i;j<names.length;j++)pairs.push([names[i],names[j]]);
const CA=makeC(DB),CB=makeC(DB);
const KIND=(process.env.KIND||"ss").split("");const ENTRY=process.env.ENTRY;
function mkDev(id,C,act,kind){const d={id,pending:null,finished:false,waiters:[],err:null};const notify=()=>{const w=d.waiters;d.waiters=[];w.forEach(f=>f())};
  C._st.hook=async op=>{if(!(op[0]==="update"||/profession_category/.test(op[1])))return;await new Promise(res=>{d.pending={op,res};notify()})};
  d.settle=()=>new Promise(res=>{if(d.pending||d.finished)res();else d.waiters.push(res)});
  d.run=async()=>{try{const M=load(SNIP,C);
      if(kind==="g"){const G=guided(ENTRY,M,C,UID,"en",u);await G.load();ACTS[act](G);await G.tap();d.saved=G.advanced>0&&!G.msg&&!G.P.__xAck;d.shown=G.P.__cat||null;d.k=G.msg}
      else{const E=mirror(M,C,UID,"en",VER);await E.load();ACTS[act](E);const r=await E.save();d.saved=!!r.saved;d.shown=E.S.n.__cat||null;d.k=r.k}}catch(e){d.err=e}d.finished=true;notify()};return d}
const rowq=async()=>(await sql(DB,"select job_title t,profession_category c,profession_category_manual m,profession_category_stale s from public.profiles where id=$1",[UID]))[0];
async function run(init,a,b,choices){await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[UID,...init]);
  const A=mkDev("A",CA,a,KIND[0]),B=mkDev("B",CB,b,KIND[1]);A.run();B.run();const trace=[],branch=[],chosen=[],seen=new Set();let k=0,cur=null;{const r0=await rowq();seen.add(r0.c||null);cur=r0.c||null}
  for(;;){await Promise.all([A.settle(),B.settle()]);const ready=[A,B].filter(d=>d.pending);if(!ready.length)break;let idx=0;if(ready.length>1){idx=choices[k]??0;branch.push(ready.length);chosen.push(idx);k++}
    const d=ready[idx],p=d.pending;d.pending=null;if(p.op[0]==="select"&&/profession_category/.test(p.op[1]))d.lastSel=cur;trace.push({dev:d.id,op:p.op[0],body:p.op[0]==="update"?p.op[1]:null});p.res();await d.settle();{const r1=await rowq();seen.add(r1.c||null);cur=r1.c||null}}
  if(A.err||B.err)throw A.err||B.err;return{trace,branch,chosen,seen,devs:[A,B]}}
let runs=0,bad=0,scen=0;const fails=[];
function expected(init,trace,acts){let ex=init[2]?{c:init[1]}:null,title=init[0];for(const s of trace){if(s.op!=="update")continue;if("job_title"in s.body)title=s.body.job_title;if(s.body.profession_category_manual===true&&/^[PC]/.test(acts[s.dev]))ex={c:s.body.profession_category}}return{ex,title}}
async function check(init,a,b,trace,res){const r=await rowq(),{ex,title}=expected(init,trace,{A:a,B:b});const bugs=[];
  if(r.t!==title)bugs.push("title lost");
  if(ex){if(!r.m||r.c!==ex.c)bugs.push("manual choice lost: want "+JSON.stringify(ex)+" got "+r.c+"/"+r.m);if(r.s)bugs.push("manual row stale")}
  else{if(r.m)bugs.push("manual appeared from nowhere");if(!r.m&&!r.s&&r.c!==INF[r.t])bugs.push("fresh category inconsistent with title: "+r.c+" vs "+INF[r.t])}
  // UI-state invariant: a device that reports "saved" shows a category the database really held at some moment of the run (never a guess)
  for(const d of res.devs){if(d.saved&&!res.seen.has(d.shown))bugs.push("UI shows a never-committed category after Saved: "+d.id+" shows "+d.shown+" seen "+[...res.seen]);
    if(d.saved&&d.lastSel!==undefined&&d.shown!==d.lastSel)bugs.push("UI after Saved is not the row its read-back saw: "+d.id+" shows "+d.shown+" read-back saw "+d.lastSel)}
  // heal: a fresh session opens and saves with no edits
  const H=makeC(DB);const M=load(SNIP,H);const E=mirror(M,H,UID,"en",VER);await E.load();await E.save();H._pool.end();const h=await rowq();
  if(ex){if(!h.m||h.c!==ex.c)bugs.push("heal changed manual: "+h.c+"/"+h.m)}else{if(h.m||h.s||h.c!==INF[h.t])bugs.push("heal did not reach consistency: "+JSON.stringify(h))}
  return{bugs,r,h}}
const t0=Date.now();
for(const init of INIT){if(only&&!only.includes(String(INIT.indexOf(init))))continue;
 for(const[a,b]of pairs){scen++;if(scen%part[1]!==part[0])continue;let choices=[],first=true;
  for(;;){let res;try{res=await run(init,a,b,choices)}catch(e){bad++;fails.push({init,a,b,err:String(e)});break}
    runs++;const c=await check(init,a,b,res.trace,res);if(c.bugs.length){bad++;if(fails.length<25)fails.push({init,a,b,bugs:c.bugs,trace:res.trace.map(s=>s.dev+":"+s.op+(s.body?JSON.stringify(s.body):"")),final:c.r,heal:c.h})}
    // next schedule (DFS)
    let i=res.branch.length-1;const ch=res.chosen;while(i>=0&&ch[i]+1>=res.branch[i])i--;if(i<0)break;choices=ch.slice(0,i);choices.push(ch[i]+1)}
  if(process.env.V)console.log(JSON.stringify(init),a,b,"runs",runs,"bad",bad)}}
console.log(`MODEL part ${part.join("/")}: ${scen} scenario slots, ${runs} interleavings, ${bad} violations, ${((Date.now()-t0)/1000).toFixed(0)}s`);
for(const f of fails.slice(0,6))console.log(JSON.stringify(f));
CA._pool.end();CB._pool.end();process.exit(bad?1:0);
