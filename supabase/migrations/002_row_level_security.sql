-- Gate Companion: access control
-- RLS is enabled explicitly. Grants are explicit because automatic SQL grants
-- for new tables were disabled during project setup.

grant usage on schema public to anon, authenticated;

alter table public.exam_branches enable row level security;
alter table public.syllabus_versions enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.student_profiles enable row level security;
alter table public.topic_progress enable row level security;
alter table public.study_plans enable row level security;
alter table public.study_tasks enable row level security;
alter table public.revision_items enable row level security;

-- Make this migration safe to re-run: replace policies with the definitions below.
drop policy if exists "Anyone can read exam branches" on public.exam_branches;
drop policy if exists "Anyone can read published syllabus versions" on public.syllabus_versions;
drop policy if exists "Anyone can read subjects in published syllabi" on public.subjects;
drop policy if exists "Anyone can read topics in published syllabi" on public.topics;
drop policy if exists "Students can read their own profile" on public.student_profiles;
drop policy if exists "Students can create their own profile" on public.student_profiles;
drop policy if exists "Students can update their own profile" on public.student_profiles;
drop policy if exists "Students can read their own topic progress" on public.topic_progress;
drop policy if exists "Students can create their own topic progress" on public.topic_progress;
drop policy if exists "Students can update their own topic progress" on public.topic_progress;
drop policy if exists "Students can delete their own topic progress" on public.topic_progress;
drop policy if exists "Students can manage their own study plans" on public.study_plans;
drop policy if exists "Students can manage their own study tasks" on public.study_tasks;
drop policy if exists "Students can manage their own revision items" on public.revision_items;

-- Public syllabus catalogue: only published syllabus content is readable.
grant select on public.exam_branches, public.syllabus_versions,
  public.subjects, public.topics to anon, authenticated;

create policy "Anyone can read exam branches"
  on public.exam_branches for select
  to anon, authenticated
  using (true);

create policy "Anyone can read published syllabus versions"
  on public.syllabus_versions for select
  to anon, authenticated
  using (review_status = 'published');

create policy "Anyone can read subjects in published syllabi"
  on public.subjects for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.syllabus_versions sv
      where sv.id = subjects.syllabus_version_id
        and sv.review_status = 'published'
    )
  );

create policy "Anyone can read topics in published syllabi"
  on public.topics for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.subjects s
      join public.syllabus_versions sv on sv.id = s.syllabus_version_id
      where s.id = topics.subject_id
        and sv.review_status = 'published'
    )
  );

-- Student-owned data: authenticated users can access only their own rows.
grant select, insert, update, delete on public.student_profiles,
  public.topic_progress, public.study_plans, public.study_tasks,
  public.revision_items to authenticated;

create policy "Students can read their own profile"
  on public.student_profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Students can create their own profile"
  on public.student_profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Students can update their own profile"
  on public.student_profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Students can read their own topic progress"
  on public.topic_progress for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Students can create their own topic progress"
  on public.topic_progress for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Students can update their own topic progress"
  on public.topic_progress for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Students can delete their own topic progress"
  on public.topic_progress for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Students can manage their own study plans"
  on public.study_plans for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Students can manage their own study tasks"
  on public.study_tasks for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Students can manage their own revision items"
  on public.revision_items for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
