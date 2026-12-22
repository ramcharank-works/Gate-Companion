-- Indexes for the V2 owner-scoped foreign keys and common joins.
create index if not exists study_sessions_task_owner_idx on public.study_sessions(task_id,user_id);
create index if not exists revision_events_item_owner_idx on public.revision_events(revision_item_id,user_id);
create index if not exists revision_items_topic_idx on public.revision_items(topic_id);
create index if not exists student_profiles_branch_idx on public.student_profiles(branch_id);
create index if not exists study_plans_user_idx on public.study_plans(user_id);
create index if not exists study_tasks_plan_owner_idx on public.study_tasks(plan_id,user_id);
create index if not exists study_tasks_topic_idx on public.study_tasks(topic_id);
create index if not exists topic_prerequisites_prerequisite_idx on public.topic_prerequisites(prerequisite_topic_id);
create index if not exists topic_progress_topic_idx on public.topic_progress(topic_id);
create index if not exists topics_parent_subject_idx on public.topics(parent_id,subject_id);
create index if not exists question_attempts_attempt_owner_idx on public.question_attempts(assessment_attempt_id,user_id);
