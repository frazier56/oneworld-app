-- onboarding v6: database-level guard so one member upload can never create two parent posts.
-- FILE ONLY. Not applied. Needs Lee's plain yes first.
-- Safe to re-run. If duplicates already exist it does nothing and says so.
do $$
begin
  if exists (
    select 1 from public.media_posts
    where source = 'upload' and source_import_method = 'member_upload'
    group by user_id, media_url having count(*) > 1
  ) then
    raise notice 'media_posts_member_upload_unique skipped: duplicate member uploads exist; clean them first';
  else
    create unique index if not exists media_posts_member_upload_unique
      on public.media_posts (user_id, media_url)
      where source = 'upload' and source_import_method = 'member_upload';
  end if;
end $$;
