-- Separate institution curriculum versions from official GATE syllabus versions.
-- The previous academic foundation added syllabus_version_id to course_units.
-- That link is conceptually incorrect: syllabus_versions represent exam papers,
-- while RGUKT curriculum versions are institution/programme/year sources.
-- No course_units have been imported yet; abort rather than discard any data.

begin;

do $$
begin
  if exists (select 1 from public.course_units) then
    raise exception 'course_units is not empty; review and migrate existing rows before changing its version relationship';
  end if;
end;
$$;

create table if not exists public.curriculum_versions (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  programme text not null,
  academic_year text not null,
  source_label text not null,
  source_url text not null,
  review_status text not null default 'draft'
    check (review_status in ('draft','reviewed','published','retired')),
  created_at timestamptz not null default now(),
  unique (institution, programme, academic_year)
);

create index if not exists curriculum_versions_review_idx
  on public.curriculum_versions(review_status, institution, programme, academic_year);

alter table public.curriculum_versions enable row level security;
revoke all on public.curriculum_versions from anon, authenticated;
grant select on public.curriculum_versions to authenticated;

drop policy if exists "Students can read published curriculum versions" on public.curriculum_versions;
create policy "Students can read published curriculum versions"
  on public.curriculum_versions
  for select to authenticated
  using (review_status = 'published');

alter table public.course_units
  add column if not exists curriculum_version_id uuid
    references public.curriculum_versions(id) on delete restrict;

-- The guard above proves the new FK can be required without inventing a
-- curriculum version for existing records.
alter table public.course_units
  alter column curriculum_version_id set not null;

drop index if exists public.course_units_syllabus_version_idx;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='course_units'
      and column_name='syllabus_version_id'
  ) and exists (
    select 1 from public.course_units where syllabus_version_id is not null
  ) then
    raise exception 'course_units.syllabus_version_id contains data; refusing to drop it';
  end if;
end;
$$;

alter table public.course_units
  drop column if exists syllabus_version_id;

create index if not exists course_units_curriculum_version_idx
  on public.course_units(curriculum_version_id, semester, course_code);

-- A course unit is student-visible only when both the unit and its exact
-- institution curriculum version have been reviewed and published.
drop policy if exists "Students can read reviewed course units" on public.course_units;
create policy "Students can read reviewed course units"
  on public.course_units
  for select to authenticated
  using (
    review_status = 'published'
    and exists (
      select 1 from public.curriculum_versions cv
      where cv.id = course_units.curriculum_version_id
        and cv.review_status = 'published'
    )
  );

-- Keep mappings behind both academic publication gates: the RGUKT curriculum
-- side (when present) and the official GATE syllabus side (when present).
drop policy if exists "Students can read published academic topic mappings" on public.academic_topic_mappings;
create policy "Students can read published academic topic mappings"
  on public.academic_topic_mappings
  for select to authenticated
  using (
    review_status = 'published'
    and (
      course_topic_id is null
      or exists (
        select 1
        from public.course_topics ct
        join public.course_units cu on cu.id = ct.course_unit_id
        join public.curriculum_versions cv on cv.id = cu.curriculum_version_id
        where ct.id = academic_topic_mappings.course_topic_id
          and ct.review_status = 'published'
          and cu.review_status = 'published'
          and cv.review_status = 'published'
      )
    )
    and (
      gate_topic_id is null
      or exists (
        select 1
        from public.topics t
        join public.subjects s on s.id = t.subject_id
        join public.syllabus_versions sv on sv.id = s.syllabus_version_id
        where t.id = academic_topic_mappings.gate_topic_id
          and sv.review_status = 'published'
      )
    )
  );

commit;
