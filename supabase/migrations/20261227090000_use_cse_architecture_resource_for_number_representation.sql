-- Prefer the CSE-oriented architecture course for number representation.
update public.learning_resources r
set url = 'https://nptel.ac.in/courses/106105163?tab=lessons',
    title = 'Computer Architecture and Organization',
    provider = 'NPTEL · IIT Kharagpur',
    source_label = 'NPTEL · Computer Architecture and Organization',
    source_url = 'https://nptel.ac.in/courses/106105163',
    description = 'NPTEL Computer Architecture and Organization · Week 1, Lectures 1–5 introduce computer systems and instruction sets; Week 2, Lecture 6 covers number representation and Lecture 7 covers instruction formats and addressing modes. Use this as the primary CSE architecture reference; the course is intended for CSE/IT as well as ECE/EE.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'Number Representation and Arithmetic'
  and r.review_status = 'published';
