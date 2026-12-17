-- profile-combined2 (2026-12-16): reorder keeps omitted posts below ranked ones + non-public post media not listable
-- 1) reorder_media_posts: ranked ids get 0..n-1 (deduped, caller's own posts only); ALL other posts of the caller are renumbered after them in their prior order
create or replace function public.reorder_media_posts(p_ids uuid[])
 returns integer language sql security invoker set search_path to 'public' as $$
  with ranked as (
    select t.id, (row_number() over (order by min(t.ord)) - 1)::int as rk
    from unnest(p_ids) with ordinality as t(id, ord)
    join public.media_posts m on m.id = t.id and m.user_id = auth.uid()
    group by t.id),
  cnt as (select count(*)::int c from ranked),
  rest as (
    select m.id, ((select c from cnt) + row_number() over (order by m.sort_order asc nulls first, m.created_at desc, m.id) - 1)::int as rk
    from public.media_posts m
    where m.user_id = auth.uid() and m.id not in (select id from ranked)),
  allr as (select id, rk from ranked union all select id, rk from rest),
  u as (update public.media_posts m set sort_order = a.rk from allr a
        where m.id = a.id and m.user_id = auth.uid() and m.sort_order is distinct from a.rk returning 1)
  select (select c from cnt) $$;
revoke all on function public.reorder_media_posts(uuid[]) from public, anon;
grant execute on function public.reorder_media_posts(uuid[]) to authenticated;

-- 2) media object of a non-public post: helper + indexes + storage SELECT policy
create index if not exists media_posts_np_url_idx on public.media_posts ((regexp_replace(media_url,'^.*/object/public/media/',''))) where visibility <> 'public';
create index if not exists media_posts_np_thumb_idx on public.media_posts ((regexp_replace(thumbnail_url,'^.*/object/public/media/',''))) where visibility <> 'public';
create index if not exists media_post_items_url_idx on public.media_post_items ((regexp_replace(media_url,'^.*/object/public/media/','')));
create index if not exists media_post_items_thumb_idx on public.media_post_items ((regexp_replace(thumbnail_url,'^.*/object/public/media/','')));

create or replace function public.media_object_is_nonpublic(p_name text)
 returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.media_posts p where p.visibility <> 'public'
           and (regexp_replace(p.media_url,'^.*/object/public/media/','') = p_name
             or regexp_replace(p.thumbnail_url,'^.*/object/public/media/','') = p_name))
      or exists (select 1 from public.media_post_items i join public.media_posts p on p.id = i.post_id
           where p.visibility <> 'public'
           and (regexp_replace(i.media_url,'^.*/object/public/media/','') = p_name
             or regexp_replace(i.thumbnail_url,'^.*/object/public/media/','') = p_name)) $$;
revoke all on function public.media_object_is_nonpublic(text) from public;
grant execute on function public.media_object_is_nonpublic(text) to anon, authenticated;

drop policy if exists "Public read access on media" on storage.objects;
create policy "Public read access on media" on storage.objects for select
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or not public.media_object_is_nonpublic(name)));

do $proof$
declare r jsonb := '{}'::jsonb; n int; v text; a uuid[]; mx int; dc int; priv text := 'eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c/social/1797460017568-3ul3w9.webp'; pubn text; other text := '11111111-1111-4111-8111-111111111111';
begin
  update public.media_posts set visibility='private' where id='3245f130-8e77-4006-bf96-af50d6d3f77e';
  select regexp_replace(media_url,'^.*/object/public/media/','') into pubn from public.media_posts where user_id='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c' and visibility='public' and media_url like '%/object/public/media/%' and id<>'3245f130-8e77-4006-bf96-af50d6d3f77e' limit 1;
  -- readers
  set local role anon; perform set_config('request.jwt.claims','{"role":"anon"}',true);
  select count(*) into n from storage.objects where bucket_id='media' and name=priv; r:=r||jsonb_build_object('anon_sees_private_obj',n);
  select count(*) into n from storage.objects where bucket_id='media' and name=pubn; r:=r||jsonb_build_object('anon_sees_public_obj',n);
  reset role;
  set local role authenticated; perform set_config('request.jwt.claims','{"role":"authenticated","sub":"'||other||'"}',true);
  select count(*) into n from storage.objects where bucket_id='media' and name=priv; r:=r||jsonb_build_object('othermember_sees_private_obj',n);
  select count(*) into n from storage.objects where bucket_id='media' and name=pubn; r:=r||jsonb_build_object('othermember_sees_public_obj',n);
  reset role;
  set local role authenticated; perform set_config('request.jwt.claims','{"role":"authenticated","sub":"eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c"}',true);
  select count(*) into n from storage.objects where bucket_id='media' and name=priv; r:=r||jsonb_build_object('owner_sees_private_obj',n);
  -- reorder with a capped (partial) list: two ids only
  select array_agg(id) into a from (select id from public.media_posts where user_id='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c' order by sort_order nulls first, created_at desc offset 5 limit 2) q;
  select public.reorder_media_posts(a) into n; r:=r||jsonb_build_object('reorder_ret',n);
  select count(*), count(distinct sort_order), max(sort_order) into n, dc, mx from public.media_posts where user_id='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c';
  r:=r||jsonb_build_object('total',n,'distinct_ranks',dc,'max_rank',mx);
  select string_agg(sort_order::text,',' order by sort_order) into v from public.media_posts where id = any(a);
  r:=r||jsonb_build_object('ranked_ranks',v);
  -- other member cannot reorder owner's posts
  reset role;
  set local role authenticated; perform set_config('request.jwt.claims','{"role":"authenticated","sub":"'||other||'"}',true);
  select public.reorder_media_posts(a) into n; r:=r||jsonb_build_object('othermember_reorder_ret',n);
  reset role;
  raise exception 'PROOF %', r::text;
end $proof$;