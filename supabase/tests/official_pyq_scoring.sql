-- Rollback-only GATE marking tests against the published official CS-1 seed questions.
begin;
create temporary table gc_scoring_test_ids on commit drop as
select gen_random_uuid() user_id, gen_random_uuid() attempt_1, gen_random_uuid() attempt_2,
       gen_random_uuid() attempt_3, gen_random_uuid() attempt_4, gen_random_uuid() attempt_5,
       gen_random_uuid() attempt_6, gen_random_uuid() attempt_7;
create temporary table gc_scoring_results(
 case_name text, is_correct boolean, marks_awarded numeric, max_marks numeric
) on commit drop;
grant select on gc_scoring_test_ids to authenticated;
grant select,insert on gc_scoring_results to authenticated;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated','score-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_scoring_test_ids;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_scoring_test_ids),true);

do $$
declare
  v_user uuid;
  v_attempt uuid;
  v_result record;
  v_q_mcq uuid;
  v_q_msq uuid;
  v_q_nat uuid;
  v_q_mcq_2 uuid;
  v_ids record;
begin
  select * into v_ids from gc_scoring_test_ids;
  v_user:=v_ids.user_id;
  select id into v_q_mcq from public.assessment_questions where source_reference='GATE 2026 CS-1 · Q14';
  select id into v_q_msq from public.assessment_questions where source_reference='GATE 2026 CS-1 · Q19';
  select id into v_q_nat from public.assessment_questions where source_reference='GATE 2026 CS-1 · Q58';
  select id into v_q_mcq_2 from public.assessment_questions where source_reference='GATE 2026 CS-1 · Q36';

  v_attempt:=v_ids.attempt_1;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_mcq,'"A"'::jsonb);
  if v_result.is_correct or abs(v_result.marks_awarded + 0.333333333) > 0.000001 then raise exception 'MCQ negative mark failed'; end if;
  insert into gc_scoring_results values('MCQ incorrect',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_2;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_mcq,'"B"'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 1 then raise exception 'MCQ correct mark failed'; end if;
  insert into gc_scoring_results values('MCQ correct',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_3;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_msq,'["D","A","C"]'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 1 then raise exception 'MSQ order-independent match failed'; end if;
  insert into gc_scoring_results values('MSQ exact set',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_4;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_msq,'["A","C"]'::jsonb);
  if v_result.is_correct or v_result.marks_awarded <> 0 then raise exception 'MSQ partial answer must score zero'; end if;
  insert into gc_scoring_results values('MSQ partial set',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_5;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_nat,'4.25'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 2 then raise exception 'NAT in-range value failed'; end if;
  insert into gc_scoring_results values('NAT exact value',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_6;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_nat,'4.27'::jsonb);
  if v_result.is_correct or v_result.marks_awarded <> 0 then raise exception 'NAT out-of-range value failed'; end if;
  insert into gc_scoring_results values('NAT outside range',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  v_attempt:=v_ids.attempt_7;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);
  select * into v_result from public.evaluate_assessment_question_v2(v_attempt,v_q_mcq_2,'"A"'::jsonb);
  if v_result.is_correct or abs(v_result.marks_awarded + 0.666666667) > 0.000001 then raise exception 'Two-mark MCQ negative mark failed'; end if;
  insert into gc_scoring_results values('Two-mark MCQ incorrect',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);
end $$;

select * from gc_scoring_results order by case_name;
rollback;
