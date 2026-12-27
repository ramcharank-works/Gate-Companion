begin;

with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
courses(course_code,course_name,semester,pages) as (values
  ('26CS3201','Cryptography and Network Security',6,'96'),
  ('26CS3203','Artificial Intelligence',6,'100')
)
insert into public.course_units(
  university,programme,course_code,course_name,semester,unit_name,
  learning_outcomes,source_label,source_url,review_status,curriculum_version_id
)
select
  'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
  'B.Tech CSE',c.course_code,c.course_name,c.semester,'Full theory course outline',
  array[]::text[],
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory course only. PDF page '||c.pages||'.',
  'https://rgukt.in/','published',v.id
from courses c cross join v
on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
do update set course_name=excluded.course_name,semester=excluded.semester,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with topic_data(course_code,name,sort_order) as (values
  ('26CS3201','Unit I — Security foundations and conventional encryption',1),
  ('26CS3201','Unit II — Key distribution and number-theory foundations',2),
  ('26CS3201','Unit III — Public-key cryptography, authentication and hash functions',3),
  ('26CS3201','Unit IV — Message digests, digital signatures and authentication applications',4),
  ('26CS3201','Unit V — IP security architecture and key management',5),
  ('26CS3201','Unit VI — Web security and system security',6),
  ('26CS3203','Unit I — Introduction to Artificial Intelligence and intelligent agents',1),
  ('26CS3203','Unit II — Problem solving and search techniques',2),
  ('26CS3203','Unit III — Game playing and advanced search',3),
  ('26CS3203','Unit IV — Propositional and predicate logic',4),
  ('26CS3203','Unit V — Knowledge representation and natural language processing',5),
  ('26CS3203','Unit VI — Expert systems',6)
),
v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
)
insert into public.course_topics(
  course_unit_id,name,description,sort_order,source_label,source_url,review_status
)
select cu.id,t.name,null,t.sort_order,
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory course only.',
  'https://rgukt.in/','published'
from topic_data t
join public.course_units cu on cu.course_code=t.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
on conflict(course_unit_id,name) do update set
  sort_order=excluded.sort_order,source_label=excluded.source_label,
  source_url=excluded.source_url,review_status='published';

with mapping_data(course_code,topic_name) as (values
  ('26CS3201','Unit I — Security foundations and conventional encryption'),
  ('26CS3201','Unit II — Key distribution and number-theory foundations'),
  ('26CS3201','Unit III — Public-key cryptography, authentication and hash functions'),
  ('26CS3201','Unit IV — Message digests, digital signatures and authentication applications'),
  ('26CS3201','Unit V — IP security architecture and key management'),
  ('26CS3201','Unit VI — Web security and system security'),
  ('26CS3203','Unit I — Introduction to Artificial Intelligence and intelligent agents'),
  ('26CS3203','Unit II — Problem solving and search techniques'),
  ('26CS3203','Unit III — Game playing and advanced search'),
  ('26CS3203','Unit IV — Propositional and predicate logic'),
  ('26CS3203','Unit V — Knowledge representation and natural language processing'),
  ('26CS3203','Unit VI — Expert systems')
),
v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
)
insert into public.academic_topic_mappings(
  course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status
)
select ct.id,null,'university_only',
  'This RGUKT theory unit is retained in the university curriculum view and is not presented as explicit GATE CS syllabus coverage.',
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; compared with official GATE 2027 CS syllabus.',
  'https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf',
  'published'
from mapping_data m
join public.course_units cu on cu.course_code=m.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
join public.course_topics ct on ct.course_unit_id=cu.id and ct.name=m.topic_name
on conflict do nothing;

commit;