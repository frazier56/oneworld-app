-- OneRide driver review: preset decline reasons, car-check review RPC, driver notification.
-- NOT APPLIED. Needs Max PASS (new table + RLS + SECURITY DEFINER functions), then Lee.
begin;

create table if not exists public.ride_review_reasons (
  code text primary key,
  label_en text not null,
  label_es text not null,
  sort smallint not null default 0
);
alter table public.ride_review_reasons enable row level security;
drop policy if exists ride_review_reasons_read on public.ride_review_reasons;
create policy ride_review_reasons_read on public.ride_review_reasons for select to authenticated using (true);
revoke all on public.ride_review_reasons from anon, authenticated;
grant select on public.ride_review_reasons to authenticated;

insert into public.ride_review_reasons (code, label_en, label_es, sort) values
  ('car_requirements','Your car does not meet the requirements.','Su carro no cumple los requisitos.',1),
  ('car_too_old','Your car is more than 10 years old.','Su carro tiene más de 10 años.',2),
  ('car_not_clean','Your car is not clean enough.','Su carro no está lo bastante limpio.',3),
  ('photos_unclear','The photos are unclear. Please take new ones.','Las fotos no son claras. Tome fotos nuevas.',4),
  ('id_mismatch','The ID does not match your profile.','El documento no coincide con su perfil.',5),
  ('other','See the note from our team.','Vea la nota de nuestro equipo.',9)
on conflict (code) do update set label_en = excluded.label_en, label_es = excluded.label_es, sort = excluded.sort;

-- internal: write the driver notification (not callable by clients)
create or replace function public._ride_review_notify(p_user uuid, p_kind text, p_code text, p_note text)
returns void language plpgsql security definer set search_path to '' as $f$
declare r public.ride_review_reasons; t_en text; t_es text; b_en text; b_es text; n text := nullif(btrim(coalesce(p_note,'')),'');
begin
  if p_kind = 'approved' then
    t_en := 'Approved'; t_es := 'Aprobado'; b_en := 'Your driver application was approved.'; b_es := 'Su solicitud de conductor fue aprobada.';
  else
    select * into r from public.ride_review_reasons where code = coalesce(p_code,'other');
    if not found then select * into r from public.ride_review_reasons where code = 'other'; end if;
    t_en := 'Not approved'; t_es := 'No aprobado';
    b_en := r.label_en || coalesce(E'\n' || n, ''); b_es := r.label_es || coalesce(E'\n' || n, '');
  end if;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (p_user, 'ride_driver_review', t_en || ' / ' || t_es, b_en || E'\n' || b_es, '/rides/vehicle',
          jsonb_build_object('kind', p_kind, 'code', p_code, 'note', n, 'en', b_en, 'es', b_es));
end $f$;
revoke all on function public._ride_review_notify(uuid, text, text, text) from public, anon, authenticated;

-- admin: review a car-photo check
create or replace function public.ride_vehicle_check_review(p_id uuid, p_decision text, p_reason_code text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare k public.ride_vehicle_checks; v_code text; v_want text;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'admin_only' using errcode = '42501'; end if;
  if p_decision not in ('approve','reject') then raise exception 'bad_decision' using errcode = '22023'; end if;
  select * into k from public.ride_vehicle_checks where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if k.status in ('approved','rejected') and k.reviewed_by is not null then
    v_want := case p_decision when 'approve' then 'approved' else 'rejected' end;
    if k.status = v_want then
      return jsonb_build_object('status', k.status, 'reason', k.reason, 'replay', true);
    end if;
    raise exception 'already_decided' using errcode = '55000';
  end if;
  if k.status <> 'needs_review' then raise exception 'not_pending' using errcode = '55000'; end if;
  if p_decision = 'reject' then
    v_code := coalesce(nullif(btrim(p_reason_code),''), 'other');
    if not exists (select 1 from public.ride_review_reasons where code = v_code) then raise exception 'bad_reason' using errcode = '22023'; end if;
    if v_code = 'other' and nullif(btrim(coalesce(p_note,'')),'') is null then raise exception 'note_required' using errcode = '22023'; end if;
    update public.ride_vehicle_checks set status = 'rejected', reason = v_code, reviewed_by = auth.uid(), reviewed_at = now() where id = p_id returning * into k;
    perform public._ride_review_notify(k.owner_id, 'rejected', v_code, p_note);
  else
    update public.ride_vehicle_checks set status = 'approved', reason = null, reviewed_by = auth.uid(), reviewed_at = now() where id = p_id returning * into k;
    perform public._ride_admin_vehicle_update(k.vehicle_id, null, null, null, null, true, false);
    perform public._ride_review_notify(k.owner_id, 'approved', null, null);
  end if;
  return jsonb_build_object('status', k.status, 'reason', k.reason, 'replay', false);
end $f$;
revoke all on function public.ride_vehicle_check_review(uuid, text, text, text) from public, anon;
grant execute on function public.ride_vehicle_check_review(uuid, text, text, text) to authenticated;

commit;
