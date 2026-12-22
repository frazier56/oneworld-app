create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin raise notice '% %', case when c then 'PASS' else 'FAIL' end, m; end $$;
create function pg_temp.u(i int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-00000000000'||i)::uuid $$;
create function pg_temp.st(i int) returns text language sql as $$ select coalesce(string_agg(kind||':'||push_state,',' order by created_at,kind),'') from member_alert_push where user_id=pg_temp.u(i) $$;
insert into auth.users select pg_temp.u(i) from generate_series(1,6) i;
insert into profiles values(pg_temp.u(1),'ana gómez'); insert into device_tokens select pg_temp.u(i),true from generate_series(1,5) i;
insert into notification_preferences(user_id,push_quiet_hours_start,push_quiet_hours_end) select pg_temp.u(i),null,null from generate_series(1,4) i;
insert into conversations values(pg_temp.u(9),array[pg_temp.u(1),pg_temp.u(2),pg_temp.u(3),pg_temp.u(6)],'jobs');
-- messages
insert into messages(conversation_id,sender_id,content,message_type) values(pg_temp.u(9),pg_temp.u(1),'SECRET words','text');
select pg_temp.ok(pg_temp.st(2)='message:pending' and pg_temp.st(3)='message:pending' and pg_temp.st(1)='' ,'a message reaches the others, never the sender');
select pg_temp.ok(pg_temp.st(6)='','no phone or browser registered: nothing queued');
select pg_temp.ok((select title='Message from Ana · Mensaje de Ana' and url like '/jobs/messages/%' and (title||body) not like '%SECRET%' from member_alert_push where user_id=pg_temp.u(2)),'who and where, never the words');
insert into messages(conversation_id,sender_id,message_type) values(pg_temp.u(9),pg_temp.u(1),'event_announcement'); select pg_temp.ok(pg_temp.st(2)='message:pending','system posts are not pushed as messages');
insert into user_blocks values(pg_temp.u(3),pg_temp.u(1)); insert into messages(conversation_id,sender_id,message_type) values(pg_temp.u(9),pg_temp.u(1),'text');
select pg_temp.ok(pg_temp.st(3)='message:pending' and pg_temp.st(2)='message:pending,message:pending','a blocked sender does not ring');
update notification_preferences set push_new_message=false where user_id=pg_temp.u(2); insert into messages(conversation_id,sender_id,message_type) values(pg_temp.u(9),pg_temp.u(1),'text');
select pg_temp.ok((select count(*)=2 from member_alert_push where user_id=pg_temp.u(2)),'New messages off is respected');
-- notices
insert into notifications(user_id,type,action_url) values(pg_temp.u(4),'rental_booking_request','/rentals/r/1'),(pg_temp.u(4),'event_reminder','/e'),(pg_temp.u(4),'job_completed','/j'),(pg_temp.u(4),'job_offer_received','/k'),(pg_temp.u(4),'payout_paid','/w'),(pg_temp.u(4),'general','/events/messages');
select pg_temp.ok((select string_agg(kind,',' order by kind)='booking,contract,event,event,job,payment' from member_alert_push where user_id=pg_temp.u(4)),'bookings, contracts, events, jobs and money are queued');
insert into notifications(user_id,type) values(pg_temp.u(4),'ride_request'),(pg_temp.u(4),'message_received'),(pg_temp.u(4),'connection_accepted'),(pg_temp.u(4),'general');
select pg_temp.ok((select count(*)=6 from member_alert_push where user_id=pg_temp.u(4)),'ride alerts, message notices and connections are not queued here (no doubles)');
insert into notifications(user_id,type,action_url) select pg_temp.u(4),'new_job_near','/n'||g from generate_series(1,5) g;
select pg_temp.ok((select count(*)=3 from member_alert_push where user_id=pg_temp.u(4) and kind='job_area'),'3 a day for suggestions only');
insert into notifications(user_id,type,action_url) select pg_temp.u(4),'job_completed','/m'||g from generate_series(1,40) g;
select pg_temp.ok((select count(*)=20 from member_alert_push where user_id=pg_temp.u(4)),'at most 20 in 10 minutes');
update notification_preferences set push_enabled=false where user_id=pg_temp.u(1); insert into notifications(user_id,type) values(pg_temp.u(1),'job_completed'); select pg_temp.ok(pg_temp.st(1)='','Push notifications off stops everything');
-- quiet hours: a window around now, and one across midnight
insert into notification_preferences(user_id,push_quiet_hours_start,push_quiet_hours_end,alert_tz) values(pg_temp.u(5),((now() at time zone 'America/Bogota')-interval '1 hour')::time,((now() at time zone 'America/Bogota')+interval '1 hour')::time,'Not/AZone');
insert into notifications(user_id,type,action_url) values(pg_temp.u(5),'job_completed','/same'),(pg_temp.u(5),'job_completed','/same'),(pg_temp.u(5),'event_reminder','/x');
select pg_temp.ok((select bool_and(push_state='held' and send_after between now()+interval '59 minutes' and now()+interval '61 minutes') from member_alert_push where user_id=pg_temp.u(5)),'quiet hours hold it until they end (bad time zone falls back)');
select member_alert_tick() \g /dev/null
select pg_temp.ok((select bool_and(push_state='held') from member_alert_push where user_id=pg_temp.u(5)),'not released early');
update member_alert_push set send_after=now()-interval '1 second' where user_id=pg_temp.u(5); select member_alert_tick() \g /dev/null
select pg_temp.ok((select count(*) filter(where push_state='pending')=2 and count(*) filter(where push_state='merged')=1 from member_alert_push where user_id=pg_temp.u(5)),'morning: one per subject');
select pg_temp.ok((select count(*)>0 from net.calls),'the sender is called');
update member_alert_push set queued_at=now()-interval '11 minutes' where push_state='pending'; select member_alert_tick() \g /dev/null
select pg_temp.ok(not exists(select 1 from member_alert_push where push_state='pending'),'older than 10 minutes is dropped');
-- access
set role authenticated; set request.uid='00000000-0000-4000-8000-000000000002';
update notification_preferences set alert_chime='bell',alert_vibrate=false,alert_muted=true; reset role;
select pg_temp.ok((select count(*)=1 from notification_preferences where alert_chime='bell'),'a member changes only their own sound');
do $$ begin update notification_preferences set alert_chime='horn'; raise notice 'FAIL unknown sound accepted'; exception when check_violation then raise notice 'PASS unknown sound refused'; end $$;
do $$ begin set local role authenticated; perform 1 from member_alert_push; raise notice 'FAIL queue readable'; exception when insufficient_privilege then raise notice 'PASS members cannot read the queue'; end $$;
do $$ begin set local role authenticated; perform public.member_alert_enqueue('message',gen_random_uuid(),gen_random_uuid(),'message','x','x','x','x'); raise notice 'FAIL enqueue callable'; exception when insufficient_privilege then raise notice 'PASS members cannot queue alerts for others'; end $$;
-- a broken alert never blocks the message
alter table user_blocks rename to ub2; insert into messages(conversation_id,sender_id,message_type) values(pg_temp.u(9),pg_temp.u(1),'text'); alter table ub2 rename to user_blocks;
select pg_temp.ok((select count(*)=5 from messages),'if the alert fails the message still sends');
