-- Support all-time local-day aggregation without scanning unrelated session rows.
create index if not exists study_sessions_consistency_user_ended_idx
  on public.study_sessions (user_id, ended_at)
  include (duration_minutes)
  where status = 'completed'
    and session_source in ('focus_timer', 'practice_timer');
