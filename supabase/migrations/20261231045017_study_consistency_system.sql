-- Study Consistency System: separate daily goals from planning availability.
alter table public.student_profiles
  add column if not exists daily_study_goal_minutes integer not null default 120
  check (daily_study_goal_minutes between 30 and 480);

alter table public.study_sessions
  add column if not exists session_source text not null default 'legacy',
  add column if not exists idempotency_key uuid;
alter table public.study_sessions drop constraint if exists study_sessions_session_source_check;
alter table public.study_sessions add constraint study_sessions_session_source_check
  check (session_source in ('legacy', 'focus_timer', 'practice_timer', 'manual_task_log'));
create unique index if not exists study_sessions_user_id_idempotency_key_uidx
  on public.study_sessions (user_id, idempotency_key) where idempotency_key is not null;

create table if not exists public.study_consistency_goal_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  effective_from date not null,
  goal_minutes integer not null check (goal_minutes between 30 and 480),
  created_at timestamptz not null default now(),
  primary key (user_id, effective_from)
);
alter table public.study_consistency_goal_history enable row level security;
revoke all on table public.study_consistency_goal_history from anon, authenticated;
grant select on table public.study_consistency_goal_history to authenticated;
drop policy if exists "Students can read their own consistency goal history" on public.study_consistency_goal_history;
create policy "Students can read their own consistency goal history"
  on public.study_consistency_goal_history for select to authenticated
  using (user_id = (select auth.uid()));

-- Existing students begin the new goal-based system on rollout day. Earlier
-- activity remains visible through the legacy activity history, not converted.
insert into public.study_consistency_goal_history (user_id, effective_from, goal_minutes)
select sp.id,
  (now() at time zone case
    when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
    then sp.timezone else 'Asia/Kolkata' end)::date,
  sp.daily_study_goal_minutes
from public.student_profiles sp
on conflict (user_id, effective_from) do nothing;

create or replace function public.capture_study_consistency_goal()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_effective_from date; v_timezone text;
begin
  v_timezone := case
    when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.timezone)
    then new.timezone else 'Asia/Kolkata' end;
  if tg_op = 'INSERT' then
    v_effective_from := (now() at time zone v_timezone)::date;
  elsif new.daily_study_goal_minutes is distinct from old.daily_study_goal_minutes then
    -- A new account can choose its first goal for today. Existing routines keep
    -- today's commitment fixed and apply later edits from the next local day.
    if (old.created_at at time zone v_timezone)::date = (now() at time zone v_timezone)::date
      and not exists (
        select 1 from public.study_sessions ss
        where ss.user_id = new.id and ss.status = 'completed'
          and ss.session_source in ('focus_timer', 'practice_timer')
          and (ss.ended_at at time zone v_timezone)::date = (now() at time zone v_timezone)::date
      ) then
      v_effective_from := (now() at time zone v_timezone)::date;
    else
      v_effective_from := (now() at time zone v_timezone)::date + 1;
    end if;
  else
    return new;
  end if;
  insert into public.study_consistency_goal_history (user_id, effective_from, goal_minutes)
  values (new.id, v_effective_from, new.daily_study_goal_minutes)
  on conflict (user_id, effective_from) do update set goal_minutes = excluded.goal_minutes;
  return new;
end;
$$;
revoke all on function public.capture_study_consistency_goal() from public, anon, authenticated;
drop trigger if exists capture_study_consistency_goal_on_insert on public.student_profiles;
create trigger capture_study_consistency_goal_on_insert after insert on public.student_profiles
  for each row execute function public.capture_study_consistency_goal();
drop trigger if exists capture_study_consistency_goal_on_goal_change on public.student_profiles;
create trigger capture_study_consistency_goal_on_goal_change
  after update of daily_study_goal_minutes on public.student_profiles
  for each row execute function public.capture_study_consistency_goal();

