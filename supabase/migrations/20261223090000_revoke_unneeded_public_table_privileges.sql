-- Row-level security does not govern TRUNCATE. Remove table-level privileges
-- that browser roles never need from all existing public tables.
revoke truncate, references, trigger on all tables in schema public
  from anon, authenticated;
