create or replace function public.record_study_session(
  p_task_id uuid,
  p_topic_id uuid,
  p_activity_type text,
  p_duration_minutes integer,
  p_notes text default null
)
returns table (session_id uuid, task_id uuid, topic_id uuid, total_task_minutes integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topic_id uuid := p_topic_id;
  v_actual integer := 0;
  v_task_status text;
  v_session_id uuid;
  v_now timestamptz := now();
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_duration_minutes is null or p_duration_minutes not between 1 and 480 then
    raise exception 'Session duration must be between 1 and 480 minutes';
  end if;
  if p_activity_type not in ('learning','practice','revision','lecture','other') then
    raise exception 'Invalid study activity type';
  end if;

  if p_task_id is not null then
    select st.topic_id, coalesce(st.actual_minutes,0), st.status
      into v_topic_id, v_actual, v_task_status
    from public.study_tasks st
    where st.id = p_task_id and st.user_id = v_user_id
    for update;
    if not found or v_task_status in ('completed','cancelled') then
      raise exception 'Active study task not found';
    end if;
    if p_topic_id is not null and v_topic_id is not null and p_topic_id <> v_topic_id then
      raise exception 'Session topic does not match the selected task';
    end if;
    v_topic_id := coalesce(v_topic_id, p_topic_id);
  end if;

  insert into public.study_sessions
    (user_id, task_id, topic_id, activity_type, started_at, ended_at, duration_minutes, status, notes)
  values
    (v_user_id, p_task_id, v_topic_id, p_activity_type,
     v_now - make_interval(mins => p_duration_minutes), v_now, p_duration_minutes, 'completed', p_notes)
  returning id into v_session_id;

  if p_task_id is not null then
    v_actual := v_actual + p_duration_minutes;
    update public.study_tasks
    set actual_minutes = v_actual,
        started_at = coalesce(started_at, v_now - make_interval(mins => p_duration_minutes)),
        status = 'in_progress',
        updated_at = v_now
    where id = p_task_id and user_id = v_user_id;
  end if;

  return query select v_session_id, p_task_id, v_topic_id, v_actual;
end;
$$;
revoke all on function public.record_study_session(uuid,uuid,text,integer,text) from public, anon;
grant execute on function public.record_study_session(uuid,uuid,text,integer,text) to authenticated;
