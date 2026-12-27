-- Preserve exact one-third and two-thirds GATE MCQ penalties.
alter table public.assessment_questions
  alter column marks type numeric(12,6),
  alter column negative_marks type numeric(12,9);
alter table public.question_attempts
  alter column marks_awarded type numeric(12,6),
  alter column max_marks type numeric(12,6);
update public.assessment_questions
set negative_marks = case
  when marks = 1 and negative_marks > 0 then 0.333333333
  when marks = 2 and negative_marks > 0 then 0.666666667
  else negative_marks
end
where source_type = 'official_pyq';
