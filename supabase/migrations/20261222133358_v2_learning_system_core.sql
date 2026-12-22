-- Gate Companion V2: additive learning, assessment, revision and academic-support model.
-- Existing V1 tables and student rows are preserved.

alter table public.study_tasks
  add column if not exists started_at timestamptz,
  add column if not exists actual_minutes integer,
  add column if not exists origin text not null default 'manual',
  add column if not exists generation_key text,
  add column if not exists recommendation_reason text,
  add column if not exists is_pinned boolean not null default false,
  add column if not exists is_user_edited boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

alter table public.study_tasks drop constraint if exists study_tasks_status_check;
alter table public.study_tasks add constraint study_tasks_status_check
  check (status in ('pending','in_progress','paused','completed','cancelled'));
alter table public.study_tasks drop constraint if exists study_tasks_actual_minutes_check;
alter table public.study_tasks add constraint study_tasks_actual_minutes_check
  check (actual_minutes is null or actual_minutes between 0 and 1440);
alter table public.study_tasks drop constraint if exists study_tasks_origin_check;
alter table public.study_tasks add constraint study_tasks_origin_check
  check (origin in ('manual','recommendation','weekly_plan'));
create unique index if not exists study_tasks_user_generation_key_uidx
  on public.study_tasks(user_id, generation_key) where generation_key is not null;
create unique index if not exists study_tasks_id_user_uidx on public.study_tasks(id, user_id);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid,
  topic_id uuid references public.topics(id) on delete set null,
  activity_type text not null default 'learning'
    check (activity_type in ('learning','practice','revision','lecture','other')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  status text not null default 'completed' check (status in ('completed','interrupted')),
  notes text,
  created_at timestamptz not null default now(),
  constraint study_sessions_task_owner_fk
    foreign key (task_id, user_id) references public.study_tasks(id, user_id)
    on delete set null (task_id),
  constraint study_sessions_time_order check (ended_at is null or ended_at >= started_at)
);
create index if not exists study_sessions_user_started_idx on public.study_sessions(user_id, started_at desc);
create index if not exists study_sessions_topic_idx on public.study_sessions(topic_id);

create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete restrict,
  question_type text not null check (question_type in ('single_choice','multi_select','numeric','short_text')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  source_type text not null default 'original'
    check (source_type in ('original','official_pyq','curated_practice')),
  source_reference text,
  source_url text,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assessment_questions_pyq_provenance
    check (source_type <> 'official_pyq' or (source_reference is not null and source_url is not null))
);
create index if not exists assessment_questions_topic_status_idx
  on public.assessment_questions(topic_id, review_status);

create schema if not exists gc_private;
revoke all on schema gc_private from public, anon, authenticated;
create table if not exists gc_private.assessment_question_keys (
  question_id uuid primary key references public.assessment_questions(id) on delete cascade,
  answer_key jsonb not null,
  explanation text not null,
  updated_at timestamptz not null default now()
);
alter table gc_private.assessment_question_keys enable row level security;
revoke all on gc_private.assessment_question_keys from public, anon, authenticated;

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  assessment_type text not null default 'quick_check'
    check (assessment_type in ('quick_check','practice_set','diagnostic')),
  status text not null default 'in_progress'
    check (status in ('in_progress','submitted','abandoned')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint assessment_attempts_submit_order check (submitted_at is null or submitted_at >= started_at)
);
create unique index if not exists assessment_attempts_id_user_uidx on public.assessment_attempts(id, user_id);
create index if not exists assessment_attempts_user_started_idx on public.assessment_attempts(user_id, started_at desc);

create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_attempt_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.assessment_questions(id) on delete restrict,
  response jsonb not null,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  constraint question_attempts_attempt_owner_fk
    foreign key (assessment_attempt_id, user_id) references public.assessment_attempts(id, user_id)
    on delete cascade,
  unique (assessment_attempt_id, question_id)
);
create index if not exists question_attempts_user_answered_idx on public.question_attempts(user_id, answered_at desc);
create index if not exists question_attempts_question_idx on public.question_attempts(question_id);

