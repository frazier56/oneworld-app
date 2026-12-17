-- Stand-in for Supabase's default privileges (service_role gets every new public table). Run after the additive migration, before the lockdown.
grant all on all tables in schema public to service_role;
grant all on all functions in schema public to service_role;
