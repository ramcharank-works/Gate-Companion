-- AI Study Mentor: account-scoped daily request budget and fail-closed guardian consent.
-- Stores usage counters and consent evidence metadata only; never stores prompts or chat transcripts.
create table if not exists public.ai_mentor_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count between 0 and 12),
  primary key (user_id, usage_date)
);

alter table public.ai_mentor_usage enable row level security;
revoke all on table public.ai_mentor_usage from public, anon, authenticated, service_role;

create or replace function public.consume_ai_mentor_quota()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_allowed boolean := false;
begin
  if auth.uid() is null then
    return false;
  end if;

  insert into public.ai_mentor_usage (user_id, usage_date, request_count)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, usage_date)
  do update
    set request_count = public.ai_mentor_usage.request_count + 1
    where public.ai_mentor_usage.request_count < 12
  returning true into v_allowed;

  return coalesce(v_allowed, false);
end;
$$;

revoke all on function public.consume_ai_mentor_quota() from public, anon;
grant execute on function public.consume_ai_mentor_quota() to authenticated;

-- The original email/portal labels did not prove adult status or a parent relationship.
-- Legacy rows are explicitly invalidated; no browser role can create or edit consent.
create table if not exists public.ai_mentor_guardian_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_version text not null,
  verification_method text not null,
  verified_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.ai_mentor_guardian_consents
  add column if not exists notice_version text,
  add column if not exists verification_provider text,
  add column if not exists verification_reference_hash text,
  add column if not exists guardian_attested_parent boolean not null default false,
  add column if not exists verified_adult boolean not null default false,
  add column if not exists revoked_at timestamptz;

alter table public.ai_mentor_guardian_consents
  drop constraint if exists ai_mentor_guardian_consents_verification_method_check;

update public.ai_mentor_guardian_consents
set notice_version = coalesce(notice_version, 'legacy-unverified'),
    revoked_at = coalesce(revoked_at, now()),
    guardian_attested_parent = false,
    verified_adult = false
where notice_version is null
   or verification_method not in ('verified_existing_account', 'identity_age_check', 'authorized_virtual_token')
   or verified_adult is distinct from true
   or guardian_attested_parent is distinct from true;

alter table public.ai_mentor_guardian_consents
  alter column notice_version set not null,
  add constraint ai_mentor_guardian_consents_verification_method_check
    check (verification_method in ('verified_existing_account', 'identity_age_check', 'authorized_virtual_token', 'guardian_email_verification', 'guardian_portal')),
  add constraint ai_mentor_guardian_consents_reference_hash_check
    check (verification_reference_hash is null or verification_reference_hash ~ '^[a-f0-9]{64}$');

alter table public.ai_mentor_guardian_consents enable row level security;
revoke all on table public.ai_mentor_guardian_consents from public, anon, authenticated, service_role;

-- Append-only event trail. It contains no guardian name, email, phone, date of birth,
-- government identifier, document image, or raw verifier token.
create table if not exists public.ai_mentor_guardian_consent_events (
  event_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('granted', 'revoked')),
  consent_version text not null,
  notice_version text not null,
  verification_method text,
  verification_provider text,
  verification_reference_hash text,
  reason_code text check (reason_code is null or reason_code in ('guardian_request', 'verification_invalidated', 'policy_change', 'security_review')),
  recorded_at timestamptz not null default now()
);

alter table public.ai_mentor_guardian_consent_events enable row level security;
revoke all on table public.ai_mentor_guardian_consent_events from public, anon, authenticated, service_role;
create index if not exists ai_mentor_guardian_consent_events_user_recorded_idx
  on public.ai_mentor_guardian_consent_events (user_id, recorded_at desc);

-- Browser-callable check: returns only whether the signed-in student has current verified consent.
create or replace function public.has_verified_ai_mentor_guardian_consent()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.ai_mentor_guardian_consents c
    where c.user_id = auth.uid()
      and c.consent_version = 'gate-mentor-v2'
      and c.notice_version = 'gate-mentor-v2'
      and c.verification_method in ('verified_existing_account', 'identity_age_check', 'authorized_virtual_token')
      and c.verified_adult is true
      and c.guardian_attested_parent is true
      and c.verification_provider is not null
      and length(btrim(c.verification_provider)) between 2 and 80
      and c.verification_reference_hash ~ '^[a-f0-9]{64}$'
      and c.verified_at <= now()
      and c.revoked_at is null
  );
