-- Gate Companion: reviewed GATE 2027 syllabus seed for CS + common General Aptitude.
-- Source: IIT Madras, official GATE 2027 syllabus PDFs.
-- https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf
-- https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf
-- Safe to rerun: branch/version/subjects are upserted and topics are inserted only when absent.

do $$
declare
  v_branch_id uuid;
  v_version_id uuid;
  v_subject_id uuid;
  s record;
  t record;
begin
  insert into public.exam_branches (code, name)
  values ('CS', 'Computer Science and Information Technology')
  on conflict (code) do update set name = excluded.name
  returning id into v_branch_id;

  insert into public.syllabus_versions
    (branch_id, version_label, effective_year, source_url, review_status)
  values (
    v_branch_id,
    'GATE 2027',
    2027,
    'https://gate2027.iitm.ac.in/exam_papers_and_syllabus',
    'published'
  )
  on conflict (branch_id, version_label)
  do update set
    effective_year = excluded.effective_year,
    source_url = excluded.source_url,
    review_status = 'published'
  returning id into v_version_id;

  for s in
    select * from (values
      ('General Aptitude', 0),
      ('Engineering Mathematics', 1),
      ('Digital Logic', 2),
      ('Computer Organization and Architecture', 3),
      ('Programming and Data Structures', 4),
      ('Algorithms', 5),
      ('Theory of Computation', 6),
      ('Compiler Design', 7),
      ('Operating System', 8),
      ('Databases', 9),
      ('Computer Networks', 10)
    ) as subjects(name, sort_order)
  loop
    insert into public.subjects (syllabus_version_id, name, sort_order)
    values (v_version_id, s.name, s.sort_order)
    on conflict (syllabus_version_id, name)
    do update set sort_order = excluded.sort_order
    returning id into v_subject_id;

    for t in
      select * from (values
        ('Verbal Aptitude', 'Basic English grammar: tenses, articles, adjectives, prepositions, conjunctions, verb-noun agreement and other parts of speech. Basic vocabulary: words, idioms and phrases in context. Reading and comprehension; narrative sequencing.', 1, 'General Aptitude'),
        ('Quantitative Aptitude', 'Data interpretation using data graphs, plots, maps and tables. Numerical computation and estimation: ratios, percentages, powers, exponents and logarithms, permutations and combinations, and series. Mensuration and geometry. Elementary statistics and probability.', 2, 'General Aptitude'),
        ('Analytical Aptitude', 'Logic: deduction and induction. Analogy. Numerical relations and reasoning.', 3, 'General Aptitude'),
        ('Spatial Aptitude', 'Transformation of shapes: translation, rotation, scaling, mirroring, assembling and grouping; paper folding, cutting and patterns in two and three dimensions.', 4, 'General Aptitude'),

        ('Discrete Mathematics', 'Propositional and first-order logic. Sets, relations, functions, partial orders and lattices. Monoids and groups. Graphs: connectivity, matching and colouring. Combinatorics: counting, recurrence relations and generating functions.', 1, 'Engineering Mathematics'),
        ('Linear Algebra', 'Matrices, determinants, systems of linear equations, eigenvalues and eigenvectors, and LU decomposition.', 2, 'Engineering Mathematics'),
        ('Calculus', 'Limits, continuity and differentiability, maxima and minima, mean value theorem, and integration.', 3, 'Engineering Mathematics'),
        ('Probability and Statistics', 'Random variables; uniform, normal, exponential, Poisson and binomial distributions. Mean, median, mode and standard deviation. Conditional probability and Bayes theorem.', 4, 'Engineering Mathematics'),

        ('Boolean Algebra and Minimization', 'Boolean algebra and minimization using algebraic techniques, Karnaugh maps and the tabular method.', 1, 'Digital Logic'),
        ('Combinational and Sequential Circuits', 'Design of combinational and sequential circuits.', 2, 'Digital Logic'),
        ('Number Representation and Arithmetic', 'Number representation and arithmetic using fixed-point and floating-point formats.', 3, 'Digital Logic'),

        ('Instruction Set and Addressing Modes', 'Instruction set and addressing modes.', 1, 'Computer Organization and Architecture'),
        ('ALU and Control Unit', 'Design of arithmetic and logic unit (ALU). Design of control unit: hardwired and microprogrammed.', 2, 'Computer Organization and Architecture'),
        ('Memory Hierarchy and Interfacing', 'Memory interfacing and hierarchy: performance and cache memory mapping. I/O interface, including interrupt and DMA.', 3, 'Computer Organization and Architecture'),
        ('Instruction Pipelining', 'Instruction pipelining and pipeline hazards.', 4, 'Computer Organization and Architecture'),

        ('Programming in C', 'Programming in C.', 1, 'Programming and Data Structures'),
        ('Recursion', 'Recursion.', 2, 'Programming and Data Structures'),
        ('Linear Data Structures', 'Arrays, stacks, queues and linked lists.', 3, 'Programming and Data Structures'),
        ('Trees and Graphs', 'Trees, binary search trees, binary heaps and graphs.', 4, 'Programming and Data Structures'),

        ('Searching, Sorting and Hashing', 'Searching, sorting and hashing.', 1, 'Algorithms'),
        ('Complexity Analysis', 'Asymptotic worst-case time and space complexity.', 2, 'Algorithms'),
        ('Algorithm Design Techniques', 'Greedy algorithms, dynamic programming and divide-and-conquer.', 3, 'Algorithms'),
        ('Graph Algorithms', 'Graph traversals, minimum spanning trees and shortest paths.', 4, 'Algorithms'),

        ('Automata and Regular Languages', 'Regular expressions and finite automata. Regular languages.', 1, 'Theory of Computation'),
        ('Context-Free Languages', 'Context-free grammars and push-down automata. Context-free languages and pumping lemma.', 2, 'Theory of Computation'),
        ('Turing Machines and Decidability', 'Turing machines and undecidability.', 3, 'Theory of Computation'),

        ('Lexical Analysis and Parsing', 'Lexical analysis and parsing.', 1, 'Compiler Design'),
        ('Syntax-Directed Translation and Runtime Environments', 'Syntax-directed translation and runtime environments.', 2, 'Compiler Design'),
        ('Intermediate Code Generation and Optimization', 'Intermediate code generation and local optimisation.', 3, 'Compiler Design'),
        ('Data Flow Analysis', 'Constant propagation, liveness analysis and common subexpression elimination.', 4, 'Compiler Design'),

        ('Processes, Threads and System Calls', 'System calls, processes, threads and inter-process communication.', 1, 'Operating System'),
        ('Concurrency and Deadlocks', 'Concurrency and synchronization. Deadlock.', 2, 'Operating System'),
        ('CPU and I/O Scheduling', 'CPU and I/O scheduling.', 3, 'Operating System'),
        ('Memory Management', 'Memory management and virtual memory.', 4, 'Operating System'),
        ('File Systems', 'File systems.', 5, 'Operating System'),

        ('Data Models and SQL', 'ER-model. Relational model: relational algebra, tuple calculus and SQL.', 1, 'Databases'),
        ('Integrity Constraints and Normal Forms', 'Integrity constraints and normal forms.', 2, 'Databases'),
        ('File Organization and Indexing', 'File organization and indexing, including B and B+ trees.', 3, 'Databases'),
        ('Transactions and Concurrency Control', 'Transactions and concurrency control.', 4, 'Databases'),

        ('Layering and Switching', 'Principles of layering. Basics of switching: circuit, packet and virtual circuit; performance metrics.', 1, 'Computer Networks'),
        ('Data Link Layer', 'Error detection, Medium Access Control and Ethernet.', 2, 'Computer Networks'),
        ('Routing', 'Distance-vector and link-state routing.', 3, 'Computer Networks'),
        ('IPv4 and Addressing', 'IPv4 fragmentation, CIDR notation and Network Address Translation.', 4, 'Computer Networks'),
        ('Transport Layer', 'TCP flow control and congestion control. Socket API.', 5, 'Computer Networks'),
        ('Application Layer', 'DNS and HTTP.', 6, 'Computer Networks')
      ) as topics(name, description, sort_order, subject_name)
      where subject_name = s.name
    loop
      insert into public.topics (subject_id, name, description, sort_order)
      select v_subject_id, t.name, t.description, t.sort_order
      where not exists (
        select 1 from public.topics existing
        where existing.subject_id = v_subject_id
          and existing.name = t.name
      );
    end loop;
  end loop;
end;
$$;
