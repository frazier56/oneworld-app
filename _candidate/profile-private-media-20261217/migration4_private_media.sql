-- Applied 16 Dec 2026 (Eastern) via SQL, standing yes. Rolled-back proof first.
insert into storage.buckets (id,name,public) values ('media-private','media-private',false) on conflict (id) do nothing;
do $$ begin if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Owner reads own private media') then
  create policy "Owner reads own private media" on storage.objects for select to authenticated
  using (bucket_id='media-private' and (storage.foldername(name))[1]=auth.uid()::text);
end if; end $$;
