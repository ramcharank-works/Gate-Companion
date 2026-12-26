export type PyqReference = {
  id: string;
  topicName: string;
  year: number;
  paper: string;
  questionNumber: number;
  pdfPage: number;
  questionType: "MCQ" | "MSQ" | "NAT";
  marks: 1 | 2;
  concept: string;
  paperUrl: string;
  answerKeyUrl: string;
};

const paper2025 = "https://gate2027.iitm.ac.in/static/doc/download/2025/CS12025.pdf";
const key2025 = "https://gate2027.iitm.ac.in/static/doc/download/2025_Key/CS1_Keys.pdf";
const paper2024 = "https://gate2027.iitm.ac.in/static/doc/download/2024/CS124S5.pdf";
const key2024 = "https://gate2027.iitm.ac.in/static/doc/download/2024/CS1FinalAnswerKey.pdf";
const paper2023 = "https://gate2027.iitm.ac.in/static/doc/download/2023/cs_2023.pdf";
const key2023 = "https://gate2027.iitm.ac.in/static/doc/download/Answer_keys2023/CS_ANS_GATE2023.pdf";
const paper2026CS1 = "https://gate2026.iitg.ac.in/doc/download/2026/QPs/CS1.pdf";
const key2026CS1 = "https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS1_Keys.pdf";
const paper2026CS2 = "https://gate2026.iitg.ac.in/doc/download/2026/QPs/CS2.pdf";
const key2026CS2 = "https://gate2026.iitg.ac.in/doc/download/2026/Keys/CS2_Keys.pdf";

function ref(
  id: string, topicName: string, year: number, questionNumber: number, pdfPage: number,
  questionType: PyqReference["questionType"], marks: 1 | 2, concept: string,
  paperVariant?: "CS-1" | "CS-2",
): PyqReference {
  const source = year === 2026
    ? paperVariant === "CS-2"
      ? { paper: "CS-2", paperUrl: paper2026CS2, answerKeyUrl: key2026CS2 }
      : { paper: "CS-1", paperUrl: paper2026CS1, answerKeyUrl: key2026CS1 }
    : year === 2025
      ? { paper: "CS-1", paperUrl: paper2025, answerKeyUrl: key2025 }
      : year === 2024
        ? { paper: "CS-1", paperUrl: paper2024, answerKeyUrl: key2024 }
        : { paper: "CS", paperUrl: paper2023, answerKeyUrl: key2023 };
  return { id, topicName, year, questionNumber, pdfPage, questionType, marks, concept, ...source };
}

/**
 * Source-linked index only: the original question text and options stay in the
 * official GATE paper. These entries store topic mapping and provenance, not
 * copied question content. Topic mappings are a first review pass and should
 * be checked against the current syllabus before being treated as exhaustive.
 */
