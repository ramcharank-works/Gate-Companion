-- Read-only checks for the AI Study Mentor quota boundary.
do $$
declare
  v_rls boolean;
  v_function boolean;
  v_anon_execute boolean;
  v_authenticated_execute boolean;
begin
  select c.relrowsecurity into v_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'ai_mentor_usage';
  if v_rls is distinct from true then raise exception 'AI usage table must have RLS enabled'; end if;

  select exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'consume_ai_mentor_quota'
      and pg_get_function_identity_arguments(p.oid) = ''
  ) into v_function;
  if not v_function then raise exception 'Quota RPC is missing'; end if;

  select has_function_privilege('anon', 'public.consume_ai_mentor_quota()', 'EXECUTE') into v_anon_execute;
  select has_function_privilege('authenticated', 'public.consume_ai_mentor_quota()', 'EXECUTE') into v_authenticated_execute;
  if v_anon_execute then raise exception 'Anonymous role must not execute quota RPC'; end if;
  if not v_authenticated_execute then raise exception 'Authenticated role must execute quota RPC'; end if;
  if has_table_privilege('authenticated', 'public.ai_mentor_usage', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'Authenticated clients must not directly access usage counters';
  end if;
end;
$$;
