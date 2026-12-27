begin;
with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
courses(course_code,course_name,semester,pages) as (values
  ('26MA3203','Skill Development Course I',3,'59–60'),
  ('26MA2203','Skill Development Course II',4,'77–78'),
  ('26HS3111','Human Values and Ethics',5,'79–80'),
  ('26HS3210','Entrepreneurship Education Course (IGNITE)',6,'102–103'),
  ('26HS3211','IKS — Introduction to Ancient Indian Technology',6,'104–105')
)
insert into public.course_units(
  university,programme,course_code,course_name,semester,unit_name,
  learning_outcomes,source_label,source_url,review_status,curriculum_version_id
)
select
  'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
  'B.Tech CSE',c.course_code,c.course_name,c.semester,'Full theory course outline',
  array[]::text[],
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; detailed course pages '||c.pages||'.',
  'https://rgukt.in/','published',v.id
from courses c cross join v
on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
do update set course_name=excluded.course_name,semester=excluded.semester,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with topic_data(course_code,name,description,sort_order) as (values
  ('26MA3203','Unit I — Verbal series and pattern recognition','Number series, letter series, coding and decoding.',1),
  ('26MA3203','Unit II — Relationships, order and direction','Blood relations, direction sense, time sequencing and ranking.',2),
  ('26MA3203','Unit III — Analytical and logical puzzles','Analytical puzzles, seating arrangements, logical connectives, statements and conclusions.',3),
  ('26MA3203','Unit IV — Deductive reasoning and syllogisms','Deductions and syllogisms, statements and conclusions, and data sufficiency.',4),
  ('26MA3203','Unit V — Non-verbal reasoning I','Mirror and water images, mental rotation, paper folding and paper cutting.',5),
  ('26MA3203','Unit VI — Non-verbal reasoning II','Cubes and dice, figure series, pattern completion, clocks and calendars.',6),

  ('26MA2203','Unit I — Foundations of arithmetic and logic','Percentages, profit and loss, ratio and proportion, averages and mixtures, problems on ages and number systems.',1),
  ('26MA2203','Unit II — Work, time and speed dynamics','Time and work, pipes and cisterns, time, speed and distance, trains, boats and races.',2),
  ('26MA2203','Unit III — Commercial and business mathematics','Chain rule, partnership, simple interest and compound interest.',3),
  ('26MA2203','Unit IV — Algebraic and combinatorial techniques','Permutations and combinations, and probability.',4),
  ('26MA2203','Unit V — Geometry and measurement','Mensuration and geometry.',5),
  ('26MA2203','Unit VI — Data analysis and interpretation','Data interpretation and elementary statistics.',6),

  ('26HS3111','Unit I — Introduction to human values','Definition and importance of human values; morals, values and ethics; self-exploration and awareness; integrity, honesty, courage, commitment, empathy, compassion, character building and value-based living.',1),
  ('26HS3111','Unit II — Individual, family and society','Harmony in self and family; human relationships, trust, respect, caring and sharing; emotional intelligence, gender sensitivity and equality; social responsibilities and the role of individuals in society.',2),
  ('26HS3111','Unit III — Professional ethics','Profession and professionalism; ethical theories and principles; codes of ethics; professional rights and responsibilities; ethical decision-making, accountability and integrity.',3),
  ('26HS3111','Unit IV — Engineering and technology ethics','Engineering as a profession; safety, risk and reliability; ethical issues in engineering; technology and society; AI and cyber ethics; data privacy, security and intellectual property rights.',4),
  ('26HS3111','Unit V — Environment, sustainability and social responsibility','Environmental ethics, sustainable development, resource conservation, climate change, environmental protection, CSR, ethical leadership, community engagement and service.',5),
  ('26HS3111','Unit VI — Contemporary ethical issues and case studies','Globalisation, media, research and workplace ethics; ethical issues in healthcare, business and technology; case studies on professional and social dilemmas; ethical leadership and responsible citizenship.',6),

  ('26HS3210','Unit I — Entrepreneurship fundamentals and context','Meaning and concept of entrepreneurship; entrepreneurial and intrapreneurial leadership, attributes and mindset; role models and economic development; building entrepreneurial skills, networks and capabilities.',1),
  ('26HS3210','Unit II — Problem and customer identification','Macro-problem and industry analysis; technology, socioeconomic and urbanisation trends; opportunity identification; design-thinking problem definition; customer validation, segmentation, personas, competition and industry trends.',2),
  ('26HS3210','Unit III — Solution design, prototyping and opportunity assessment','Customer jobs-to-be-done; solution design and value propositions; iterative problem-solution fit; prototypes and minimum viable products; feasibility prototypes, proof-of-concept testing and iteration.',3),
  ('26HS3210','Unit IV — Opportunity assessment and sizing','Competitive positioning, market analysis, market sizing and assessment of opportunity scope and scale.',4),
  ('26HS3210','Unit V — Business and financial models and go-to-market planning','Business-model types and lean canvas; build-measure-learn; business, sales, people and financial plans; costs, profitability and unit economics; marketing, sales channels and digital presence; business organisation and debt/equity funding options.',5),
  ('26HS3210','Unit VI — Scaling and venture pitch readiness','Venture scale potential and aspirations; persuasive storytelling; structuring and preparing an investor-ready pitch deck.',6),

  ('26HS3211','Unit I — Foundations of ancient Indian science','Ancient Indian civilisation and its contributions; review of ancient scriptures; principles of science and technology in antiquity.',1),
  ('26HS3211','Unit II — Agriculture and water management','Indigenous agricultural tools including the plough; soil and seed science; sowing methods; wells, temple tanks, dams and rainwater harvesting.',2),
  ('26HS3211','Unit III — Textiles and rural infrastructure','Evolution of textile technology, handlooms and the charkha; ancient rural housing, thatched roofs and indigenous wall materials.',3),
  ('26HS3211','Unit IV — Urban planning and architecture','Harappan and Indus Valley civilisations, town layouts, brick and tile making, cooling and ventilation systems, and temple-architecture principles.',4),
  ('26HS3211','Unit V — Metallurgy and material science','History and extraction of gold, silver, copper and iron; smelting; Wootz steel, glass technology and metal casting.',5),
  ('26HS3211','Unit VI — Environment and sustainability','Ancient environmental awareness and ecological policies; nature-centric technologies and adaptation for modern sustainable development.',6)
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
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; detailed theory units condensed from the source.',
  'https://rgukt.in/','published'
from topic_data t
join public.course_units cu on cu.course_code=t.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
on conflict(course_unit_id,name) do update set
  description=excluded.description,sort_order=excluded.sort_order,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with mapping_data(course_code,topic_name,note) as (values
  ('26HS3111','Unit I — Introduction to human values','Human values and ethics are outside the official GATE CS syllabus.'),
  ('26HS3111','Unit II — Individual, family and society','Human relationships and social responsibility are outside the official GATE CS syllabus.'),
  ('26HS3111','Unit III — Professional ethics','Professional ethics is outside the official GATE CS syllabus.'),
  ('26HS3111','Unit IV — Engineering and technology ethics','Engineering and technology ethics are outside the official GATE CS syllabus.'),
  ('26HS3111','Unit V — Environment, sustainability and social responsibility','Environmental ethics and sustainability are outside the official GATE CS syllabus.'),
  ('26HS3111','Unit VI — Contemporary ethical issues and case studies','Contemporary professional and social ethics are outside the official GATE CS syllabus.'),
  ('26HS3210','Unit I — Entrepreneurship fundamentals and context','Entrepreneurship is outside the official GATE CS syllabus.'),
  ('26HS3210','Unit II — Problem and customer identification','Customer discovery and opportunity assessment are outside the official GATE CS syllabus.'),
  ('26HS3210','Unit III — Solution design, prototyping and opportunity assessment','Venture prototyping and product-market fit are outside the official GATE CS syllabus.'),
  ('26HS3210','Unit IV — Opportunity assessment and sizing','Market sizing and opportunity analysis are outside the official GATE CS syllabus.'),
  ('26HS3210','Unit V — Business and financial models and go-to-market planning','Business and financial modelling are outside the official GATE CS syllabus.'),
  ('26HS3210','Unit VI — Scaling and venture pitch readiness','Venture scaling and pitching are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit I — Foundations of ancient Indian science','Ancient Indian science and technology history are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit II — Agriculture and water management','Agricultural history and water management are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit III — Textiles and rural infrastructure','Textile and rural-infrastructure history are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit IV — Urban planning and architecture','Ancient urban planning and architecture are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit V — Metallurgy and material science','Historical metallurgy and material practices are outside the official GATE CS syllabus.'),
  ('26HS3211','Unit VI — Environment and sustainability','Ancient ecological practices are outside the official GATE CS syllabus.')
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