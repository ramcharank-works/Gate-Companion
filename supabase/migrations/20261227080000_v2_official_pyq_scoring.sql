-- Official PYQ marking support. Additive only; existing student evidence is preserved.
alter table public.assessment_questions
  add column if not exists marks numeric(4,2) not null default 1,
  add column if not exists negative_marks numeric(4,2) not null default 0,
  add column if not exists answer_key_url text;

alter table public.assessment_questions
  add constraint assessment_questions_marks_check
  check (marks in (1, 2)) not valid;
alter table public.assessment_questions
  add constraint assessment_questions_negative_marks_check
  check (negative_marks >= 0 and negative_marks <= 2) not valid;
alter table public.assessment_questions
  validate constraint assessment_questions_marks_check;
alter table public.assessment_questions
  validate constraint assessment_questions_negative_marks_check;

alter table public.question_attempts
  add column if not exists marks_awarded numeric(5,2) not null default 0,
  add column if not exists max_marks numeric(4,2) not null default 1;

alter table gc_private.assessment_question_keys
  add column if not exists answer_key_source_url text;

create unique index if not exists assessment_questions_official_source_uidx
  on public.assessment_questions(source_reference)
  where source_type = 'official_pyq' and source_reference is not null;

create or replace function public.evaluate_assessment_question_v2(
  p_attempt_id uuid,
  p_question_id uuid,
  p_response jsonb
)
returns table (
  is_correct boolean,
  correct_answer jsonb,
  explanation text,
  marks_awarded numeric,
  max_marks numeric
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt_status text;
  v_question_type text;
  v_marks numeric;
  v_negative_marks numeric;
  v_answer jsonb;
  v_explanation text;
  v_correct_answer jsonb;
  v_correct boolean := false;
  v_awarded numeric := 0;
  v_numeric numeric;
  v_min numeric;
  v_max numeric;
  v_response_normalized jsonb;
  v_answer_normalized jsonb;
  v_mta boolean := false;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select aa.status into v_attempt_status
  from public.assessment_attempts aa
  where aa.id = p_attempt_id and aa.user_id = v_user_id
  for update;

  if not found or v_attempt_status <> 'in_progress' then
    raise exception 'Active assessment attempt not found';
  end if;

  if exists (
    select 1 from public.question_attempts qa
    where qa.assessment_attempt_id = p_attempt_id
      and qa.question_id = p_question_id
      and qa.user_id = v_user_id
  ) then
    raise exception 'This question has already been answered in this attempt';
  end if;

  select q.question_type, q.marks, q.negative_marks
  into v_question_type, v_marks, v_negative_marks
  from public.assessment_questions q
  where q.id = p_question_id and q.review_status = 'published';

  if not found then
    raise exception 'Published question not found';
  end if;

  select k.answer_key, k.explanation
  into v_answer, v_explanation
  from gc_private.assessment_question_keys k
  where k.question_id = p_question_id;

  if not found then
    raise exception 'Private answer key not found';
  end if;

  v_mta := coalesce((v_answer ->> 'mta')::boolean, false);

  if v_mta then
    v_correct := true;
  elsif v_question_type = 'single_choice' then
    if jsonb_typeof(p_response) <> 'string' then
      raise exception 'Single-choice response must be one option label';
    end if;
    v_correct := (p_response #>> '{}') = coalesce(v_answer ->> 'answer', v_answer #>> '{}');
    v_correct_answer := coalesce(v_answer -> 'answer', v_answer);
  elsif v_question_type = 'multi_select' then
    if jsonb_typeof(p_response) <> 'array' then
      raise exception 'Multi-select response must be an array of option labels';
    end if;
    select coalesce(jsonb_agg(to_jsonb(item) order by item), '[]'::jsonb)
    into v_response_normalized
    from jsonb_array_elements_text(p_response) as x(item);

    if jsonb_typeof(v_answer -> 'answers') = 'array' then
      select coalesce(jsonb_agg(to_jsonb(item) order by item), '[]'::jsonb)
      into v_answer_normalized
      from jsonb_array_elements_text(v_answer -> 'answers') as x(item);
      v_correct_answer := v_answer -> 'answers';
    else
      select coalesce(jsonb_agg(to_jsonb(item) order by item), '[]'::jsonb)
      into v_answer_normalized
      from jsonb_array_elements_text(v_answer) as x(item);
      v_correct_answer := v_answer;
    end if;
    v_correct := v_response_normalized = v_answer_normalized;
  elsif v_question_type = 'numeric' then
    if jsonb_typeof(p_response) not in ('number', 'string') then
      raise exception 'Numerical response must be a number';
    end if;
    begin
      v_numeric := (p_response #>> '{}')::numeric;
    exception when invalid_text_representation then
      raise exception 'Numerical response is invalid';
    end;
    v_min := coalesce((v_answer ->> 'min')::numeric, (v_answer ->> 'value')::numeric);
    v_max := coalesce((v_answer ->> 'max')::numeric, (v_answer ->> 'value')::numeric);
    if v_min is null or v_max is null or v_min > v_max then
      raise exception 'Numerical answer range is invalid';
    end if;
    v_correct := v_numeric between v_min and v_max;
    v_correct_answer := jsonb_build_object('min', v_min, 'max', v_max);
  elsif v_question_type = 'short_text' then
    if jsonb_typeof(p_response) <> 'string' then
      raise exception 'Text response must be a string';
    end if;
    v_correct := lower(trim(p_response #>> '{}')) = lower(trim(coalesce(v_answer ->> 'answer', v_answer #>> '{}')));
    v_correct_answer := coalesce(v_answer -> 'answer', v_answer);
  else
    raise exception 'Unsupported question type';
  end if;

  if v_question_type = 'single_choice' and v_correct_answer is null then
    v_correct_answer := coalesce(v_answer -> 'answer', v_answer);
  end if;

  v_awarded := case
    when v_correct then v_marks
    when v_question_type = 'single_choice' then -v_negative_marks
    else 0
  end;

  insert into public.question_attempts (
    assessment_attempt_id, user_id, question_id, response, is_correct,
    marks_awarded, max_marks, answered_at
  ) values (
    p_attempt_id, v_user_id, p_question_id, p_response, v_correct,
    v_awarded, v_marks, now()
  );

  return query
  select v_correct, coalesce(v_correct_answer, v_answer), v_explanation, v_awarded, v_marks;
end;
$$;

revoke all on function public.evaluate_assessment_question_v2(uuid,uuid,jsonb) from public, anon;
grant execute on function public.evaluate_assessment_question_v2(uuid,uuid,jsonb) to authenticated;
