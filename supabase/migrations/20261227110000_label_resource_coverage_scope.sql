-- Distinguish resources that directly teach a syllabus item from optional enrichment.
-- Existing records default to supplementary until a reviewer verifies precise coverage.
alter table public.learning_resources
  add column if not exists coverage_scope text not null default 'supplementary';
alter table public.learning_resources
  add constraint learning_resources_coverage_scope_check
  check (coverage_scope in ('direct_support','supplementary')) not valid;
alter table public.learning_resources
  validate constraint learning_resources_coverage_scope_check;