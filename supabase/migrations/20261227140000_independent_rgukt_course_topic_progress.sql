-- Independent per-student progress for RGUKT course topics.
-- This is intentionally separate from GATE topic_progress.
create table if not exists public.course_topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_topic_id uuid not null references public.course_topics(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started','learning','completed')),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint course_topic_progress_user_topic_unique unique(user_id,course_topic_id)
);
alter table public.course_topic_progress enable row level security;
create policy course_topic_progress_select_own on public.course_topic_progress
  for select to authenticated using (auth.uid()=user_id);
create policy course_topic_progress_insert_own on public.course_topic_progress
  for insert to authenticated with check (auth.uid()=user_id);
create policy course_topic_progress_update_own on public.course_topic_progress
  for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
grant select,insert,update on public.course_topic_progress to authenticated;
create index if not exists course_topic_progress_user_status_idx
  on public.course_topic_progress(user_id,status,updated_at desc);