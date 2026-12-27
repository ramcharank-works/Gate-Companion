-- Private per-student question bookmarks.
create table if not exists public.question_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.assessment_questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint question_bookmarks_user_question_unique unique(user_id,question_id)
);
alter table public.question_bookmarks enable row level security;
create policy question_bookmarks_select_own on public.question_bookmarks
  for select to authenticated using (auth.uid()=user_id);
create policy question_bookmarks_insert_own on public.question_bookmarks
  for insert to authenticated with check (auth.uid()=user_id);
create policy question_bookmarks_delete_own on public.question_bookmarks
  for delete to authenticated using (auth.uid()=user_id);
grant select,insert,delete on public.question_bookmarks to authenticated;
create index if not exists question_bookmarks_user_created_idx
  on public.question_bookmarks(user_id,created_at desc);