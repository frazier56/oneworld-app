-- CANDIDATE ONLY. NOT APPLIED. Additive. Run AFTER migration_profession_categories.sql (needs profiles.profession_category).
-- v9. Use this file INSTEAD of the v8 server-marker file. It is a strict superset and also safe to run on top of v8 (every statement is idempotent).
-- Why (Max, v8 holds): a member's MANUAL category choice must be persisted as intent and never inferred away.
--   1. Existing rows are backfilled once: a stored category that is not what the title infers is a member choice -> manual = true.
--   2. A category that equals the inference but was chosen explicitly is stored manual by the client (client change, same release).
--   3. A blank category is recoverable: a title change that does not touch it marks it stale, so a fresh device re-infers it.
--   4. A manual row is never stale (invariant enforced in the trigger).
-- Every policy/grant line is tagged -- [RLS] for Lee and Max review. No policy is created, changed or dropped.

alter table public.profiles
  add column if not exists profession_category_manual boolean not null default false,
  add column if not exists profession_category_stale  boolean not null default false;

-- [GRANT] same shape as the profession_category grant in the base migration: own-row reads and updates only (existing policies apply).
grant select (profession_category_manual, profession_category_stale), update (profession_category_manual, profession_category_stale)
  on public.profiles to authenticated;  -- [RLS/grant line, needs approval]

