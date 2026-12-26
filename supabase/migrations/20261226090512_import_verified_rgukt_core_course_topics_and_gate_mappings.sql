begin;
create unique index if not exists curriculum_versions_identity_uidx on public.curriculum_versions(institution,programme,academic_year);
create unique index if not exists course_units_curriculum_course_uidx on public.course_units(curriculum_version_id,course_code,unit_name) where course_code is not null;
insert into public.curriculum_versions(institution,programme,academic_year,source_label,source_url,review_status)
values ('Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh','B.Tech Computer Science and Engineering','2026-27','RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory subjects only.','https://rgukt.in/','published')
on conflict (institution,programme,academic_year) do update set source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';
with v as (select id from public.curriculum_versions where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh' and programme='B.Tech Computer Science and Engineering' and academic_year='2026-27'),
courses(course_code,course_name,semester,pages) as (values
('26MA1102','Calculus and Linear Algebra',1,'13–15'),
('26CS1101','Problem Solving and Programming Through C',1,'16–18'),
('26MA1202','Discrete Mathematics',2,'28–29'),
('26CS1202','Data Structures',2,'32–33'),
('26EC2109','Digital Logic Design',2,'34–35'),
('26MA2102','Probability and Statistics',3,'40–41'),
('26CS2101','Design and Analysis of Algorithms',3,'44–46'),
('26CS2102','Computer Organization and Architecture',3,'46–48'),
('26CS2104','Formal Languages and Automata Theory',3,'47–49'),
('26CS2201','Operating System',4,'55–57'),
('26CS2202','Database Management Systems',4,'57–59'),
('26CS2205','Compiler Design',4,'62–64')
)
insert into public.course_units(university,programme,course_code,course_name,semester,unit_name,learning_outcomes,source_label,source_url,review_status,curriculum_version_id)
select 'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh','B.Tech CSE',c.course_code,c.course_name,c.semester,'Full theory course outline',array[]::text[],'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory subjects only.'||' · PDF pages '||c.pages,'https://rgukt.in/','published',v.id
from courses c cross join v
on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
do update set course_name=excluded.course_name,semester=excluded.semester,source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';
with topic_data(course_code,name,sort_order,pages) as (values
('26MA1102','Unit I — Differential equations of first order and first degree',1,'13–15'),
('26MA1102','Unit II — Functions of several variables',2,'13–15'),
('26MA1102','Unit III — Applications of functions of several variables',3,'13–15'),
('26MA1102','Unit IV — Linear algebra',4,'13–15'),
('26MA1102','Unit V — Matrix algebra: transformations and eigen analysis',5,'13–15'),
('26MA1102','Unit VI — Root finding methods and interpolation',6,'13–15'),
('26CS1101','Unit I — Introduction to computer programming and C',1,'16–18'),
('26CS1101','Unit II — Conditional statements and loops',2,'16–18'),
('26CS1101','Unit III — Arrays and strings',3,'16–18'),
('26CS1101','Unit IV — Functions and recursion',4,'16–18'),
('26CS1101','Unit V — Pointers and dynamic memory allocation',5,'16–18'),
('26CS1101','Unit VI — Types, structures, unions and files',6,'16–18'),
('26MA1202','Unit I — Propositional logic',1,'28–29'),
('26MA1202','Unit II — Proof techniques',2,'28–29'),
('26MA1202','Unit III — Sets, relations and functions',3,'28–29'),
('26MA1202','Unit IV — Introduction to counting',4,'28–29'),
('26MA1202','Unit V — Introduction to graph theory',5,'28–29'),
('26MA1202','Unit VI — Graph theory continuation',6,'28–29'),
('26CS1202','Unit I — Linked lists',1,'32–33'),
('26CS1202','Unit II — Stacks and queues',2,'32–33'),
('26CS1202','Unit III — Sorting, searching and hashing',3,'32–33'),
('26CS1202','Unit IV — Trees and heaps',4,'32–33'),
('26CS1202','Unit V — Search trees',5,'32–33'),
('26CS1202','Unit VI — Graphs',6,'32–33'),
('26EC2109','Unit I — Number systems and Boolean foundations',1,'34–35'),
('26EC2109','Unit II — Combinational minimization and arithmetic circuits',2,'34–35'),
('26EC2109','Unit III — Combinational building blocks',3,'34–35'),
('26EC2109','Unit IV — Latches and flip-flops',4,'34–35'),
('26EC2109','Unit V — Counters and state machines',5,'34–35'),
('26EC2109','Unit VI — Digital clock and VHDL',6,'34–35'),
('26MA2102','Unit I — Probability and theorems in probability',1,'40–41'),
('26MA2102','Unit II — Probability distributions',2,'40–41'),
('26MA2102','Unit III — Mathematical expectation',3,'40–41'),
('26MA2102','Unit IV — Special probability distributions',4,'40–41'),
('26MA2102','Unit V — Sampling theory',5,'40–41'),
('26MA2102','Unit VI — Large sample tests',6,'40–41'),
('26CS2101','Unit I — Algorithm analysis',1,'44–46'),
('26CS2101','Unit II — Divide and conquer',2,'44–46'),
('26CS2101','Unit III — Dynamic programming',3,'44–46'),
('26CS2101','Unit IV — Greedy methods',4,'44–46'),
('26CS2101','Unit V — Backtracking and string matching',5,'44–46'),
('26CS2101','Unit VI — NP-hard and NP-complete problems',6,'44–46'),
('26CS2102','Unit I — Functional blocks and data representation',1,'46–48'),
('26CS2102','Unit II — ALU and instruction execution',2,'46–48'),
('26CS2102','Unit III — CPU control-unit design',3,'46–48'),
('26CS2102','Unit IV — Memory system design',4,'46–48'),
('26CS2102','Unit V — I/O subsystems',5,'46–48'),
('26CS2102','Unit VI — Performance enhancement',6,'46–48'),
('26CS2104','Unit I — Introduction to automata',1,'47–49'),
('26CS2104','Unit II — Finite automata',2,'47–49'),
('26CS2104','Unit III — Regular languages',3,'47–49'),
('26CS2104','Unit IV — Grammars',4,'47–49'),
('26CS2104','Unit V — Push-down automata',5,'47–49'),
('26CS2104','Unit VI — Turing machines and computability',6,'47–49'),
('26CS2201','Unit I — Introduction to operating systems',1,'55–57'),
('26CS2201','Unit II — Process management and CPU scheduling',2,'55–57'),
('26CS2201','Unit III — Process synchronization and deadlocks',3,'55–57'),
('26CS2201','Unit IV — Memory management',4,'55–57'),
('26CS2201','Unit V — File systems and secondary storage',5,'55–57'),
('26CS2201','Unit VI — Advanced operating-system concepts',6,'55–57'),
('26CS2202','Unit I — Database systems and ER modelling',1,'57–59'),
('26CS2202','Unit II — Relational model and query processing',2,'57–59'),
('26CS2202','Unit III — SQL and PL/SQL programming',3,'57–59'),
('26CS2202','Unit IV — Database design and normalization',4,'57–59'),
('26CS2202','Unit V — Transaction management and concurrency control',5,'57–59'),
('26CS2202','Unit VI — Storage organization and emerging databases',6,'57–59'),
('26CS2205','Unit I — Compiler structure and lexical analysis',1,'62–64'),
('26CS2205','Unit II — Grammars and top-down parsing',2,'62–64'),
('26CS2205','Unit III — Bottom-up parsing',3,'62–64'),
('26CS2205','Unit IV — Syntax-directed translation and semantic analysis',4,'62–64'),
('26CS2205','Unit V — Intermediate code generation and optimization',5,'62–64'),
('26CS2205','Unit VI — Code generation and runtime environments',6,'62–64')
),v as (select id from public.curriculum_versions where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh' and programme='B.Tech Computer Science and Engineering' and academic_year='2026-27')
insert into public.course_topics(course_unit_id,name,description,sort_order,source_label,source_url,review_status)
select cu.id,t.name,null,t.sort_order,'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory subjects only.'||' · PDF pages '||t.pages,'https://rgukt.in/','published'
from topic_data t join public.course_units cu on cu.course_code=t.course_code and cu.unit_name='Full theory course outline' and cu.curriculum_version_id=(select id from v)
on conflict(course_unit_id,name) do update set sort_order=excluded.sort_order,source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';
with map_data(course_code,topic_name,gate_code,relationship_type,mapping_note) as (values
('26MA1102','Unit I — Differential equations of first order and first degree',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26MA1102','Unit II — Functions of several variables','GATE.CS.EM.T03','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA1102','Unit III — Applications of functions of several variables','GATE.CS.EM.T03','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA1102','Unit IV — Linear algebra','GATE.CS.EM.T02','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA1102','Unit V — Matrix algebra: transformations and eigen analysis','GATE.CS.EM.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA1102','Unit VI — Root finding methods and interpolation',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26CS1101','Unit I — Introduction to computer programming and C','GATE.CS.PDS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1101','Unit II — Conditional statements and loops','GATE.CS.PDS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1101','Unit III — Arrays and strings','GATE.CS.PDS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1101','Unit IV — Functions and recursion','GATE.CS.PDS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1101','Unit IV — Functions and recursion','GATE.CS.PDS.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1101','Unit V — Pointers and dynamic memory allocation','GATE.CS.PDS.T01','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26CS1101','Unit VI — Types, structures, unions and files','GATE.CS.PDS.T01','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA1202','Unit I — Propositional logic','GATE.CS.EM.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA1202','Unit II — Proof techniques',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26MA1202','Unit III — Sets, relations and functions','GATE.CS.EM.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA1202','Unit IV — Introduction to counting','GATE.CS.EM.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA1202','Unit V — Introduction to graph theory','GATE.CS.EM.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA1202','Unit VI — Graph theory continuation','GATE.CS.EM.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit I — Linked lists','GATE.CS.PDS.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit II — Stacks and queues','GATE.CS.PDS.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit III — Sorting, searching and hashing','GATE.CS.ALGO.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit IV — Trees and heaps','GATE.CS.PDS.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit V — Search trees','GATE.CS.PDS.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit VI — Graphs','GATE.CS.PDS.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS1202','Unit VI — Graphs','GATE.CS.ALGO.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit I — Number systems and Boolean foundations','GATE.CS.DL.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit I — Number systems and Boolean foundations','GATE.CS.DL.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit II — Combinational minimization and arithmetic circuits','GATE.CS.DL.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit II — Combinational minimization and arithmetic circuits','GATE.CS.DL.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit III — Combinational building blocks','GATE.CS.DL.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit IV — Latches and flip-flops','GATE.CS.DL.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit V — Counters and state machines','GATE.CS.DL.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26EC2109','Unit VI — Digital clock and VHDL','GATE.CS.DL.T02','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA2102','Unit I — Probability and theorems in probability','GATE.CS.EM.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA2102','Unit II — Probability distributions','GATE.CS.EM.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA2102','Unit III — Mathematical expectation','GATE.CS.EM.T04','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26MA2102','Unit IV — Special probability distributions','GATE.CS.EM.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26MA2102','Unit V — Sampling theory',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26MA2102','Unit VI — Large sample tests',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26CS2101','Unit I — Algorithm analysis','GATE.CS.ALGO.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2101','Unit II — Divide and conquer','GATE.CS.ALGO.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2101','Unit III — Dynamic programming','GATE.CS.ALGO.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2101','Unit IV — Greedy methods','GATE.CS.ALGO.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2101','Unit IV — Greedy methods','GATE.CS.ALGO.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2101','Unit V — Backtracking and string matching',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26CS2101','Unit VI — NP-hard and NP-complete problems',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26CS2102','Unit I — Functional blocks and data representation','GATE.CS.COA.T01','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26CS2102','Unit II — ALU and instruction execution','GATE.CS.COA.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2102','Unit II — ALU and instruction execution','GATE.CS.COA.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2102','Unit III — CPU control-unit design','GATE.CS.COA.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2102','Unit IV — Memory system design','GATE.CS.COA.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2102','Unit V — I/O subsystems','GATE.CS.COA.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2102','Unit VI — Performance enhancement','GATE.CS.COA.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit I — Introduction to automata','GATE.CS.TOC.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit II — Finite automata','GATE.CS.TOC.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit III — Regular languages','GATE.CS.TOC.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit IV — Grammars','GATE.CS.TOC.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit V — Push-down automata','GATE.CS.TOC.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2104','Unit VI — Turing machines and computability','GATE.CS.TOC.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit I — Introduction to operating systems','GATE.CS.OS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit II — Process management and CPU scheduling','GATE.CS.OS.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit II — Process management and CPU scheduling','GATE.CS.OS.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit III — Process synchronization and deadlocks','GATE.CS.OS.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit IV — Memory management','GATE.CS.OS.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit V — File systems and secondary storage','GATE.CS.OS.T05','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2201','Unit VI — Advanced operating-system concepts',null,'university_only','This RGUKT unit has no direct equivalent in the official GATE CSE syllabus.'),
('26CS2202','Unit I — Database systems and ER modelling','GATE.CS.DB.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2202','Unit II — Relational model and query processing','GATE.CS.DB.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2202','Unit III — SQL and PL/SQL programming','GATE.CS.DB.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2202','Unit IV — Database design and normalization','GATE.CS.DB.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2202','Unit V — Transaction management and concurrency control','GATE.CS.DB.T04','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2202','Unit VI — Storage organization and emerging databases','GATE.CS.DB.T03','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.'),
('26CS2205','Unit I — Compiler structure and lexical analysis','GATE.CS.COMP.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2205','Unit II — Grammars and top-down parsing','GATE.CS.COMP.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2205','Unit III — Bottom-up parsing','GATE.CS.COMP.T01','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2205','Unit IV — Syntax-directed translation and semantic analysis','GATE.CS.COMP.T02','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2205','Unit V — Intermediate code generation and optimization','GATE.CS.COMP.T03','direct','RGUKT unit compared with the official GATE CSE topic; direct coverage relationship.'),
('26CS2205','Unit VI — Code generation and runtime environments','GATE.CS.COMP.T03','partial','RGUKT unit compared with the official GATE CSE topic; partial coverage relationship.')
),v as (select id from public.curriculum_versions where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh' and programme='B.Tech Computer Science and Engineering' and academic_year='2026-27')
insert into public.academic_topic_mappings(course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status)
select ct.id,t.id,m.relationship_type,m.mapping_note,'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory subjects only.','https://rgukt.in/','published'
from map_data m
join public.course_units cu on cu.course_code=m.course_code and cu.unit_name='Full theory course outline' and cu.curriculum_version_id=(select id from v)
join public.course_topics ct on ct.course_unit_id=cu.id and ct.name=m.topic_name
left join public.topics t on t.code=m.gate_code
where m.relationship_type='university_only' or t.id is not null
on conflict (course_topic_id,gate_topic_id,relationship_type) where course_topic_id is not null and gate_topic_id is not null
do update set mapping_note=excluded.mapping_note,source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';
insert into public.academic_topic_mappings(course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status)
select null,t.id,'supplement_required','No verified match was found in the imported RGUKT theory-course topics. Treat as GATE preparation outside the mapped RGUKT curriculum.','RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory subjects only.','https://rgukt.in/','published'
from public.topics t
where t.parent_id is null and t.official_scope=true
and not exists (select 1 from public.academic_topic_mappings m where m.gate_topic_id=t.id and m.review_status='published' and m.relationship_type in ('direct','partial'))
on conflict (gate_topic_id) where relationship_type='supplement_required'
do update set mapping_note=excluded.mapping_note,source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';
commit;