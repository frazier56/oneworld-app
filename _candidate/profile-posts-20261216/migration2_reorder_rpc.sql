-- PROFILE POSTS part 2: one-call, owner-only reorder. SECURITY INVOKER so RLS and the user_id check both apply.
create or replace function public.reorder_media_posts(p_ids uuid[])
 returns integer language sql security invoker set search_path to 'public' as $$
  with u as (
    update public.media_posts m set sort_order = t.ord::int - 1
    from unnest(p_ids) with ordinality as t(id, ord)
    where m.id = t.id and m.user_id = auth.uid()
    returning 1)
  select count(*)::int from u $$;
revoke all on function public.reorder_media_posts(uuid[]) from public, anon;
grant execute on function public.reorder_media_posts(uuid[]) to authenticated;
