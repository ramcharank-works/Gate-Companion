-- Rollback-only verification of all published original practice questions.
-- Runs against real published question rows and the protected evaluation RPC.
-- Synthetic account, attempts and attempt records are rolled back at the end.
begin;

create temporary table gc_bank_test_user on commit drop as
select gen_random_uuid() as user_id;
grant select on gc_bank_test_user to authenticated;

create temporary table gc_bank_test_fixtures on commit drop as
select
  q.id,
  q.question_type,
  q.marks,
  q.negative_marks,
  case
    when q.question_type = 'single_choice' then to_jsonb(k.answer_key->>'answer')
    when q.question_type = 'multi_select' then k.answer_key->'answers'
    else to_jsonb((k.answer_key->>'min')::numeric)
  end as correct_response,
  case when q.question_type = 'single_choice' and q.negative_marks > 0 then (
    select to_jsonb(o.item->>'value')
    from jsonb_array_elements(q.options) as o(item)
    where o.item->>'value' <> coalesce(k.answer_key->>'answer', k.answer_key #>> '{}')
    limit 1
  ) end as wrong_response
from public.assessment_questions q
join gc_private.assessment_question_keys k on k.question_id = q.id
where q.review_status = 'published'
  and q.source_type = 'original';

grant select on gc_bank_test_fixtures to authenticated;

do $preflight$
begin
  if exists (
    select 1 from public.assessment_questions q
    left join gc_private.assessment_question_keys k on k.question_id=q.id
    where q.review_status='published' and q.source_type='original'
      and (k.question_id is null or length(trim(k.explanation))=0 or q.subtopic_id is null
           or q.difficulty not in ('easy','medium','hard'))
  ) then
    raise exception 'A published original question has missing key, explanation, subtopic or difficulty';
  end if;
end
$preflight$;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated',
       'gc-bank-test-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_bank_test_user;

create temporary table gc_bank_test_results(correct_answer_cases int, negative_marking_cases int) on commit drop;
grant insert,select on gc_bank_test_results to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_bank_test_user),true);

do $test$
declare
  q record;
  v_attempt uuid;
  v_eval record;
  v_correct_count int := 0;
  v_negative_count int := 0;
begin
  for q in select * from gc_bank_test_fixtures order by id loop
    v_attempt := gen_random_uuid();
    insert into public.assessment_attempts(id,user_id,assessment_type,status)
    values(v_attempt,auth.uid(),'quick_check','in_progress');

    select * into v_eval
    from public.evaluate_assessment_question_v2(v_attempt,q.id,q.correct_response);

    if not v_eval.is_correct or v_eval.marks_awarded <> q.marks then
      raise exception 'Correct-answer scoring failed for question %',q.id;
    end if;

    perform public.close_assessment_attempt(v_attempt,'submitted');
    v_correct_count := v_correct_count + 1;

    if q.wrong_response is not null then
      v_attempt := gen_random_uuid();
      insert into public.assessment_attempts(id,user_id,assessment_type,status)
      values(v_attempt,auth.uid(),'quick_check','in_progress');

      select * into v_eval
      from public.evaluate_assessment_question_v2(v_attempt,q.id,q.wrong_response);

      if v_eval.is_correct or v_eval.marks_awarded <> -q.negative_marks then
        raise exception 'Negative-marking scoring failed for question %',q.id;
      end if;

      perform public.close_assessment_attempt(v_attempt,'submitted');
      v_negative_count := v_negative_count + 1;
    end if;
  end loop;

  insert into gc_bank_test_results values(v_correct_count,v_negative_count);
end
$test$;

select * from gc_bank_test_results;
rollback;