create or replace function public.evaluate_assessment_question(
  p_attempt_id uuid, p_question_id uuid, p_response jsonb
)
returns table (is_correct boolean, correct_answer jsonb, explanation text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_answer jsonb;
  v_explanation text;
  v_correct boolean;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select aa.status into v_status from public.assessment_attempts aa
  where aa.id = p_attempt_id and aa.user_id = v_user_id for update;
  if not found or v_status <> 'in_progress' then raise exception 'Active assessment attempt not found'; end if;
  select k.answer_key, k.explanation into v_answer, v_explanation
  from gc_private.assessment_question_keys k
  join public.assessment_questions q on q.id = k.question_id
  where q.id = p_question_id and q.review_status = 'published';
  if not found then raise exception 'Published question or answer key not found'; end if;
  v_correct := p_response = v_answer;
  insert into public.question_attempts
    (assessment_attempt_id, user_id, question_id, response, is_correct, answered_at)
  values (p_attempt_id, v_user_id, p_question_id, p_response, v_correct, now())
  on conflict (assessment_attempt_id, question_id)
  do update set response = excluded.response, is_correct = excluded.is_correct, answered_at = excluded.answered_at
  where public.question_attempts.user_id = v_user_id;
  return query select v_correct, v_answer, v_explanation;
end;
$$;
revoke all on function public.evaluate_assessment_question(uuid,uuid,jsonb) from public, anon;
grant execute on function public.evaluate_assessment_question(uuid,uuid,jsonb) to authenticated;

create unique index if not exists revision_items_id_user_uidx on public.revision_items(id, user_id);

create table if not exists public.revision_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  revision_item_id uuid,
  topic_id uuid not null references public.topics(id) on delete restrict,
  reviewed_at timestamptz not null default now(),
  quality text not null check (quality in ('again','hard','good','easy')),
  duration_minutes integer check (duration_minutes is null or duration_minutes between 1 and 240),
  notes text,
  constraint revision_events_item_owner_fk
    foreign key (revision_item_id, user_id) references public.revision_items(id, user_id)
    on delete set null (revision_item_id)
);
create index if not exists revision_events_user_reviewed_idx on public.revision_events(user_id, reviewed_at desc);
create index if not exists revision_events_topic_reviewed_idx on public.revision_events(topic_id, reviewed_at desc);

create or replace function public.record_revision_review(
  p_revision_item_id uuid, p_quality text, p_duration_minutes integer default null, p_notes text default null
)
returns table (next_due_at timestamptz, next_interval_days integer, review_count integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topic_id uuid;
  v_interval integer;
  v_next_interval integer;
  v_count integer;
  v_due timestamptz;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_quality not in ('again','hard','good','easy') then raise exception 'Invalid review quality'; end if;
  if p_duration_minutes is not null and p_duration_minutes not between 1 and 240 then raise exception 'Invalid review duration'; end if;
  select ri.topic_id, ri.interval_days, ri.review_count into v_topic_id, v_interval, v_count
  from public.revision_items ri
  where ri.id = p_revision_item_id and ri.user_id = v_user_id for update;
  if not found then raise exception 'Revision item not found'; end if;
  v_next_interval := case p_quality
    when 'again' then 1
    when 'hard' then greatest(1, ceil(v_interval * 1.2)::integer)
    when 'good' then greatest(2, v_interval * 2)
    when 'easy' then greatest(3, ceil(v_interval * 2.5)::integer)
  end;
  insert into public.revision_events
    (user_id, revision_item_id, topic_id, quality, duration_minutes, notes)
  values (v_user_id, p_revision_item_id, v_topic_id, p_quality, p_duration_minutes, p_notes);
  v_due := now() + make_interval(days => v_next_interval);
  update public.revision_items
  set last_reviewed_at = now(), interval_days = v_next_interval,
      review_count = v_count + 1, due_at = v_due, status = 'scheduled'
  where id = p_revision_item_id and user_id = v_user_id;
  return query select v_due, v_next_interval, v_count + 1;
end;
$$;
revoke all on function public.record_revision_review(uuid,text,integer,text) from public, anon;
grant execute on function public.record_revision_review(uuid,text,integer,text) to authenticated;

create table if not exists public.topic_prerequisites (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  prerequisite_topic_id uuid not null references public.topics(id) on delete cascade,
  relationship_type text not null default 'recommended' check (relationship_type in ('recommended','strong')),
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now(),
  unique (topic_id, prerequisite_topic_id),
  check (topic_id <> prerequisite_topic_id)
);
create index if not exists topic_prerequisites_topic_status_idx on public.topic_prerequisites(topic_id, review_status);

create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null,
  url text not null check (url ~ '^https?://'),
  resource_type text not null check (resource_type in ('course','video','article','book','notes','documentation','other')),
  provider text,
  language text not null default 'English',
  description text,
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint learning_resources_publication_check check (review_status <> 'published' or last_checked_at is not null)
);
create index if not exists learning_resources_topic_status_idx on public.learning_resources(topic_id, review_status);

