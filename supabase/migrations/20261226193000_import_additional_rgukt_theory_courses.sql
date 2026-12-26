begin;

with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
courses(course_code,course_name,semester,pages) as (values
  ('26CS1201','Object Oriented Programming through Java',2,'34'),
  ('26CS3102','Software Engineering',5,'85')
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
  ('26CS1201','Unit I — Introduction to Object-Oriented Programming and Java fundamentals',1),
  ('26CS1201','Unit II — Strings, wrapper classes, encapsulation and user-defined data structures',2),
  ('26CS1201','Unit III — Inheritance, interfaces and polymorphism',3),
  ('26CS1201','Unit IV — File handling and exception handling',4),
  ('26CS1201','Unit V — Packages and multithreading',5),
  ('26CS1201','Unit VI — Event handling, AWT, Swing and JDBC introduction',6),
  ('26CS3102','Unit I — Software engineering fundamentals and process models',1),
  ('26CS3102','Unit II — Requirements engineering and system modelling',2),
  ('26CS3102','Unit III — Software design concepts and architectural design',3),
  ('26CS3102','Unit IV — Software testing, verification and maintenance',4),
  ('26CS3102','Unit V — Project planning, estimation, risk and quality assurance',5),
  ('26CS3102','Unit VI — Agile, DevOps and modern software engineering practices',6)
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

with mapping_data(course_code,topic_name,gate_code,relationship_type,note) as (values
  ('26CS1201','Unit I — Introduction to Object-Oriented Programming and Java fundamentals','GATE.CS.PDS.T01','partial','Partial conceptual overlap with programming fundamentals; Java-specific OOP content is outside the GATE C programming topic.'),
  ('26CS1201','Unit II — Strings, wrapper classes, encapsulation and user-defined data structures','GATE.CS.PDS.T03','partial','Partial overlap through user-defined linked lists; Java String and wrapper-class content is university-specific.'),
  ('26CS1201','Unit III — Inheritance, interfaces and polymorphism',null,'university_only','Object-oriented inheritance, interfaces and polymorphism are not explicit topics in the official GATE CS syllabus.'),
  ('26CS1201','Unit IV — File handling and exception handling',null,'university_only','Java file and exception handling are not explicit topics in the official GATE CS syllabus.'),
  ('26CS1201','Unit V — Packages and multithreading','GATE.CS.OS.T01','partial','Partial conceptual overlap through process/thread fundamentals; Java packages and Java thread APIs are not GATE OS syllabus coverage.'),
  ('26CS1201','Unit VI — Event handling, AWT, Swing and JDBC introduction',null,'university_only','GUI event handling, AWT, Swing and JDBC are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit I — Software engineering fundamentals and process models',null,'university_only','Software engineering process models are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit II — Requirements engineering and system modelling',null,'university_only','Requirements engineering and system modelling are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit III — Software design concepts and architectural design',null,'university_only','Software design and architecture are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit IV — Software testing, verification and maintenance',null,'university_only','Software testing and maintenance are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit V — Project planning, estimation, risk and quality assurance',null,'university_only','Software project management and quality assurance are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3102','Unit VI — Agile, DevOps and modern software engineering practices',null,'university_only','Agile and DevOps practices are not explicit topics in the official GATE CS syllabus.')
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
select ct.id,gt.id,m.relationship_type,m.note,
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; compared with official GATE 2027 CS syllabus.',
  'https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf',
  'published'
from mapping_data m
join public.course_units cu on cu.course_code=m.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
join public.course_topics ct on ct.course_unit_id=cu.id and ct.name=m.topic_name
left join public.topics gt on gt.code=m.gate_code
where (m.relationship_type='university_only' and m.gate_code is null)
   or (m.relationship_type='partial' and gt.id is not null)
on conflict do nothing;

commit;