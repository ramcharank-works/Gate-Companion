-- Returns only the signed-in student's qualifying activity dates.
-- A study day counts after 10+ minutes in a completed focus session,
-- at least one submitted practice answer, or at least one completed revision.
-- This is an activity indicator, not a mastery or productivity score.
create or replace function public.get_study_streak_days(p_timezone text default 'Asia/Kolkata')
returns table (
  activity_date date,
  study_minutes integer,
  practice_answers integer,
  revision_reviews integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with valid_timezone as (
    select case
      when exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone)
      then p_timezone
      else 'Asia/Kolkata'
    end as timezone_name
  ),
  local_today as (
    select (now() at time zone timezone_name)::date as today, timezone_name
    from valid_timezone
  ),
  activity_rows as (
    select
      (ss.started_at at time zone lt.timezone_name)::date as activity_date,
      sum(ss.duration_minutes)::integer as study_minutes,
      0::integer as practice_answers,
      0::integer as revision_reviews
    from public.study_sessions ss
    cross join local_today lt
    where ss.user_id = (select auth.uid())
      and ss.status = 'completed'
      and ss.duration_minutes >= 10
      and (ss.started_at at time zone lt.timezone_name)::date >= lt.today - 364
      and (ss.started_at at time zone lt.timezone_name)::date <= lt.today
    group by 1

    union all

    select
      (qa.answered_at at time zone lt.timezone_name)::date,
      0::integer,
      count(*)::integer,
      0::integer
    from public.question_attempts qa
    cross join local_today lt
    where qa.user_id = (select auth.uid())
      and (qa.answered_at at time zone lt.timezone_name)::date >= lt.today - 364
      and (qa.answered_at at time zone lt.timezone_name)::date <= lt.today
    group by 1

    union all

    select
      (re.reviewed_at at time zone lt.timezone_name)::date,
      0::integer,
      0::integer,
      count(*)::integer
    from public.revision_events re
    cross join local_today lt
    where re.user_id = (select auth.uid())
      and (re.reviewed_at at time zone lt.timezone_name)::date >= lt.today - 364
      and (re.reviewed_at at time zone lt.timezone_name)::date <= lt.today
    group by 1
  )
  select
    activity_date,
    sum(study_minutes)::integer,
    sum(practice_answers)::integer,
    sum(revision_reviews)::integer
  from activity_rows
  group by activity_date
  order by activity_date;
$$;

revoke all on function public.get_study_streak_days(text) from public, anon;
grant execute on function public.get_study_streak_days(text) to authenticated;
