create or replace function public.media_delete_post_tx(p_post uuid, p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not exists (select 1 from public.media_posts where id = p_post and user_id = p_user) then return false; end if;
  delete from public.media_post_items where post_id = p_post;
  delete from public.media_posts where id = p_post and user_id = p_user;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'media_delete_post_tx: parent not deleted'; end if;
  return true;
end $$;
revoke all on function public.media_delete_post_tx(uuid, uuid) from public, anon, authenticated;
grant execute on function public.media_delete_post_tx(uuid, uuid) to service_role;
