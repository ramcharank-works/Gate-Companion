-- Rollback-only authenticated integration test for the connected student journey.
begin;
create temporary table gc_flow_test_ids on commit drop as
select gen_random_uuid() user_id,gen_random_uuid() attempt_id,gen_random_uuid() revision_id;
create temporary table gc_flow_test_results(
 profiles int, topic_progress int, submitted_attempts int, question_attempts int,
 sessions int, session_minutes int, revision_items int, revision_events int,
 awarded_marks numeric, revision_interval int, revision_count int
) on commit drop;
grant select on gc_flow_test_ids to authenticated;
grant select,insert on gc_flow_test_results to authenticated;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated','flow-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_flow_test_ids;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_flow_test_ids),true);

do $$
declare
  v_user uuid;
  v_topic uuid;
  v_question uuid;
  v_attempt uuid;
  v_revision uuid;
  v_eval record;
  v_session record;
  v_review record;
begin
  select user_id,attempt_id,revision_id into v_user,v_attempt,v_revision from gc_flow_test_ids;
  select id into v_topic from public.topics order by name limit 1;
  select id into v_question from public.assessment_questions
    where source_reference='GATE 2026 CS-1 · Q14' and review_status='published';

  insert into public.topic_progress(user_id,topic_id,status,confidence)
  values(v_user,v_topic,'learning',3);
  insert into public.assessment_attempts(id,user_id,assessment_type,status)
  values(v_attempt,v_user,'quick_check','in_progress');

  select * into v_eval
  from public.evaluate_assessment_question_v2(v_attempt,v_question,'"B"'::jsonb);
  if not v_eval.is_correct or v_eval.marks_awarded <> 1 then
    raise exception 'Official PYQ evaluation failed';
  end if;
  perform public.close_assessment_attempt(v_attempt,'submitted');

  select * into v_session
  from public.record_study_session(null,v_topic,'learning',25,'Rollback-only integration test');

  insert into public.revision_items(id,user_id,topic_id,due_at)
  values(v_revision,v_user,v_topic,now());
  select * into v_review
  from public.record_revision_review(v_revision,'good',5,'Rollback-only integration test');

  insert into gc_flow_test_results
  select
    (select count(*)::int from public.student_profiles where id=v_user),
    (select count(*)::int from public.topic_progress where user_id=v_user),
    (select count(*)::int from public.assessment_attempts where user_id=v_user and status='submitted'),
    (select count(*)::int from public.question_attempts where user_id=v_user and is_correct),
    (select count(*)::int from public.study_sessions where user_id=v_user),
    (select coalesce(sum(duration_minutes),0)::int from public.study_sessions where user_id=v_user),
    (select count(*)::int from public.revision_items where user_id=v_user),
    (select count(*)::int from public.revision_events where user_id=v_user),
    v_eval.marks_awarded,v_review.next_interval_days,v_review.review_count;
end $$;

select * from gc_flow_test_results;
rollback;