export const pyqReferences: PyqReference[] = [
  // General Aptitude
  ref("2025-ga-verbal-q1", "Verbal Aptitude", 2025, 1, 1, "MCQ", 1, "Grammar and articles"),
  ref("2025-ga-verbal-q2", "Verbal Aptitude", 2025, 2, 2, "MCQ", 1, "Vocabulary in context"),
  ref("2025-ga-verbal-q6", "Verbal Aptitude", 2025, 6, 6, "MCQ", 2, "Reading comprehension"),
  ref("2025-ga-quant-q3", "Quantitative Aptitude", 2025, 3, 3, "MCQ", 1, "Average and corrected data"),
  ref("2025-ga-quant-q7", "Quantitative Aptitude", 2025, 7, 7, "MCQ", 2, "Geometry and area ratios"),
  ref("2025-ga-quant-q10", "Quantitative Aptitude", 2025, 10, 10, "MCQ", 2, "Combinations with repetition"),
  ref("2025-ga-analytical-q4", "Analytical Aptitude", 2025, 4, 4, "MCQ", 1, "Logical relationships"),
  ref("2025-ga-spatial-q5", "Spatial Aptitude", 2025, 5, 5, "MCQ", 1, "Spatial direction reasoning"),
  ref("2025-ga-spatial-q9", "Spatial Aptitude", 2025, 9, 9, "MCQ", 2, "Paper folding and cutting"),

  // Engineering Mathematics
  ref("2025-dm-q17", "Discrete Mathematics", 2025, 17, 17, "MCQ", 1, "Function composition and mappings"),
  ref("2025-dm-q30", "Discrete Mathematics", 2025, 30, 30, "NAT", 1, "Counting strings"),
  ref("2025-dm-q48", "Discrete Mathematics", 2025, 48, 48, "MSQ", 2, "Predicate logic and quantifiers"),
  ref("2025-dm-q49", "Discrete Mathematics", 2025, 49, 49, "MSQ", 2, "Algebraic structures and monoids"),
  ref("2025-la-q23", "Linear Algebra", 2025, 23, 23, "MSQ", 1, "Solvability of linear systems"),
  ref("2025-la-q41", "Linear Algebra", 2025, 41, 41, "MCQ", 2, "Eigenvalues of a matrix"),
  ref("2025-calculus-q31", "Calculus", 2025, 31, 31, "NAT", 1, "Differentiability of a piecewise function"),
  ref("2025-prob-q32", "Probability and Statistics", 2025, 32, 32, "NAT", 1, "Bayes theorem"),
  ref("2025-prob-q58", "Probability and Statistics", 2025, 58, 58, "NAT", 2, "Continuous probability distribution"),

  // Digital Logic
  ref("2025-bool-q24", "Boolean Algebra and Minimization", 2025, 24, 24, "MSQ", 1, "Boolean functions"),
  ref("2025-bool-q42", "Boolean Algebra and Minimization", 2025, 42, 42, "MCQ", 2, "Boolean minimization"),
  ref("2025-circuit-q59", "Combinational and Sequential Circuits", 2025, 59, 59, "NAT", 2, "Finite-state-machine minimization"),
  ref("2025-circuit-q60", "Combinational and Sequential Circuits", 2025, 60, 60, "NAT", 2, "Sequential circuit state cycle"),
  ref("2025-number-q25", "Number Representation and Arithmetic", 2025, 25, 25, "MSQ", 1, "Two's-complement representation"),
  ref("2023-number-q31", "Number Representation and Arithmetic", 2023, 31, 23, "NAT", 1, "Radix conversion"),

  // Computer Organization and Architecture
  ref("2025-isa-q37", "Instruction Set and Addressing Modes", 2025, 37, 37, "MCQ", 2, "Instruction encoding and immediate operand"),
  ref("2025-alu-q27", "ALU and Control Unit", 2025, 27, 27, "MSQ", 1, "Processor datapath operations"),
  ref("2025-memory-q36", "Memory Hierarchy and Interfacing", 2025, 36, 36, "MCQ", 2, "Direct-mapped cache tags"),
  ref("2025-memory-q53", "Memory Hierarchy and Interfacing", 2025, 53, 53, "NAT", 2, "Average memory access time"),
  ref("2023-pipeline-q32", "Instruction Pipelining", 2023, 32, 24, "NAT", 1, "Pipelined processor execution time"),
  ref("2024-pipeline-q30", "Instruction Pipelining", 2024, 30, 19, "MSQ", 1, "Forwarding and pipeline stalls"),

  // Programming and Data Structures
  ref("2025-c-q34", "Programming in C", 2025, 34, 34, "NAT", 1, "Pointers and function arguments"),
  ref("2025-c-q63", "Programming in C", 2025, 63, 63, "NAT", 2, "C program tracing"),
  ref("2025-recursion-q61", "Recursion", 2025, 61, 61, "NAT", 2, "Recursive function tracing"),
  ref("2025-list-q62", "Linear Data Structures", 2025, 62, 62, "NAT", 2, "Linked-list operations"),
  ref("2025-tree-q26", "Trees and Graphs", 2025, 26, 26, "MSQ", 1, "Binary search tree properties"),
  ref("2025-tree-q35", "Trees and Graphs", 2025, 35, 35, "NAT", 1, "Binary heap height"),

  // Algorithms
  ref("2025-sort-q33", "Searching, Sorting and Hashing", 2025, 33, 33, "NAT", 1, "Bubble-sort swap count"),
  ref("2025-hash-q65", "Searching, Sorting and Hashing", 2025, 65, 65, "NAT", 2, "Double hashing"),
  ref("2025-complexity-q20", "Complexity Analysis", 2025, 20, 20, "MCQ", 1, "Recurrence and asymptotic growth"),
  ref("2024-complexity-q17", "Complexity Analysis", 2024, 17, 12, "MCQ", 1, "Worst-case time complexity"),
  ref("2025-graph-q18", "Graph Algorithms", 2025, 18, 18, "MCQ", 1, "Minimum spanning tree distance property"),
  ref("2025-graph-q43", "Graph Algorithms", 2025, 43, 43, "MCQ", 2, "Breadth-first-search tree height"),
  ref("2025-graph-q64", "Graph Algorithms", 2025, 64, 64, "NAT", 2, "Edge membership in minimum spanning trees"),
  
  // Theory of Computation
  ref("2025-automata-q28", "Automata and Regular Languages", 2025, 28, 28, "MSQ", 1, "NFA and DFA state bounds"),
  ref("2025-automata-q44", "Automata and Regular Languages", 2025, 44, 44, "MCQ", 2, "Regular-language properties"),
  ref("2025-automata-q50", "Automata and Regular Languages", 2025, 50, 50, "MSQ", 2, "DFA language recognition"),
  ref("2025-cfl-q19", "Context-Free Languages", 2025, 19, 19, "MCQ", 1, "Context-free grammar language"),
  ref("2025-cfl-q45", "Context-Free Languages", 2025, 45, 45, "MCQ", 2, "Context-free language properties"),

  // Compiler Design
  ref("2025-compiler-q12", "Lexical Analysis and Parsing", 2025, 12, 12, "MCQ", 1, "Symbol-table role and compiler phases"),
  ref("2025-compiler-q46", "Lexical Analysis and Parsing", 2025, 46, 46, "MSQ", 2, "FIRST and FOLLOW sets"),
  ref("2024-sdd-q37", "Syntax-Directed Translation and Runtime Environments", 2024, 37, 23, "MCQ", 2, "Syntax-directed definition"),
  ref("2023-sdd-q59", "Syntax-Directed Translation and Runtime Environments", 2023, 59, 56, "NAT", 2, "Syntax-directed translation"),
  ref("2025-compiler-q13", "Intermediate Code Generation and Optimization", 2025, 13, 13, "MCQ", 1, "Live-variable analysis in optimization"),
  ref("2025-compiler-q52", "Intermediate Code Generation and Optimization", 2025, 52, 52, "NAT", 2, "Basic-block construction"),
  ref("2023-dataflow-q37", "Data Flow Analysis", 2023, 37, 31, "MSQ", 2, "Live-variable analysis"),

  // Operating Systems
  ref("2025-os-q29", "Processes, Threads and System Calls", 2025, 29, 29, "NAT", 1, "Process ready-queue transitions"),
  ref("2023-os-q37", "Concurrency and Deadlocks", 2023, 37, 31, "MCQ", 2, "Semaphore synchronization; not a deadlock question"),
  ref("2023-os-q26", "CPU and I/O Scheduling", 2023, 26, 18, "MSQ", 1, "Starvation in CPU scheduling"),
  ref("2025-os-q38", "CPU and I/O Scheduling", 2025, 38, 38, "MCQ", 2, "Multiprocessor priority scheduling"),
  ref("2025-os-q14", "Memory Management", 2025, 14, 14, "MCQ", 1, "Page-table sizing"),
  ref("2025-os-q54", "Memory Management", 2025, 54, 54, "NAT", 2, "Page-replacement algorithm"),
  ref("2025-os-q51", "File Systems", 2025, 51, 51, "NAT", 2, "Linked file allocation"),

  // Databases
  ref("2025-db-q39", "Data Models and SQL", 2025, 39, 39, "MCQ", 2, "Tuple relational calculus"),
  ref("2025-db-q55", "Data Models and SQL", 2025, 55, 55, "NAT", 2, "SQL query evaluation"),
  ref("2025-db-q47", "Integrity Constraints and Normal Forms", 2025, 47, 47, "MSQ", 2, "BCNF and lossless decomposition"),
  ref("2025-db-q21", "File Organization and Indexing", 2025, 21, 21, "MSQ", 1, "B+ tree insertion"),
  ref("2025-db-q15", "Transactions and Concurrency Control", 2025, 15, 15, "MCQ", 1, "Cascading rollback and transaction schedules"),

  // Computer Networks
  ref("2025-cn-q16", "Layering and Switching", 2025, 16, 16, "MCQ", 1, "OSI layer responsibilities"),
  ref("2025-cn-q40", "Routing", 2025, 40, 40, "MCQ", 2, "IP routing-table lookup"),
  ref("2025-cn-q57", "IPv4 and Addressing", 2025, 57, 57, "NAT", 2, "IPv4 fragmentation"),
  ref("2024-cn-q31", "IPv4 and Addressing", 2024, 31, 20, "MSQ", 1, "Network address translation"),
  ref("2025-cn-q22", "Transport Layer", 2025, 22, 22, "MSQ", 1, "TCP connection establishment"),
  ref("2024-cn-q29", "Transport Layer", 2024, 29, 18, "MSQ", 1, "TCP sequence and acknowledgement numbers"),
  ref("2024-cn-q16", "Application Layer", 2024, 16, 11, "MCQ", 1, "DNS lookup and HTTP request order"),
  ref("2023-cn-q51", "Application Layer", 2023, 51, 48, "MSQ", 2, "DNS hierarchy and HTTP performance"),


  // Older official papers fill the first-pass coverage gaps.
  {
    id: "2022-algorithm-q49", topicName: "Algorithm Design Techniques", year: 2022,
    paper: "CS", questionNumber: 49, pdfPage: 32, questionType: "MSQ", marks: 2,
    concept: "Minimum-spanning-tree cut property and greedy choice",
    paperUrl: "https://gate2027.iitm.ac.in/static/doc/download/2022/cs_2022.pdf",
    answerKeyUrl: "https://gate2027.iitm.ac.in/static/doc/download/Answer_keys2022/cs_2022.pdf",
  },
  {
    id: "2022-os-q26", topicName: "Concurrency and Deadlocks", year: 2022,
    paper: "CS", questionNumber: 26, pdfPage: 20, questionType: "MSQ", marks: 1,
    concept: "Deadlock conditions and resource-allocation graphs",
    paperUrl: "https://gate2027.iitm.ac.in/static/doc/download/2022/cs_2022.pdf",
    answerKeyUrl: "https://gate2027.iitm.ac.in/static/doc/download/Answer_keys2022/cs_2022.pdf",
  },
  {
    id: "2022-toc-q46", topicName: "Turing Machines and Decidability", year: 2022,
    paper: "CS", questionNumber: 46, pdfPage: 31, questionType: "MSQ", marks: 2,
    concept: "Undecidability for properties of Turing-machine languages",
    paperUrl: "https://gate2027.iitm.ac.in/static/doc/download/2022/cs_2022.pdf",
    answerKeyUrl: "https://gate2027.iitm.ac.in/static/doc/download/Answer_keys2022/cs_2022.pdf",
  },
  {
    id: "2021-datalink-q8", topicName: "Data Link Layer", year: 2021,
    paper: "CS Set-1", questionNumber: 8, pdfPage: 14, questionType: "MCQ", marks: 1,
    concept: "ARP request and reply destination MAC addresses",
    paperUrl: "https://gate2027.iitm.ac.in/static/doc/download/2021/cs_2021.pdf",
    answerKeyUrl: "https://gate2027.iitm.ac.in/static/doc/download/Answer_keys2021/cs_merged_2021.pdf",
  },
  {
    id: "2021-datalink-q34", topicName: "Data Link Layer", year: 2021,
    paper: "CS Set-2", questionNumber: 34, pdfPage: 74, questionType: "MCQ", marks: 2,
    concept: "CRC-based error detection",
    paperUrl: "https://gate2026.iitg.ac.in/doc/download/2021/cs_2021.pdf",
    answerKeyUrl: "https://gate2026.iitg.ac.in/doc/download/Answer_keys2021/cs_merged_2021.pdf",
  },


  // GATE 2026 official master papers and final keys (IIT Guwahati).
  // PDF page numbers refer to the original downloadable master question papers.
  ref("2026-cs1-dm-q12", "Discrete Mathematics", 2026, 12, 10, "MCQ", 1, "Counting binary matrices with parity constraints", "CS-1"),
  ref("2026-cs1-la-q13", "Linear Algebra", 2026, 13, 11, "MCQ", 1, "Eigenvalue multiplicity", "CS-1"),
  ref("2026-cs1-isa-q14", "Instruction Set and Addressing Modes", 2026, 14, 11, "MCQ", 1, "Addressing modes and data elements", "CS-1"),
  ref("2026-cs1-pipeline-q16", "Instruction Pipelining", 2026, 12, 13, "MCQ", 1, "Register data hazards", "CS-1"),
  ref("2026-cs1-complexity-q17", "Complexity Analysis", 2026, 13, 14, "MCQ", 1, "Coupled recurrence relations", "CS-1"),
  ref("2026-cs1-transport-q18", "Transport Layer", 2026, 14, 15, "MCQ", 1, "TCP connection closure", "CS-1"),
  ref("2026-cs1-app-q19", "Application Layer", 2026, 14, 15, "MSQ", 1, "HTTP/1.1 persistent connections and pipelining", "CS-1"),
  ref("2026-cs1-la-q20", "Linear Algebra", 2026, 15, 16, "MSQ", 1, "Null space and determinant", "CS-1"),
  ref("2026-cs1-bool-q21", "Boolean Algebra and Minimization", 2026, 15, 16, "MSQ", 1, "Boolean expression equivalence", "CS-1"),
  ref("2026-cs1-number-q22", "Number Representation and Arithmetic", 2026, 16, 17, "MSQ", 1, "Sign-magnitude arithmetic overflow", "CS-1"),
  ref("2026-cs1-tree-q23", "Trees and Graphs", 2026, 17, 18, "MSQ", 1, "Binary min-heap leaf indices", "CS-1"),
  ref("2026-cs1-hash-q24", "Searching, Sorting and Hashing", 2026, 18, 19, "MSQ", 1, "Open addressing with linear probing", "CS-1"),
  ref("2026-cs1-cfl-q25", "Context-Free Languages", 2026, 19, 20, "MSQ", 1, "Grammar ambiguity and derivations", "CS-1"),
  ref("2026-cs1-automata-q26", "Automata and Regular Languages", 2026, 20, 20, "MSQ", 1, "NFA-to-DFA state bounds", "CS-1"),
  ref("2026-cs1-compiler-q27", "Lexical Analysis and Parsing", 2026, 20, 21, "MSQ", 1, "C lexical and semantic errors", "CS-1"),
  ref("2026-cs1-compiler-q28", "Lexical Analysis and Parsing", 2026, 21, 21, "MSQ", 1, "LL(1) grammar properties", "CS-1"),
  ref("2026-cs1-os-q29", "Concurrency and Deadlocks", 2026, 21, 22, "MSQ", 1, "Deadlock conditions and resource allocation", "CS-1"),
  ref("2026-cs1-db-q30", "Data Models and SQL", 2026, 22, 22, "MSQ", 1, "Functional dependency inference", "CS-1"),
  ref("2026-cs1-db-q31", "Integrity Constraints and Normal Forms", 2026, 22, 23, "MSQ", 1, "Dependency-preserving normal forms", "CS-1"),
  ref("2026-cs1-calculus-q32", "Calculus", 2026, 23, 23, "NAT", 1, "Continuity of a piecewise function", "CS-1"),
  ref("2026-cs1-tree-q33", "Trees and Graphs", 2026, 23, 23, "NAT", 1, "Maximum height of a full binary tree", "CS-1"),
  ref("2026-cs1-c-q34", "Programming in C", 2026, 23, 24, "NAT", 1, "Block scope and variable shadowing", "CS-1"),
  ref("2026-cs1-os-q35", "Concurrency and Deadlocks", 2026, 24, 24, "NAT", 1, "Minimum resource instances to avoid deadlock", "CS-1"),
  ref("2026-cs1-number-q36", "Number Representation and Arithmetic", 2026, 25, 25, "MCQ", 2, "IEEE 754 single-precision addition", "CS-1"),
  ref("2026-cs1-circuit-q37", "Combinational and Sequential Circuits", 2026, 26, 26, "MCQ", 2, "Synchronous sequential counter design", "CS-1"),
  ref("2026-cs1-memory-q38", "Memory Hierarchy and Interfacing", 2026, 27, 27, "MCQ", 2, "Cache tag size and associativity", "CS-1"),
  ref("2026-cs1-list-q39", "Linear Data Structures", 2026, 28, 28, "MCQ", 2, "Recursive linked-list traversal", "CS-1"),
  ref("2026-cs1-tree-q40", "Trees and Graphs", 2026, 29, 29, "MCQ", 2, "Binary search tree insertion constraints", "CS-1"),
  ref("2026-cs1-graph-q41", "Graph Algorithms", 2026, 30, 30, "MCQ", 2, "Shortest-path properties", "CS-1"),

  ref("2026-cs2-toc-q13", "Turing Machines and Decidability", 2026, 11, 12, "MCQ", 1, "Definition of a Turing-machine decider", "CS-2"),
  ref("2026-cs2-prob-q14", "Probability and Statistics", 2026, 12, 12, "MCQ", 1, "Normal probability distribution", "CS-2"),
  ref("2026-cs2-db-q15", "Data Models and SQL", 2026, 13, 13, "MCQ", 1, "Logical, physical and external database schemas", "CS-2"),
  ref("2026-cs2-bool-q16", "Boolean Algebra and Minimization", 2026, 14, 14, "MCQ", 1, "Boolean algebra identities", "CS-2"),
  ref("2026-cs2-c-q17", "Programming in C", 2026, 14, 14, "MCQ", 1, "C runtime memory regions", "CS-2"),
  ref("2026-cs2-arch-q18", "ALU and Control Unit", 2026, 15, 15, "MCQ", 1, "Vectored and daisy-chain interrupts", "CS-2"),
  ref("2026-cs2-c-q19", "Programming in C", 2026, 16, 16, "MCQ", 1, "C scope and redeclaration rules", "CS-2"),
  ref("2026-cs2-db-q20", "Transactions and Concurrency Control", 2026, 16, 17, "MCQ", 1, "Conflicting operations in transactions", "CS-2"),
  ref("2026-cs2-cn-q21", "Layering and Switching", 2026, 17, 17, "MCQ", 1, "Bottleneck bandwidth and file transfer time", "CS-2"),
  ref("2026-cs2-cn-q22", "Application Layer", 2026, 17, 18, "MCQ", 1, "DHCP broadcast messages", "CS-2"),
  ref("2026-cs2-os-q23", "CPU and I/O Scheduling", 2026, 18, 18, "MCQ", 1, "Preemptive and non-preemptive CPU scheduling", "CS-2"),
  ref("2026-cs2-algo-q24", "Complexity Analysis", 2026, 19, 19, "MCQ", 1, "Asymptotic growth ordering", "CS-2"),
  ref("2026-cs2-algo-q25", "Algorithm Design Techniques", 2026, 20, 20, "MSQ", 1, "Recurrences for linear-time algorithms", "CS-2"),
  ref("2026-cs2-dm-q26", "Discrete Mathematics", 2026, 20, 20, "MSQ", 1, "Properties of a binary relation", "CS-2"),
  ref("2026-cs2-calculus-q27", "Calculus", 2026, 21, 21, "MSQ", 1, "Definite integral and parameter dependence", "CS-2"),
  ref("2026-cs2-number-q28", "Number Representation and Arithmetic", 2026, 21, 21, "MSQ", 1, "Two's-complement overflow", "CS-2"),
  ref("2026-cs2-cfl-q29", "Context-Free Languages", 2026, 22, 22, "MSQ", 1, "Ambiguous context-free grammars", "CS-2"),
  ref("2026-cs2-hash-q30", "Searching, Sorting and Hashing", 2026, 22, 22, "NAT", 1, "Hashing with chaining", "CS-2"),
  ref("2026-cs2-graph-q37", "Graph Algorithms", 2026, 25, 25, "MCQ", 2, "Shortest paths in directed acyclic graphs", "CS-2"),
  ref("2026-cs2-complexity-q38", "Complexity Analysis", 2026, 25, 25, "MCQ", 2, "Linear-time verification of adjacent differences", "CS-2"),
  ref("2026-cs2-algo-q39", "Algorithm Design Techniques", 2026, 26, 26, "MCQ", 2, "Dynamic programming table evaluation order", "CS-2"),
  ref("2026-cs2-bool-q40", "Boolean Algebra and Minimization", 2026, 27, 27, "MCQ", 2, "Four-variable Boolean minimization", "CS-2"),
  ref("2026-cs2-compiler-q41", "Lexical Analysis and Parsing", 2026, 28, 28, "MCQ", 2, "LR(0) shift-reduce conflicts", "CS-2"),
  ref("2026-cs2-db-q42", "Integrity Constraints and Normal Forms", 2026, 29, 29, "MCQ", 2, "Armstrong axioms and functional dependencies", "CS-2"),
  ref("2026-cs2-cn-q43", "Data Link Layer", 2026, 30, 30, "MCQ", 2, "CRC error detection", "CS-2"),
  ref("2026-cs2-isa-q44", "Instruction Set and Addressing Modes", 2026, 30, 30, "MCQ", 2, "Instruction encoding and opcode capacity", "CS-2"),

  ref("2026-cs1-graph-q57", "Trees and Graphs", 2026, 57, 44, "NAT", 2, "Number of matchings in a path graph", "CS-1"),
  ref("2026-cs1-prob-q58", "Probability and Statistics", 2026, 58, 44, "NAT", 2, "Expected value of a discrete random variable", "CS-1"),
  ref("2026-cs1-files-q59", "File Systems", 2026, 59, 44, "NAT", 2, "Disk access and transfer time", "CS-1"),
  ref("2026-cs1-pipeline-q60", "Instruction Pipelining", 2026, 60, 44, "NAT", 2, "Pipeline structural hazards", "CS-1"),
  ref("2026-cs1-recursion-q61", "Recursion", 2026, 61, 45, "NAT", 2, "Nested recursive function evaluation", "CS-1"),
  ref("2026-cs1-tree-q62", "Trees and Graphs", 2026, 62, 45, "NAT", 2, "Position in a binary search tree postorder traversal", "CS-1"),
  ref("2026-cs1-process-q63", "Processes, Threads and System Calls", 2026, 63, 46, "NAT", 2, "Process creation with fork", "CS-1"),
  ref("2026-cs1-scheduling-q64", "CPU and I/O Scheduling", 2026, 64, 46, "NAT", 2, "FCFS average waiting time", "CS-1"),
  ref("2026-cs1-db-q65", "Integrity Constraints and Normal Forms", 2026, 65, 46, "NAT", 2, "Counting superkeys from candidate keys", "CS-1"),
];

export function getPyqReferences(topicName: string): PyqReference[] {
  return pyqReferences.filter((item) => item.topicName === topicName);
}
