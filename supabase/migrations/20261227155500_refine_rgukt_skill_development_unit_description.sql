update public.course_topics ct
set description='Mensuration and geometry, including geometric measurement concepts and quantitative problems involving geometric properties.',
    source_label='RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; Unit V, page 78.',
    source_url='https://rgukt.in/'
from public.course_units cu
where ct.course_unit_id=cu.id
  and cu.course_code='26MA2203'
  and ct.name='Unit V — Geometry and measurement'
  and cu.review_status='published';