$$;

revoke all on function public.has_verified_ai_mentor_guardian_consent() from public, anon;
grant execute on function public.has_verified_ai_mentor_guardian_consent() to authenticated;

-- Trusted server-only write path. The caller must first validate the guardian with an
-- approved verification provider and obtain a separate affirmative consent action.
-- This function records that server attestation; it is NOT itself a verification provider.
create or replace function public.record_ai_mentor_guardian_consent(
  p_user_id uuid,
  p_verification_method text,
  p_verification_provider text,
  p_verification_reference_hash text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'Student account is required' using errcode = '22023';
  end if;
  if p_verification_method not in ('verified_existing_account', 'identity_age_check', 'authorized_virtual_token') then
    raise exception 'Unsupported guardian verification method' using errcode = '22023';
  end if;
  if p_verification_provider is null or length(btrim(p_verification_provider)) not between 2 and 80 then
    raise exception 'A recognised verification provider is required' using errcode = '22023';
  end if;
  if p_verification_reference_hash is null or p_verification_reference_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'A SHA-256 verification reference hash is required' using errcode = '22023';
  end if;

  insert into public.ai_mentor_guardian_consents (
    user_id, consent_version, notice_version, verification_method,
    verification_provider, verification_reference_hash,
    guardian_attested_parent, verified_adult, verified_at, revoked_at
  ) values (
    p_user_id, 'gate-mentor-v2', 'gate-mentor-v2', p_verification_method,
    btrim(p_verification_provider), p_verification_reference_hash,
    true, true, now(), null
  )
  on conflict (user_id) do update set
    consent_version = excluded.consent_version,
    notice_version = excluded.notice_version,
    verification_method = excluded.verification_method,
    verification_provider = excluded.verification_provider,
    verification_reference_hash = excluded.verification_reference_hash,
    guardian_attested_parent = true,
    verified_adult = true,
    verified_at = now(),
    revoked_at = null;

  insert into public.ai_mentor_guardian_consent_events (
    user_id, event_type, consent_version, notice_version, verification_method,
    verification_provider, verification_reference_hash
  ) values (
    p_user_id, 'granted', 'gate-mentor-v2', 'gate-mentor-v2', p_verification_method,
    btrim(p_verification_provider), p_verification_reference_hash
  );

  return true;
end;
$$;

revoke all on function public.record_ai_mentor_guardian_consent(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_ai_mentor_guardian_consent(uuid, text, text, text) to service_role;

-- Trusted server-only withdrawal/invalidity path. The next mentor request fails its consent check.
create or replace function public.revoke_ai_mentor_guardian_consent(
  p_user_id uuid,
  p_reason_code text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_consent public.ai_mentor_guardian_consents%rowtype;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'Student account is required' using errcode = '22023';
  end if;
  if p_reason_code is null or p_reason_code not in ('guardian_request', 'verification_invalidated', 'policy_change', 'security_review') then
    raise exception 'Unsupported revocation reason' using errcode = '22023';
  end if;

  update public.ai_mentor_guardian_consents
  set revoked_at = now()
  where user_id = p_user_id and revoked_at is null
  returning * into v_consent;

  if not found then
    return false;
  end if;

  insert into public.ai_mentor_guardian_consent_events (
    user_id, event_type, consent_version, notice_version, verification_method,
    verification_provider, verification_reference_hash, reason_code
  ) values (
    v_consent.user_id, 'revoked', v_consent.consent_version, v_consent.notice_version,
    v_consent.verification_method, v_consent.verification_provider,
    v_consent.verification_reference_hash, p_reason_code
  );

  return true;
end;
$$;

revoke all on function public.revoke_ai_mentor_guardian_consent(uuid, text) from public, anon, authenticated;
grant execute on function public.revoke_ai_mentor_guardian_consent(uuid, text) to service_role;
