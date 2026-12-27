begin;
with unit_content(course_code,topic_name,description,source_pages) as (values
  ('26MA1102','Unit I — Differential equations of first order and first degree','Order, degree, solutions and formation of differential equations; variable-separable and exact equations; integrating factors; equations reducible to exact form; linear and Bernoulli differential equations.','14'),
  ('26MA1102','Unit II — Functions of several variables','Functions of several variables; limits, continuity and differentiability; partial derivatives and geometric interpretation; differentials; derivatives of composite and implicit functions; chain rule, Jacobians, higher-order derivatives, homogeneous functions and Euler’s theorem.','14'),
  ('26MA1102','Unit III — Applications of functions of several variables','Taylor expansion for functions of several variables; maxima and minima; constrained extrema using Lagrange multipliers.','14'),
  ('26MA1102','Unit IV — Linear algebra','Echelon form; solving homogeneous and non-homogeneous systems using Gauss–Jordan elimination; vector spaces and subspaces; linear combinations, linear independence, basis and dimension.','14'),
  ('26MA1102','Unit V — Matrix algebra: transformations and eigen analysis','Linear transformations, rank and nullity, matrix representations, eigenvalues and eigenvectors, Cayley–Hamilton theorem, and finding matrix inverses and powers using Cayley–Hamilton.','15'),
  ('26MA1102','Unit VI — Root finding methods and interpolation','Roots of algebraic and transcendental equations using bisection, Regula–Falsi and Newton–Raphson methods; finite differences; Newton forward and backward interpolation formulae.','15'),

  ('26CS1101','Unit I — Introduction to computer programming and C','Computing environments and languages; creating and running programs; algorithms and flowcharts; C language background, identifiers, data types, variables, constants, operators and precedence; input/output, expressions, type conversion, statements and bitwise operators.','18'),
  ('26CS1101','Unit II — Conditional statements and loops','if–else and switch statements; standard functions; while, for and do–while loops; loop examples; break, continue and goto statements.','18'),
  ('26CS1101','Unit III — Arrays and strings','Array concepts and applications; one-dimensional, two-dimensional and multidimensional arrays; declaring, initializing, reading and printing strings; string manipulation and arrays of strings.','18–19'),
  ('26CS1101','Unit IV — Functions and recursion','Structured-program design; function basics and user-defined functions; inter-function communication; standard functions; recursive functions and recursion; preprocessor commands; C strings and string I/O/manipulation functions.','19'),
  ('26CS1101','Unit V — Pointers and dynamic memory allocation','Pointers and pointer-to-pointer; void pointers and compatibility; arrays, strings and function pointers; pointer arithmetic and const forms; call-by-reference and passing arrays; dynamic-memory allocation functions and command-line arguments.','19'),
  ('26CS1101','Unit VI — Types, structures, unions and files','typedef and enumerated types; structures, nested structures, arrays of structures, structures with functions and pointers to structures; self-referential structures and introduction to lists; unions; files, streams and standard/character I/O functions.','19'),

  ('26MA1202','Unit I — Propositional logic','Propositions and connectives; well-formed formulae; logical equivalence and laws of logic; normal forms including PCNF and PDNF.','32'),
  ('26MA1202','Unit II — Proof techniques','Tautological implications and rules of inference; forward proofs, contradiction, contrapositive proofs, and proofs of necessity and sufficiency.','32'),
  ('26MA1202','Unit III — Sets, relations and functions','Sets and relations; equivalence and compatibility relations; transitive closure; partially ordered sets; finite and infinite sets; countable and uncountable sets (definitions); functions.','32'),
  ('26MA1202','Unit IV — Introduction to counting','Counting principles, pigeonhole principle, recurrence relations, linear recurrence relations and generating functions.','32'),
  ('26MA1202','Unit V — Introduction to graph theory','Graphs and basic properties; special graph types and representations; graph isomorphism and connectivity.','32'),
  ('26MA1202','Unit VI — Graph theory continuation','Euler and Hamiltonian paths, planar graphs, graph colouring and trees.','33'),

  ('26CS1202','Unit I — Linked lists','Linear and non-linear data-structure introduction; singly linked-list insertion, deletion, searching and concatenation; circular linked-list operations; doubly linked-list insertion, deletion and searching.','36'),
  ('26CS1202','Unit II — Stacks and queues','Stack ADT and operations with array and linked implementations; infix-to-postfix conversion and postfix evaluation; recursion implementation; queue ADT, array/linked implementations, circular queues and deque operations.','36'),
  ('26CS1202','Unit III — Sorting, searching and hashing','Insertion, selection, merge, quick and heap sort; comparison and linear sorting methods including counting, radix and shell sort; linear and binary search; hashing methods and collision resolution using open addressing, linked lists and bucket hashing.','36'),
  ('26CS1202','Unit IV — Trees and heaps','Tree terminology and representation; binary-tree ADT, properties, array and linked representations, traversals; max-priority queue and max-heap insertion/deletion; min-heap operations.','36'),
  ('26CS1202','Unit V — Search trees','Binary search-tree definition and search/insert/delete operations; AVL trees; red-black trees; trie trees; B-trees and B+ trees.','36'),
  ('26CS1202','Unit VI — Graphs','Graph terminology and ADT; adjacency-matrix and adjacency-list representations; DFS and BFS traversals; connected components and topological sorting.','36'),

  ('26EC2109','Unit I — Number systems and Boolean foundations','Number-system representations and conversions; error detection and correction; Boolean constants and variables; basic gates, truth tables and algebraic descriptions; evaluating and implementing logic circuits; universal gates and Boolean theorems.','37–38'),
  ('26EC2109','Unit II — Combinational minimization and arithmetic circuits','Boolean-law and Karnaugh-map minimization; multilevel synthesis, logic levels and noise margins; single-bit adders/subtractors, parallel adders, multi-bit subtraction, and signed/unsigned multipliers.','38'),
  ('26EC2109','Unit III — Combinational building blocks','Decoders, encoders, multiplexers and demultiplexers; realizing functions using decoders and multiplexers; priority encoders and IC 74x148.','38'),
  ('26EC2109','Unit IV — Latches and flip-flops','Bistable elements; SR and D latches; JK, D, master/slave and edge-triggered flip-flops; asynchronous inputs; T flip-flops; excitation and characteristic tables and equations.','38'),
  ('26EC2109','Unit V — Counters and state machines','Frequency division and counting; synchronous and asynchronous counter design and analysis; state diagrams for D, T and JK flip-flops; Mealy and Moore machines.','38'),
  ('26EC2109','Unit VI — Digital clock and VHDL','Digital-clock design using synchronous and asynchronous counters; VHDL foundations; hardware description languages and their role in digital design; VHDL program structure, entity, architecture, data types and signals.','38')
)
update public.course_topics ct
set description=u.description,
    source_label='RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; detailed theory-unit content, PDF page '||u.source_pages||'.',
    source_url='https://rgukt.in/',
    review_status='published'
from public.course_units cu, unit_content u
where ct.course_unit_id=cu.id
  and cu.course_code=u.course_code
  and cu.course_name in (
    'Calculus and Linear Algebra',
    'Problem Solving and Programming Through C',
    'Discrete Mathematics',
    'Data Structures',
    'Digital Logic Design'
  )
  and ct.name=u.topic_name
  and cu.review_status='published';

commit;