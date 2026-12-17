-- rollback for profile-combined3 migration (also reverts combined2 parts)
drop policy if exists "Public read access on media" on storage.objects;
create policy "Public read access on media" on storage.objects for select using (bucket_id = 'media');
drop function if exists public.media_object_is_nonpublic(text);
drop index if exists public.media_posts_np_url_idx, public.media_posts_np_thumb_idx, public.media_post_items_url_idx, public.media_post_items_thumb_idx;
drop function if exists public.media_url_object_name(text);
create or replace function public.reorder_media_posts(p_ids uuid[])
 returns integer language sql security invoker set search_path to 'public' as $$
  with u as (update public.media_posts m set sort_order = t.ord::int - 1
    from unnest(p_ids) with ordinality as t(id, ord)
    where m.id = t.id and m.user_id = auth.uid() returning 1)
  select count(*)::int from u $$;
