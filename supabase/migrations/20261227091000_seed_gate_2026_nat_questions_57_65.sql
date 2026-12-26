-- Additional verified GATE 2026 CS-1 NAT questions (Q57–Q65).
-- Only official-source metadata and answer ranges are stored; question wording stays in the PDF.
with seed(topic_name,question_number,pdf_page,answer_min,answer_max,concept) as (
 values
  ('Trees and Graphs',57,44,34::numeric,34::numeric,'Number of matchings in a path graph'),
  ('Probability and Statistics',58,44,4.24::numeric,4.26::numeric,'Expected value of a discrete random variable'),
  ('File Systems',59,44,77.3::numeric,77.3::numeric,'Disk access and transfer time'),
  ('Instruction Pipelining',60,44,95::numeric,95::numeric,'Pipeline structural hazards'),
  ('Recursion',61,45,65536::numeric,65536::numeric,'Nested recursive function evaluation'),
  ('Trees and Graphs',62,45,7::numeric,7::numeric,'Position in a binary search tree postorder traversal'),
  ('Processes, Threads and System Calls',63,46,4::numeric,4::numeric,'Process creation with fork'),
  ('CPU and I/O Scheduling',64,46,9.5::numeric,9.5::numeric,'FCFS average waiting time'),
  ('Integrity Constraints and Normal Forms',65,46,6::numeric,6::numeric,'Counting superkeys from candidate keys')
),
inserted as (
 insert into public.assessment_questions
  (topic_id,question_type,prompt,options,source_type,source_reference,source_url,answer_key_url,review_status,version,marks,negative_marks)
 select t.id,'numeric',
  'Open the official GATE 2026 CS-1 master paper at PDF page '||s.pdf_page||
  ' and solve Question '||s.question_number||
  '. The original question stays in the official paper; enter your numerical answer here.',
  '[]'::jsonb,'official_pyq','GATE 2026 CS-1 · Q'||s.question_number,
  'https://gate2026.iitg.ac.in/doc/download/2026/QPs/CS1.pdf#page='||s.pdf_page,
  'https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf',
  'published',1,2,0
 from seed s join public.topics t on t.name=s.topic_name
 on conflict (source_reference) where source_type='official_pyq' and source_reference is not null
 do update set topic_id=excluded.topic_id,question_type=excluded.question_type,prompt=excluded.prompt,
  options=excluded.options,source_url=excluded.source_url,answer_key_url=excluded.answer_key_url,
  review_status=excluded.review_status,marks=excluded.marks,negative_marks=excluded.negative_marks,
  updated_at=now()
 returning id,source_reference
)
insert into gc_private.assessment_question_keys(question_id,answer_key,explanation,answer_key_source_url)
select q.id,jsonb_build_object('min',s.answer_min,'max',s.answer_max),
 'Official GATE answer key range. A worked solution is not included in this source-linked practice entry.',
 'https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf'
from seed s join inserted q on q.source_reference='GATE 2026 CS-1 · Q'||s.question_number
on conflict (question_id) do update set answer_key=excluded.answer_key,
 explanation=excluded.explanation,answer_key_source_url=excluded.answer_key_source_url,updated_at=now();
