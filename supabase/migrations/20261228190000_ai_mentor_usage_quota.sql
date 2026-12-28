-- AI Study Mentor: account-scoped daily request budget.
-- Stores usage counters only; chat messages and prompts are never persisted.
create table if not exists public.ai_mentor_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count between 0 and 12),
  primary key (user_id, usage_date)
);

alter table public.ai_mentor_usage enable row level security;
revoke all on table public.ai_mentor_usage from anon, authenticated;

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

-- Per-student guardian permission gate. Browser roles cannot create or edit consent.
-- A future verified guardian flow must insert this record through a trusted server-side process.
create table if not exists public.ai_mentor_guardian_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_version text not null,
  verification_method text not null check (verification_method in ('guardian_email_verification', 'guardian_portal')),
  verified_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.ai_mentor_guardian_consents enable row level security;
revoke all on table public.ai_mentor_guardian_consents from anon, authenticated;

create or replace function public.has_verified_ai_mentor_guardian_consent()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.ai_mentor_guardian_consents c
    where c.user_id = auth.uid()
      and c.consent_version = 'gate-mentor-v1'
      and c.verified_at <= now()
  );
$$;
revoke all on function public.has_verified_ai_mentor_guardian_consent() from public, anon;
grant execute on function public.has_verified_ai_mentor_guardian_consent() to authenticated;
