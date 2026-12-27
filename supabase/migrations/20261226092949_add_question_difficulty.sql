alter table public.assessment_questions
  add column if not exists difficulty text not null default 'medium';

alter table public.assessment_questions
  drop constraint if exists assessment_questions_difficulty_check;

alter table public.assessment_questions
  add constraint assessment_questions_difficulty_check
  check (difficulty in ('easy', 'medium', 'hard'));
