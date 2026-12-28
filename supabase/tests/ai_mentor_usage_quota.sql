-- Read-only checks for the AI Study Mentor quota boundary.
do $$
declare
  v_rls boolean;
  v_function boolean;
  v_anon_execute boolean;
  v_authenticated_execute boolean;
  v_consent_function boolean;
  v_consent_rls boolean;
  v_quota_security_definer boolean;
  v_consent_security_definer boolean;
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
  select exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='has_verified_ai_mentor_guardian_consent' and pg_get_function_identity_arguments(p.oid)='') into v_consent_function;
  if not v_consent_function then raise exception 'Guardian consent RPC is missing'; end if;
  select c.relrowsecurity into v_consent_rls from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='ai_mentor_guardian_consents';
  if v_consent_rls is distinct from true then raise exception 'Guardian consent table must have RLS enabled'; end if;
  select p.prosecdef into v_quota_security_definer from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='consume_ai_mentor_quota' and pg_get_function_identity_arguments(p.oid)='';
  if v_quota_security_definer is distinct from true then raise exception 'Quota RPC must be SECURITY DEFINER'; end if;
  select p.prosecdef into v_consent_security_definer from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='has_verified_ai_mentor_guardian_consent' and pg_get_function_identity_arguments(p.oid)='';
  if v_consent_security_definer is distinct from true then raise exception 'Guardian consent RPC must be SECURITY DEFINER'; end if;
  if has_function_privilege('anon','public.has_verified_ai_mentor_guardian_consent()','EXECUTE') then raise exception 'Anonymous role must not execute guardian consent RPC'; end if;
  if not has_function_privilege('authenticated','public.has_verified_ai_mentor_guardian_consent()','EXECUTE') then raise exception 'Authenticated role must execute guardian consent RPC'; end if;
  if has_table_privilege('anon', 'public.ai_mentor_usage', 'SELECT') or has_table_privilege('anon', 'public.ai_mentor_usage', 'INSERT') or has_table_privilege('anon', 'public.ai_mentor_usage', 'UPDATE') or has_table_privilege('anon', 'public.ai_mentor_usage', 'DELETE') or has_table_privilege('authenticated', 'public.ai_mentor_usage', 'SELECT') or has_table_privilege('authenticated', 'public.ai_mentor_usage', 'INSERT') or has_table_privilege('authenticated', 'public.ai_mentor_usage', 'UPDATE') or has_table_privilege('authenticated', 'public.ai_mentor_usage', 'DELETE') then
    raise exception 'Authenticated clients must not directly access usage counters';
  end if;
  if has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'SELECT') or has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'INSERT') or has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'UPDATE') or has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'DELETE') or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'SELECT') or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'INSERT') or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'UPDATE') or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'DELETE') then
    raise exception 'Authenticated clients must not directly access guardian consent records';
  end if;
end;
$$;