-- GENERATED from the client category table (client_snippet.js owPCats / owPCNorm) by gen_sql_infer.mjs. Do not edit by hand.
create or replace function public.profession_norm(t text) returns text language sql immutable set search_path = public as $$
  select regexp_replace(regexp_replace(translate(lower(coalesce(t, '')), 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿĀāĂăĄąĆćĈĉĊċČčĎďĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĨĩĪīĬĭĮįİĴĵĶķĹĺĻļĽľŃńŅņŇňŌōŎŏŐőŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŨũŪūŬŭŮůŰűŲųŴŵŶŷŸŹźŻżŽžƠơƯưǍǎǏǐǑǒǓǔǕǖǗǘǙǚǛǜǞǟǠǡǦǧǨǩǪǫǬǭǰǴǵǸǹǺǻȀȁȂȃȄȅȆȇȈȉȊȋȌȍȎȏȐȑȒȓȔȕȖȗȘșȚțȞȟȦȧȨȩȪȫȬȭȮȯȰȱȲȳ', 'aaaaaaceeeeiiiinooooouuuuyaaaaaaceeeeiiiinooooouuuuyyaaaaaaccccccccddeeeeeeeeeegggggggghhiiiiiiiiijjkkllllllnnnnnnoooooorrrrrrssssssssttttuuuuuuuuuuuuwwyyyzzzzzzoouuaaiioouuuuuuuuuuaaaaggkkoooojggnnaaaaaaeeeeiiiioooorrrruuuusstthhaaeeooooooooyy'), E'[\\u0300-\\u036f]', '', 'g'), E'^\\s+|\\s+$', '', 'g')
$$;
create or replace function public.profession_category_infer(t text) returns text language sql immutable set search_path = public as $$
  select k.slug from (values
    (1,'events','event planner'),
    (2,'events','wedding planner'),
    (3,'events','event host'),
    (4,'events','mc'),
    (5,'events','venue'),
    (6,'events','party organizer'),
    (7,'events','organizador de eventos'),
    (8,'events','planeador de bodas'),
    (9,'events','anfitrion'),
    (10,'events','animador'),
    (11,'events','salon de eventos'),
    (12,'events','fiestas'),
    (13,'events','events and entertainment'),
    (14,'events','eventos y entretenimiento'),
    (15,'music','dj'),
    (16,'music','musician'),
    (17,'music','singer'),
    (18,'music','band'),
    (19,'music','producer'),
    (20,'music','musico'),
    (21,'music','cantante'),
    (22,'music','banda'),
    (23,'music','productor musical'),
    (24,'music','dj and music'),
    (25,'music','dj y musica'),
    (26,'model','model'),
    (27,'model','actor'),
    (28,'model','actress'),
    (29,'model','influencer'),
    (30,'model','brand ambassador'),
    (31,'model','modelo'),
    (32,'model','actriz'),
    (33,'model','edecan'),
    (34,'model','presentador'),
    (35,'model','model and talent'),
    (36,'model','modelo y talento'),
    (37,'transport','driver'),
    (38,'transport','chauffeur'),
    (39,'transport','courier'),
    (40,'transport','delivery'),
    (41,'transport','taxi'),
    (42,'transport','conductor'),
    (43,'transport','mensajero'),
    (44,'transport','domiciliario'),
    (45,'transport','transportista'),
    (46,'transport','driver and transport'),
    (47,'transport','conductor y transporte'),
    (48,'cleaning','cleaner'),
    (49,'cleaning','housekeeper'),
    (50,'cleaning','maid'),
    (51,'cleaning','laundry'),
    (52,'cleaning','aseo'),
    (53,'cleaning','empleada domestica'),
    (54,'cleaning','limpieza'),
    (55,'cleaning','lavanderia'),
    (56,'cleaning','cleaning services'),
    (57,'cleaning','servicios de limpieza'),
    (58,'security','security guard'),
    (59,'security','bodyguard'),
    (60,'security','bouncer'),
    (61,'security','vigilante'),
    (62,'security','guardaespaldas'),
    (63,'security','escolta'),
    (64,'security','portero'),
    (65,'security','security services'),
    (66,'security','seguridad'),
    (67,'dental','dentist'),
    (68,'dental','orthodontist'),
    (69,'dental','dental hygienist'),
    (70,'dental','odontologo'),
    (71,'dental','ortodoncista'),
    (72,'dental','higienista oral'),
    (73,'dental','dental and orthodontics'),
    (74,'dental','odontologia y ortodoncia'),
    (75,'wellness','massage therapist'),
    (76,'wellness','yoga teacher'),
    (77,'wellness','personal trainer'),
    (78,'wellness','nutritionist'),
    (79,'wellness','physiotherapist'),
    (80,'wellness','masajista'),
    (81,'wellness','entrenador personal'),
    (82,'wellness','nutricionista'),
    (83,'wellness','fisioterapeuta'),
    (84,'wellness','instructor de yoga'),
    (85,'wellness','health and wellness'),
    (86,'wellness','salud y bienestar'),
    (87,'beauty','hairdresser'),
    (88,'beauty','barber'),
    (89,'beauty','makeup artist'),
    (90,'beauty','nail technician'),
    (91,'beauty','esthetician'),
    (92,'beauty','peluquero'),
    (93,'beauty','barbero'),
    (94,'beauty','maquillador'),
    (95,'beauty','manicurista'),
    (96,'beauty','estilista'),
    (97,'beauty','beauty and personal care'),
    (98,'beauty','belleza y cuidado personal'),
    (99,'admin','personal assistant'),
    (100,'admin','virtual assistant'),
    (101,'admin','secretary'),
    (102,'admin','bookkeeper'),
    (103,'admin','asistente personal'),
    (104,'admin','asistente virtual'),
    (105,'admin','secretaria'),
    (106,'admin','contador'),
    (107,'admin','personal assistant and admin'),
    (108,'admin','asistente personal y administracion'),
    (109,'marketing','marketer'),
    (110,'marketing','social media manager'),
    (111,'marketing','graphic designer'),
    (112,'marketing','copywriter'),
    (113,'marketing','community manager'),
    (114,'marketing','disenador grafico'),
    (115,'marketing','publicista'),
    (116,'marketing','mercadologo'),
    (117,'marketing','marketing and creative'),
    (118,'marketing','mercadeo y creatividad'),
    (119,'photo','photographer'),
    (120,'photo','videographer'),
    (121,'photo','video editor'),
    (122,'photo','drone pilot'),
    (123,'photo','fotografo'),
    (124,'photo','videografo'),
    (125,'photo','editor de video'),
    (126,'photo','photography and video'),
    (127,'photo','fotografia y video'),
    (128,'realestate','real estate agent'),
    (129,'realestate','property manager'),
    (130,'realestate','broker'),
    (131,'realestate','landlord'),
    (132,'realestate','agente inmobiliario'),
    (133,'realestate','corredor de propiedades'),
    (134,'realestate','arrendador'),
    (135,'realestate','real estate and property'),
    (136,'realestate','inmobiliaria y propiedades'),
    (137,'home','electrician'),
    (138,'home','plumber'),
    (139,'home','painter'),
    (140,'home','carpenter'),
    (141,'home','handyman'),
    (142,'home','gardener'),
    (143,'home','electricista'),
    (144,'home','plomero'),
    (145,'home','pintor'),
    (146,'home','carpintero'),
    (147,'home','jardinero'),
    (148,'home','tecnico'),
    (149,'home','home services and repairs'),
    (150,'home','hogar y reparaciones'),
    (151,'food','chef'),
    (152,'food','cook'),
    (153,'food','caterer'),
    (154,'food','bartender'),
    (155,'food','barista'),
    (156,'food','waiter'),
    (157,'food','cocinero'),
    (158,'food','catering'),
    (159,'food','mesero'),
    (160,'food','panadero'),
    (161,'food','repostero'),
    (162,'food','food and hospitality'),
    (163,'food','comida y hospitalidad')
  ) as k(ord, slug, term)
  where public.profession_norm(t) <> '' and k.term = public.profession_norm(t)
  order by k.ord limit 1
$$;

-- ONE-TIME BACKFILL (guarded by a column comment so a re-run never re-flags rows). Rules:
--   * category null or 'other'              -> unchanged (nothing to protect; 'other' is replaced by the classifier on Save)
--   * category = what the title infers       -> unchanged (auto; a later title change may mark it stale and re-infer it)
--   * category differs from the inference    -> manual = true  (the member picked it; e.g. Electrician + Food stays Food)
--   * rows already stale are left stale
-- Known, accepted limit: a category the member picked that happens to equal the title's inference cannot be told from an automatic one,
-- so it is treated as automatic (the member can pick it again; an explicit pick is stored manual from v9 on).
-- Only profession_category_manual is updated, so the guard trigger below (before update of job_title, profession_category) does not fire.
do $$
declare done_marker constant text := 'v9 backfilled';
begin
  if coalesce(col_description('public.profiles'::regclass,
       (select attnum from pg_attribute where attrelid = 'public.profiles'::regclass and attname = 'profession_category_manual')), '') <> done_marker then
    update public.profiles
       set profession_category_manual = true
     where profession_category is not null
       and profession_category <> 'other'
       and not profession_category_manual
       and not profession_category_stale
       and profession_category is distinct from public.profession_category_infer(job_title);
    comment on column public.profiles.profession_category_manual is 'v9 backfilled';
  end if;
end $$;

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  -- invariant: a category the member chose by hand is never stale
  if coalesce(new.profession_category_manual, false) then
    new.profession_category_stale := false;
    return new;
  end if;
  -- A: the title changed but this statement did not touch the category (an inferred, blank or 'other' one) and the member never chose it
  --    -> the stored category was filed for the OLD title (or was never filed). Mark it stale; clients re-infer it from the new title.
  if new.job_title is distinct from old.job_title
     and new.profession_category is not distinct from old.profession_category
     and not coalesce(old.profession_category_manual, false) then
    new.profession_category_stale := true;
  -- B: a category was written in this statement -> it is fresh for whatever the title is now.
  elsif new.profession_category is distinct from old.profession_category then
    new.profession_category_stale := false;
  end if;
  return new;
end $$;

drop trigger if exists profiles_profession_category_guard on public.profiles;
create trigger profiles_profession_category_guard
  before update of job_title, profession_category on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update); it is not security definer and reads no other table.
-- [RLS] profession_norm / profession_category_infer are immutable, read nothing, are not security definer; execute is left at the default.
