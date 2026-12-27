-- Read-only assertions for the official GATE CS syllabus hierarchy.
do $$
declare
  v_subjects integer;
  v_topics integer;
  v_subtopics integer;
  v_missing_codes integer;
  v_duplicate_codes integer;
  v_orphans integer;
begin
  select count(*) into v_subjects
  from public.subjects s
  join public.syllabus_versions sv on sv.id=s.syllabus_version_id
  where sv.version_label='GATE 2027' and sv.review_status='published';

  select count(*) into v_topics
  from public.topics t join public.subjects s on s.id=t.subject_id
  join public.syllabus_versions sv on sv.id=s.syllabus_version_id
  where sv.version_label='GATE 2027' and t.parent_id is null;

  select count(*) into v_subtopics
  from public.topics t join public.subjects s on s.id=t.subject_id
  join public.syllabus_versions sv on sv.id=s.syllabus_version_id
  where sv.version_label='GATE 2027' and t.parent_id is not null;

  select count(*) into v_missing_codes
  from public.topics t join public.subjects s on s.id=t.subject_id
  join public.syllabus_versions sv on sv.id=s.syllabus_version_id
  where sv.version_label='GATE 2027' and (t.code is null or s.code is null);

  select count(*) into v_duplicate_codes
  from (select t.code from public.topics t join public.subjects s on s.id=t.subject_id
        join public.syllabus_versions sv on sv.id=s.syllabus_version_id
        where sv.version_label='GATE 2027'
        group by t.code having count(*)>1) d;

  select count(*) into v_orphans
  from public.topics child
  left join public.topics parent on parent.id=child.parent_id
  where child.parent_id is not null and (parent.id is null or parent.subject_id<>child.subject_id);

  if v_subjects<>11 then raise exception 'Expected 11 official subjects, found %',v_subjects; end if;
  if v_topics<>45 then raise exception 'Expected 45 official topic groups, found %',v_topics; end if;
  if v_subtopics<>128 then raise exception 'Expected 128 official syllabus subtopic entries, found %',v_subtopics; end if;
  if v_missing_codes<>0 then raise exception 'Missing stable syllabus codes: %',v_missing_codes; end if;
  if v_duplicate_codes<>0 then raise exception 'Duplicate topic codes: %',v_duplicate_codes; end if;
  if v_orphans<>0 then raise exception 'Orphan or cross-subject subtopics: %',v_orphans; end if;
end $$;

select
  (select count(*) from public.subjects s join public.syllabus_versions sv on sv.id=s.syllabus_version_id where sv.version_label='GATE 2027') as subjects,
  (select count(*) from public.topics t join public.subjects s on s.id=t.subject_id join public.syllabus_versions sv on sv.id=s.syllabus_version_id where sv.version_label='GATE 2027' and t.parent_id is null) as topics,
  (select count(*) from public.topics t join public.subjects s on s.id=t.subject_id join public.syllabus_versions sv on sv.id=s.syllabus_version_id where sv.version_label='GATE 2027' and t.parent_id is not null) as subtopics;