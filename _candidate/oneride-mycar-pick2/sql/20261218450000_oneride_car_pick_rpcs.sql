-- 20261218450000_oneride_car_pick_rpcs.sql
-- NOT APPLIED. FILE ONLY. Additive: two read-only search RPCs, no table or policy changes.
-- Why: authenticated users cannot SELECT public.ride_vehicle_catalog (and must not), so the
-- My car page cannot offer type-ahead Make / Model from the catalog. These two security-definer
-- functions expose ONLY display names (no class, luxury, seats, market, ids) in bounded pages.
-- Rollback: 20261218450000_oneride_car_pick_rpcs_rollback.sql

create or replace function public.ride_car_make_search(p_q text default '', p_limit integer default 12)
returns table(make text, make_norm text)
language plpgsql stable security definer set search_path = ''
as $f$
declare
  q   text := public.ride_norm_make(left(coalesce(p_q,''), 40));
  qs  text := replace(public.ride_norm_make(left(coalesce(p_q,''), 40)), ' ', '');
  lim integer := least(greatest(coalesce(p_limit, 12), 1), 30);
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  return query
  select (case k.mk
            when 'bmw' then 'BMW' when 'byd' then 'BYD' when 'gmc' then 'GMC' when 'mg' then 'MG'
            when 'jac' then 'JAC' when 'jmc' then 'JMC' when 'dfsk' then 'DFSK' when 'gwm' then 'GWM'
            when 'mini' then 'MINI' when 'seat' then 'SEAT' when 'ram' then 'RAM' when 'ds' then 'DS'
            when 'gac' then 'GAC' when 'baic' then 'BAIC' when 'faw' then 'FAW' when 'nio' then 'NIO'
            when 'mercedes' then 'Mercedes-Benz' when 'rolls royce' then 'Rolls-Royce'
            when 'ssangyong' then 'SsangYong' when 'mclaren' then 'McLaren'
            else initcap(k.mk) end)::text as make,
         k.mk::text as make_norm
  from (
    select public.ride_norm_make(c.make_norm) as mk
    from public.ride_vehicle_catalog c
    group by 1
  ) k
  where k.mk <> ''
    and (q = ''
         or k.mk like q || '%'
         or replace(k.mk, ' ', '') like qs || '%'
         or (' ' || k.mk) like '% ' || q || '%')
  order by (case when q = '' then 0
                 when k.mk like q || '%' or replace(k.mk, ' ', '') like qs || '%' then 0
                 else 1 end),
           k.mk
  limit lim;
end
$f$;

create or replace function public.ride_car_model_search(
  p_make text, p_q text default '', p_year integer default null, p_limit integer default 40)
returns table(model text, model_norm text)
language plpgsql stable security definer set search_path = ''
as $f$
declare
  mk  text := public.ride_norm_make(left(coalesce(p_make,''), 40));
  q   text := public.ride_norm(left(coalesce(p_q,''), 40));
  qs  text := replace(public.ride_norm(left(coalesce(p_q,''), 40)), ' ', '');
  yr  integer := case when p_year between 1980 and 2100 then p_year else null end;
  lim integer := least(greatest(coalesce(p_limit, 40), 1), 60);
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if mk = '' then return; end if;
  return query
  select (select string_agg(
            case when t ~ '^[a-z]+$' then (case when length(t) <= 3 then upper(t) else initcap(t) end)
                 when t ~ '[0-9]'    then upper(substring(t from '^[a-z]*')) || substring(t from '^[a-z]*(.*)$')
                 else (case when length(t) <= 3 then upper(t) else initcap(t) end) end,
            ' ' order by ord)
          from regexp_split_to_table(g.disp, ' ') with ordinality as s(t, ord))::text as model,
         g.mn::text as model_norm
  from (
    select c.model_norm as mn, min(c.model) as disp
    from public.ride_vehicle_catalog c
    where public.ride_norm_make(c.make_norm) = mk
      and (yr is null or yr between c.year_from and c.year_to)
      and c.model_norm <> ''
      and (q = ''
           or replace(c.model_norm, ' ', '') like qs || '%'
           or (' ' || c.model_norm) like '% ' || q || '%')
    group by c.model_norm
  ) g
  order by (case when q = '' or replace(g.mn, ' ', '') like qs || '%' then 0 else 1 end),
           length(g.mn), g.mn
  limit lim;
end
$f$;

revoke all on function public.ride_car_make_search(text, integer)  from public, anon;
revoke all on function public.ride_car_model_search(text, text, integer, integer) from public, anon;
grant execute on function public.ride_car_make_search(text, integer)  to authenticated;
grant execute on function public.ride_car_model_search(text, text, integer, integer) to authenticated;
