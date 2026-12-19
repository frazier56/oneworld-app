begin;
drop function if exists public.ride_request_set_comfort(uuid, text, text, text);
alter table public.ride_requests drop column if exists comfort_temp, drop column if exists comfort_music, drop column if exists comfort_talk;
commit;
