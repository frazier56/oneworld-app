-- 20261218450001_oneride_catalog_seed_extension.sql
-- NOT APPLIED. FILE ONLY. Additive, idempotent (skips make+model pairs already in the catalog).
-- Gap found 17 Dec 2026: sample of ~290 popular make/model pairs, 14 unlisted (BMW 330e/330d/320d/520d/M4,
-- Toyota Hilux, Ford Mustang, Changan CS35, Cupra, Dacia, Ferrari, Lotus, Maybach) and 16 well-known makes absent
-- (Dacia, Cupra, Ferrari, Lotus, Maybach, Lancia, Abarth, Alpine, DS, Datsun, Daewoo, Hongqi, GAC, Aion, Zeekr, Xpeng).
-- Classes follow existing catalog conventions (pickups: body car / regular).
-- Batch ledger: exact IDs of rows THIS migration inserted (same transaction as the insert), so rollback removes only those.
create table if not exists public.ride_catalog_seed_ledger (
  batch text not null,
  catalog_id bigint not null,
  inserted_at timestamptz not null default now(),
  primary key (batch, catalog_id)
);
alter table public.ride_catalog_seed_ledger enable row level security;
revoke all on public.ride_catalog_seed_ledger from anon, authenticated;
with ins as (
insert into public.ride_vehicle_catalog (make_norm, model_norm, make, model, seats, body, class, luxury, market, source)
select public.ride_norm_make(v.mk), public.ride_norm(v.md), lower(v.mk), lower(v.md), v.seats, v.body, v.cls, v.lux, 'both', 'seed'
from (values
  ('bmw','318d',5,'sedan','comfort',true),
  ('bmw','320d',5,'sedan','comfort',true),
  ('bmw','325d',5,'sedan','comfort',true),
  ('bmw','328d',5,'sedan','comfort',true),
  ('bmw','330d',5,'sedan','comfort',true),
  ('bmw','330e',5,'sedan','comfort',true),
  ('bmw','330ci',4,'sedan','comfort',true),
  ('bmw','330xi',5,'sedan','comfort',true),
  ('bmw','335d',5,'sedan','comfort',true),
  ('bmw','520d',5,'sedan','comfort',true),
  ('bmw','525d',5,'sedan','comfort',true),
  ('bmw','530d',5,'sedan','comfort',true),
  ('bmw','530e',5,'sedan','comfort',true),
  ('bmw','535d',5,'sedan','comfort',true),
  ('bmw','540d',5,'sedan','comfort',true),
  ('bmw','740d',5,'sedan','comfort',true),
  ('bmw','740e',5,'sedan','comfort',true),
  ('bmw','745e',5,'sedan','comfort',true),
  ('bmw','m1',4,'sedan','comfort',true),
  ('bmw','m4',4,'sedan','comfort',true),
  ('bmw','m6',4,'sedan','comfort',true),
  ('bmw','m8',4,'sedan','comfort',true),
  ('bmw','m135i',5,'sedan','comfort',true),
  ('bmw','m235i',4,'sedan','comfort',true),
  ('bmw','m240i',4,'sedan','comfort',true),
  ('bmw','m850i',4,'sedan','comfort',true),
  ('bmw','m760i',5,'sedan','comfort',true),
  ('bmw','x3 m',5,'suv','small_suv',true),
  ('bmw','x4 m',5,'suv','small_suv',true),
  ('toyota','hilux',5,'car','regular',false),
  ('toyota','hilux sw4',7,'suv','large_suv',false),
  ('toyota','sw4',7,'suv','large_suv',false),
  ('ford','mustang',4,'car','regular',false),
  ('ford','mustang mach e',5,'suv','small_suv',false),
  ('changan','cs35',5,'suv','small_suv',false),
  ('cupra','formentor',5,'suv','small_suv',false),
  ('cupra','leon',5,'car','regular',false),
  ('cupra','born',5,'car','regular',false),
  ('cupra','ateca',5,'suv','small_suv',false),
  ('dacia','duster',5,'suv','small_suv',false),
  ('dacia','sandero',5,'car','regular',false),
  ('dacia','logan',5,'sedan','regular',false),
  ('dacia','jogger',7,'suv','large_suv',false),
  ('dacia','spring',4,'car','regular',false),
  ('ferrari','458',2,'sedan','comfort',true),
  ('ferrari','488',2,'sedan','comfort',true),
  ('ferrari','f8 tributo',2,'sedan','comfort',true),
  ('ferrari','296 gtb',2,'sedan','comfort',true),
  ('ferrari','roma',4,'sedan','comfort',true),
  ('ferrari','portofino',4,'sedan','comfort',true),
  ('ferrari','california',4,'sedan','comfort',true),
  ('ferrari','812 superfast',2,'sedan','comfort',true),
  ('ferrari','sf90 stradale',2,'sedan','comfort',true),
  ('ferrari','purosangue',4,'suv','small_suv',true),
  ('lotus','emira',2,'sedan','comfort',true),
  ('lotus','evora',4,'sedan','comfort',true),
  ('lotus','exige',2,'sedan','comfort',true),
  ('lotus','elise',2,'sedan','comfort',true),
  ('lotus','eletre',5,'suv','small_suv',true),
  ('maybach','s 580',4,'sedan','comfort',true),
  ('maybach','s 680',4,'sedan','comfort',true),
  ('maybach','gls 600',4,'suv','small_suv',true),
  ('lancia','ypsilon',5,'car','regular',false),
  ('abarth','500',4,'car','regular',false),
  ('abarth','595',4,'car','regular',false),
  ('alpine','a110',2,'sedan','comfort',true),
  ('ds','ds 3',5,'suv','small_suv',false),
  ('ds','ds 4',5,'car','regular',false),
  ('ds','ds 7',5,'suv','small_suv',false),
  ('datsun','go',5,'car','regular',false),
  ('daewoo','matiz',4,'car','regular',false),
  ('daewoo','lanos',5,'sedan','regular',false),
  ('daewoo','nubira',5,'sedan','regular',false),
  ('daewoo','tico',4,'car','regular',false),
  ('hongqi','h5',5,'sedan','comfort',false),
  ('hongqi','h9',5,'sedan','comfort',true),
  ('hongqi','e hs9',7,'suv','large_suv',true),
  ('gac','gs3',5,'suv','small_suv',false),
  ('gac','gs4',5,'suv','small_suv',false),
  ('gac','gs8',7,'suv','large_suv',false),
  ('gac','emkoo',5,'suv','small_suv',false),
  ('aion','y',5,'suv','small_suv',false),
  ('aion','s',5,'sedan','regular',false),
  ('zeekr','001',5,'sedan','comfort',false),
  ('zeekr','x',5,'suv','small_suv',false),
  ('xpeng','g6',5,'suv','small_suv',false),
  ('xpeng','g9',5,'suv','small_suv',false),
  ('xpeng','p7',5,'sedan','comfort',false)
) as v(mk, md, seats, body, cls, lux)
where not exists (
  select 1 from public.ride_vehicle_catalog c
  where c.make_norm = public.ride_norm_make(v.mk) and c.model_norm = public.ride_norm(v.md))
returning id
)
insert into public.ride_catalog_seed_ledger (batch, catalog_id)
select '20261218450001', id from ins;
