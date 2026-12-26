-- Five independently authored GATE-style Calculus questions on limits.
-- Not official PYQs.
begin;
with batch(source_reference,subtopic_code,question_type,prompt,options,marks,negative_marks,difficulty,answer_key,explanation) as (values
('GC-ORIG-LIM-001','GATE.CS.EM.T03.S01','single_choice','Evaluate lim(x→0) [sin(3x)/x].','[{"label":"0","value":"A"},{"label":"1","value":"B"},{"label":"3","value":"C"},{"label":"∞","value":"D"}]'::jsonb,1,0.333333,'easy','{"answer":"C"}'::jsonb,'Using the standard limit sin(u)/u → 1 with u = 3x, the expression is 3·sin(3x)/(3x), which tends to 3.'),
('GC-ORIG-LIM-002','GATE.CS.EM.T03.S01','single_choice','Evaluate lim(x→0) [(1 − cos x)/x²].','[{"label":"0","value":"A"},{"label":"1/2","value":"B"},{"label":"1","value":"C"},{"label":"2","value":"D"}]'::jsonb,1,0.333333,'easy','{"answer":"B"}'::jsonb,'Using 1 − cos x = 2 sin²(x/2), the limit becomes (1/2)[sin(x/2)/(x/2)]², which tends to 1/2.'),
('GC-ORIG-LIM-003','GATE.CS.EM.T03.S01','multi_select','Which statements about limits of real-valued functions are true?','[{"label":"If a finite limit exists at a point, it is unique","value":"A"},{"label":"A function must be defined at a point for its limit there to exist","value":"B"},{"label":"If the left-hand and right-hand limits exist and are equal, the two-sided limit exists","value":"C"},{"label":"A function may have a limit at a point even if it is discontinuous there","value":"D"}]'::jsonb,2,0,'medium','{"answers":["A","C","D"]}'::jsonb,'Limits are unique. The function value at the point is not required for a limit to exist. Equal one-sided limits give the two-sided limit, and continuity additionally requires the function value to match it.'),
('GC-ORIG-LIM-004','GATE.CS.EM.T03.S01','numeric','Evaluate lim(x→2) [(x² − 4)/(x − 2)].','[]'::jsonb,1,0,'easy','{"min":4,"max":4}'::jsonb,'Factor x² − 4 = (x − 2)(x + 2). For x ≠ 2 the expression is x + 2, whose limit at 2 is 4.'),
('GC-ORIG-LIM-005','GATE.CS.EM.T03.S01','single_choice','What is lim(x→∞) [(5x² + 2x − 1)/(2x² − 7)]?','[{"label":"0","value":"A"},{"label":"2/5","value":"B"},{"label":"5/2","value":"C"},{"label":"∞","value":"D"}]'::jsonb,1,0.333333,'medium','{"answer":"C"}'::jsonb,'For rational functions with equal numerator and denominator degrees, the limit at infinity is the ratio of leading coefficients, 5/2.')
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
