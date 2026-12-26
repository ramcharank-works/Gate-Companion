begin;
with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
courses(course_code,course_name,semester,pages) as (values
  ('26EC1143','Basic Electrical and Electronics Engineering',1,'16–18'),
  ('26HS1110','Indian Constitution',1,'25–26'),
  ('26ME1110','Design Thinking',1,'27–28')
)
insert into public.course_units(
  university,programme,course_code,course_name,semester,unit_name,
  learning_outcomes,source_label,source_url,review_status,curriculum_version_id
)
select
  'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
  'B.Tech CSE',c.course_code,c.course_name,c.semester,'Full theory course outline',
  array[]::text[],
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory course content only. Detailed syllabus pages '||c.pages||'.',
  'https://rgukt.in/','published',v.id
from courses c cross join v
on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
do update set course_name=excluded.course_name,semester=excluded.semester,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with topic_data(course_code,name,description,sort_order) as (values
  ('26EC1143','Unit I — DC circuits','Electrical quantities and circuit elements, series and parallel circuits, Ohm’s and Kirchhoff’s laws, equivalent resistance, star-delta and delta-star transformations, mesh and nodal analysis, superposition, Thevenin’s theorem and maximum-power-transfer theorem.',1),
  ('26EC1143','Unit II — AC circuits','Single-phase inductive and capacitive circuits, series RL, RC and RLC circuits, resonance, and three-phase star and delta connections.',2),
  ('26EC1143','Unit III — DC machines','Operating principles of DC generators, EMF equation, generator types and applications; DC motor types, torque equation, applications and three-point starter.',3),
  ('26EC1143','Unit IV — AC machines','Single-phase transformers, operating principle, EMF equation, losses, efficiency and regulation; induction-machine operating principle, slip-torque characteristics and applications.',4),
  ('26EC1143','Unit V — Semiconductor devices and rectifiers','Semiconductor types, PN-junction and Zener diodes, V-I characteristics and applications; half-wave, full-wave and bridge rectifiers.',5),
  ('26EC1143','Unit VI — Transistors and operational amplifiers','PNP and NPN junction transistors, transistor configurations, transistor operation as an amplifier and operational amplifiers.',6),

  ('26HS1110','Unit I — Constitution foundations and rights','Meaning of a constitution, sources and history of the Indian Constitution, citizenship, Preamble, Fundamental Rights and Duties, and Directive Principles of State Policy.',1),
  ('26HS1110','Unit II — Union government and administration','Structure of the Indian Union, federalism and centre–state relations; roles and powers of the President, Prime Minister, Council of Ministers and Cabinet; Central Secretariat, Lok Sabha and Rajya Sabha.',2),
  ('26HS1110','Unit III — Election institutions and welfare bodies','Role and functioning of the Election Commission, Chief Election Commissioner and Election Commissioners, State Election Commissions, and institutions and bodies for the welfare of SC, ST, OBC and women.',3),
  ('26HS1110','Unit IV — State government and administration','Governor, Chief Minister and Council of Ministers; State Secretariat organisation, structure and functions.',4),
  ('26HS1110','Unit V — Local administration and grassroots democracy','District administration, municipalities, Mayor and elected representatives, municipal CEO, Panchayati Raj institutions, Zilla Panchayat, block-level departments, village-level elected and appointed roles, and grassroots democracy.',5),
  ('26HS1110','Unit VI — Union judiciary','Establishment and constitution of the Supreme Court, appointment of judges, State High Courts, common High Courts, writs and Public Interest Litigation.',6),

  ('26ME1110','Unit I — Learning, memory and emotions','Learning processes and Kolb’s learning styles; memory processes, retention challenges and memory-enhancement techniques; understanding emotions, empathy and emotional intelligence in peer interactions.',1),
  ('26ME1110','Unit II — Design thinking foundations','Definition, need and objectives of design thinking; core concepts and brainstorming; the stages Empathize, Define, Ideate, Prototype and Test, with real-world examples.',2),
  ('26ME1110','Unit III — Creative thinking and problem solving','Creative-thinking processes, problem-solving techniques, and methods for testing creative solutions and their effectiveness.',3),
  ('26ME1110','Unit IV — Product design process','Stages of engineering product design, integrating design thinking into product development, and examples of successful product designs and their functions.',4),
  ('26ME1110','Unit V — Prototyping, testing and customer centricity','Purpose of prototyping, rapid prototype development, testing methods, customer challenges and using design thinking to improve customer experience and align products with customer expectations.',5),
  ('26ME1110','Unit VI — Feedback, redesign and presentation','Feedback loops, user-experience and ergonomic challenges, iterative refinement through rapid prototyping, and presenting engineering solutions through innovative, user-focused product design.',6)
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
select cu.id,t.name,t.description,t.sort_order,
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory units condensed from the detailed course outline.',
  'https://rgukt.in/','published'
from topic_data t
join public.course_units cu on cu.course_code=t.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
on conflict(course_unit_id,name) do update set
  description=excluded.description,sort_order=excluded.sort_order,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with mapping_data(course_code,topic_name,note) as (values
  ('26EC1143','Unit I — DC circuits','Basic electrical circuit analysis is not explicit in the official GATE CS syllabus.'),
  ('26EC1143','Unit II — AC circuits','AC circuit analysis is not explicit in the official GATE CS syllabus.'),
  ('26EC1143','Unit III — DC machines','Electrical machines are not explicit in the official GATE CS syllabus.'),
  ('26EC1143','Unit IV — AC machines','Electrical machines and transformers are not explicit in the official GATE CS syllabus.'),
  ('26EC1143','Unit V — Semiconductor devices and rectifiers','Semiconductor-device circuit theory is not explicit in the official GATE CS syllabus.'),
  ('26EC1143','Unit VI — Transistors and operational amplifiers','Transistor and operational-amplifier circuit theory is not explicit in the official GATE CS syllabus.'),
  ('26HS1110','Unit I — Constitution foundations and rights','Indian constitutional studies are outside the official GATE CS syllabus.'),
  ('26HS1110','Unit II — Union government and administration','Indian government and administration are outside the official GATE CS syllabus.'),
  ('26HS1110','Unit III — Election institutions and welfare bodies','Election institutions and welfare bodies are outside the official GATE CS syllabus.'),
  ('26HS1110','Unit IV — State government and administration','State government and administration are outside the official GATE CS syllabus.'),
  ('26HS1110','Unit V — Local administration and grassroots democracy','Local administration and grassroots democracy are outside the official GATE CS syllabus.'),
  ('26HS1110','Unit VI — Union judiciary','Indian judicial institutions are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit I — Learning, memory and emotions','Learning styles, memory and emotional intelligence are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit II — Design thinking foundations','Design thinking methods are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit III — Creative thinking and problem solving','Creative-thinking and design problem-solving methods are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit IV — Product design process','Product design processes are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit V — Prototyping, testing and customer centricity','Product prototyping and customer-centric design are outside the official GATE CS syllabus.'),
  ('26ME1110','Unit VI — Feedback, redesign and presentation','Iterative product redesign and presentation are outside the official GATE CS syllabus.')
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
select ct.id,null,'university_only',m.note,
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