-- Read-only checks for the AI Study Mentor quota and guardian-consent lifecycle.
do $$
declare
  v_rls boolean;
  v_function boolean;
  v_quota_security_definer boolean;
  v_consent_security_definer boolean;
begin
  select c.relrowsecurity into v_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'ai_mentor_usage';
  if v_rls is distinct from true then raise exception 'AI usage table must have RLS enabled'; end if;

  if not has_function_privilege('authenticated', 'public.consume_ai_mentor_quota()', 'EXECUTE') then
    raise exception 'Authenticated role must execute quota RPC';
  end if;
  if has_function_privilege('anon', 'public.consume_ai_mentor_quota()', 'EXECUTE') then
    raise exception 'Anonymous role must not execute quota RPC';
  end if;
  select p.prosecdef into v_quota_security_definer
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='consume_ai_mentor_quota' and pg_get_function_identity_arguments(p.oid)='';
  if v_quota_security_definer is distinct from true then raise exception 'Quota RPC must be SECURITY DEFINER'; end if;

  select c.relrowsecurity into v_rls
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname='ai_mentor_guardian_consents';
  if v_rls is distinct from true then raise exception 'Guardian consent table must have RLS enabled'; end if;
  select c.relrowsecurity into v_rls
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname='ai_mentor_guardian_consent_events';
  if v_rls is distinct from true then raise exception 'Guardian consent event table must have RLS enabled'; end if;

  if has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'SELECT')
     or has_table_privilege('anon', 'public.ai_mentor_guardian_consents', 'INSERT')
     or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'SELECT')
     or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consents', 'INSERT')
     or has_table_privilege('anon', 'public.ai_mentor_guardian_consent_events', 'SELECT')
     or has_table_privilege('authenticated', 'public.ai_mentor_guardian_consent_events', 'SELECT') then
    raise exception 'Browser roles must not directly access consent records or events';
  end if;

  if not has_function_privilege('authenticated', 'public.has_verified_ai_mentor_guardian_consent()', 'EXECUTE')
     or has_function_privilege('anon', 'public.has_verified_ai_mentor_guardian_consent()', 'EXECUTE') then
    raise exception 'Only authenticated users may check their own consent';
  end if;
  select p.prosecdef into v_consent_security_definer
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='has_verified_ai_mentor_guardian_consent' and pg_get_function_identity_arguments(p.oid)='';
  if v_consent_security_definer is distinct from true then raise exception 'Consent check must be SECURITY DEFINER'; end if;

  if has_function_privilege('authenticated', 'public.record_ai_mentor_guardian_consent(uuid,text,text,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.record_ai_mentor_guardian_consent(uuid,text,text,text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.record_ai_mentor_guardian_consent(uuid,text,text,text)', 'EXECUTE') then
    raise exception 'Consent recording must be service-role only';
  end if;
  if has_function_privilege('authenticated', 'public.revoke_ai_mentor_guardian_consent(uuid,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.revoke_ai_mentor_guardian_consent(uuid,text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.revoke_ai_mentor_guardian_consent(uuid,text)', 'EXECUTE') then
    raise exception 'Consent revocation must be service-role only';
  end if;

  if exists (
    select 1 from public.ai_mentor_guardian_consents c
    where c.revoked_at is null
      and (c.consent_version <> 'gate-mentor-v2'
        or c.notice_version <> 'gate-mentor-v2'
        or c.verified_adult is not true
        or c.guardian_attested_parent is not true
        or c.verification_reference_hash !~ '^[a-f0-9]{64}$'
        or c.verification_provider is null
        or c.verification_method not in ('verified_existing_account','identity_age_check','authorized_virtual_token'))
  ) then
    raise exception 'An active consent row is missing a required verification attribute';
  end if;
end;
$$;
