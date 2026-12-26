-- Rollback-only full-bank audit: compare all 27 published CS-1 questions
-- with the official final-key values, then exercise the real evaluator.
begin;
create temporary table gc_pyq_test_ids on commit drop as
select gen_random_uuid() user_id, gen_random_uuid() attempt_id;
create temporary table gc_expected_pyq(
  question_number integer primary key,
  topic_name text not null,
  question_type text not null,
  marks numeric not null,
  negative_marks numeric not null,
  pdf_page integer not null,
  expected_answer jsonb not null,
  response jsonb not null
) on commit drop;
create temporary table gc_pyq_eval_results(
  question_number integer,
  question_type text,
  marks_awarded numeric,
  max_marks numeric
) on commit drop;

insert into gc_expected_pyq values
(14,'Instruction Set and Addressing Modes','single_choice',1,0.333333333,11,'{"answer":"B"}','"B"'),
(16,'Instruction Pipelining','single_choice',1,0.333333333,13,'{"answer":"B"}','"B"'),
(18,'Transport Layer','single_choice',1,0.333333333,14,'{"answer":"D"}','"D"'),
(19,'Application Layer','multi_select',1,0,14,'{"answers":["A","C","D"]}','["D","C","A"]'),
(21,'Boolean Algebra and Minimization','multi_select',1,0,15,'{"answers":["A","C"]}','["C","A"]'),
(29,'Concurrency and Deadlocks','multi_select',1,0,22,'{"answers":["A","C"]}','["C","A"]'),
(30,'Data Models and SQL','multi_select',1,0,22,'{"answers":["C","D"]}','["D","C"]'),
(31,'Integrity Constraints and Normal Forms','multi_select',1,0,23,'{"answers":["A","B","C"]}','["C","B","A"]'),
(32,'Calculus','numeric',1,0,23,'{"min":3,"max":3}','3'),
(33,'Trees and Graphs','numeric',1,0,23,'{"min":11,"max":11}','11'),
(34,'Programming in C','numeric',1,0,24,'{"min":9,"max":9}','9'),
(35,'Concurrency and Deadlocks','numeric',1,0,24,'{"min":6,"max":6}','6'),
(36,'Number Representation and Arithmetic','single_choice',2,0.666666667,25,'{"answer":"C"}','"C"'),
(37,'Combinational and Sequential Circuits','single_choice',2,0.666666667,26,'{"answer":"B"}','"B"'),
(38,'Memory Hierarchy and Interfacing','single_choice',2,0.666666667,27,'{"answer":"A"}','"A"'),
(39,'Linear Data Structures','single_choice',2,0.666666667,28,'{"answer":"B"}','"B"'),
(40,'Trees and Graphs','single_choice',2,0.666666667,29,'{"answer":"D"}','"D"'),
(41,'Graph Algorithms','single_choice',2,0.666666667,30,'{"answer":"A"}','"A"'),
(57,'Trees and Graphs','numeric',2,0,44,'{"min":34,"max":34}','34'),
(58,'Probability and Statistics','numeric',2,0,44,'{"min":4.24,"max":4.26}','4.25'),
(59,'File Systems','numeric',2,0,44,'{"min":77.3,"max":77.3}','77.3'),
(60,'Instruction Pipelining','numeric',2,0,44,'{"min":95,"max":95}','95'),
(61,'Recursion','numeric',2,0,45,'{"min":65536,"max":65536}','65536'),
(62,'Trees and Graphs','numeric',2,0,45,'{"min":7,"max":7}','7'),
(63,'Processes, Threads and System Calls','numeric',2,0,46,'{"min":4,"max":4}','4'),
(64,'CPU and I/O Scheduling','numeric',2,0,46,'{"min":9.5,"max":9.5}','9.5'),
(65,'Integrity Constraints and Normal Forms','numeric',2,0,46,'{"min":6,"max":6}','6');

grant select on gc_expected_pyq to authenticated;
grant select on gc_pyq_test_ids to authenticated;
grant insert,select on gc_pyq_eval_results to authenticated;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_id,'authenticated','authenticated','pyq-audit-'||left(user_id::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
from gc_pyq_test_ids;

-- Compare the stored private keys with the independently transcribed official final key
-- while running as the database owner; authenticated clients never read this schema.
do $$
declare v_expected record; v_question record;
begin
  for v_expected in select * from gc_expected_pyq order by question_number loop
    select q.id,q.question_type,q.marks,q.negative_marks,q.source_url,q.answer_key_url,
           t.name topic_name,k.answer_key
      into v_question
      from public.assessment_questions q
      join public.topics t on t.id=q.topic_id
      join gc_private.assessment_question_keys k on k.question_id=q.id
     where q.source_reference='GATE 2026 CS-1 · Q'||v_expected.question_number
       and q.source_type='official_pyq' and q.review_status='published';
    if not found then raise exception 'Missing published question Q%',v_expected.question_number; end if;
    if v_question.topic_name<>v_expected.topic_name then raise exception 'Topic mismatch Q%',v_expected.question_number; end if;
    if v_question.question_type<>v_expected.question_type then raise exception 'Type mismatch Q%',v_expected.question_number; end if;
    if v_question.marks<>v_expected.marks then raise exception 'Marks mismatch Q%',v_expected.question_number; end if;
    if v_question.negative_marks<>v_expected.negative_marks then raise exception 'Negative marks mismatch Q%',v_expected.question_number; end if;
    if v_question.answer_key<>v_expected.expected_answer then raise exception 'Official answer-key mismatch Q%',v_expected.question_number; end if;
    if v_question.source_url<>'https://gate2026.iitg.ac.in/doc/download/2026/QPs/CS1.pdf#page='||v_expected.pdf_page then
      raise exception 'Official question-paper page mismatch Q%',v_expected.question_number;
    end if;
    if v_question.answer_key_url<>'https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf' then
      raise exception 'Official answer-key URL mismatch Q%',v_expected.question_number;
    end if;
  end loop;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select user_id::text from gc_pyq_test_ids),true);

do $$
declare
  v_expected record;
  v_question_id uuid;
  v_result record;
  v_user uuid;
  v_attempt uuid;
begin
  select user_id,attempt_id into v_user,v_attempt from gc_pyq_test_ids;
  insert into public.assessment_attempts(id,user_id) values(v_attempt,v_user);

  for v_expected in select * from gc_expected_pyq order by question_number loop
    select q.id into v_question_id
      from public.assessment_questions q
     where q.source_reference='GATE 2026 CS-1 · Q'||v_expected.question_number
       and q.source_type='official_pyq' and q.review_status='published';
    if not found then raise exception 'Question not visible to authenticated client Q%',v_expected.question_number; end if;

    select * into v_result
      from public.evaluate_assessment_question_v2(v_attempt,v_question_id,v_expected.response);
    if v_result.is_correct is not true or v_result.marks_awarded<>v_expected.marks
       or v_result.max_marks<>v_expected.marks then
      raise exception 'Evaluation mismatch Q%: correct %, awarded %, max %',
        v_expected.question_number,v_result.is_correct,v_result.marks_awarded,v_result.max_marks;
    end if;
    insert into gc_pyq_eval_results values(
      v_expected.question_number,v_expected.question_type,v_result.marks_awarded,v_result.max_marks
    );
  end loop;
end $$;

select question_type,count(*) evaluated,sum(marks_awarded) awarded_marks,sum(max_marks) maximum_marks
from gc_pyq_eval_results group by question_type order by question_type;
select count(*) as all_27_verified from gc_pyq_eval_results;
rollback;
