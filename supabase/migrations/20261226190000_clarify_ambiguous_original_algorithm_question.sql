-- Clarify the traversal count so the intended DFS discovery-edge count is unambiguous.
begin;
update public.assessment_questions
set prompt='A connected tree has 12 vertices. In a depth-first traversal, how many distinct tree edges are used to discover the 11 vertices other than the starting vertex?'
where source_type='original' and source_reference='GC-ORIG-ALGO-BFS-002';
update gc_private.assessment_question_keys k
set explanation='A tree with 12 vertices has 11 edges. Each vertex other than the start vertex is first discovered through exactly one distinct tree edge, so there are 11 discovery edges. (A traversal that also counts backtracking traversals would count edge uses differently.)'
from public.assessment_questions q
where q.id=k.question_id and q.source_type='original' and q.source_reference='GC-ORIG-ALGO-BFS-002';
update gc_private.assessment_question_keys k
set explanation='A B+ tree of height 3 measured in edges has 4 node levels: the root at level 1 and the leaf level at level 4.'
from public.assessment_questions q
where q.id=k.question_id and q.source_type='original' and q.source_reference='GC-ORIG-DB-IDX-002';
commit;