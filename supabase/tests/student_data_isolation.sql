-- Rollback-only RLS isolation test with two synthetic authenticated users.
begin;
create temporary table gc_rls_test_ids on commit drop as
select gen_random_uuid() user_a,gen_random_uuid() user_b,
       gen_random_uuid() attempt_a,gen_random_uuid() attempt_b;
create temporary table gc_rls_results(
 account text, profiles int, progress int, attempts int,
 question_attempts int, sessions int, revision_items int, revision_events int,
 bookmarks int, course_topic_progress int
) on commit drop;
grant select on gc_rls_test_ids to authenticated;
grant select,insert on gc_rls_results to authenticated;

insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select user_a,'authenticated','authenticated','rls-a-'||left(user_a::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now() from gc_rls_test_ids
union all
select user_b,'authenticated','authenticated','rls-b-'||left(user_b::text,8)||'@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now() from gc_rls_test_ids;

insert into public.topic_progress(user_id,topic_id,status,confidence)
select ids.user_a,t.id,'learning',2 from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t
union all
select ids.user_b,t.id,'learning',4 from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t;

insert into public.assessment_attempts(id,user_id,status)
select attempt_a,user_a,'in_progress' from gc_rls_test_ids
union all select attempt_b,user_b,'in_progress' from gc_rls_test_ids;

insert into public.question_attempts(assessment_attempt_id,user_id,question_id,response,is_correct,marks_awarded,max_marks)
select ids.attempt_a,ids.user_a,q.id,'"A"'::jsonb,false,-0.333333,1
from gc_rls_test_ids ids cross join public.assessment_questions q where q.source_reference='GATE 2026 CS-1 · Q14'
union all
select ids.attempt_b,ids.user_b,q.id,'"B"'::jsonb,true,1,1
from gc_rls_test_ids ids cross join public.assessment_questions q where q.source_reference='GATE 2026 CS-1 · Q14';

insert into public.study_sessions(user_id,topic_id,activity_type,duration_minutes,status)
select ids.user_a,t.id,'learning',10,'completed' from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t
union all
select ids.user_b,t.id,'learning',20,'completed' from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t;

insert into public.revision_items(user_id,topic_id,due_at)
select ids.user_a,t.id,now()+interval '1 day' from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t
union all
select ids.user_b,t.id,now()+interval '1 day' from gc_rls_test_ids ids cross join lateral (select id from public.topics order by name limit 1) t;

insert into public.revision_events(user_id,revision_item_id,topic_id,quality)
select ri.user_id,ri.id,ri.topic_id,'good'
from public.revision_items ri join gc_rls_test_ids ids on ri.user_id in (ids.user_a,ids.user_b);

insert into public.question_bookmarks(user_id,question_id)
select ids.user_a,q.id from gc_rls_test_ids ids
cross join lateral (select id from public.assessment_questions order by created_at limit 1) q
union all
select ids.user_b,q.id from gc_rls_test_ids ids
cross join lateral (select id from public.assessment_questions order by created_at limit 1) q;

insert into public.course_topic_progress(user_id,course_topic_id,status)
select ids.user_a,ct.id,'learning' from gc_rls_test_ids ids
cross join lateral (select id from public.course_topics order by sort_order limit 1) ct
union all
select ids.user_b,ct.id,'completed' from gc_rls_test_ids ids
cross join lateral (select id from public.course_topics order by sort_order limit 1) ct;

set local role authenticated;
with claim as materialized (
 select set_config('request.jwt.claim.sub',user_a::text,true) from gc_rls_test_ids
)
insert into gc_rls_results
select 'A',
 (select count(*)::int from public.student_profiles),
 (select count(*)::int from public.topic_progress),
 (select count(*)::int from public.assessment_attempts),
 (select count(*)::int from public.question_attempts),
 (select count(*)::int from public.study_sessions),
 (select count(*)::int from public.revision_items),
 (select count(*)::int from public.revision_events),
 (select count(*)::int from public.question_bookmarks),
 (select count(*)::int from public.course_topic_progress)
from claim;

with claim as materialized (
 select set_config('request.jwt.claim.sub',user_b::text,true) from gc_rls_test_ids
)
insert into gc_rls_results
select 'B',
 (select count(*)::int from public.student_profiles),
 (select count(*)::int from public.topic_progress),
 (select count(*)::int from public.assessment_attempts),
 (select count(*)::int from public.question_attempts),
 (select count(*)::int from public.study_sessions),
 (select count(*)::int from public.revision_items),
 (select count(*)::int from public.revision_events),
 (select count(*)::int from public.question_bookmarks),
 (select count(*)::int from public.course_topic_progress)
from claim;


do $test$
declare
  v_a uuid;
  v_b uuid;
  v_rows integer;
begin
  select user_a,user_b into v_a,v_b from gc_rls_test_ids;

  perform set_config('request.jwt.claim.sub',v_a::text,true);
  update public.student_profiles set display_name='cross-account-write-attempt' where id=v_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account A modified Account B profile'; end if;
  update public.topic_progress set confidence=5 where user_id=v_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account A modified Account B topic progress'; end if;
  update public.revision_items set due_at=now()+interval '30 days' where user_id=v_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account A modified Account B revision item'; end if;
  delete from public.revision_items where user_id=v_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account A deleted Account B revision item'; end if;

  perform set_config('request.jwt.claim.sub',v_b::text,true);
  update public.student_profiles set display_name='cross-account-write-attempt' where id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B modified Account A profile'; end if;
  update public.topic_progress set confidence=5 where user_id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B modified Account A topic progress'; end if;
  update public.revision_items set due_at=now()+interval '30 days' where user_id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B modified Account A revision item'; end if;
  delete from public.revision_items where user_id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B deleted Account A revision item'; end if;
  update public.course_topic_progress set status='completed' where user_id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B modified Account A university-course progress'; end if;
  delete from public.question_bookmarks where user_id=v_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Account B deleted Account A question bookmark'; end if;
end $test$;

select * from gc_rls_results order by account;
rollback;
