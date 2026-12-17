// D2h differential proof: the SQL migrations (D2g + D2h, in PGlite) and the JS reference server give IDENTICAL answers and state for EVERY sequence of server commands up to length N,
// from TWO clients (each with its own counter), with fresh / stale "seen" versions, new / duplicate / old command numbers, and publishes.
// node sql_diff.test.js [N=3] [--small]    (clock_timestamp()/now() are replaced by a controllable clock ONLY in this test; a second unmodified smoke run uses the real clock)
const {PGlite}=require("/tmp/tools/node_modules/@electric-sql/pglite"),fs=require("fs"),path=require("path"),{Server}=require("./servermodel");
const N=+process.argv.find(a=>/^\d+$/.test(a))||3,SMALL=process.argv.includes("--small");
const MIGS=[path.join(__dirname,"..","..","oneride-train-d2g","20261216e_oneride_train_d2g.sql"),path.join(__dirname,"..","..","oneride-train-d2h","20261216f_oneride_train_d2h.sql"),process.env.MIG||path.join(__dirname,"..","20261216g_oneride_train_d2i.sql")];
const D="00000000-0000-0000-0000-0000000000d1",D2="00000000-0000-0000-0000-0000000000d2",R="00000000-0000-0000-0000-00000000000a",RID="00000000-0000-0000-0000-0000000000f1";
const C={1:"00000000-0000-0000-0000-0000000000c1",2:"00000000-0000-0000-0000-0000000000c2"};
const BASE=1_800_000_000_000;
const SCHEMA=`create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table public.ride_requests(id uuid primary key, rider_id uuid, booked_driver_id uuid, status text, driver_on_way_at timestamptz, pickup jsonb);
create table public.ride_location_sharing(ride_id uuid primary key references public.ride_requests(id) on delete cascade, driver_id uuid not null, sharing boolean not null default false, consent_at timestamptz, stopped_at timestamptz, updated_at timestamptz not null default now(), session_id uuid);
create table public.ride_driver_location(ride_id uuid primary key, driver_id uuid not null, lat double precision not null, lng double precision not null, accuracy_m real, updated_at timestamptz not null default now(), session_id uuid);
create function public.ow_uuid() returns uuid language sql stable as $$ select ('00000000-0000-0000-0000-'||lpad(current_setting('test.sess'),12,'0'))::uuid $$;
create function public.ow_t() returns timestamptz language sql stable as $$ select to_timestamp(current_setting('test.t')::double precision/1000.0) $$;
insert into public.ride_requests values ('${RID}','${R}','${D}','booked',to_timestamp(${BASE}/1000.0),null);`;
async function mkdb(real){const db=new PGlite();await db.exec(SCHEMA);
  for(const f of MIGS){let m=fs.readFileSync(f,"utf8");
    if(!real)m=m.replace(/clock_timestamp\(\)/g,"public.ow_t()").replace(/\bnow\(\)/g,"public.ow_t()").replace(/gen_random_uuid\(\)/g,"public.ow_uuid()");
    await db.exec(m)}
  await db.exec("drop trigger if exists ow_cleanup on public.ride_requests; create trigger ow_cleanup after update on public.ride_requests for each row execute function public.ride_location_cleanup();");
  return db}
