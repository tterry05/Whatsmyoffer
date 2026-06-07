-- Atomic report run reservation and quota consumption (SELECT FOR UPDATE).

create or replace function public.reserve_full_report_run(
  p_user_id uuid,
  p_workspace_id uuid,
  p_decision_pass_id uuid,
  p_input_version integer,
  p_provider_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.decision_passes%rowtype;
  v_in_flight integer;
  v_report_run_id uuid;
begin
  if not exists (
    select 1 from public.workspaces
    where id = p_workspace_id and user_id = p_user_id
  ) then
    raise exception 'workspace_not_found' using errcode = 'P0001';
  end if;

  select * into v_pass
  from public.decision_passes
  where id = p_decision_pass_id
    and user_id = p_user_id
  for update;

  if not found then
    raise exception 'pass_not_found' using errcode = 'P0001';
  end if;

  if v_pass.status <> 'active' or v_pass.expires_at < now() then
    raise exception 'pass_inactive' using errcode = 'P0001';
  end if;

  select count(*)::integer into v_in_flight
  from public.report_runs
  where decision_pass_id = p_decision_pass_id
    and run_kind = 'full_report'
    and status in ('queued', 'running');

  if v_pass.report_runs_used + v_in_flight >= v_pass.report_limit then
    raise exception 'quota_exceeded' using errcode = 'P0001';
  end if;

  insert into public.report_runs (
    user_id,
    workspace_id,
    decision_pass_id,
    status,
    run_kind,
    input_version,
    consumed_quota,
    provider_metadata
  ) values (
    p_user_id,
    p_workspace_id,
    p_decision_pass_id,
    'queued',
    'full_report',
    p_input_version,
    false,
    p_provider_metadata
  )
  returning id into v_report_run_id;

  return v_report_run_id;
end;
$$;

create or replace function public.consume_full_report_quota(
  p_report_run_id uuid,
  p_decision_pass_id uuid,
  p_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.decision_passes%rowtype;
  v_run public.report_runs%rowtype;
  v_consumed boolean := false;
begin
  select * into v_run
  from public.report_runs
  where id = p_report_run_id
    and user_id = p_user_id
    and decision_pass_id = p_decision_pass_id
  for update;

  if not found then
    raise exception 'report_run_not_found' using errcode = 'P0001';
  end if;

  if v_run.consumed_quota then
    select report_runs_used into v_pass.report_runs_used
    from public.decision_passes
    where id = p_decision_pass_id;
    return jsonb_build_object(
      'consumed', false,
      'report_runs_used', coalesce(v_pass.report_runs_used, 0)
    );
  end if;

  if v_run.run_kind <> 'full_report' or v_run.status <> 'completed' then
    select report_runs_used into v_pass.report_runs_used
    from public.decision_passes
    where id = p_decision_pass_id;
    return jsonb_build_object(
      'consumed', false,
      'report_runs_used', coalesce(v_pass.report_runs_used, 0)
    );
  end if;

  select * into v_pass
  from public.decision_passes
  where id = p_decision_pass_id
    and user_id = p_user_id
  for update;

  if not found then
    raise exception 'pass_not_found' using errcode = 'P0001';
  end if;

  if v_pass.report_runs_used >= v_pass.report_limit then
    return jsonb_build_object(
      'consumed', false,
      'report_runs_used', v_pass.report_runs_used
    );
  end if;

  update public.decision_passes
  set report_runs_used = report_runs_used + 1
  where id = p_decision_pass_id
    and report_runs_used < report_limit;

  if found then
    update public.report_runs
    set
      consumed_quota = true,
      quota_consumed_at = now()
    where id = p_report_run_id;
    v_consumed := true;
  end if;

  select report_runs_used into v_pass.report_runs_used
  from public.decision_passes
  where id = p_decision_pass_id;

  return jsonb_build_object(
    'consumed', v_consumed,
    'report_runs_used', v_pass.report_runs_used
  );
end;
$$;

grant execute on function public.reserve_full_report_run(uuid, uuid, uuid, integer, jsonb) to authenticated, service_role;
grant execute on function public.consume_full_report_quota(uuid, uuid, uuid) to service_role;
