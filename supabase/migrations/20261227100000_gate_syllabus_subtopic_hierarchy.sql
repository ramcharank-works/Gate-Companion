-- Stable topic/subtopic hierarchy for the latest official GATE CS baseline (GATE 2027).
-- Existing topic UUIDs and student progress are preserved. Subtopics are child rows
-- in public.topics, allowing the current progress model to track each level.
begin;
alter table public.subjects add column if not exists code text;
alter table public.topics add column if not exists code text;
alter table public.topics add column if not exists node_type text not null default 'topic';
alter table public.topics add column if not exists official_scope boolean not null default true;
update public.subjects s set code=v.code from (values
('General Aptitude','GA'),('Engineering Mathematics','EM'),('Digital Logic','DL'),
('Computer Organization and Architecture','COA'),('Programming and Data Structures','PDS'),
('Algorithms','ALGO'),('Theory of Computation','TOC'),('Compiler Design','COMP'),
('Operating System','OS'),('Databases','DB'),('Computer Networks','CN')) v(name,code)
where s.name=v.name and s.code is null;
update public.topics t set code='GATE.CS.'||s.code||'.T'||lpad(t.sort_order::text,2,'0'),
node_type='topic',official_scope=true
from public.subjects s where t.subject_id=s.id and t.parent_id is null and t.code is null;
create unique index if not exists subjects_version_code_uidx on public.subjects(syllabus_version_id,code) where code is not null;
create unique index if not exists topics_code_uidx on public.topics(code) where code is not null;
create unique index if not exists topics_id_parent_uidx on public.topics(id,parent_id);
alter table public.topics add constraint topics_node_type_check
check ((node_type='topic' and parent_id is null) or (node_type='subtopic' and parent_id is not null)) not valid;
alter table public.topics validate constraint topics_node_type_check;
with subtopics(subject_code,parent_order,sort_order,name) as (values
('GA',1,1,'Basic English grammar: tenses, articles, adjectives, prepositions, conjunctions, verb-noun agreement and other parts of speech.'),
('GA',1,2,'Basic vocabulary: words, idioms, and phrases in context.'),
('GA',1,3,'Reading and comprehension.'),
('GA',1,4,'Narrative sequencing.'),
('GA',2,1,'Data interpretation using data graphs, plots, maps and tables.'),
('GA',2,2,'Numerical computation and estimation: ratios, percentages, powers, exponents and logarithms, permutations and combinations, and series.'),
('GA',2,3,'Mensuration and geometry.'),
('GA',2,4,'Elementary statistics and probability.'),
('GA',3,1,'Logic: deduction and induction.'),
('GA',3,2,'Analogy.'),
('GA',3,3,'Numerical relations and reasoning.'),
('GA',4,1,'Transformation of shapes: translation, rotation, scaling, mirroring, assembling and grouping.'),
('GA',4,2,'Paper folding and cutting.'),
('GA',4,3,'Patterns in two and three dimensions.'),
('EM',1,1,'Propositional and first order logic.'),
('EM',1,2,'Sets.'),
('EM',1,3,'Relations.'),
('EM',1,4,'Functions.'),
('EM',1,5,'Partial orders and lattices.'),
('EM',1,6,'Monoids, Groups.'),
('EM',1,7,'Graphs: connectivity, matching, colouring.'),
('EM',1,8,'Combinatorics: counting, recurrence relations, generating functions.'),
('EM',2,1,'Matrices.'),
('EM',2,2,'Determinants.'),
('EM',2,3,'System of linear equations.'),
('EM',2,4,'Eigenvalues and eigenvectors.'),
('EM',2,5,'LU decomposition.'),
('EM',3,1,'Limits.'),
('EM',3,2,'Continuity and differentiability.'),
('EM',3,3,'Maxima and minima.'),
('EM',3,4,'Mean value theorem.'),
('EM',3,5,'Integration.'),
('EM',4,1,'Random variables.'),
('EM',4,2,'Uniform, normal, exponential, Poisson and binomial distributions.'),
('EM',4,3,'Mean, median, mode and standard deviation.'),
('EM',4,4,'Conditional probability and Bayes theorem.'),
('DL',1,1,'Boolean algebra.'),
('DL',1,2,'Minimization – algebraic technique, Karnaugh map, tabular method.'),
('DL',2,1,'Design of combinational circuits.'),
('DL',2,2,'Design of sequential circuits.'),
('DL',3,1,'Number representation.'),
('DL',3,2,'Arithmetic (fixed and floating point).'),
('COA',1,1,'Instruction set.'),
('COA',1,2,'Addressing modes.'),
('COA',2,1,'Design of arithmetic and logic unit (ALU).'),
('COA',2,2,'Design of control unit – hardwired and microprogrammed.'),
('COA',3,1,'Memory interfacing.'),
('COA',3,2,'Memory hierarchy: performance, cache memory mapping.'),
('COA',3,3,'I/O interface (interrupt and DMA).'),
('COA',4,1,'Instruction pipelining.'),
('COA',4,2,'Pipeline hazards.'),
('PDS',1,1,'Programming in C.'),
('PDS',2,1,'Recursion.'),
('PDS',3,1,'Arrays.'),
('PDS',3,2,'Stacks.'),
('PDS',3,3,'Queues.'),
('PDS',3,4,'Linked lists.'),
('PDS',4,1,'Trees.'),
('PDS',4,2,'Binary search trees.'),
('PDS',4,3,'Binary heaps.'),
('PDS',4,4,'Graphs.'),
('ALGO',1,1,'Searching.'),
('ALGO',1,2,'Sorting.'),
('ALGO',1,3,'Hashing.'),
('ALGO',2,1,'Asymptotic worst case time complexity.'),
('ALGO',2,2,'Asymptotic worst case space complexity.'),
('ALGO',3,1,'Greedy.'),
('ALGO',3,2,'Dynamic programming.'),
('ALGO',3,3,'Divide-and-conquer.'),
('ALGO',4,1,'Graph traversals.'),
('ALGO',4,2,'Minimum spanning trees.'),
('ALGO',4,3,'Shortest paths.'),
('TOC',1,1,'Regular expressions.'),
('TOC',1,2,'Finite automata.'),
('TOC',1,3,'Regular languages.'),
('TOC',2,1,'Context-free grammars.'),
('TOC',2,2,'Push-down automata.'),
('TOC',2,3,'Context-free languages.'),
('TOC',2,4,'Pumping lemma.'),
('TOC',3,1,'Turing machines.'),
('TOC',3,2,'Undecidability.'),
('COMP',1,1,'Lexical analysis.'),
('COMP',1,2,'Parsing.'),
('COMP',2,1,'Syntax-directed translation.'),
('COMP',2,2,'Runtime environments.'),
('COMP',3,1,'Intermediate code generation.'),
('COMP',3,2,'Local optimization.'),
('COMP',4,1,'Data flow analyses: constant propagation.'),
('COMP',4,2,'Data flow analyses: liveness analysis.'),
('COMP',4,3,'Data flow analyses: common sub expression elimination.'),
('OS',1,1,'System calls.'),
('OS',1,2,'Processes.'),
('OS',1,3,'Threads.'),
('OS',1,4,'Inter-process communication.'),
('OS',2,1,'Concurrency and synchronization.'),
('OS',2,2,'Deadlock.'),
('OS',3,1,'CPU scheduling.'),
('OS',3,2,'I/O scheduling.'),
('OS',4,1,'Memory management.'),
('OS',4,2,'Virtual memory.'),
('OS',5,1,'File systems.'),
('DB',1,1,'ER-model.'),
('DB',1,2,'Relational model.'),
('DB',1,3,'Relational algebra.'),
('DB',1,4,'Tuple calculus.'),
('DB',1,5,'SQL.'),
('DB',2,1,'Integrity constraints.'),
('DB',2,2,'Normal forms.'),
('DB',3,1,'File organization.'),
('DB',3,2,'Indexing (e.g., B and B+ trees).'),
('DB',4,1,'Transactions.'),
('DB',4,2,'Concurrency control.'),
('CN',1,1,'Principles of Layering.'),
('CN',1,2,'Basics of switching: circuit, packet and virtual circuit.'),
('CN',1,3,'Performance metrics.'),
('CN',2,1,'Data link layer: error detection.'),
('CN',2,2,'Data link layer: Medium Access Control.'),
('CN',2,3,'Data link layer: Ethernet.'),
('CN',3,1,'Distance vector routing.'),
('CN',3,2,'Link state routing.'),
('CN',4,1,'IPv4 - Fragmentation.'),
('CN',4,2,'CIDR Notation.'),
('CN',4,3,'Network Address Translation.'),
('CN',5,1,'TCP - flow control.'),
('CN',5,2,'TCP - congestion control.'),
('CN',5,3,'Socket API.'),
('CN',6,1,'DNS.'),
('CN',6,2,'HTTP.')
)
insert into public.topics(subject_id,parent_id,name,description,sort_order,code,node_type,official_scope)
select s.id,p.id,x.name,x.name,x.sort_order,
'GATE.CS.'||x.subject_code||'.T'||lpad(x.parent_order::text,2,'0')||'.S'||lpad(x.sort_order::text,2,'0'),
'subtopic',true
from subtopics x
join public.subjects s on s.code=x.subject_code
join public.topics p on p.subject_id=s.id and p.code='GATE.CS.'||x.subject_code||'.T'||lpad(x.parent_order::text,2,'0')
on conflict (code) where code is not null
do update set name=excluded.name,description=excluded.description,sort_order=excluded.sort_order,
parent_id=excluded.parent_id,subject_id=excluded.subject_id,node_type='subtopic',official_scope=true;
alter table public.assessment_questions add column if not exists subtopic_id uuid;
alter table public.assessment_questions add constraint assessment_questions_subtopic_parent_fk
foreign key (subtopic_id,topic_id) references public.topics(id,parent_id) not valid;
alter table public.assessment_questions validate constraint assessment_questions_subtopic_parent_fk;
create index if not exists topics_parent_sort_idx on public.topics(parent_id,sort_order);
create index if not exists assessment_questions_subtopic_idx on public.assessment_questions(subtopic_id,review_status);
commit;