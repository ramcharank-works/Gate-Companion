-- Make nullable generation keys idempotent for each student.
-- PostgreSQL permits multiple NULL values in a normal unique index.
drop index if exists public.study_tasks_user_generation_key_uidx;
create unique index study_tasks_user_generation_key_uidx
  on public.study_tasks(user_id, generation_key);
