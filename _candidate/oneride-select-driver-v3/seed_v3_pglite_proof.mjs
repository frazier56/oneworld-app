import {PGlite} from '@electric-sql/pglite'; import fs from 'fs';
const V=process.argv[2]; const f=V==='v2'?'/tmp/v3/_candidate/oneride-select-driver-v2/20261215_seed_new_member_scores_v2.sql':'/tmp/v3/_candidate/oneride-select-driver-v3/20261215_seed_new_member_scores_v3.sql';
const db=new PGlite();
await db.exec(`
create role anon; create role authenticated;
create schema cron; create function cron.schedule(a text,b text,c text) returns int language sql as $$select 1$$;
create table onescore_config(key text primary key,value text);
create table profiles(id uuid primary key,is_sample boolean default false,onboarding_completed_at timestamptz,score_v9_snapshot numeric,score_v9_snapshot_at timestamptz);
create table public_scores(user_id uuid primary key,score numeric,tier text,app text,updated_at timestamptz);
create table fake(id uuid primary key,s numeric);
create function compute_score_v10(u uuid) returns jsonb language sql as $$select jsonb_build_object('score',(select s from fake where id=u))$$;
create function compute_badge_tier(u uuid) returns text language sql as $$select 'tier-x'$$;
insert into onescore_config values('v10_live','true');
`);
const id=n=>`00000000-0000-4000-8000-00000000000${n}`;
await db.exec(`
insert into profiles(id,is_sample,onboarding_completed_at,score_v9_snapshot) values
 ('${id(1)}',false,now(),null),   -- A new member, computes 59.4
 ('${id(2)}',true,now(),null),    -- B sample
 ('${id(3)}',false,now(),64.0),   -- C stored snapshot 64.0, public row says 31.0
 ('${id(4)}',false,now(),null),   -- D no snapshot, public row 31.0, would compute 42.0
 ('${id(5)}',false,now(),null),   -- E computes 0
 ('${id(6)}',false,now(),64.0);   -- F stored snapshot 64.0, no public row (used for gate-off test)
insert into fake values('${id(1)}',59.4),('${id(2)}',50),('${id(4)}',42.0),('${id(5)}',0),('${id(3)}',70);
insert into public_scores values('${id(3)}',31.0,'old','onescore',now()),('${id(4)}',31.0,'old','onescore',now());
`);
const sql=fs.readFileSync(f,'utf8').replace(/select public.seed_missing_score_snapshots\(\);/,'');
await db.exec(sql);
const res={}; const ok=(k,c,i='')=>{res[k]=c;console.log((c?'PASS ':'FAIL ')+k+' '+i)};
// gate OFF first: nothing may be read or published on any path
await db.exec(`update onescore_config set value='false' where key='v10_live'; delete from public_scores where user_id='${id(6)}';`);
await db.query(`select public.seed_score_snapshot('${id(6)}')`); await db.query(`select public.seed_missing_score_snapshots()`);
let q=await db.query(`select (select count(*) from public_scores where user_id='${id(6)}')::int pub, (select score from public_scores where user_id='${id(3)}') c, (select score_v9_snapshot from profiles where id='${id(1)}') a`);
ok('gate off: existing-snapshot member not published',q.rows[0].pub===0,JSON.stringify(q.rows[0]));
ok('gate off: no public row rewritten, new member not seeded',Number(q.rows[0].c)===31&&q.rows[0].a===null);
await db.exec(`update onescore_config set value='true' where key='v10_live'`);
const n=(await db.query(`select public.seed_missing_score_snapshots() n`)).rows[0].n;
q=await db.query(`select id, score_v9_snapshot snap, (select score from public_scores s where s.user_id=p.id) pub from profiles p order by id`);
const m=Object.fromEntries(q.rows.map(r=>[r.id.slice(-1),r]));
console.log(JSON.stringify(q.rows.map(r=>[r.id.slice(-1),r.snap,r.pub])), 'backfill n=',n);
ok('new member seeded from live path (59.4) and published equal',Number(m[1].snap)===59.4&&Number(m[1].pub)===59.4);
ok('sample profile skipped',m[2].snap===null&&m[2].pub===null);
ok('stored 64.0 snapshot wins: public row updated from 31.0 to 64.0',Number(m[3].snap)===64&&Number(m[3].pub)===64);
ok('no snapshot + public 31.0: adopts 31.0, never stores fresh 42.0',Number(m[4].snap)===31&&Number(m[4].pub)===31);
ok('computed zero stays null (New)',m[5].snap===null&&m[5].pub===null);
ok('stored snapshot with no public row gets published equal',Number(m[6].snap)===64&&Number(m[6].pub)===64);
q=await db.query(`select count(*)::int c from profiles p join public_scores s on s.user_id=p.id where s.score is distinct from p.score_v9_snapshot`);
ok('no store disagrees with the other',q.rows[0].c===0,q.rows[0].c);
// exception path: scorer breaks, onboarding completion must still succeed
await db.exec(`create or replace function compute_score_v10(u uuid) returns jsonb language plpgsql as $$begin raise exception 'boom';end$$; insert into profiles(id,onboarding_completed_at) values('${id(7)}',null);`);
let threw=false; try{await db.exec(`update profiles set onboarding_completed_at=now() where id='${id(7)}'`)}catch(e){threw=true}
q=await db.query(`select onboarding_completed_at is not null done, score_v9_snapshot s from profiles where id='${id(7)}'`);
ok('scorer exception: onboarding still completes, score stays null',!threw&&q.rows[0].done&&q.rows[0].s===null);
const bad=Object.values(res).filter(x=>!x).length; console.log('TOTAL',Object.values(res).length-bad,'/',Object.values(res).length); process.exit(bad?1:0);
