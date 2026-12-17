-- Journal of visibility/delete transitions. Service-role only (RLS on, no policies). Idempotent.
create table if not exists public.media_visibility_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  post_id uuid not null,
  target text not null check (target in ('public','private','delete')),
  names jsonb not null default '[]'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  state text not null default 'pending',
  attempts int not null default 0,
  last_error text,
  visibility text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.media_visibility_journal enable row level security;
create index if not exists media_visibility_journal_open on public.media_visibility_journal (user_id) where state in ('pending','retiring','rollback_pending','failed');
-- Reconciliation of rows hidden BEFORE private storage existed: seed one pending job per hidden post that still has a public object.
-- The owner's next profile load (action "reconcile") moves the objects and verifies the old public URL is dead.
insert into public.media_visibility_journal (user_id, post_id, target, names, state, visibility)
select p.user_id, p.id, 'private',
  (select coalesce(jsonb_agg(distinct o.name), '[]'::jsonb) from storage.objects o
     where o.bucket_id='media' and (p.media_url like '%/'||o.name or p.thumbnail_url like '%/'||o.name)),
  'pending', p.visibility
from public.media_posts p
where p.visibility <> 'public'
  and exists (select 1 from storage.objects o where o.bucket_id='media' and (p.media_url like '%/'||o.name or p.thumbnail_url like '%/'||o.name))
  and not exists (select 1 from public.media_visibility_journal j where j.post_id=p.id and j.state in ('pending','retiring','rollback_pending','failed'));
