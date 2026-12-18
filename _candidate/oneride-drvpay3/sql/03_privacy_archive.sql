-- DRVPAY3 step 3 (candidate, NOT APPLIED). HARD-BLOCK class (payout data): Max PASS first. Counsel memo item 6 (Ley 1581 art. 4 and 17).
-- Replaces 20261218_oneride_drvpay2_privacy.sql (Max HOLD 05fc3916 blocks 3 and 4).
-- A driver can read their own public.local_payouts row (policy local_payouts_own_read). Wompi's raw reply (last_payload) must not be client-readable.
-- Block 3 (ordering): in ONE transaction, (a) lock the table against writers, (b) install the masking trigger, (c) copy the old values, (d) clear the column.
--   After (a) no writer can slip between the copy and the clear; after (b) any writer that waits on the lock lands in the private archive through the trigger.
--   The copy uses ON CONFLICT DO NOTHING so a value the trigger already archived (always the newer one) is never overwritten by an older copied value.
-- Block 4 (rollback): there is NO rollback that restores raw history to the owner-readable column. 03_privacy_archive_rollback.sql removes only the
--   retention helper. Masking and the private archive stay in place on purpose. Nothing in the client reads last_payload (checked: 3 payout chunks).
-- Minor: honest snapshot metadata (origin = backfill | trigger, first_seen_at) and a defined retention (24 months, retain_until).
create table if not exists local_payout_private.payloads (
  payout_id uuid primary key,
  payload jsonb not null,
  origin text not null default 'trigger' check (origin in ('backfill', 'trigger')),
  first_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  retain_until timestamptz not null default (now() + interval '24 months')
);
alter table local_payout_private.payloads enable row level security;
revoke all on table local_payout_private.payloads from public, anon, authenticated;
comment on table local_payout_private.payloads is 'DRVPAY3: raw Wompi payout replies, internal only (no client grants). Retention 24 months from first seen; purge_expired_payloads() removes expired rows (scheduling is a separate step).';

lock table public.local_payouts in share row exclusive mode;          -- (a) writers wait here until this transaction commits

create or replace function local_payout_private.payload_to_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_payload is not null then
    insert into local_payout_private.payloads (payout_id, payload, origin) values (new.id, new.last_payload, 'trigger')
    on conflict (payout_id) do update set payload = excluded.payload, updated_at = now(), origin = 'trigger';
    new.last_payload := null;
  end if;
  return new;
end $$;
revoke all on function local_payout_private.payload_to_private() from public, anon, authenticated;

drop trigger if exists local_payouts_payload_private_t on public.local_payouts;
create trigger local_payouts_payload_private_t before insert or update of last_payload on public.local_payouts   -- (b)
  for each row execute function local_payout_private.payload_to_private();

insert into local_payout_private.payloads (payout_id, payload, origin)                                           -- (c)
select id, last_payload, 'backfill' from public.local_payouts where last_payload is not null
on conflict (payout_id) do nothing;

update public.local_payouts set last_payload = null where last_payload is not null;                              -- (d) trigger is a no-op on null

create or replace function local_payout_private.purge_expired_payloads() returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from local_payout_private.payloads where retain_until < now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function local_payout_private.purge_expired_payloads() from public, anon, authenticated;
