begin;

with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
course as (
  insert into public.course_units(
    university,programme,course_code,course_name,semester,unit_name,
    learning_outcomes,source_label,source_url,review_status,curriculum_version_id
  )
  select
    'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
    'B.Tech CSE','26CS2103','Data Science with Python',3,'Full theory course outline',
    array[]::text[],
    'RGUKT B.Tech CSE AY 2026-27 syllabus PDF supplied by the user; six theory units; laboratory course excluded.',
    'https://rgukt.in/','published',v.id
  from v
  on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
  do update set course_name=excluded.course_name,semester=excluded.semester,
    source_label=excluded.source_label,source_url=excluded.source_url,review_status='published'
  returning id
),
topics(name,description,sort_order) as (values
  ('Unit I — Python basics for data science','Python types, expressions, variables, strings, lists, tuples, sets, dictionaries, control flow, functions, classes, modules and packages.',1),
  ('Unit II — Working with data in Python','File operations, regular expressions, NumPy arrays, Pandas Series and DataFrames, web scraping, APIs and JSON.',2),
  ('Unit III — Data processing and preparation','Dataset import, cleaning, missing-value handling, formatting, transformation, binning, descriptive statistics, correlation, feature scaling and categorical encoding.',3),
  ('Unit IV — Data analysis and predictive modeling','Simple, multiple and polynomial regression; model evaluation, overfitting, underfitting, train-test split, cross-validation, Ridge, Lasso and feature selection.',4),
  ('Unit V — Data visualization','Matplotlib plots, Seaborn, regression plots, geospatial visualization with Folium, and interactive visualization with Plotly.',5),
  ('Unit VI — Machine learning using Python','Supervised and unsupervised learning, regression, classification, recommender systems, introductory generative AI, LLMs, prompt engineering and responsible AI.',6)
),
saved_topics as (
  insert into public.course_topics(course_unit_id,name,description,sort_order,source_label,source_url,review_status)
  select course.id,topics.name,topics.description,topics.sort_order,
    'RGUKT B.Tech CSE AY 2026-27 syllabus PDF supplied by the user; course 26CS2103.',
    'https://rgukt.in/','published'
  from course cross join topics
  on conflict (course_unit_id,name) do update set
    description=excluded.description,sort_order=excluded.sort_order,
    source_label=excluded.source_label,source_url=excluded.source_url,review_status='published'
  returning id
)
insert into public.academic_topic_mappings(
  course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status
)
select st.id,null,'university_only',
  'This unit is part of the RGUKT university curriculum but is not explicitly covered as a GATE CS 2027 syllabus topic. Keep its university progress separate from GATE progress.',
  'RGUKT B.Tech CSE AY 2026-27 syllabus PDF; compared with official GATE 2027 CS syllabus.',
  'https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf','published'
from saved_topics st
where not exists (
  select 1 from public.academic_topic_mappings m
  where m.course_topic_id=st.id and m.relationship_type='university_only'
);

with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
course as (
  insert into public.course_units(
    university,programme,course_code,course_name,semester,unit_name,
    learning_outcomes,source_label,source_url,review_status,curriculum_version_id
  )
  select
    'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
    'B.Tech CSE','26CS3103','Machine Learning',5,'Full theory course outline',
    array[]::text[],
    'RGUKT B.Tech CSE AY 2026-27 syllabus PDF supplied by the user; six theory units.',
    'https://rgukt.in/','published',v.id
  from v
  on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
  do update set course_name=excluded.course_name,semester=excluded.semester,
    source_label=excluded.source_label,source_url=excluded.source_url,review_status='published'
  returning id
),
topics(name,description,sort_order) as (values
  ('Unit I — Learning problems and concept learning','Supervised, unsupervised and reinforcement learning; version spaces, candidate elimination, inductive bias and decision-tree learning.',1),
  ('Unit II — Neural networks and genetic algorithms','Perceptrons, multilayer networks, backpropagation, genetic algorithms, hypothesis-space search and genetic programming.',2),
  ('Unit III — Bayesian learning','Bayes theorem, maximum likelihood, MDL, Bayes-optimal classifier, Gibbs algorithm, Naïve Bayes, Bayesian networks and EM.',3),
  ('Unit IV — Learning theory and rule learning','Sample complexity, finite and infinite hypothesis spaces, mistake-bound model, sequential covering and first-order rule sets.',4),
  ('Unit V — Instance-based learning','K-nearest-neighbour learning, locally weighted regression, radial basis functions and case-based learning.',5),
  ('Unit VI — Support vector machines and reinforcement learning','SVM formulation and interpretation, non-linearly separable data, kernels, Q-learning and temporal-difference learning.',6)
),
saved_topics as (
  insert into public.course_topics(course_unit_id,name,description,sort_order,source_label,source_url,review_status)
  select course.id,topics.name,topics.description,topics.sort_order,
    'RGUKT B.Tech CSE AY 2026-27 syllabus PDF supplied by the user; course 26CS3103.',
    'https://rgukt.in/','published'
  from course cross join topics
  on conflict (course_unit_id,name) do update set
    description=excluded.description,sort_order=excluded.sort_order,
    source_label=excluded.source_label,source_url=excluded.source_url,review_status='published'
  returning id
)
insert into public.academic_topic_mappings(
  course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status
)
select st.id,null,'university_only',
  'Machine Learning is part of the RGUKT university curriculum but is not a named topic in the official GATE 2027 Computer Science and Information Technology syllabus. Track it as university study, not GATE syllabus coverage.',
  'RGUKT B.Tech CSE AY 2026-27 syllabus PDF; compared with official GATE 2027 CS syllabus.',
  'https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf','published'
from saved_topics st
where not exists (
  select 1 from public.academic_topic_mappings m
  where m.course_topic_id=st.id and m.relationship_type='university_only'
);

commit;
