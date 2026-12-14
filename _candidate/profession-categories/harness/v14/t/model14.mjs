// Order permutations on a REAL Postgres: two saves S1 (older token) and S2 (newer token); every interleaving of their writes incl. the
// navigation boundary (S1 may stop after its first write). Invariant: the newer save's title, category and manual flag always win.
import {sql} from "./pgc14.mjs";import pg from "/tmp/p11/node/node_modules/pg/lib/index.js";
const DB=process.env.DB||"t12",EXPECT_FAIL=!!process.env.EXPECT_FAIL;const UID="u1",T1=1797265000000000n,T2=T1+7n;
const hasTok=(await sql(DB,"select count(*)::int c from information_schema.columns where table_name='profiles' and column_name='profession_save_token'"))[0].c===1;
const W={a1:{job_title:"Photographer",tok:T1},a2:{profession_category:"photo",profession_category_manual:false,profession_category_stale:false,profession_category_title:"photographer",tok:T1},
 b1:{job_title:"Accountant",tok:T2},b2:{profession_category:"music",profession_category_manual:true,profession_category_stale:false,tok:T2}};
function* perms(){const seqs=[["a1"],["a1","a2"]];for(const s1 of seqs){const m=s1.length,k=2;function*g(i,j,cur){if(i===m&&j===k){yield cur;return}if(i<m)yield*g(i+1,j,[...cur,s1[i]]);if(j<k)yield*g(i,j+1,[...cur,["b1","b2"][j]])}yield*g(0,0,[])}}
const pool=new pg.Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:DB,max:2});
async function exec(w){const o={...W[w]};const tok=o.tok;delete o.tok;if(hasTok)o.profession_save_token=tok.toString();const ks=Object.keys(o);const c=await pool.connect();try{await c.query("begin");await c.query("set local role authenticated");await c.query(`update public.profiles set ${ks.map((k,i)=>`${k}=$${i+2}`).join(",")} where id=$1`,[UID,...ks.map(k=>o[k])]);await c.query("commit")}catch(e){await c.query("rollback");throw e}finally{c.release()}}
let n=0,bad=0;
for(const order of perms()){for(const start of[["Electrician","home",false],[null,null,false],["Photographer","photo",false]]){await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,bio,profession_category,profession_category_manual) values($1,$2,'x',$3,$4)",[UID,start[0],start[1],start[2]]);
  for(const w of order)await exec(w);const r=(await sql(DB,"select job_title t,profession_category c,profession_category_manual m from public.profiles where id=$1",[UID]))[0];n++;
  if(!(r.t==="Accountant"&&r.c==="music"&&r.m===true)){bad++;if(!EXPECT_FAIL||bad<3)console.log("VIOLATION",order.join(","),JSON.stringify(start),JSON.stringify(r))}}}
// tie and tokenless rules
if(hasTok){await sql(DB,"delete from public.profiles where id=$1",[UID]);await sql(DB,"insert into public.profiles(id,job_title,bio) values($1,'x','x')",[UID]);await exec("b1");await exec("b1");await sql(DB,"update public.profiles set job_title='Legacy' where id=$1",[UID]);
  const r=(await sql(DB,"select job_title t,profession_save_token::text k from public.profiles where id=$1",[UID]))[0];n++;if(!(r.t==="Legacy"&&r.k===T2.toString())){bad++;console.log("VIOLATION tie/tokenless",r)}}
console.log(`MODEL ${DB}: ${n} orderings, ${bad} violations`);await pool.end();process.exit(EXPECT_FAIL?(bad?0:1):(bad?1:0));
