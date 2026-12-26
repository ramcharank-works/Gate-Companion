-- Rollback-only integration test for the authenticated study streak summary.
begin;
create temporary table gc_streak_test_ids on commit drop as
select gen_random_uuid() as user_id;
insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated','streak-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_streak_test_ids;

insert into public.study_sessions(user_id,activity_type,started_at,ended_at,duration_minutes,status)
select user_id,'learning',
  ((date_trunc('day',now() at time zone 'UTC') - interval '1 day' + interval '12 hours') at time zone 'UTC'),
  ((date_trunc('day',now() at time zone 'UTC') - interval '1 day' + interval '12 hours' + interval '15 minutes') at time zone 'UTC'),
  15,'completed'
from gc_streak_test_ids;
-- A short session is intentionally below the streak threshold.
insert into public.study_sessions(user_id,activity_type,started_at,ended_at,duration_minutes,status)
select user_id,'learning',now()-interval '2 hours',now()-interval '1 hour 55 minutes',5,'completed'
from gc_streak_test_ids;

insert into public.revision_events(user_id,revision_item_id,topic_id,reviewed_at,quality)
select ids.user_id,null,t.id,
  ((date_trunc('day',now() at time zone 'UTC') - interval '1 day' + interval '12 hours') at time zone 'UTC'),
  'good'
from gc_streak_test_ids ids
cross join public.topics t
where t.code='GATE.CS.EM.T01';

grant select on gc_streak_test_ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_streak_test_ids),true);

do $$
declare
  v_date date;
  v_minutes integer;
  v_revisions integer;
begin
  select activity_date,study_minutes,revision_reviews
  into v_date,v_minutes,v_revisions
  from public.get_study_streak_days('UTC')
  where activity_date=(now() at time zone 'UTC')::date - 1;

  if v_date is null or v_minutes <> 15 or v_revisions <> 1 then
    raise exception 'Study streak summary mismatch: date %, minutes %, revisions %',v_date,v_minutes,v_revisions;
  end if;
end $$;
rollback;
