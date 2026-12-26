-- Verified GATE 2026 CS-1 PYQ practice entries.
-- Original question text/options remain in IIT Guwahati's official PDF; the app
-- stores only the source pointer, topic mapping, question type, marks and key.
with seed(topic_name, question_number, pdf_page, question_type, marks, negative_marks, correct_key, concept) as (
  values
    ('Instruction Set and Addressing Modes',14,11,'single_choice',1,0.333333333333333333,'{"answer":"B"}'::jsonb,'Addressing modes'),
    ('Instruction Pipelining',16,13,'single_choice',1,0.333333333333333333,'{"answer":"B"}'::jsonb,'Register data hazards'),
    ('Transport Layer',18,14,'single_choice',1,0.333333333333333333,'{"answer":"D"}'::jsonb,'TCP connection closure'),
    ('Application Layer',19,14,'multi_select',1,0,'{"answers":["A","C","D"]}'::jsonb,'HTTP/1.1 persistent connections'),
    ('Boolean Algebra and Minimization',21,15,'multi_select',1,0,'{"answers":["A","C"]}'::jsonb,'Boolean expression equivalence'),
    ('Concurrency and Deadlocks',29,22,'multi_select',1,0,'{"answers":["A","C"]}'::jsonb,'Deadlock conditions and resource allocation'),
    ('Data Models and SQL',30,22,'multi_select',1,0,'{"answers":["C","D"]}'::jsonb,'Functional dependency inference'),
    ('Integrity Constraints and Normal Forms',31,23,'multi_select',1,0,'{"answers":["A","B","C"]}'::jsonb,'Dependency-preserving normal forms'),
    ('Calculus',32,23,'numeric',1,0,'{"min":3,"max":3}'::jsonb,'Continuity of a piecewise function'),
    ('Trees and Graphs',33,23,'numeric',1,0,'{"min":11,"max":11}'::jsonb,'Maximum height of a full binary tree'),
    ('Programming in C',34,24,'numeric',1,0,'{"min":9,"max":9}'::jsonb,'Block scope and variable shadowing'),
    ('Concurrency and Deadlocks',35,24,'numeric',1,0,'{"min":6,"max":6}'::jsonb,'Minimum resource instances to avoid deadlock'),
    ('Number Representation and Arithmetic',36,25,'single_choice',2,0.666666666666666667,'{"answer":"C"}'::jsonb,'IEEE 754 single-precision addition'),
    ('Combinational and Sequential Circuits',37,26,'single_choice',2,0.666666666666666667,'{"answer":"B"}'::jsonb,'Synchronous sequential counter design'),
    ('Memory Hierarchy and Interfacing',38,27,'single_choice',2,0.666666666666666667,'{"answer":"A"}'::jsonb,'Cache tag size and associativity'),
    ('Linear Data Structures',39,28,'single_choice',2,0.666666666666666667,'{"answer":"B"}'::jsonb,'Recursive linked-list traversal'),
    ('Trees and Graphs',40,29,'single_choice',2,0.666666666666666667,'{"answer":"D"}'::jsonb,'Binary search tree insertion constraints'),
    ('Graph Algorithms',41,30,'single_choice',2,0.666666666666666667,'{"answer":"A"}'::jsonb,'Shortest-path properties')
),
inserted as (
  insert into public.assessment_questions
    (topic_id, question_type, prompt, options, source_type, source_reference,
     source_url, answer_key_url, review_status, version, marks, negative_marks)
  select
    t.id,
    s.question_type,
    'Open the official GATE 2026 CS-1 master paper at PDF page ' || s.pdf_page ||
      ' and solve Question ' || s.question_number ||
      '. The original question and options remain in the official paper; record your answer here.',
    case when s.question_type in ('single_choice','multi_select')
      then '["A","B","C","D"]'::jsonb else '[]'::jsonb end,
    'official_pyq',
    'GATE 2026 CS-1 · Q' || s.question_number,
    'https://gate2026.iitg.ac.in/doc/download/2026/QPs/CS1.pdf#page=' || s.pdf_page,
    'https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf',
    'published',
    1,
    s.marks,
    s.negative_marks
  from seed s
  join public.topics t on t.name = s.topic_name
  on conflict (source_reference)
    where source_type = 'official_pyq' and source_reference is not null
  do update set
    topic_id = excluded.topic_id,
    question_type = excluded.question_type,
    prompt = excluded.prompt,
    options = excluded.options,
    source_url = excluded.source_url,
    answer_key_url = excluded.answer_key_url,
    review_status = excluded.review_status,
    marks = excluded.marks,
    negative_marks = excluded.negative_marks,
    updated_at = now()
  returning id, source_reference
)
insert into gc_private.assessment_question_keys
  (question_id, answer_key, explanation, answer_key_source_url)
select
  q.id,
  s.correct_key,
  'Official GATE answer key reference. A worked solution is not included in this source-linked practice entry.',
  'https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf'
from seed s
join public.assessment_questions q
  on q.source_reference = 'GATE 2026 CS-1 · Q' || s.question_number
where q.source_type = 'official_pyq'
on conflict (question_id) do update set
  answer_key = excluded.answer_key,
  explanation = excluded.explanation,
  answer_key_source_url = excluded.answer_key_source_url,
  updated_at = now();
