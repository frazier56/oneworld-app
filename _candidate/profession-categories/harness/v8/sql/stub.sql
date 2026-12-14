do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
create table public.profiles(id text primary key, job_title text, bio text, full_name text);
grant select (id, job_title, bio, full_name) on public.profiles to authenticated; grant update on public.profiles to authenticated; grant usage on schema public to authenticated;