create table if not exists public.study_consistency_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  duration_days integer not null check (duration_days in (7, 10, 30, 50, 100)),
  start_date date not null,
  status text not null default 'active' check (status in ('active', 'completed', 'missed')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'completed' and completed_at is not null) or status <> 'completed')
);
create unique index if not exists study_consistency_one_active_challenge_per_user
  on public.study_consistency_challenges (user_id) where status = 'active';
alter table public.study_consistency_challenges enable row level security;
revoke all on table public.study_consistency_challenges from anon, authenticated;
grant select, insert, update on public.study_consistency_challenges to authenticated;
drop policy if exists "Students can read their own consistency challenges" on public.study_consistency_challenges;
drop policy if exists "Students can create their own consistency challenges" on public.study_consistency_challenges;
drop policy if exists "Students can update their own consistency challenges" on public.study_consistency_challenges;
create policy "Students can read their own consistency challenges"
  on public.study_consistency_challenges for select to authenticated using (user_id = (select auth.uid()));
create policy "Students can create their own consistency challenges"
  on public.study_consistency_challenges for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Students can update their own consistency challenges"
  on public.study_consistency_challenges for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.get_study_consistency_days()
returns table (
  activity_date date, study_minutes integer, goal_minutes integer, goal_met boolean,
  tracking_start_date date, current_goal_minutes integer
)
language sql stable security invoker set search_path = ''
as $$
  with profile as (
    select sp.id, sp.daily_study_goal_minutes,
      case when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
        then sp.timezone else 'Asia/Kolkata' end as timezone_name
    from public.student_profiles sp where sp.id = (select auth.uid())
  ),
  clock as (
    select p.*, (now() at time zone p.timezone_name)::date as local_today from profile p
  ),
  bounds as (
    select c.*,
      coalesce((select min(h.effective_from) from public.study_consistency_goal_history h where h.user_id = c.id), c.local_today) as tracking_start
    from clock c
  ),
  dates as (
    select b.id, b.timezone_name, b.local_today, b.daily_study_goal_minutes, b.tracking_start,
      g.day_value::date as activity_date
    from bounds b
    cross join lateral generate_series(
      b.tracking_start::timestamp,
      b.local_today::timestamp, interval '1 day'
    ) as g(day_value)
  ),
  session_totals as (
    select (ss.ended_at at time zone b.timezone_name)::date as activity_date,
      sum(ss.duration_minutes)::integer as study_minutes
    from public.study_sessions ss cross join bounds b
    where ss.user_id = b.id and ss.status = 'completed' and ss.ended_at is not null
      and ss.session_source in ('focus_timer', 'practice_timer')
      and (ss.ended_at at time zone b.timezone_name)::date >= b.tracking_start
      and (ss.ended_at at time zone b.timezone_name)::date <= b.local_today
    group by 1
  )
  select d.activity_date, coalesce(s.study_minutes, 0)::integer,
    coalesce(h.goal_minutes, d.daily_study_goal_minutes)::integer,
    coalesce(s.study_minutes, 0) >= coalesce(h.goal_minutes, d.daily_study_goal_minutes),
    d.tracking_start, d.daily_study_goal_minutes
  from dates d
  left join session_totals s on s.activity_date = d.activity_date
  left join lateral (
    select gh.goal_minutes from public.study_consistency_goal_history gh
    where gh.user_id = d.id and gh.effective_from <= d.activity_date
    order by gh.effective_from desc limit 1
  ) h on true
  order by d.activity_date;
$$;
revoke all on function public.get_study_consistency_days() from public, anon;
grant execute on function public.get_study_consistency_days() to authenticated;

