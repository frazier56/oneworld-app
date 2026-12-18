-- DRVPAY2 privacy STEP 1 (counsel memo item 5; Ley 1581 art. 4 and 17), NOT APPLIED. HARD-BLOCK class (payout data): Max PASS first.
-- A driver can read their own public.local_payouts row (policy local_payouts_own_read). Wompi's raw reply (last_payload) must not be client-readable.
-- Full account numbers already live only in local_payout_private.snapshots (nulled after a paid payout); destination is a server-built masked label.
-- STEP 1 here has NO client effect: writers (local_payout_note / settle / fail and the batch functions) keep writing last_payload; a BEFORE trigger
-- moves it into an internal-only table and leaves the public column null. Step 2 (column grants) is a separate file.
create table if not exists local_payout_private.payloads (
  payout_id uuid primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table local_payout_private.payloads enable row level security;
revoke all on table local_payout_private.payloads from public, anon, authenticated;

insert into local_payout_private.payloads (payout_id, payload)
select id, last_payload from public.local_payouts where last_payload is not null
on conflict (payout_id) do update set payload = excluded.payload, updated_at = now();

create or replace function local_payout_private.payload_to_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_payload is not null then
    insert into local_payout_private.payloads (payout_id, payload) values (new.id, new.last_payload)
    on conflict (payout_id) do update set payload = excluded.payload, updated_at = now();
    new.last_payload := null;
  end if;
  return new;
end $$;
revoke all on function local_payout_private.payload_to_private() from public, anon, authenticated;

drop trigger if exists local_payouts_payload_private_t on public.local_payouts;
create trigger local_payouts_payload_private_t before insert or update of last_payload on public.local_payouts
  for each row execute function local_payout_private.payload_to_private();

update public.local_payouts set last_payload = null where last_payload is not null;   -- values were copied above; the trigger is a no-op on null
