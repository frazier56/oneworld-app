begin;
select provider, checks_live from public.identity_config;               -- expect truora,false
update public.identity_config set provider='veriff', updated_at=now() where id=true;
select provider, checks_live from public.identity_config;               -- expect veriff,false
select count(*) filter (where enabled) as gates_on from public.identity_gates; -- expect 0
rollback;
select provider from public.identity_config;                            -- expect truora again
