-- Assessment attempts may only move from in_progress to a terminal state.
-- Prevent direct client updates from reopening attempts or rewriting their evidence.
create or replace function public.close_assessment_attempt(
  p_attempt_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_status not in ('submitted','abandoned') then
    raise exception 'Assessment can only be submitted or abandoned';
  end if;

  update public.assessment_attempts
  set status = p_status,
      submitted_at = case when p_status = 'submitted' then now() else null end
  where id = p_attempt_id
    and user_id = v_user_id
    and status = 'in_progress';

  if not found then raise exception 'Active assessment attempt not found'; end if;
  return true;
end;
$$;

revoke all on function public.close_assessment_attempt(uuid,text) from public, anon;
grant execute on function public.close_assessment_attempt(uuid,text) to authenticated;

revoke all on table public.assessment_attempts from anon, authenticated;
grant select, insert on table public.assessment_attempts to authenticated;

drop policy if exists "Students can manage their own assessment attempts" on public.assessment_attempts;
drop policy if exists "Students can read their own assessment attempts" on public.assessment_attempts;
drop policy if exists "Students can create their own assessment attempts" on public.assessment_attempts;
create policy "Students can read their own assessment attempts" on public.assessment_attempts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Students can create their own assessment attempts" on public.assessment_attempts
  for insert to authenticated with check (user_id = (select auth.uid()));
