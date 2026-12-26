-- Audit the 27 historical official-PYQ navigation stubs.
-- These are source references, not interactive questions, so none may be published as scored items.
do $$
declare
  v_total integer;
  v_draft integer;
  v_published integer;
  v_attempts integer;
begin
  select count(*) into v_total
  from public.assessment_questions
  where source_type='official_pyq'
    and (prompt ilike 'Open the official GATE %' or prompt ilike 'Open the official paper%');

  select count(*) into v_draft
  from public.assessment_questions
  where source_type='official_pyq'
    and review_status='draft'
    and (prompt ilike 'Open the official GATE %' or prompt ilike 'Open the official paper%');

  select count(*) into v_published
  from public.assessment_questions
  where source_type='official_pyq'
    and review_status='published'
    and (prompt ilike 'Open the official GATE %' or prompt ilike 'Open the official paper%');

  select count(*) into v_attempts
  from public.question_attempts qa
  join public.assessment_questions q on q.id=qa.question_id
  where q.source_type='official_pyq'
    and (q.prompt ilike 'Open the official GATE %' or q.prompt ilike 'Open the official paper%');

  if v_total<>27 then raise exception 'Expected 27 preserved source-only stubs, found %',v_total; end if;
  if v_draft<>27 then raise exception 'Expected all 27 source-only stubs to remain drafts, found %',v_draft; end if;
  if v_published<>0 then raise exception 'A source-only stub is still published as a scored question'; end if;
  if v_attempts<>0 then raise exception 'Unexpected student attempts exist for source-only stubs: %',v_attempts; end if;
end $$;

select
  count(*) filter(where review_status='draft') as preserved_source_only_stubs,
  count(*) filter(where review_status='published') as incorrectly_published_stubs
from public.assessment_questions
where source_type='official_pyq'
  and (prompt ilike 'Open the official GATE %' or prompt ilike 'Open the official paper%');