create or replace function public.get_study_consistency_challenges()
returns table (id uuid, duration_days integer, start_date date, status text, completed_at timestamptz, created_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select c.id, c.duration_days, c.start_date, c.status, c.completed_at, c.created_at
  from public.study_consistency_challenges c
  where c.user_id = (select auth.uid()) order by c.created_at desc limit 20;
$$;
revoke all on function public.get_study_consistency_challenges() from public, anon;
grant execute on function public.get_study_consistency_challenges() to authenticated;

create or replace function public.create_study_consistency_challenge(p_duration_days integer)
returns table (id uuid, duration_days integer, start_date date, status text, completed_at timestamptz, created_at timestamptz)
language plpgsql security invoker set search_path = ''
as $$
declare v_user_id uuid := auth.uid(); v_timezone text; v_start_date date;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_duration_days not in (7, 10, 30, 50, 100) then raise exception 'Choose a 7, 10, 30, 50 or 100-day challenge'; end if;
  select case when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
    then sp.timezone else 'Asia/Kolkata' end into v_timezone
  from public.student_profiles sp where sp.id = v_user_id;
  if v_timezone is null then raise exception 'Complete your student profile first'; end if;
  v_start_date := (now() at time zone v_timezone)::date;
  return query
  insert into public.study_consistency_challenges (user_id, duration_days, start_date)
  values (v_user_id, p_duration_days, v_start_date)
  returning study_consistency_challenges.id, study_consistency_challenges.duration_days,
    study_consistency_challenges.start_date, study_consistency_challenges.status,
    study_consistency_challenges.completed_at, study_consistency_challenges.created_at;
end;
$$;
revoke all on function public.create_study_consistency_challenge(integer) from public, anon;
grant execute on function public.create_study_consistency_challenge(integer) to authenticated;

create or replace function public.sync_study_consistency_challenges()
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  with today as (
    select (now() at time zone case
      when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
      then sp.timezone else 'Asia/Kolkata' end)::date as local_today
    from public.student_profiles sp where sp.id = (select auth.uid())
  ),
  checks as (
    select c.id, t.local_today,
      bool_or(d.day_value::date < t.local_today and not coalesce(day.goal_met, false)) as missed_before_today,
      bool_and(coalesce(day.goal_met, false)) as all_elapsed_days_met
    from public.study_consistency_challenges c cross join today t
    cross join lateral generate_series(
      c.start_date::timestamp,
      least(t.local_today, (c.start_date + c.duration_days - 1)::date)::timestamp,
      interval '1 day'
    ) as d(day_value)
    left join lateral (
      select sc.goal_met from public.get_study_consistency_days() sc
      where sc.activity_date = d.day_value::date limit 1
    ) day on true
    where c.user_id = (select auth.uid()) and c.status = 'active'
    group by c.id, t.local_today
  )
  update public.study_consistency_challenges c
  set status = case
      when checks.missed_before_today then 'missed'
      when c.start_date + c.duration_days - 1 <= checks.local_today and checks.all_elapsed_days_met then 'completed'
      else 'active' end,
    completed_at = case
      when not checks.missed_before_today
        and c.start_date + c.duration_days - 1 <= checks.local_today
        and checks.all_elapsed_days_met then now() else null end
  from checks where c.id = checks.id;
end;
$$;
revoke all on function public.sync_study_consistency_challenges() from public, anon;
grant execute on function public.sync_study_consistency_challenges() to authenticated;

-- Idempotent writes prevent double-counting when a request is retried.
create or replace function public.record_study_session(
  p_task_id uuid, p_topic_id uuid, p_activity_type text, p_duration_minutes integer,
  p_idempotency_key uuid, p_session_source text, p_notes text default null
)
returns table (session_id uuid, task_id uuid, topic_id uuid, total_task_minutes integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topic_id uuid := p_topic_id;
  v_actual integer := 0;
  v_task_status text;
  v_session_id uuid;
  v_existing public.study_sessions%rowtype;
  v_now timestamptz := now();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_idempotency_key is null then raise exception 'A session idempotency key is required'; end if;
  if p_duration_minutes is null or p_duration_minutes not between 1 and 480 then raise exception 'Session duration must be between 1 and 480 minutes'; end if;
  if p_activity_type is null or p_activity_type not in ('learning','practice','revision','lecture','other') then raise exception 'Invalid study activity type'; end if;
  if p_session_source is null or p_session_source not in ('focus_timer','practice_timer','manual_task_log','legacy') then raise exception 'Invalid study session source'; end if;

  select ss.* into v_existing from public.study_sessions ss
  where ss.user_id = v_user_id and ss.idempotency_key = p_idempotency_key;
  if found then
    if v_existing.task_id is distinct from p_task_id
      or v_existing.activity_type is distinct from p_activity_type
      or v_existing.duration_minutes is distinct from p_duration_minutes
      or v_existing.session_source is distinct from p_session_source
      or (p_topic_id is not null and v_existing.topic_id is distinct from p_topic_id) then
      raise exception 'This session key was already used for a different session';
    end if;
    if v_existing.task_id is not null then
      select coalesce(st.actual_minutes, 0) into v_actual from public.study_tasks st
      where st.id = v_existing.task_id and st.user_id = v_user_id;
    end if;
    return query select v_existing.id, v_existing.task_id, v_existing.topic_id, coalesce(v_actual, 0);
    return;
  end if;

  if p_task_id is not null then
    select st.topic_id, coalesce(st.actual_minutes,0), st.status
      into v_topic_id, v_actual, v_task_status
    from public.study_tasks st where st.id = p_task_id and st.user_id = v_user_id for update;
    if not found or v_task_status in ('completed','cancelled') then raise exception 'Active study task not found'; end if;
    if p_topic_id is not null and v_topic_id is not null and p_topic_id <> v_topic_id then raise exception 'Session topic does not match the selected task'; end if;
    v_topic_id := coalesce(v_topic_id, p_topic_id);
  end if;

  insert into public.study_sessions
    (user_id, task_id, topic_id, activity_type, started_at, ended_at, duration_minutes, status, notes, session_source, idempotency_key)
  values
    (v_user_id, p_task_id, v_topic_id, p_activity_type,
     v_now - make_interval(mins => p_duration_minutes), v_now, p_duration_minutes, 'completed', p_notes, p_session_source, p_idempotency_key)
  on conflict (user_id, idempotency_key) where idempotency_key is not null do nothing
  returning id into v_session_id;

  if v_session_id is null then
    select ss.* into v_existing from public.study_sessions ss
    where ss.user_id = v_user_id and ss.idempotency_key = p_idempotency_key;
    if v_existing.task_id is distinct from p_task_id
      or v_existing.activity_type is distinct from p_activity_type
      or v_existing.duration_minutes is distinct from p_duration_minutes
      or v_existing.session_source is distinct from p_session_source then
      raise exception 'This session key was already used for a different session';
    end if;
    if v_existing.task_id is not null then
      select coalesce(st.actual_minutes, 0) into v_actual from public.study_tasks st
      where st.id = v_existing.task_id and st.user_id = v_user_id;
    end if;
    return query select v_existing.id, v_existing.task_id, v_existing.topic_id, coalesce(v_actual, 0);
    return;
  end if;

  if p_task_id is not null then
    v_actual := v_actual + p_duration_minutes;
    update public.study_tasks set actual_minutes = v_actual,
      started_at = coalesce(started_at, v_now - make_interval(mins => p_duration_minutes)),
      status = 'in_progress', updated_at = v_now
    where id = p_task_id and user_id = v_user_id;
  end if;
  return query select v_session_id, p_task_id, v_topic_id, v_actual;
end;
$$;
revoke all on function public.record_study_session(uuid,uuid,text,integer,uuid,text,text) from public, anon;
grant execute on function public.record_study_session(uuid,uuid,text,integer,uuid,text,text) to authenticated;

-- Old clients continue to work, but their unclassified activity is not eligible.
create or replace function public.record_study_session(
  p_task_id uuid, p_topic_id uuid, p_activity_type text, p_duration_minutes integer, p_notes text default null
)
returns table (session_id uuid, task_id uuid, topic_id uuid, total_task_minutes integer)
language plpgsql security definer set search_path = ''
as $$
begin
  return query select * from public.record_study_session(
    p_task_id, p_topic_id, p_activity_type, p_duration_minutes, gen_random_uuid(), 'legacy', p_notes
  );
end;
$$;
revoke all on function public.record_study_session(uuid,uuid,text,integer,text) from public, anon;
grant execute on function public.record_study_session(uuid,uuid,text,integer,text) to authenticated;
