-- Executable rollback for PROPOSED_NOT_APPLIED_driverid2_server.sql. Safe to run whether or not the forward file was applied.
-- (my_identity_detail did not exist before DRIVERID1/2; my_identity_status and the badge function are untouched by this file.)
drop function if exists public.my_identity_detail();
