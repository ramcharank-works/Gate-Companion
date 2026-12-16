-- Gate Companion: initial database schema
-- Content tables are populated only after official GATE syllabus review.
-- Student-owned records always carry the authenticated user's UUID.

create table if not exists public.exam_branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  created_at timestamptz not null default now(),
  constraint exam_branches_code_uppercase check (code = upper(code))
);

create table if not exists public.syllabus_versions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.exam_branches(id) on delete restrict,
  version_label text not null,
  effective_year smallint not null,
  source_url text,
  review_status text not null default 'draft'
    check (review_status in ('draft', 'reviewed', 'published')),
  created_at timestamptz not null default now(),
  unique (branch_id, version_label)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  syllabus_version_id uuid not null references public.syllabus_versions(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  unique (id, syllabus_version_id),
  unique (syllabus_version_id, name)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_id uuid,
  name text not null,
  description text,
  sort_order integer not null default 0,
  unique (id, subject_id),
  constraint topics_parent_same_subject_fk
    foreign key (parent_id, subject_id)
    references public.topics(id, subject_id)
    on delete cascade,
  constraint topics_not_own_parent check (parent_id is null or parent_id <> id)
);

create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  branch_id uuid references public.exam_branches(id) on delete set null,
  exam_year smallint,
  daily_available_minutes integer
    check (daily_available_minutes is null or daily_available_minutes between 1 and 1440),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started', 'learning', 'completed')),
  confidence smallint check (confidence is null or confidence between 1 and 5),
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  start_date date,
  target_date date,
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  constraint study_plans_date_order check (
    start_date is null or target_date is null or target_date >= start_date
  )
);

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  scheduled_date date not null,
  estimated_minutes integer
    check (estimated_minutes is null or estimated_minutes between 1 and 1440),
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'cancelled')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint study_tasks_plan_owner_fk
    foreign key (plan_id, user_id)
    references public.study_plans(id, user_id)
    on delete cascade
);

create table if not exists public.revision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  due_at timestamptz not null,
  interval_days integer not null default 1 check (interval_days > 0),
  last_reviewed_at timestamptz,
  review_count integer not null default 0 check (review_count >= 0),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed')),
  created_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create index if not exists syllabus_versions_branch_idx
  on public.syllabus_versions(branch_id, effective_year);
create index if not exists subjects_version_sort_idx
  on public.subjects(syllabus_version_id, sort_order);
create index if not exists topics_subject_sort_idx
  on public.topics(subject_id, sort_order);
create index if not exists topic_progress_user_idx
  on public.topic_progress(user_id);
create index if not exists study_tasks_user_date_idx
  on public.study_tasks(user_id, scheduled_date);
create index if not exists revision_items_user_due_idx
  on public.revision_items(user_id, due_at);