const sj=x=>JSON.stringify(x);const srt=o=>Object.fromEntries(Object.entries(o).sort());
async function main(){
  const db=await mkdb(false);const M=Server();M.T=BASE;
  await db.exec("select set_config('test.t','"+BASE+"',false)");await db.exec("select set_config('test.sess','1',false)");
  const uu=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0"),un=u=>u==null?null:parseInt(u.slice(-12),10);
  let steps=0,fails=[];const cnt={1:0,2:0};
  const q=async(sql,params)=>(await db.query(sql,params)).rows;
  const setT=async t=>{await db.exec("select set_config('test.t','"+t+"',false)")};
  function normOut(o){if(o==null)return o;if(Array.isArray(o))return o.map(normOut);if(typeof o==="object"){const r={};for(const k of Object.keys(o).sort()){let v=o[k];if(k==="session"||k==="session_id")v=v==null?null:(typeof v==="string"?un(v):v);r[k]=normOut(v)}return r}return o}
  async function run(op,depthInfo){
    await db.exec("select set_config('test.uid','"+D+"',false)");await db.exec("select set_config('test.sess','"+M.nextSess+"',false)");
    const pre=M.row?{...M.row}:null,v0=pre?pre.version:0,cur=pre&&pre.sharing?pre.session:null,prev=cur!=null?(cur>1?cur-1:null):(M.nextSess>1?M.nextSess-1:null);
    const rs=s=>s==="cur"?cur:s==="prev"?prev:s==="bogus"?999:null;
    const seen=op.seen==="cur"?v0:op.seen==="old"?Math.max(0,v0-1):op.seen==="null"?null:null;
    let seq=null;if(op.c&&op.seq){if(op.seq==="new")seq=++cnt[op.c];else if(op.seq==="dup")seq=Math.max(1,cnt[op.c]);else if(op.seq==="old")seq=Math.max(1,cnt[op.c]-1)}
    const cl=op.c?C[op.c]:null;
    let mr,sr;
    try{
      if(op.k==="auto")mr=M.start("D",false,cl,null,seen);
      else if(op.k==="share")mr=M.start("D",true,cl,seq,seen);
      else if(op.k==="stop")mr=M.stop("D",cl,seq);
      else if(op.k==="stopnull")mr=M.stop("D",null,null);
      else if(op.k==="pub")mr=M.pub("D",6.2,-75.5,rs(op.s),op.age);
      else if(op.k==="get")mr=M.get("D");
      else if(op.k==="state")mr=M.state("D");
    }catch(e){mr={error:e.code}}
    try{
      const us=n=>n==null?null:uu(n);
      if(op.k==="auto")sr=(await q("select public.ride_share_start($1,false,$2::uuid,null,$3::bigint) r",[RID,cl,seen]))[0].r;
      else if(op.k==="share")sr=(await q("select public.ride_share_start($1,true,$2::uuid,$3::bigint,$4::bigint) r",[RID,cl,seq,seen]))[0].r;
      else if(op.k==="stop")sr=(await q("select public.ride_share_stop($1,$2::uuid,$3::bigint) r",[RID,cl,seq]))[0].r;
      else if(op.k==="stopnull")sr=(await q("select public.ride_share_stop($1,null,null) r",[RID]))[0].r;
      else if(op.k==="pub")sr=(await q("select public.ride_share_location($1,6.2,-75.5,null,$2::uuid,$3::int) r",[RID,us(rs(op.s)),op.age]))[0].r;
      else if(op.k==="state")sr=(await q("select public.ride_share_state($1) r",[RID]))[0].r;
      else if(op.k==="get"){const rows=await q("select lat,lng,(extract(epoch from updated_at)*1000)::bigint updated_at,eta_min,(extract(epoch from server_now)*1000)::bigint server_now,version::bigint version,session_id from public.ride_driver_location_get($1)",[RID]);sr=rows.map(x=>({...x,version:Number(x.version),updated_at:x.updated_at==null?null:Number(x.updated_at),server_now:Number(x.server_now),lat:x.lat,lng:x.lng,eta_min:x.eta_min,session:x.session_id,session_id:undefined}));sr.forEach(x=>delete x.session_id)}
    }catch(e){sr={error:e.code}}
    const nm=sj(normOut(mr)),ns=sj(normOut(sr));
    const row=(await q("select driver_id,sharing,session_id,(extract(epoch from started_at)*1000)::bigint st,version::bigint v,last_client from public.ride_location_sharing where ride_id=$1",[RID]))[0];
    const pt=(await q("select lat,session_id,(extract(epoch from updated_at)*1000)::bigint u,(extract(epoch from acquired_at)*1000)::bigint a from public.ride_driver_location where ride_id=$1",[RID]))[0];
    const cmds=Object.fromEntries((await q("select client_id,last_seq::bigint s from public.ride_share_cmd where ride_id=$1 order by client_id",[RID])).map(r=>[r.client_id,Number(r.s)]));
    const msr=M.row?{sharing:M.row.sharing,session:M.row.session,v:M.row.version,st:M.row.started,lc:M.row.lastClient}:null;
    const ssr=row?{sharing:row.sharing,session:row.session_id==null?null:un(row.session_id),v:Number(row.v),st:row.st==null?null:Number(row.st),lc:row.last_client}:null;
    const mpt=M.point?{session:M.point.session,u:M.point.updated,a:M.point.acquired}:null;
    const spt=pt?{session:un(pt.session_id),u:Number(pt.u),a:pt.a==null?null:Number(pt.a)}:null;
    steps++;
    if(nm!==ns||sj(msr)!==sj(ssr)||sj(mpt)!==sj(spt)||sj(srt(M.cmds))!==sj(srt(cmds))){fails.push({op,path:depthInfo,model:nm,sql:ns,mrow:msr,srow:ssr,mpt,spt,mc:M.cmds,sc:cmds});}
    return fails.length}
  const OPS=[];
  for(const c of[1,2])for(const seen of["cur","old"])OPS.push({k:"auto",c,seen});
  for(const c of[1,2])for(const seq of["new","dup"])for(const seen of(SMALL?["cur"]:["cur","old"]))OPS.push({k:"share",c,seq,seen});
  for(const c of[1,2])for(const seq of(SMALL?["new","dup"]:["new","dup","old"]))OPS.push({k:"stop",c,seq});
  OPS.push({k:"stopnull"},{k:"get"},{k:"state"});
  for(const s of["cur","prev"])for(const age of[50,5000])OPS.push({k:"pub",s,age});
  async function dfs(depth,path){
    if(depth===N)return;
    for(const op of OPS){
      if(fails.length>20)return;
      const snap=M.snap(),cs=sj(cnt);
      await db.exec("savepoint sp");
      M.T+=100;await setT(M.T);
      const p=path.concat(sj(op));
      await run(op,p);
      await dfs(depth+1,p);
      await db.exec("rollback to savepoint sp; release savepoint sp");M.restore(snap);Object.assign(cnt,JSON.parse(cs));await setT(M.T);
    }}
  await db.exec("begin");M.T=BASE;
  const t0=Date.now();await dfs(0,[]);await db.exec("rollback");
  console.log("ops in alphabet",OPS.length,"sequences up to length",N,"ops executed",steps,"mismatches",fails.length,"ms",Date.now()-t0);
  if(fails.length){console.log(sj(fails.slice(0,3),null,1));process.exitCode=1}
  // trigger: ride end / driver change vs model
  { const db2=await mkdb(false);await db2.exec("select set_config('test.sess','1',false)");const M2=Server();M2.T=BASE;await db2.exec("select set_config('test.t','"+BASE+"',false)");await db2.exec("select set_config('test.uid','"+D+"',false)");
    const g=async()=>({row:(await db2.query("select sharing,session_id is not null hs,version::bigint v,last_client lc from public.ride_location_sharing where ride_id=$1",[RID])).rows[0],pt:(await db2.query("select count(*)::int n from public.ride_driver_location")).rows[0].n});
    let ok=true;const chk=async(n)=>{const x=await g();const m=M2.row;if(x.row.sharing!==m.sharing||Number(x.row.v)!==m.version||x.row.hs!==(m.session!=null)||x.row.lc!==m.lastClient||x.pt!==(M2.point?1:0)){ok=false;console.log("trigger mismatch",n,x,m,M2.point)}};
    M2.start("D",false,C[1],null,0);await db2.query("select public.ride_share_start($1,false,$2::uuid,null,0)",[RID,C[1]]);
    M2.T+=300;await db2.exec("select set_config('test.t','"+M2.T+"',false)");
    const sess=(await db2.query("select session_id from public.ride_location_sharing")).rows[0].session_id;
    M2.pub("D",6.2,-75.5,M2.row.session,10);await db2.query("select public.ride_share_location($1,6.2,-75.5,null,$2,10)",[RID,sess]);await chk("pre");
    M2.changeDriver("D2");await db2.query("update public.ride_requests set booked_driver_id=$2 where id=$1",[RID,D2]);await chk("driver change");
    console.log("trigger/driver-change check",ok?"ok":"FAILED");if(!ok)process.exitCode=1}
  // real clock smoke (unmodified migration text)
  { const db3=await mkdb(true);await db3.exec("insert into public.ride_requests values ('00000000-0000-0000-0000-0000000000f9','"+R+"','"+D+"','booked',now(),null)");await db3.exec("select set_config('test.uid','"+D+"',false)");
    const F="00000000-0000-0000-0000-0000000000f9";const a=(await db3.query("select public.ride_share_start($1,false,$2::uuid,null,0) r",[F,C[1]])).rows[0].r;const b=(await db3.query("select public.ride_share_location($1,6.2,-75.5,null,$2,0) r",[F,a.session])).rows[0].r;
    const st=(await db3.query("select public.ride_share_stop($1,$2::uuid,1) r",[F,C[2]])).rows[0].r,sh=(await db3.query("select public.ride_share_start($1,true,$2::uuid,2,0) r",[F,C[1]])).rows[0].r;
    console.log("real-clock smoke start v",a.version,"publish accepted",b.accepted,"| other-client stop v",st.version,st.state,"| stale-seen share (changed by another client)",sh.refused,sh.reason);
    if(!(a.version===1&&b.accepted===true&&st.state==="off"&&sh.refused===true&&sh.reason==="changed_elsewhere"))process.exitCode=1}
}
main().catch(e=>{console.error(e);process.exit(1)});
