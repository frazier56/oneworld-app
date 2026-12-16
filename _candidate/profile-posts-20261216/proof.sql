-- PROFILE POSTS (16 Dec 2026): visibility + sort_order on media_posts, and close the public read.
begin;

alter table public.media_posts
  add column if not exists visibility text not null default 'public',
  add column if not exists sort_order integer;
alter table public.media_posts drop constraint if exists media_posts_visibility_chk;
alter table public.media_posts add constraint media_posts_visibility_chk check (visibility in ('public','private','archived'));
create index if not exists media_posts_user_sort_idx on public.media_posts (user_id, sort_order nulls first, created_at desc);

-- Public (signed-out and other members) may read only public rows. Owner policy "Users can read own media" and admin policy already exist.
drop policy if exists "Public can read all media" on public.media_posts;
create policy "Public can read public media" on public.media_posts for select using (visibility = 'public');

-- Items follow their post.
drop policy if exists "Anyone can view media post items" on public.media_post_items;
create policy "View items of visible posts" on public.media_post_items for select
  using (exists (select 1 from public.media_posts p where p.id = media_post_items.post_id and (p.visibility = 'public' or p.user_id = auth.uid())));

-- Security-definer readers must also hide non-public rows.
create or replace function public.world_feed_posts(p_limit integer default 24)
 returns setof media_posts language sql stable security definer set search_path to 'public' as $function$
  with base as (
    select m.id,
           case when m.music is null and public.media_post_is_sample(m.user_id, m.caption) then 1 else 0 end as tier,
           row_number() over (partition by m.user_id order by m.created_at desc, m.id) as rn
    from public.media_posts m
    where m.moderation_status = 'visible' and m.visibility = 'public' and m.identity is not null and m.source = 'upload'
  )
  select m.* from public.media_posts m join base b on b.id = m.id
  order by b.tier, (b.rn > 1), m.created_at desc, m.id
  limit greatest(1, least(coalesce(p_limit, 24), 200))
$function$;
create or replace function public.resolve_share_code(p_code text)
 returns text language plpgsql security definer set search_path to 'public' as $function$
declare l public.share_links; path text;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9]{7}$' then return null; end if;
  select * into l from public.share_links where code = p_code;
  if not found then return null; end if;
  if l.kind = 'link' then path := l.target_path;
  elsif l.kind = 'rental' then select '/rentals/r/' || id into path from public.rental_properties where id = l.entity_id and status = 'published' and is_public and coalesce(allow_public_share, true);
  elsif l.kind = 'sale' then select '/sales/s/' || id into path from public.sale_properties where id = l.entity_id and status in ('published','under_offer') and is_public and coalesce(allow_public_share, true);
  elsif l.kind = 'event' then select '/events/e/' || id into path from public.events where id = l.entity_id and status = 'published' and visibility = 'public';
  elsif l.kind = 'profile' then select '/' || (case when l.app = 'jobs' then 'jobs' else 'social' end) || '/p/' || id into path from public.profiles where id = l.entity_id and coalesce(is_public, false);
  elsif l.kind = 'job' then select '/jobs/j/' || id into path from public.jobs where id = l.entity_id and status in ('live','published') and direct_recipient_id is null;
  elsif l.kind = 'post' then select '/social/p/' || user_id into path from public.media_posts where id = l.entity_id and coalesce(moderation_status, 'visible') = 'visible' and visibility = 'public';
  end if;
  if path is not null then update public.share_links set opens = opens + 1 where code = p_code; end if;
  return path;
end $function$;
create or replace function public.share_code(p_kind text, p_id uuid, p_app text default null::text)
 returns text language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare ok boolean := false; c text; alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; i int;
begin
  if p_kind = 'rental' then select true into ok from public.rental_properties where id = p_id and status = 'published' and is_public and coalesce(allow_public_share, true);
  elsif p_kind = 'sale' then select true into ok from public.sale_properties where id = p_id and status in ('published','under_offer') and is_public and coalesce(allow_public_share, true);
  elsif p_kind = 'event' then select true into ok from public.events where id = p_id and status = 'published' and visibility = 'public';
  elsif p_kind = 'profile' then select true into ok from public.profiles where id = p_id and coalesce(is_public, false);
  elsif p_kind = 'job' then select true into ok from public.jobs where id = p_id and status in ('live','published') and direct_recipient_id is null;
  elsif p_kind = 'post' then select true into ok from public.media_posts where id = p_id and coalesce(moderation_status, 'visible') = 'visible' and visibility = 'public';
  else raise exception 'share_code: unknown kind %', p_kind using errcode = '22023'; end if;
  if not coalesce(ok, false) then raise exception 'share_code: not public' using errcode = '42501'; end if;
  select code into c from public.share_links where kind = p_kind and entity_id = p_id and app is not distinct from p_app;
  if c is not null then return c; end if;
  for attempt in 1..8 loop
    c := '';
    for i in 1..7 loop c := c || substr(alphabet, 1 + (get_byte(gen_random_bytes(1), 0) % length(alphabet)), 1); end loop;
    begin
      insert into public.share_links(code, kind, entity_id, app, created_by) values (c, p_kind, p_id, p_app, auth.uid());
      return c;
    exception when unique_violation then
      select code into c from public.share_links where kind = p_kind and entity_id = p_id and app is not distinct from p_app;
      if c is not null then return c; end if;
    end;
  end loop;
  raise exception 'share_code: could not mint a code' using errcode = '40001';
end $function$;

do $do$
declare u uuid; o uuid; ids uuid[]; r jsonb := '{}'; n int;
begin
  select user_id into u from public.media_posts where moderation_status='visible' group by user_id having count(*)>=3 order by count(*) desc limit 1;
  select id into o from public.profiles where id<>u limit 1;
  select array_agg(id) into ids from (select id from public.media_posts where user_id=u order by created_at limit 2) x;
  update public.media_posts set visibility='archived' where id=ids[1];
  update public.media_posts set visibility='private' where id=ids[2];
  r := r || jsonb_build_object('total_for_user',(select count(*) from public.media_posts where user_id=u));
  set local role anon;
  select count(*) into n from public.media_posts where user_id=u; r := r || jsonb_build_object('anon_sees',n);
  select count(*) into n from public.media_posts where id=any(ids); r := r || jsonb_build_object('anon_sees_hidden',n);
  select count(*) into n from public.media_post_items where post_id=any(ids); r := r || jsonb_build_object('anon_items_hidden',n);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub',o,'role','authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.media_posts where user_id=u; r := r || jsonb_build_object('member_sees',n);
  select count(*) into n from public.media_posts where id=any(ids); r := r || jsonb_build_object('member_sees_hidden',n);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.media_posts where user_id=u; r := r || jsonb_build_object('owner_sees',n);
  select count(*) into n from public.media_posts where id=any(ids); r := r || jsonb_build_object('owner_sees_hidden',n);
  update public.media_posts set sort_order=5 where id=ids[1]; get diagnostics n=row_count; r := r || jsonb_build_object('owner_update_rows',n);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub',o,'role','authenticated')::text, true);
  set local role authenticated;
  update public.media_posts set visibility='public' where id=ids[1]; get diagnostics n=row_count; r := r || jsonb_build_object('member_update_rows',n);
  reset role;
  select count(*) into n from public.world_feed_posts(200) where id=any(ids); r := r || jsonb_build_object('feed_hidden',n);
  raise exception 'PROOF %', r::text;
end $do$;
