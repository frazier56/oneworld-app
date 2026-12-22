-- ALERT7 rollback. The last statement removes members' saved sound choices; leave it out to keep them (the site works either way).
begin;
select cron.unschedule(jobname) from cron.job where jobname in ('member_alert_tick','member_alert_purge');
drop trigger if exists member_alert_notification_t on public.notifications;
drop trigger if exists member_alert_message_t on public.messages;
drop function if exists public.member_alert_notification_tg();
drop function if exists public.member_alert_message_tg();
drop function if exists public.member_alert_tick();
drop function if exists public.member_alert_enqueue(text,uuid,uuid,text,text,text,text,text);
drop function if exists public.member_alert_kind(text,text);
drop table if exists public.member_alert_push;
alter table public.notification_preferences drop constraint if exists notification_preferences_alert_chime_ck,
  drop column if exists alert_chime, drop column if exists alert_vibrate, drop column if exists alert_muted, drop column if exists alert_tz;
commit;
