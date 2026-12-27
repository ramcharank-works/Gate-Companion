-- Five independently authored GATE-style LU decomposition questions.
-- Not official PYQs.
begin;
with batch(source_reference,subtopic_code,question_type,prompt,options,marks,negative_marks,difficulty,answer_key,explanation) as (values
('GC-ORIG-LU-001','GATE.CS.EM.T02.S05','single_choice','For which matrix does the standard Doolittle LU factorization without row exchanges fail to exist?','[{"label":"A matrix whose leading principal minor of order 1 is zero","value":"A"},{"label":"A diagonal matrix with all diagonal entries nonzero","value":"B"},{"label":"An identity matrix","value":"C"},{"label":"An upper triangular matrix with nonzero diagonal entries","value":"D"}]'::jsonb,1,0.333333,'medium','{"answer":"A"}'::jsonb,'A zero leading principal pivot can prevent the standard no-pivot LU factorization. Row exchanges (pivoting) may be required.'),
('GC-ORIG-LU-002','GATE.CS.EM.T02.S05','single_choice','In a Doolittle LU factorization A = LU, what is the diagonal of L?','[{"label":"All zeros","value":"A"},{"label":"All ones","value":"B"},{"label":"Equal to the diagonal of A","value":"C"},{"label":"Always nonzero but otherwise arbitrary","value":"D"}]'::jsonb,1,0.333333,'easy','{"answer":"B"}'::jsonb,'Doolittle factorization defines L as a unit lower triangular matrix, so every diagonal entry of L is 1.'),
('GC-ORIG-LU-003','GATE.CS.EM.T02.S05','multi_select','Which statements about LU factorization are true?','[{"label":"If A = LU, solving Ax = b can be done by forward and backward substitution","value":"A"},{"label":"L is lower triangular","value":"B"},{"label":"U is upper triangular","value":"C"},{"label":"Every square matrix has a no-pivot LU factorization","value":"D"}]'::jsonb,2,0,'easy','{"answers":["A","B","C"]}'::jsonb,'Triangular factors allow efficient forward and backward substitution. A no-pivot LU factorization does not exist for every square matrix.'),
('GC-ORIG-LU-004','GATE.CS.EM.T02.S05','numeric','For L = [[1, 0], [2, 1]] and U = [[3, 4], [0, 5]], what is the determinant of A = LU?','[]'::jsonb,1,0,'easy','{"min":15,"max":15}'::jsonb,'The determinant of a triangular matrix is the product of its diagonal entries. det(L)=1 and det(U)=3×5=15, so det(A)=15.'),
('GC-ORIG-LU-005','GATE.CS.EM.T02.S05','single_choice','Why is partial pivoting used during Gaussian elimination and LU factorization?','[{"label":"To make every matrix symmetric","value":"A"},{"label":"To reduce numerical instability caused by small or zero pivots","value":"B"},{"label":"To force the determinant to become one","value":"C"},{"label":"To eliminate the need for back substitution","value":"D"}]'::jsonb,1,0.333333,'medium','{"answer":"B"}'::jsonb,'Partial pivoting selects a suitably large pivot from the current column, helping avoid division by zero and reducing numerical error.')
),
inserted as (
 insert into public.assessment_questions(topic_id,subtopic_id,question_type,prompt,options,source_type,source_reference,review_status,marks,negative_marks,difficulty)
 select st.parent_id,st.id,b.question_type,b.prompt,b.options,'original',b.source_reference,'published',b.marks,b.negative_marks,b.difficulty
 from batch b join public.topics st on st.code=b.subtopic_code and st.node_type='subtopic'
 where not exists(select 1 from public.assessment_questions q where q.source_type='original' and q.source_reference=b.source_reference)
 returning id,source_reference
)
insert into gc_private.assessment_question_keys(question_id,answer_key,explanation)
select i.id,b.answer_key,b.explanation from inserted i join batch b using(source_reference);
commit;
