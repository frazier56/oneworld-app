-- CANDIDATE ONLY. NOT APPLIED. Additive. Every policy/grant line is tagged -- [RLS] for Lee and Max review.

create table if not exists public.profession_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label_en text not null,
  label_es text not null,
  sort int not null default 100
);

insert into public.profession_categories (slug,label_en,label_es,sort) values
 ('events','Events and entertainment','Eventos y entretenimiento',10),
 ('music','DJ and music','DJ y música',20),
 ('model','Model and talent','Modelo y talento',30),
 ('transport','Driver and transport','Conductor y transporte',40),
 ('cleaning','Cleaning services','Servicios de limpieza',50),
 ('security','Security services','Seguridad',60),
 ('dental','Dental and orthodontics','Odontología y ortodoncia',70),
 ('wellness','Health and wellness','Salud y bienestar',80),
 ('beauty','Beauty and personal care','Belleza y cuidado personal',90),
 ('admin','Personal assistant and admin','Asistente personal y administración',100),
 ('marketing','Marketing and creative','Mercadeo y creatividad',110),
 ('photo','Photography and video','Fotografía y video',120),
 ('realestate','Real estate and property','Inmobiliaria y propiedades',130),
 ('home','Home services and repairs','Hogar y reparaciones',140),
 ('food','Food and hospitality','Comida y hospitalidad',150),
 ('other','Other','Otro',999)
on conflict (slug) do nothing;

-- [RLS] enable row level security on the new table
alter table public.profession_categories enable row level security;
-- [RLS] read-only for everyone (list is public, non-sensitive); no insert/update/delete policy = writes only via service role
create policy "Anyone can read profession categories" on public.profession_categories
  for select to anon, authenticated using (true);
-- [RLS] explicit grants: read only; revoke writes
revoke all on public.profession_categories from anon, authenticated;
grant select on public.profession_categories to anon, authenticated;

-- Nullable canonical link on the member's profession record (profiles). Existing job_title stays as the member's own wording.
alter table public.profiles
  add column if not exists profession_category text references public.profession_categories(slug) on update cascade on delete set null;
create index if not exists profiles_profession_category_idx on public.profiles (profession_category);

-- [RLS] NO change to profiles policies. Existing "Users can update own profile" (id = auth.uid()) already covers writing the new column.
-- [GRANT] Verified read-only on prod 12 Dec 2026: authenticated holds TABLE-level UPDATE on profiles (new column inherits it) but SELECT is
--         COLUMN-level (60 cols) and sync_public_column_grants() does not cover profiles. Without the grant below the editor's
--         select("profession_category") fails and the saved category never shows. Own-row reads only (existing select policies apply).
--         Explicit, authenticated only; anon gets nothing (the public directory is untouched).
grant select (profession_category), update (profession_category) on public.profiles to authenticated;  -- [RLS/grant line, needs approval]
-- [FLAG] public_profiles view is NOT altered here. To show category in directory/search later it needs a view recreate (separate approval).

-- Review table: REUSE public.taxonomy_suggestions (no schema change, no policy change).
-- [RLS FLAG, existing, untouched] "Anyone can insert taxonomy suggestions": INSERT to public WITH CHECK (true) -- anyone, even signed out, can write junk rows.
-- [RLS FLAG, existing, untouched] "Admin can manage taxonomy suggestions": ALL, auth.uid() = hardcoded admin uuid.
-- [RLS FLAG, existing, untouched] "Service role can manage taxonomy suggestions": ALL, auth.role() = 'service_role'.
-- The edge function writes with the service role, so the public-insert policy is not needed by this feature. Recommend (separate approval) dropping it.
