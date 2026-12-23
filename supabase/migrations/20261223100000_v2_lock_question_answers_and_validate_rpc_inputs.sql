-- Keep one immutable answer record per question in an assessment attempt.
-- Validate nullable RPC inputs explicitly (SQL three-valued logic makes "NULL NOT IN"
-- evaluate to NULL rather than TRUE).
create or replace function public.evaluate_assessment_question(
  p_attempt_id uuid,
  p_question_id uuid,
  p_response jsonb
)
returns table(is_correct boolean, correct_answer jsonb, explanation text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_answer jsonb;
  v_explanation text;
  v_correct boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_response is null then
    raise exception 'An answer is required';
  end if;

  select aa.status into v_status
  from public.assessment_attempts aa
  where aa.id = p_attempt_id and aa.user_id = v_user_id
  for update;

  if not found or v_status <> 'in_progress' then
    raise exception 'Active assessment attempt not found';
  end if;

  select k.answer_key, k.explanation
    into v_answer, v_explanation
  from gc_private.assessment_question_keys k
  join public.assessment_questions q on q.id = k.question_id
  where q.id = p_question_id and q.review_status = 'published';

  if not found then
    raise exception 'Published question or answer key not found';
  end if;

  v_correct := p_response = v_answer;

  insert into public.question_attempts
    (assessment_attempt_id, user_id, question_id, response, is_correct, answered_at)
  values
    (p_attempt_id, v_user_id, p_question_id, p_response, v_correct, now())
  on conflict (assessment_attempt_id, question_id) do nothing;

  if not found then
    raise exception 'This question has already been answered in the current attempt';
  end if;

  return query select v_correct, v_answer, v_explanation;
end;
$$;

revoke all on function public.evaluate_assessment_question(uuid,uuid,jsonb) from public, anon;
grant execute on function public.evaluate_assessment_question(uuid,uuid,jsonb) to authenticated;

create or replace function public.record_revision_review(
  p_revision_item_id uuid,
  p_quality text,
  p_duration_minutes integer default null,
  p_notes text default null
)
returns table(next_due_at timestamptz, next_interval_days integer, review_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topic_id uuid;
  v_interval integer;
  v_next_interval integer;
  v_count integer;
  v_due timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_quality is null or p_quality not in ('again','hard','good','easy') then
    raise exception 'Invalid review quality';
  end if;
  if p_duration_minutes is not null and p_duration_minutes not between 1 and 240 then
    raise exception 'Invalid review duration';
  end if;

  select ri.topic_id, ri.interval_days, ri.review_count
    into v_topic_id, v_interval, v_count
  from public.revision_items ri
  where ri.id = p_revision_item_id and ri.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Revision item not found';
  end if;

  v_next_interval := case p_quality
    when 'again' then 1
    when 'hard' then greatest(1, ceil(v_interval * 1.2)::integer)
    when 'good' then greatest(2, v_interval * 2)
    when 'easy' then greatest(3, ceil(v_interval * 2.5)::integer)
  end;

  insert into public.revision_events
    (user_id, revision_item_id, topic_id, quality, duration_minutes, notes)
  values
    (v_user_id, p_revision_item_id, v_topic_id, p_quality, p_duration_minutes, p_notes);

  v_due := now() + make_interval(days => v_next_interval);
  update public.revision_items
  set last_reviewed_at = now(),
      interval_days = v_next_interval,
      review_count = v_count + 1,
      due_at = v_due,
      status = 'scheduled'
  where id = p_revision_item_id and user_id = v_user_id;

  return query select v_due, v_next_interval, v_count + 1;
end;
$$;

revoke all on function public.record_revision_review(uuid,text,integer,text) from public, anon;
grant execute on function public.record_revision_review(uuid,text,integer,text) to authenticated;

create or replace function public.record_study_session(
  p_task_id uuid,
  p_topic_id uuid,
  p_activity_type text,
  p_duration_minutes integer,
  p_notes text default null
)
returns table(session_id uuid, task_id uuid, topic_id uuid, total_task_minutes integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topic_id uuid := p_topic_id;
  v_actual integer := 0;
  v_task_status text;
  v_session_id uuid;
  v_now timestamptz := now();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_duration_minutes is null or p_duration_minutes not between 1 and 480 then
    raise exception 'Session duration must be between 1 and 480 minutes';
  end if;
  if p_activity_type is null or p_activity_type not in ('learning','practice','revision','lecture','other') then
    raise exception 'Invalid study activity type';
  end if;

  if p_task_id is not null then
    select st.topic_id, coalesce(st.actual_minutes,0), st.status
      into v_topic_id, v_actual, v_task_status
    from public.study_tasks st
    where st.id = p_task_id and st.user_id = v_user_id
    for update;
    if not found or v_task_status in ('completed','cancelled') then
      raise exception 'Active study task not found';
    end if;
    if p_topic_id is not null and v_topic_id is not null and p_topic_id <> v_topic_id then
      raise exception 'Session topic does not match the selected task';
    end if;
    v_topic_id := coalesce(v_topic_id, p_topic_id);
  end if;

  insert into public.study_sessions
    (user_id, task_id, topic_id, activity_type, started_at, ended_at, duration_minutes, status, notes)
  values
    (v_user_id, p_task_id, v_topic_id, p_activity_type,
     v_now - make_interval(mins => p_duration_minutes), v_now, p_duration_minutes, 'completed', p_notes)
  returning id into v_session_id;

  if p_task_id is not null then
    v_actual := v_actual + p_duration_minutes;
    update public.study_tasks
    set actual_minutes = v_actual,
        started_at = coalesce(started_at, v_now - make_interval(mins => p_duration_minutes)),
        status = 'in_progress',
        updated_at = v_now
    where id = p_task_id and user_id = v_user_id;
  end if;

  return query select v_session_id, p_task_id, v_topic_id, v_actual;
end;
$$;

revoke all on function public.record_study_session(uuid,uuid,text,integer,text) from public, anon;
grant execute on function public.record_study_session(uuid,uuid,text,integer,text) to authenticated;
