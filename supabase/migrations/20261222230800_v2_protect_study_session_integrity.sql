-- Study-session records are written only by the owner-checked record_study_session RPC.
-- Students can read their own records but cannot forge or edit activity directly.
revoke all on table public.study_sessions from anon, authenticated;
grant select on table public.study_sessions to authenticated;
drop policy if exists "Students can manage their own study sessions" on public.study_sessions;
drop policy if exists "Students can read their own study sessions" on public.study_sessions;
create policy "Students can read their own study sessions" on public.study_sessions
  for select to authenticated using (user_id = (select auth.uid()));
