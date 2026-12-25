create or replace function public.evaluate_assessment_question(
  p_attempt_id uuid,
  p_question_id uuid,
  p_response jsonb
)
returns table(is_correct boolean, correct_answer jsonb, explanation text)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_question_type text;
  v_answer jsonb;
  v_explanation text;
  v_correct boolean;
  v_response_canonical jsonb;
  v_answer_canonical jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_response is null then
    raise exception 'An answer is required';
  end if;

  select aa.status
    into v_status
    from public.assessment_attempts aa
   where aa.id = p_attempt_id
     and aa.user_id = v_user_id
   for update;

  if not found or v_status <> 'in_progress' then
    raise exception 'Active assessment attempt not found';
  end if;

  select q.question_type, k.answer_key, k.explanation
    into v_question_type, v_answer, v_explanation
    from gc_private.assessment_question_keys k
    join public.assessment_questions q on q.id = k.question_id
   where q.id = p_question_id
     and q.review_status = 'published';

  if not found then
    raise exception 'Published question or answer key not found';
  end if;

  if v_question_type = 'multi_select' then
    if jsonb_typeof(p_response) <> 'array' or jsonb_typeof(v_answer) <> 'array' then
      v_correct := false;
    else
      select coalesce(jsonb_agg(item order by item::text), '[]'::jsonb)
        into v_response_canonical
        from jsonb_array_elements(p_response) as response_items(item);

      select coalesce(jsonb_agg(item order by item::text), '[]'::jsonb)
        into v_answer_canonical
        from jsonb_array_elements(v_answer) as answer_items(item);

      v_correct := v_response_canonical = v_answer_canonical;
    end if;
  else
    v_correct := p_response = v_answer;
  end if;

  insert into public.question_attempts(
    assessment_attempt_id, user_id, question_id, response, is_correct, answered_at
  )
  values (
    p_attempt_id, v_user_id, p_question_id, p_response, v_correct, now()
  )
  on conflict (assessment_attempt_id, question_id) do nothing;

  if not found then
    raise exception 'This question has already been answered in the current attempt';
  end if;

  return query select v_correct, v_answer, v_explanation;
end;
$function$;
