-- Move any files back to the public bucket BEFORE dropping (call media-visibility with visibility public for every hidden post), then:
drop policy if exists "Owner reads own private media" on storage.objects;
-- delete from storage.buckets where id='media-private';  -- only when the bucket is empty
