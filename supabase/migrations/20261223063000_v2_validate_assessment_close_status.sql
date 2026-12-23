-- Reject null or unsupported terminal states explicitly.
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
  if p_status is null or p_status not in ('submitted','abandoned') then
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