create table if not exists public.course_units (
  id uuid primary key default gen_random_uuid(),
  university text not null,
  programme text not null default 'B.Tech CSE',
  course_code text,
  course_name text not null,
  semester smallint check (semester is null or semester between 1 and 12),
  unit_name text not null,
  learning_outcomes text[] not null default '{}',
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft' check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now()
);
create index if not exists course_units_review_status_idx on public.course_units(review_status, university, semester);

create table if not exists public.course_topic_mappings (
  id uuid primary key default gen_random_uuid(),
  course_unit_id uuid not null references public.course_units(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('direct','partial','gate_only')),
  mapping_note text not null,
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft' check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now(),
  unique (course_unit_id, topic_id)
);
create index if not exists course_topic_mappings_topic_status_idx on public.course_topic_mappings(topic_id, review_status);

grant usage on schema public to authenticated;
grant select, insert, update on public.study_sessions to authenticated;
grant select on public.assessment_questions to authenticated;
grant select, insert, update on public.assessment_attempts to authenticated;
grant select on public.question_attempts, public.revision_events to authenticated;
grant select on public.topic_prerequisites, public.learning_resources,
  public.course_units, public.course_topic_mappings to authenticated;

alter table public.study_sessions enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.question_attempts enable row level security;
alter table public.revision_events enable row level security;
alter table public.topic_prerequisites enable row level security;
alter table public.learning_resources enable row level security;
alter table public.course_units enable row level security;
alter table public.course_topic_mappings enable row level security;

drop policy if exists "Students can manage their own study sessions" on public.study_sessions;
create policy "Students can manage their own study sessions" on public.study_sessions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Students can read published assessment questions" on public.assessment_questions;
create policy "Students can read published assessment questions" on public.assessment_questions
  for select to authenticated using (review_status = 'published');
drop policy if exists "Students can manage their own assessment attempts" on public.assessment_attempts;
create policy "Students can manage their own assessment attempts" on public.assessment_attempts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Students can read their own question attempts" on public.question_attempts;
create policy "Students can read their own question attempts" on public.question_attempts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Students can read their own revision history" on public.revision_events;
create policy "Students can read their own revision history" on public.revision_events
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Students can read reviewed topic prerequisites" on public.topic_prerequisites;
create policy "Students can read reviewed topic prerequisites" on public.topic_prerequisites
  for select to authenticated using (review_status = 'published');
drop policy if exists "Students can read reviewed learning resources" on public.learning_resources;
create policy "Students can read reviewed learning resources" on public.learning_resources
  for select to authenticated using (review_status = 'published');
drop policy if exists "Students can read reviewed course units" on public.course_units;
create policy "Students can read reviewed course units" on public.course_units
  for select to authenticated using (review_status = 'published');
drop policy if exists "Students can read reviewed course topic mappings" on public.course_topic_mappings;
create policy "Students can read reviewed course topic mappings" on public.course_topic_mappings
  for select to authenticated using (
    review_status = 'published' and exists (
      select 1 from public.course_units cu
      where cu.id = course_topic_mappings.course_unit_id and cu.review_status = 'published'
    )
  );
