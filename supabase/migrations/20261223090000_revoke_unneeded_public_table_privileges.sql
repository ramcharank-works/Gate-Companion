-- Row-level security does not govern TRUNCATE. Remove table-level privileges
-- that browser roles never need, including Supabase's permissive defaults.
revoke truncate, references, trigger on all tables in schema public
  from anon, authenticated;

-- Supabase-managed objects may be created by either role. Keep future public
-- tables from inheriting the same unnecessary privileges.
alter default privileges for role supabase_admin in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;
