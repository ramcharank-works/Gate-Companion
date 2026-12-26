begin;
with unit_content(course_code,topic_name,description,source_pages) as (values
  ('26CS1201','Unit I — Introduction to Object-Oriented Programming and Java fundamentals','Object-oriented programming concepts; JVM, JDK and JRE; objects and classes; access modifiers, data types, scope and lifetime; operators and control structures; arrays; constructors, static members, this, constructor overloading and parameter passing; nested and inner classes.','34'),
  ('26CS1201','Unit II — Strings, wrapper classes, encapsulation and user-defined data structures','String and StringBuffer classes; command-line arguments; StringTokenizer and Random; type conversion and casting; autoboxing/unboxing and wrapper classes; encapsulation and abstraction; arrays of objects and user-defined linked lists.','34'),
  ('26CS1201','Unit III — Inheritance, interfaces and polymorphism','Types of inheritance; super keyword; method overriding; final methods and classes; abstract classes; dynamic and static method dispatch; defining, implementing and extending interfaces and interface variables.','34'),
  ('26CS1201','Unit IV — File handling and exception handling','Streams and the File class; file input/output streams, readers and writers, buffered readers/writers and tokenization; exception-handling concepts and types; try, catch, throw, throws and finally; built-in and user-defined exception subclasses.','34'),
  ('26CS1201','Unit V — Packages and multithreading','Creating packages, CLASSPATH, access protection and imports; multithreading concepts, processes versus threads, thread lifecycle, Thread class and Runnable interface; synchronization, priorities, inter-thread communication, daemon threads, deadlocks and thread groups.','35'),
  ('26CS1201','Unit VI — Event handling, AWT, Swing and JDBC introduction','Event handling; AWT components, windows, layout managers, event model and adapter classes; menus and menu bars; Swing, JFrame, JPanel, JComponent, icons, labels, text fields, buttons, checkboxes, radio buttons, combo boxes, action listeners and introductory JDBC.','35'),

  ('26MA2102','Unit I — Probability and theorems in probability','Set algebra and counting methods; experiments, sample spaces and events; probability definitions and axioms; joint, conditional and total probability; Bayes’ theorem and independent events.','44'),
  ('26MA2102','Unit II — Probability distributions','Discrete and continuous random variables; probability mass and density functions; mathematical expectation, mean and variance; bivariate random variables and joint distributions; independence.','44'),
  ('26MA2102','Unit III — Mathematical expectation','Correlation coefficient and properties; moment-generating functions; Chebyshev’s and Markov’s inequalities; functions of one random variable and of two independent random variables.','44'),
  ('26MA2102','Unit IV — Special probability distributions','Discrete uniform, Bernoulli, binomial, Poisson, negative-binomial, geometric and hypergeometric distributions; means and variances; continuous uniform, exponential and normal distributions; central limit theorem.','44'),
  ('26MA2102','Unit V — Sampling theory','Population, sample, statistics and parameters; sampling types and distributions including Student t, chi-square and F; sampling distributions for means, proportions and variances; point and interval estimation.','45'),
  ('26MA2102','Unit VI — Large sample tests','Null and alternative hypotheses, critical regions, Type I and II errors, power, one- and two-tailed tests and p-values; Z- and t-tests for means and proportions; chi-square and F tests for variance.','45'),

  ('26CS2101','Unit I — Algorithm analysis','Algorithm definitions and characteristics; pseudocode; time and space complexity; asymptotic notations O, Ω, Θ and little-o; best, worst and average cases; growth of functions; recurrence relations using substitution, recursion-tree and Master methods; selection and insertion sort analysis.','46'),
  ('26CS2101','Unit II — Divide and conquer','General divide-and-conquer method and recurrence analysis; binary search, merge sort, quicksort, heapsort and Strassen matrix multiplication; priority queues, heap operations, binary heaps and applications.','46'),
  ('26CS2101','Unit III — Dynamic programming','Dynamic-programming method, optimal substructure and overlapping subproblems; memoization and tabulation; matrix-chain multiplication, longest common subsequence, 0/1 knapsack, optimal binary search trees, Floyd–Warshall and travelling salesperson problem.','46'),
  ('26CS2101','Unit IV — Greedy methods','Greedy strategy and applications; fractional knapsack, job sequencing with deadlines and Huffman coding; minimum-cost spanning trees using Prim and Kruskal; disjoint-set operations and union-find; Dijkstra single-source shortest paths.','46'),
  ('26CS2101','Unit V — Backtracking and string matching','Backtracking method and N-Queens, sum-of-subsets, graph-colouring and Hamiltonian-cycle problems; naive string matching, Rabin–Karp and Knuth–Morris–Pratt algorithms.','46'),
  ('26CS2101','Unit VI — NP-hard and NP-complete problems','Deterministic and non-deterministic algorithms; P, NP, NP-hard and NP-complete classes; reducibility and polynomial-time reductions; classical SAT and vertex-cover problems.','46'),

  ('26CS2102','Unit I — Functional blocks and data representation','Computer functional units: CPU, memory, I/O subsystems and control unit; number systems; signed, fixed-point and floating-point representations; character representation.','48'),
  ('26CS2102','Unit II — ALU and instruction execution','Integer and floating-point arithmetic; CPU registers and instruction cycle; RTL interpretation; addressing modes and instruction formats; RISC and CISC architectures and instruction-set case studies.','48'),
  ('26CS2102','Unit III — CPU control-unit design','Processor organisation and CPU design; execution of instructions; hardwired and microprogrammed control units; horizontal and vertical microprogram organisation; simple hypothetical CPU case study.','48'),
  ('26CS2102','Unit IV — Memory system design','Memory hierarchy; SRAM and DRAM; internal organisation of memory chips; cache memory and mapping techniques; memory management, virtual memory and replacement algorithms.','48'),
  ('26CS2102','Unit V — I/O subsystems','I/O module purpose, functions and organisation; programmed, interrupt-driven and DMA transfers; I/O buses and peripheral characteristics; disk capacity and performance; RAID levels.','48'),
  ('26CS2102','Unit VI — Performance enhancement','Pipelining concepts, throughput, speedup and pipeline hazards; parallel processing; Flynn classification, SMP and NUMA; interconnection networks and cache coherence.','48'),

  ('26CS2104','Unit I — Introduction to automata','Strings, alphabets, languages and operations; finite-state machines and finite automata; string and language acceptance; deterministic and nondeterministic finite automata; transition diagrams and language recognisers.','52'),
  ('26CS2104','Unit II — Finite automata','Epsilon-NFA and language acceptance; equivalence of NFA variants; NFA-to-DFA conversion; finite-state-machine minimisation and equivalence; Moore and Mealy machines and their equivalence.','52'),
  ('26CS2104','Unit III — Regular languages','Regular sets and expressions; regular-expression identities; constructing automata from regular expressions and converting automata to regular expressions; pumping lemma and closure properties of regular sets.','53'),
  ('26CS2104','Unit IV — Grammars','Right- and left-linear regular grammars and equivalence with finite automata; context-free grammars, derivation trees and sentential forms; leftmost/rightmost derivations; ambiguity, minimisation, Chomsky and Greibach normal forms; CFL pumping lemma and properties.','53'),
  ('26CS2104','Unit V — Push-down automata','Push-down automata models and acceptance of context-free languages; acceptance by final state and empty stack and their equivalence; equivalence and conversion between CFLs and PDAs; introduction to deterministic CFLs and DPDAs.','53'),
  ('26CS2104','Unit VI — Turing machines and computability','Recursive and recursively enumerable languages; Church’s hypothesis; Turing-machine components, descriptions and design; languages accepted by Turing machines, universal Turing machine and undecidability of the Post Correspondence Problem.','53')
)
update public.course_topics ct
set description=u.description,
    source_label='RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; detailed theory-unit content, PDF page '||u.source_pages||'.',
    source_url='https://rgukt.in/',
    review_status='published'
from public.course_units cu, unit_content u
where ct.course_unit_id=cu.id
  and cu.course_code=u.course_code
  and ct.name=u.topic_name
  and cu.review_status='published';
commit;