// Order model on a REAL Postgres: two saves S1 and S2, each = read the version, then write 1 (title), then write 2 (category) with the version the first write returned.
// Every interleaving of the 6 events, S1 optionally cut short (navigation boundary: after the read, or after its first write), three start rows. The client rules are
// the real ones: stop at the first rejected write; chain the returned version. Checks run on the event log and the final row.
import {sql} from "./pgc16.mjs";import pg from "/tmp/p11/node/node_modules/pg/lib/index.js";
const DB=process.env.DB||"t15a",EXPECT_FAIL=!!process.env.EXPECT_FAIL;const UID="u1";
const pool=new pg.Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:DB,max:2});
const hasV=(await sql(DB,"select count(*)::int c from information_schema.columns where table_name='profiles' and column_name='profession_row_version'"))[0].c===1;
const W={a1:{job_title:"Photographer"},a2:{profession_category:"photo",profession_category_manual:false,profession_category_stale:false,profession_category_title:"photographer"},
 b1:{job_title:"Accountant"},b2:{profession_category:"music",profession_category_manual:true,profession_category_stale:false}};
async function upd(o,exp,nonce){const ob={...o};if(hasV){ob.profession_expected_version=exp;ob.profession_save_nonce=nonce}const ks=Object.keys(ob);const ret=hasV?"profession_row_version v,profession_save_nonce nn":"1 v,null nn";const c=await pool.connect();try{await c.query("begin");await c.query("set local role authenticated");
  const r=await c.query(`update public.profiles set ${ks.map((k,i)=>`${k}=$${i+2}`).join(",")} where id=$1 returning ${ret}`,[UID,...ks.map(k=>ob[k])]);await c.query("commit");return r.rows[0]}catch(e){await c.query("rollback");throw e}finally{c.release()}}
const rd=async()=>hasV?Number((await sql(DB,"select coalesce(profession_row_version,0) v from public.profiles where id=$1",[UID]))[0].v):0;
function* inter(){function*g(i,j,cur){if(i===3&&j===3){yield cur;return}if(i<3)yield*g(i+1,j,[...cur,"A"+(i)]);if(j<3)yield*g(i,j+1,[...cur,"B"+(j)])}yield*g(0,0,[])}
let n=0,bad=0,newerPartial=0,concurrentFirst=0;const bump=(k)=>{};
for(const cut of[0,1,2]){for(const order of inter()){for(const start of[["Electrician","home",false],[null,null,false],["Photographer","photo",false]]){
  // S1 steps A0=read A1=write1 A2=write2 ; S2 steps B0=read B1=write1 B2=write2. cut: S1 performs steps with index<=cut only (0: read only, 1: read+write1, 2: all)
  await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,bio,profession_category,profession_category_manual) values($1,$2,'x',$3,$4)",[UID,start[0],start[1],start[2]]);
  const st={A:{v:null,dead:false,acc:[]},B:{v:null,dead:false,acc:[]}};const log=[];let seq=0;const lastAcc=[];
  for(const ev of order){const s=ev[0],i=+ev[1];if(s==="A"&&i>cut)continue;const S=st[s];
    if(i===0){S.v=await rd();S.readAt=seq;log.push({s,i,ev:"read",v:S.v});seq++;continue}
    if(S.dead||S.v===null)continue;const w=W[(s==="A"?"a":"b")+i];const nonce=s+i;const r=await upd(w,S.v,nonce);const ok=hasV?r.nn===nonce:true;
    log.push({s,i,ev:ok?"accepted":"rejected",exp:S.v,now:r.v});if(ok){S.v=hasV?Number(r.v):S.v;S.acc.push(i);lastAcc.push({s,i,at:seq})}else S.dead=true;seq++}
  const fin=(await sql(DB,"select job_title t,profession_category c,profession_category_manual m from public.profiles where id=$1",[UID]))[0];n++;
  const viol=[];
  // C2: a rejected write implies a FOREIGN accepted write after this save's last accepted write (or after its read)
  for(const e of log){if(e.ev!=="rejected")continue;const since=log.slice(0,log.indexOf(e));const mine=since.filter(x=>x.s===e.s&&(x.ev==="read"||x.ev==="accepted"));const from=since.lastIndexOf(mine[mine.length-1]);if(!since.slice(from+1).some(x=>x.s!==e.s&&x.ev==="accepted"))viol.push("self-rejected "+e.s+e.i)}
  // C1: stale writes never land: an accepted write must have no foreign accepted write between its save's read/previous write and itself
  for(const e of log){if(e.ev!=="accepted")continue;const since=log.slice(0,log.indexOf(e));const mine=since.filter(x=>x.s===e.s&&(x.ev==="read"||x.ev==="accepted"));const from=since.lastIndexOf(mine[mine.length-1]);if(since.slice(from+1).some(x=>x.s!==e.s&&x.ev==="accepted"))viol.push("stale accepted "+e.s+e.i)}
  // C3: no mixed result. S2 title with S1 category, or S1 title with S2 category (the latter only as the newer save's navigation-boundary partial)
  const t2=fin.t==="Accountant",t1=fin.t==="Photographer",c2=fin.c==="music"&&fin.m===true,c1=fin.c==="photo"&&fin.m===false;
  if(t2&&c1)viol.push("S2 title with S1 category");
  if(t1&&c2){const a1=log.find(x=>x.s==="A"&&x.i===1&&x.ev==="accepted"),b2=log.find(x=>x.s==="B"&&x.i===2&&x.ev==="accepted");const a0=log.find(x=>x.s==="A"&&x.ev==="read");if(a1&&b2&&log.indexOf(a0)>log.indexOf(b2))newerPartial++;else viol.push("S1 title with S2 category although S1 read before S2 finished")}
  // C4 (Max): S1 read first, S2 then writes both and completes, S1's first write comes AFTER S2's second write -> it must be rejected and S2's result stand
  const ia0=log.findIndex(x=>x.s==="A"&&x.ev==="read"),ib2=log.findIndex(x=>x.s==="B"&&x.i===2&&x.ev==="accepted"),ia1=log.findIndex(x=>x.s==="A"&&x.i===1&&(x.ev==="accepted"||x.ev==="rejected"));
  if(ia0>=0&&ib2>ia0&&ia1>ib2){const e=log[ia1];if(e.ev==="accepted")viol.push("MAX: held older first write landed after newer save");if(!(t2&&c2))viol.push("MAX: newer save result lost "+JSON.stringify(fin))}
  if(viol.length){bad++;if(!EXPECT_FAIL||bad<3)console.log("VIOLATION",cut,order.join(","),JSON.stringify(start),viol.join("; "),JSON.stringify(fin))}
  const bothRead=log.filter(x=>x.ev==="read").length===2&&log.findIndex(x=>x.ev!=="read")>1;if(bothRead)concurrentFirst++}}}
console.log(`MODEL ${DB}: ${n} orderings (${concurrentFirst} where both saves read the same version first), ${bad} violations, ${newerPartial} newer-partial states (allowed)`);await pool.end();process.exit(EXPECT_FAIL?(bad?0:1):(bad?1:0));
