-- Keep challenge state server-managed: students can read their own rows,
-- while create/complete/miss transitions go through guarded RPCs only.
revoke insert, update on table public.study_consistency_challenges from authenticated;
drop policy if exists "Students can create their own consistency challenges" on public.study_consistency_challenges;
drop policy if exists "Students can update their own consistency challenges" on public.study_consistency_challenges;

create or replace function public.create_study_consistency_challenge(p_duration_days integer)
returns table (id uuid, duration_days integer, start_date date, status text, completed_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_timezone text;
  v_start_date date;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_duration_days not in (7, 10, 30, 50, 100) then
    raise exception 'Choose a 7, 10, 30, 50 or 100-day challenge';
  end if;
  select case
    when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
    then sp.timezone else 'Asia/Kolkata' end
  into v_timezone
  from public.student_profiles sp
  where sp.id = v_user_id;
  if v_timezone is null then raise exception 'Complete your student profile first'; end if;
  v_start_date := (now() at time zone v_timezone)::date;

  return query
  insert into public.study_consistency_challenges (user_id, duration_days, start_date)
  values (v_user_id, p_duration_days, v_start_date)
  returning study_consistency_challenges.id,
    study_consistency_challenges.duration_days,
    study_consistency_challenges.start_date,
    study_consistency_challenges.status,
    study_consistency_challenges.completed_at,
    study_consistency_challenges.created_at;
exception
  when unique_violation then
    raise exception 'You already have an active consistency challenge. Finish or miss it before starting another.';
end;
$$;
revoke all on function public.create_study_consistency_challenge(integer) from public, anon;
grant execute on function public.create_study_consistency_challenge(integer) to authenticated;

create or replace function public.sync_study_consistency_challenges()
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  with today as (
    select (now() at time zone case
      when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = sp.timezone)
      then sp.timezone else 'Asia/Kolkata' end)::date as local_today
    from public.student_profiles sp
    where sp.id = v_user_id
  ),
  checks as (
    select c.id, t.local_today,
      bool_or(d.day_value::date < t.local_today and not coalesce(day.goal_met, false)) as missed_before_today,
      bool_and(coalesce(day.goal_met, false)) as all_elapsed_days_met
    from public.study_consistency_challenges c
    cross join today t
    cross join lateral generate_series(
      c.start_date::timestamp,
      least(t.local_today, (c.start_date + c.duration_days - 1)::date)::timestamp,
      interval '1 day'
    ) as d(day_value)
    left join lateral (
      select sc.goal_met
      from public.get_study_consistency_days() sc
      where sc.activity_date = d.day_value::date
      limit 1
    ) day on true
    where c.user_id = v_user_id and c.status = 'active'
    group by c.id, t.local_today
  )
  update public.study_consistency_challenges c
  set status = case
      when checks.missed_before_today then 'missed'
      when c.start_date + c.duration_days - 1 <= checks.local_today
        and checks.all_elapsed_days_met then 'completed'
      else 'active' end,
    completed_at = case
      when not checks.missed_before_today
        and c.start_date + c.duration_days - 1 <= checks.local_today
        and checks.all_elapsed_days_met then now()
      else null end
  from checks
  where c.id = checks.id and c.user_id = v_user_id;
end;
$$;
revoke all on function public.sync_study_consistency_challenges() from public, anon;
grant execute on function public.sync_study_consistency_challenges() to authenticated;
