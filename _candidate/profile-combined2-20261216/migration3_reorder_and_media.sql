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
