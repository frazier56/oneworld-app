const {PGlite}=require('@electric-sql/pglite');const fs=require('fs');
const mig=fs.readFileSync('/tmp/pc3/_candidate/profile-combined3-20261217/migration3_reorder_and_media.sql','utf8');
const OWN='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c', OTH='11111111-1111-4111-8111-111111111111';
const res=[];const ok=(n,c,d)=>{res.push([c?'PASS':'FAIL',n,d===undefined?'':JSON.stringify(d)]);};
(async()=>{
const db=new PGlite();
await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid $$;
create table storage.objects(id serial primary key,bucket_id text,name text);
create function storage.foldername(n text) returns text[] language sql immutable as $$ select string_to_array(n,'/') $$;
alter table storage.objects enable row level security;
create policy "Public read access on media" on storage.objects for select using (bucket_id='media');
create table public.media_posts(id uuid primary key default gen_random_uuid(),user_id uuid,media_url text,thumbnail_url text,visibility text default 'public',sort_order int,created_at timestamptz default now());
create table public.media_post_items(id serial primary key,post_id uuid,media_url text,thumbnail_url text);
grant usage on schema public,auth,storage to anon,authenticated;
grant select on all tables in schema storage to anon,authenticated;
grant select,update on public.media_posts to authenticated; grant select on public.media_posts,public.media_post_items to anon,authenticated;
grant execute on function auth.uid(), storage.foldername(text) to anon,authenticated;
`);
await db.exec(mig);
const B='https://x.supabase.co/storage/v1/object/public/media/';
const P=(i,url,thumb,vis)=>db.query('insert into public.media_posts(id,user_id,media_url,thumbnail_url,visibility) values($1,$2,$3,$4,$5)',[i,OWN,url,thumb,vis]);
const ids={clean:'a0000000-0000-4000-8000-000000000001',q:'a0000000-0000-4000-8000-000000000002',frag:'a0000000-0000-4000-8000-000000000003',pub:'a0000000-0000-4000-8000-000000000004',arch:'a0000000-0000-4000-8000-000000000005',thq:'a0000000-0000-4000-8000-000000000006'};
await P(ids.clean,B+OWN+'/social/clean.webp',B+OWN+'/social/clean_t.webp','private');
await P(ids.q,B+OWN+'/social/q.webp?t=1797460017568&x=y',null,'private');
await P(ids.frag,B+OWN+'/social/frag.webp#frag',null,'archived');
await P(ids.pub,B+OWN+'/social/pub.webp?t=5',B+OWN+'/social/pub_t.webp?t=5','public');
await P(ids.arch,B+OWN+'/social/multi_cover.webp',null,'archived');
await P(ids.thq,B+OWN+'/social/thq.webp',B+OWN+'/social/thq_t.webp?v=2','private');
await db.query("insert into public.media_post_items(post_id,media_url,thumbnail_url) values($1,$2,$3)",[ids.arch,B+OWN+'/social/item1.webp?t=9',B+OWN+'/social/item1_t.webp?t=9']);
await db.query("insert into public.media_post_items(post_id,media_url,thumbnail_url) values($1,$2,$3)",[ids.pub,B+OWN+'/social/pubitem.webp?t=9',null]);
const names=['clean.webp','clean_t.webp','q.webp','frag.webp','pub.webp','pub_t.webp','multi_cover.webp','thq.webp','thq_t.webp','item1.webp','item1_t.webp','pubitem.webp','unreferenced.webp'].map(n=>OWN+'/social/'+n);
for(const n of names) await db.query("insert into storage.objects(bucket_id,name) values('media',$1)",[n]);
const nonpub=['clean.webp','clean_t.webp','q.webp','frag.webp','multi_cover.webp','thq.webp','thq_t.webp','item1.webp','item1_t.webp'];
const pubn=['pub.webp','pub_t.webp','pubitem.webp','unreferenced.webp'];
async function as(role,sub,fn,commit){await db.exec('begin');await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(sub?{role,sub}:{role})]);try{return await fn()}finally{await db.exec(commit?'commit':'rollback')}}
const seen=async(role,sub)=>as(role,sub,async()=>new Set((await db.query("select name from storage.objects where bucket_id='media'")).rows.map(r=>r.name.split('/').pop())));
const anon=await seen('anon'),oth=await seen('authenticated',OTH),own=await seen('authenticated',OWN);
for(const n of nonpub){ok('anon cannot list '+n,!anon.has(n));ok('other member cannot list '+n,!oth.has(n));ok('owner lists '+n,own.has(n));}
for(const n of pubn){ok('anon lists public '+n,anon.has(n));ok('other lists public '+n,oth.has(n));}
// helper unit
const h=async(u)=> (await db.query('select public.media_url_object_name($1) as n',[u])).rows[0].n;
ok('strip query',await h(B+'a/b.webp?t=1')==='a/b.webp',await h(B+'a/b.webp?t=1'));
ok('strip fragment',await h(B+'a/b.webp#f')==='a/b.webp');
ok('strip both',await h(B+'a/b.webp?t=1#f')==='a/b.webp');
ok('null stays null',await h(null)===null);
// reorder: 8 posts for owner with sort_order, partial list
await db.exec("delete from public.media_posts"); 
for(let i=0;i<8;i++) await db.query("insert into public.media_posts(id,user_id,sort_order,created_at) values($1,$2,$3,now()-($3::int*interval '1 minute'))",[`b0000000-0000-4000-8000-00000000000${i}`,OWN,i]);
await db.query("insert into public.media_posts(id,user_id,sort_order) values('c0000000-0000-4000-8000-000000000001',$1,0)",[OTH]);
const ranked=['b0000000-0000-4000-8000-000000000006','b0000000-0000-4000-8000-000000000005'];
const ret=await as('authenticated',OWN,async()=>(await db.query('select public.reorder_media_posts($1::uuid[]) as r',[ranked])).rows[0].r,true);
ok('reorder returns 2',ret===2,ret);
const rows=(await db.query("select id,sort_order from public.media_posts where user_id=$1 order by sort_order",[OWN])).rows;
ok('8 distinct ranks 0..7',rows.length===8&&rows.every((r,i)=>r.sort_order===i),rows.map(r=>r.sort_order));
ok('ranked first, in sent order',rows[0].id===ranked[0]&&rows[1].id===ranked[1]);
ok('omitted keep prior order after',rows.slice(2).map(r=>r.id.slice(-1)).join('')==='012347',rows.slice(2).map(r=>r.id.slice(-1)).join(''));
const r2=await as('authenticated',OTH,async()=>(await db.query('select public.reorder_media_posts($1::uuid[]) as r',[ranked])).rows[0].r);
ok('other member cannot reorder owner posts',r2===0,r2);
const oth2=(await db.query("select sort_order from public.media_posts where user_id=$1",[OTH])).rows[0].sort_order;ok('other member row untouched',oth2===0);
const f=res.filter(r=>r[0]==='FAIL');console.log(res.map(r=>r.join(' ')).join('\n'));console.log('TOTAL',res.length,'FAIL',f.length);
process.exit(f.length?1:0);})().catch(e=>{console.error('ERR',e);process.exit(2)});
