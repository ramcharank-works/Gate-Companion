-- Rollback-only scoring tests using synthetic original-practice fixtures.
-- These fixtures are never committed to the student question bank.
begin;
create temporary table gc_scoring_test_ids on commit drop as
select gen_random_uuid() user_id,
       gen_random_uuid() q_mcq,gen_random_uuid() q_msq,gen_random_uuid() q_nat,gen_random_uuid() q_mcq2,
       gen_random_uuid() attempt_1,gen_random_uuid() attempt_2,gen_random_uuid() attempt_3,
       gen_random_uuid() attempt_4,gen_random_uuid() attempt_5,gen_random_uuid() attempt_6,
       gen_random_uuid() attempt_7;
create temporary table gc_scoring_results(case_name text,is_correct boolean,marks_awarded numeric,max_marks numeric) on commit drop;
grant select on gc_scoring_test_ids to authenticated;
grant select,insert on gc_scoring_results to authenticated;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated','score-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_scoring_test_ids;

insert into public.assessment_questions(id,topic_id,subtopic_id,question_type,prompt,options,source_type,review_status,marks,negative_marks)
select q_mcq,t.id,st.id,'single_choice','TEST FIXTURE: choose the correct option.','[{"label":"A","text":"Option A"},{"label":"B","text":"Option B"},{"label":"C","text":"Option C"},{"label":"D","text":"Option D"}]'::jsonb,'original','published',1,0.333333
from gc_scoring_test_ids ids
cross join public.topics t
join public.topics st on st.parent_id=t.id
where t.code='GATE.CS.EM.T01' and st.code='GATE.CS.EM.T01.S01'
union all
select q_msq,t.id,st.id,'multi_select','TEST FIXTURE: select the exact set of correct options.','[{"label":"A","text":"Option A"},{"label":"B","text":"Option B"},{"label":"C","text":"Option C"},{"label":"D","text":"Option D"}]'::jsonb,'original','published',1,0
from gc_scoring_test_ids ids
cross join public.topics t
join public.topics st on st.parent_id=t.id
where t.code='GATE.CS.EM.T01' and st.code='GATE.CS.EM.T01.S01'
union all
select q_nat,t.id,st.id,'numeric','TEST FIXTURE: enter a number in the accepted range.','[]'::jsonb,'original','published',2,0
from gc_scoring_test_ids ids
cross join public.topics t
join public.topics st on st.parent_id=t.id
where t.code='GATE.CS.EM.T01' and st.code='GATE.CS.EM.T01.S01'
union all
select q_mcq2,t.id,st.id,'single_choice','TEST FIXTURE: two-mark MCQ negative-marking check.','[{"label":"A","text":"Option A"},{"label":"B","text":"Option B"},{"label":"C","text":"Option C"},{"label":"D","text":"Option D"}]'::jsonb,'original','published',2,0.666667
from gc_scoring_test_ids ids
cross join public.topics t
join public.topics st on st.parent_id=t.id
where t.code='GATE.CS.EM.T01' and st.code='GATE.CS.EM.T01.S01';

insert into gc_private.assessment_question_keys(question_id,answer_key,explanation)
select q_mcq,'{"answer":"B"}'::jsonb,'Synthetic test key: option B is correct.'
from gc_scoring_test_ids
union all select q_msq,'{"answers":["A","C"]}'::jsonb,'Synthetic test key: exactly options A and C are correct.'
from gc_scoring_test_ids
union all select q_nat,'{"min":4.24,"max":4.26}'::jsonb,'Synthetic test key: accepted numeric range is 4.24 through 4.26.'
from gc_scoring_test_ids
union all select q_mcq2,'{"answer":"C"}'::jsonb,'Synthetic test key: option C is correct.'
from gc_scoring_test_ids;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_scoring_test_ids),true);

do $$
declare
  ids record;
  v_result record;
begin
  select * into ids from gc_scoring_test_ids;

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_1,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_1,ids.q_mcq,'"A"'::jsonb);
  if v_result.is_correct or abs(v_result.marks_awarded + 0.333333) > 0.00001 then raise exception 'One-mark MCQ negative mark failed'; end if;
  insert into gc_scoring_results values('1-mark MCQ incorrect',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_2,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_2,ids.q_mcq,'"B"'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 1 then raise exception 'One-mark MCQ correct mark failed'; end if;
  insert into gc_scoring_results values('1-mark MCQ correct',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_3,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_3,ids.q_msq,'["C","A"]'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 1 then raise exception 'MSQ order-independent exact set failed'; end if;
  insert into gc_scoring_results values('MSQ exact set',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_4,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_4,ids.q_msq,'["A"]'::jsonb);
  if v_result.is_correct or v_result.marks_awarded <> 0 then raise exception 'MSQ partial set must score zero'; end if;
  insert into gc_scoring_results values('MSQ partial set',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_5,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_5,ids.q_nat,'4.25'::jsonb);
  if not v_result.is_correct or v_result.marks_awarded <> 2 then raise exception 'NAT accepted range failed'; end if;
  insert into gc_scoring_results values('NAT in range',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_6,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_6,ids.q_nat,'4.27'::jsonb);
  if v_result.is_correct or v_result.marks_awarded <> 0 then raise exception 'NAT out-of-range must score zero'; end if;
  insert into gc_scoring_results values('NAT out of range',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);

  insert into public.assessment_attempts(id,user_id) values(ids.attempt_7,ids.user_id);
  select * into v_result from public.evaluate_assessment_question_v2(ids.attempt_7,ids.q_mcq2,'"A"'::jsonb);
  if v_result.is_correct or abs(v_result.marks_awarded + 0.666667) > 0.00001 then raise exception 'Two-mark MCQ negative mark failed'; end if;
  insert into gc_scoring_results values('2-mark MCQ incorrect',v_result.is_correct,v_result.marks_awarded,v_result.max_marks);
end $$;

select * from gc_scoring_results order by case_name;
rollback;
