-- DRIVERID2 server proposal. NOT APPLIED. Needs Max PASS first (identity-adjacent), then the orchestrator applies it.
-- The client does NOT call this yet; nothing depends on it.
--
-- What changed from DRIVERID1's proposal (Max, DRIVERID1-48E588F2 hold, "Separate unapplied server proposal"):
--  1. The Truora writer stores the decline text in identity_verifications.reason (text) and leaves reason_code NULL;
--     the Veriff writer stores reason_code (int, 1xx declines / 2xx retakes) and reason (text). DRIVERID1 read only reason_code,
--     so every Truora decline would have shown nothing. This version normalizes BOTH writers into one small, fixed vocabulary
--     (never the raw vendor text, never the number) and falls back to NULL ("generic message") when nothing can be read.
--  2. Document country is written ONLY on approvals (both writers). The function returns it only for an approved row and only
--     when it is a clean two-letter code; otherwise NULL.
--  3. The badge function (ride_public_drivers) is NOT touched here. Lee's rule (18 Dec, 2:20 p.m. Bogota): one badge "Verified" =
--     ID verified AND car verified. That SQL lives in _candidate/oneride-verified3/server/ so there is one owner of the badge
--     signature, filters, grants and ordering. This file no longer carries a second copy of it.
--  4. An executable rollback file is next to this one: PROPOSED_NOT_APPLIED_driverid2_server_ROLLBACK.sql.
--
-- Returns the caller's own newest verification row only (auth.uid()). security definer, search_path pinned, no anon access.
create or replace function public.my_identity_detail()
 returns table(last_status text, reason_kind text, doc_country text)
 language sql stable security definer set search_path to 'public','pg_temp'
as $$
  select v.status,
         case
           when v.status not in ('declined','resubmission_requested','expired') then null
           when v.status = 'expired' or v.reason ~* 'expir' then 'expired'
           when v.status = 'resubmission_requested'
             or v.reason ~* '(blur|illegib|unread|unclear|glare|dark|quality|crop|cut|resubmi|retake)'
             or v.reason_code between 200 and 299 then 'retake'
           else 'not_passed'
         end,
         case when v.status = 'approved' and upper(v.doc_country) ~ '^[A-Z]{2}$' then upper(v.doc_country) else null end
    from public.identity_verifications v
   where v.user_id = auth.uid()
   order by v.created_at desc
   limit 1;
$$;
revoke all on function public.my_identity_detail() from public, anon;
grant execute on function public.my_identity_detail() to authenticated;
comment on function public.my_identity_detail() is
  'Own newest ID check: status, a normalized decline kind (retake | expired | not_passed | NULL) and the document country (approved rows only). Never returns vendor text or codes.';
