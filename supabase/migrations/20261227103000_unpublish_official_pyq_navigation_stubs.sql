-- These 27 records contain only PDF-navigation instructions, not the actual question text/options.
-- Keep the source references in the official reference index, but do not publish these stubs as scored questions.
-- No student attempts existed when this change was applied; records and answer-key rows are retained.
update public.assessment_questions
set review_status='draft', updated_at=now()
where source_type='official_pyq'
  and review_status='published'
  and (prompt ilike 'Open the official GATE %' or prompt ilike 'Open the official paper%');