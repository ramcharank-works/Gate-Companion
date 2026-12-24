-- Academic foundation V1
-- Extends the existing versioned syllabus and topic system without replacing
-- existing GATE topic IDs or touching student progress records.

begin;

-- Reuse the existing syllabus version registry for both GATE and university
-- curriculum versions. A university course unit belongs to one exact version.
alter table public.course_units
  add column if not exists syllabus_version_id uuid
    references public.syllabus_versions(id) on delete restrict;

create index if not exists course_units_syllabus_version_idx
  on public.course_units(syllabus_version_id, semester, course_code);

-- A course unit can contain multiple independently mappable academic topics.
create table if not exists public.course_topics (
  id uuid primary key default gen_random_uuid(),
  course_unit_id uuid not null references public.course_units(id) on delete cascade,
  name text not null,
  description text,
  sort_order integer not null default 0,
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now(),
  unique (course_unit_id, name)
);

create index if not exists course_topics_unit_order_idx
  on public.course_topics(course_unit_id, sort_order);
create index if not exists course_topics_review_status_idx
  on public.course_topics(review_status, course_unit_id);

-- One university topic may map to several GATE topics and vice versa.
-- A null university topic represents a GATE-only supplement.
-- A null GATE topic represents an explicitly university-only topic.
create table if not exists public.academic_topic_mappings (
  id uuid primary key default gen_random_uuid(),
  course_topic_id uuid references public.course_topics(id) on delete cascade,
  gate_topic_id uuid references public.topics(id) on delete restrict,
  relationship_type text not null
    check (relationship_type in ('direct','partial','supplement_required','university_only')),
  mapping_note text not null,
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now(),
  constraint academic_topic_mapping_shape check (
    (relationship_type in ('direct','partial')
      and course_topic_id is not null and gate_topic_id is not null)
    or
    (relationship_type = 'supplement_required'
      and course_topic_id is null and gate_topic_id is not null)
    or
    (relationship_type = 'university_only'
      and course_topic_id is not null and gate_topic_id is null)
  )
);

create unique index if not exists academic_topic_mapping_pair_unique
  on public.academic_topic_mappings(course_topic_id, gate_topic_id, relationship_type)
  where course_topic_id is not null and gate_topic_id is not null;
create unique index if not exists academic_topic_mapping_supplement_unique
  on public.academic_topic_mappings(gate_topic_id)
  where relationship_type = 'supplement_required';
create unique index if not exists academic_topic_mapping_university_only_unique
  on public.academic_topic_mappings(course_topic_id)
  where relationship_type = 'university_only';
create index if not exists academic_topic_mappings_gate_topic_idx
  on public.academic_topic_mappings(gate_topic_id, review_status);
create index if not exists academic_topic_mappings_course_topic_idx
  on public.academic_topic_mappings(course_topic_id, review_status);

alter table public.course_topics enable row level security;
alter table public.academic_topic_mappings enable row level security;

grant select on public.course_topics, public.academic_topic_mappings to authenticated;

drop policy if exists "Students can read published course topics" on public.course_topics;
create policy "Students can read published course topics" on public.course_topics
  for select to authenticated
  using (
    review_status = 'published'
    and exists (
      select 1
      from public.course_units cu
      where cu.id = course_topics.course_unit_id
        and cu.review_status = 'published'
    )
  );

drop policy if exists "Students can read published academic topic mappings" on public.academic_topic_mappings;
create policy "Students can read published academic topic mappings" on public.academic_topic_mappings
  for select to authenticated
  using (
    review_status = 'published'
    and (
      (course_topic_id is null and gate_topic_id is not null)
      or exists (
        select 1
        from public.course_topics ct
        join public.course_units cu on cu.id = ct.course_unit_id
        where ct.id = academic_topic_mappings.course_topic_id
          and ct.review_status = 'published'
          and cu.review_status = 'published'
      )
    )
  );

commit;
