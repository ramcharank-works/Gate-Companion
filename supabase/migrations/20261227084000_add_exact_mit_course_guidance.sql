-- Exact lecture/week pointers verified against MIT OpenCourseWare calendars and lecture notes.
update public.learning_resources r
set description = v.description, last_checked_at = now()
from (values
('Algorithm Design Techniques','MIT OpenCourseWare 6.006 · Weeks 9–10, Lectures 15–18: dynamic programming from recursive subproblems through applications. This is partial support for algorithm design; it does not claim to cover every GATE greedy and divide-and-conquer subtopic.'),
('Complexity Analysis','MIT OpenCourseWare 6.006 · Week 11, Lecture 19: algorithmic complexity. Pair with the course''s earlier algorithm lectures to connect runtime analysis to concrete algorithms.'),
('Searching, Sorting and Hashing','MIT OpenCourseWare 6.006 · Week 2, Lectures 3–4: sorting and hashing; Week 3, Lecture 5: linear sorting. The lecture notes and recitations are linked from the course Resource Index.'),
('Trees and Graphs','MIT OpenCourseWare 6.006 · Week 4, Lectures 6–7: binary trees and AVL trees; Week 5, Lecture 8: binary heaps and Lecture 9: BFS; Week 6, Lecture 10: DFS and Lecture 11: weighted shortest paths; Weeks 7–8: Bellman–Ford, Dijkstra and Johnson.'),
('Graph Algorithms','MIT OpenCourseWare 6.006 · Weeks 5–8, Lectures 9–14: BFS, DFS, weighted shortest paths, Bellman–Ford, Dijkstra and Johnson. This is a strong undergraduate algorithms supplement.'),
('Discrete Mathematics','MIT OpenCourseWare 6.042J · Readings by week: Weeks 1–3 proofs, logic, sets, functions and induction; Weeks 4–5 relations and graphs; Week 6 number theory; Week 8 asymptotics; Weeks 9–11 counting and generating functions; Weeks 12–13 probability and random variables.'),
('Linear Algebra','MIT OpenCourseWare 18.06 · Video lectures: 2 (elimination), 4 (LU factorization), 6–10 (column/null spaces, rank and basis), 18–20 (determinants), 21–22 (eigenvalues and diagonalization).'),
('Calculus','MIT OpenCourseWare 18.01SC · Unit 1: differentiation sessions 1–20, including limits and continuity; Unit 2: applications of differentiation and extrema; Unit 3: definite integrals and applications. Follow the independent-study sequence in order.'),
('Probability and Statistics','MIT OpenCourseWare 18.600 · Lectures 4–7: probability axioms, conditional probability and Bayes; 8–14: discrete random variables and expectation; 17–24: continuous and joint distributions; 30–31: central limit theorem and related results. Select the GATE-relevant lectures; later course topics are beyond the GATE core.')
) as v(topic_name,description)
join public.topics t on t.name = v.topic_name
where r.topic_id = t.id and r.review_status = 'published';
