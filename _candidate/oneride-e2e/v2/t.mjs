import {PGlite} from '@electric-sql/pglite';
import fs from 'fs';
const D='/tmp/relob/_candidate/oneride-e2e/';
async function run(file){
  const db=new PGlite(); const out=[];
  await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
   create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
   create table public.ride_requests(id uuid primary key, rider_id uuid, booked_driver_id uuid, status text, payment_status text, currency text, paid_amount numeric, agreed_amount numeric);
   insert into public.ride_requests values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000c','completed','paid','USD',18,18);
   insert into public.ride_requests values ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000c','completed','paid','COP',18000,18000);
   set app.uid='00000000-0000-0000-0000-00000000000b';`);
  await db.exec(fs.readFileSync(D+file,'utf8'));
  const A1='00000000-0000-0000-0000-0000000000a1', A2='00000000-0000-0000-0000-0000000000a2';
  async function t(name,sql){ try{ const r=await db.query(sql); out.push([name,'ok',JSON.stringify(r.rows[0]).slice(0,160)]);}catch(e){ out.push([name,'ERR',e.message.slice(0,70)]);} }
  await t('USD 5.001 (want ERR)',`select public.ride_tip_create('${A1}',5.001)`);
  await t('COP 2500.5 (want ERR)',`select public.ride_tip_create('${A2}',2500.5)`);
  await t('USD 5.25 ok',`select public.ride_tip_create('${A1}',5.25)`);
  await db.exec(`update public.ride_tips set payment_ref='old-ref', payment_rail='wompi' where ride_id='${A1}'`);
  await t('USD change to 10 after failed pay -> new attempt',`select public.ride_tip_create('${A1}',10)`);
  await t('row after change',`select attempt, payment_ref, payment_rail, status, amount from public.ride_tips where ride_id='${A1}'`);
  await t('stale-attempt paid (want false)',`select public.ride_tip_mark_paid((select id from public.ride_tips where ride_id='${A1}'),(select id::text||'-1' from public.ride_tips where ride_id='${A1}'),'card',10,'USD')`);
  await t('wrong amount paid (want false)',`select public.ride_tip_mark_paid((select id from public.ride_tips where ride_id='${A1}'),(select id::text||'-'||attempt::text from public.ride_tips where ride_id='${A1}'),'card',5.25,'USD')`);
  await t('current attempt paid (want true)',`select public.ride_tip_mark_paid((select id from public.ride_tips where ride_id='${A1}'),(select id::text||'-'||attempt::text from public.ride_tips where ride_id='${A1}'),'card',10,'USD')`);
  await t('tip after paid (want ERR)',`select public.ride_tip_create('${A1}',5)`);
  return out;
}
for (const f of ['migration_oneride_tips_v1.sql','migration_oneride_tips_v2.sql']){ console.log('==',f); for (const l of await run(f)) console.log(l.join(' | ')); }
